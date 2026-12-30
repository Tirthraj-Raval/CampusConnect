const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const {restrictTo, ensureAuthenticated} = require("../middlewares/auth");
const verifyClubAccess = require('../middlewares/verifyClubAccess'); // Middleware to verify club access
const identity = require('../utils/identity');
const images = require('../services/storage/images');

// Columns safe for public responses: no google_id, no login email.
const PUBLIC_CLUB_COLUMNS = `id, name, description, logo_url, about_html, university_id, created_at,
  social_links, setup_step, setup_completed_at`;

// Data for template tokens ({{club.name}}, {{club.members}}, ...) in About and
// event pages. Public, so it returns only what those pages show: no emails or
// ids for members. Unpublished clubs are visible to themselves only (preview).
// Phase 5 replaces the committee source with club_members.
router.get('/:clubId/template-context', async (req, res) => {
  const { clubId } = req.params;
  if (!/^[0-9a-f-]{36}$/i.test(clubId)) return res.status(404).json({ error: 'Club not found' });
  try {
    const club = await pool.query(
      'SELECT id, name, description, logo_url, setup_completed_at FROM clubs WHERE id = $1',
      [clubId]
    );
    const row = club.rows[0];
    const isOwner = req.user?.type === 'club' && String(req.user.id).toLowerCase() === clubId.toLowerCase();
    if (!row || (!row.setup_completed_at && !isOwner)) return res.status(404).json({ error: 'Club not found' });

    const members = await pool.query(
      `SELECT u.name, u.profile_pic AS photo, c.role
         FROM club_committee_members c
         JOIN users u ON u.id = c.user_id
        WHERE c.club_id = $1
        ORDER BY CASE lower(c.role) WHEN 'secretary' THEN 0 WHEN 'editor' THEN 1 ELSE 2 END, c.joined_at, u.name`,
      [clubId]
    );
    res.set('Cache-Control', 'no-store');
    res.json({
      club: { id: row.id, name: row.name, description: row.description, logo_url: row.logo_url },
      members: members.rows,
    });
  } catch (err) {
    console.error('Template context error:', err);
    res.status(500).json({ error: 'Could not load club details' });
  }
});

// ✅ GET club by ID (used for dashboard, about page)
router.get('/:clubId', async (req, res) => {
  const clubId = req.params.clubId;

  try {
    const result = await pool.query(
      `SELECT ${PUBLIC_CLUB_COLUMNS}
       FROM clubs
       WHERE id = $1`,
      [clubId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Club not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching club:', err);
    res.status(500).json({ error: 'Server error' });
  }
});


// ✅ PUT update club profile (logo, description, about_html, etc.)
// Only the club account itself is allowed to edit its profile.
// `about_html` is sanitized server-side (see utils/htmlSanitize.js).
const { sanitizeStyledHtml } = require('../utils/htmlSanitize');

const ABOUT_HTML_LIMIT = 100000;

// Partial update: only fields present in the body change (the old version
// overwrote every column, so saving one field blanked the rest).
async function updateClubFields(clubId, body) {
  const sets = [];
  const values = [];
  const set = (column, value) => { values.push(value); sets.push(`${column} = $${values.length}`); };

  if (identity.has(body, 'name')) set('name', identity.name(body.name));
  if (identity.has(body, 'description')) {
    const description = String(body.description ?? '').trim();
    if (description.length > 1000) throw new identity.ValidationError('description', 'Keep the description under 1000 characters');
    set('description', description || null);
  }
  if (identity.has(body, 'logo_url')) set('logo_url', identity.httpUrl(body.logo_url, 'logo_url'));
  if (identity.has(body, 'about_html')) {
    const html = body.about_html == null ? '' : String(body.about_html);
    if (html.length > ABOUT_HTML_LIMIT) {
      throw new identity.ValidationError('about_html', 'Keep the About page under 100,000 characters');
    }
    // Rendered in a sandboxed iframe, so a <style> block is allowed here.
    set('about_html', html.trim() ? sanitizeStyledHtml(html) : null);
  }
  if (identity.has(body, 'social_links')) set('social_links', JSON.stringify(identity.socialLinks(body.social_links)));
  // Progress only moves forward, so going back a step keeps the percentage.
  if (identity.has(body, 'setup_step')) {
    values.push(identity.setupStep(body.setup_step));
    sets.push(`setup_step = GREATEST(setup_step, $${values.length})`);
  }

  if (sets.length) {
    values.push(clubId);
    await pool.query(`UPDATE clubs SET ${sets.join(', ')} WHERE id = $${values.length}`, values);
  }
  const { rows } = await pool.query(`SELECT ${PUBLIC_CLUB_COLUMNS} FROM clubs WHERE id = $1`, [clubId]);
  return rows[0];
}

router.put('/:clubId', verifyClubAccess, async (req, res) => {
  try {
    const club = await updateClubFields(req.params.clubId, req.body || {});
    if (!club) return res.status(404).json({ error: 'Club not found' });
    res.json({ success: true, club });
  } catch (err) {
    identity.sendError(res, err, 'Could not update club profile');
  }
});

// ---- Setup wizard (/onboarding/club) ---------------------------------------
// Autosave for any wizard step. Same fields as the profile update.
router.put('/:clubId/setup', verifyClubAccess, async (req, res) => {
  try {
    res.json(await updateClubFields(req.params.clubId, req.body || {}));
  } catch (err) {
    identity.sendError(res, err, 'Could not save setup');
  }
});

router.post('/:clubId/setup/publish', verifyClubAccess, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT name, description FROM clubs WHERE id = $1', [req.params.clubId]);
    if (!rows[0]) return res.status(404).json({ error: 'Club not found' });
    if (identity.blank(rows[0].description)) {
      return res.status(400).json({ error: 'Add a short description before publishing', field: 'description' });
    }
    await pool.query(
      `UPDATE clubs SET setup_completed_at = COALESCE(setup_completed_at, now()), setup_step = ${identity.CLUB_SETUP_STEPS}
        WHERE id = $1`,
      [req.params.clubId]
    );
    const club = await pool.query(`SELECT ${PUBLIC_CLUB_COLUMNS} FROM clubs WHERE id = $1`, [req.params.clubId]);
    res.json(club.rows[0]);
  } catch (err) {
    identity.sendError(res, err, 'Could not publish club');
  }
});

router.post('/:clubId/logo', verifyClubAccess, images.parseImage, async (req, res) => {
  try {
    const url = await images.saveImage('clubs', req.params.clubId, req.file.buffer);
    const { rows } = await pool.query(
      'UPDATE clubs c SET logo_url = $1 FROM clubs old WHERE c.id = old.id AND c.id = $2 RETURNING old.logo_url AS previous',
      [url, req.params.clubId]
    );
    await images.removeImageByUrl(rows[0]?.previous);
    const club = await pool.query(`SELECT ${PUBLIC_CLUB_COLUMNS} FROM clubs WHERE id = $1`, [req.params.clubId]);
    res.json(club.rows[0]);
  } catch (err) {
    if (err.status === 400) return res.status(400).json({ error: err.message });
    identity.sendError(res, err, 'Could not upload logo');
  }
});

// Get events for a club, each with its RSVP count.
//
// Reachable by students as well as the owning club (the student dashboard
// lists a club's events), so it must not return per-attendee rows. It
// previously attached `all_rsvps` — every RSVP row including user_ids — which
// no client ever read, and which leaked the full attendee list of every event
// to any unauthenticated caller.
//
// The old shape also ran 2 extra queries per event (N+1); a single LEFT JOIN
// with GROUP BY returns the same counts in one round trip.
router.get('/:clubId/events', async (req, res) => {
  const clubId = req.params.clubId;

  try {
    const result = await pool.query(
      `SELECT e.*, COUNT(r.id)::int AS rsvps
         FROM events e
         LEFT JOIN rsvps r ON r.event_id = e.id
        WHERE e.club_id = $1
        GROUP BY e.id
        ORDER BY e.event_date DESC`,
      [clubId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch events with RSVPs error:', err);
    res.status(500).json({ error: 'Could not fetch events with RSVP data' });
  }
});


// Subscriber roster — names and email addresses. Restricted to the owning club
// account; this was previously unauthenticated, so anyone who knew a club id
// could dump its entire follower list with contact details.
router.get('/:clubId/subscriptions', verifyClubAccess, async (req, res) => {
  const { clubId } = req.params;

  try {
    const result = await pool.query(
      `SELECT cs.id, cs.subscribed_at, 
              u.id AS user_id, 
              u.name AS user_name, 
              u.email AS user_email
       FROM club_subscriptions cs
       JOIN users u ON u.id = cs.user_id
       WHERE cs.club_id = $1`,
      [clubId]
    );

    // Add `status: 'active'` field to match frontend expectations
    const formatted = result.rows.map(sub => ({
      ...sub,
      status: 'active',
    }));

    return res.status(200).json(formatted);
  } catch (err) {
    console.error('Error fetching club subscriptions:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});


// Single event lookups used to return drafts to anyone who guessed an id.
// Drafts are now visible only to the club that owns them.
async function findVisibleEvent(req, eventId, clubId) {
  if (!/^\d{1,10}$/.test(String(eventId))) return null;
  if (clubId && !/^[0-9a-f-]{36}$/i.test(clubId)) return null;
  const ownClubId = req.user?.type === 'club' ? req.user.id : null;
  const values = [eventId, ownClubId];
  let sql = `SELECT e.*, c.name AS club_name FROM events e JOIN clubs c ON c.id = e.club_id
              WHERE e.id = $1 AND (e.status <> 'Draft' OR e.club_id = $2)`;
  if (clubId) {
    values.push(clubId);
    sql += ' AND e.club_id = $3';
  }
  const { rows } = await pool.query(sql, values);
  return rows[0] || null;
}

// Event pages use the same styled HTML as About pages (sandboxed iframe on the
// client). is_custom_html simply follows whether there is any HTML: the form
// never sent that flag, so custom HTML used to be dropped on every save.
function eventHtml(value) {
  const html = typeof value === 'string' ? value : '';
  if (html.length > ABOUT_HTML_LIMIT) {
    throw new identity.ValidationError('custom_html', 'Keep the event page under 100,000 characters');
  }
  return html.trim() ? sanitizeStyledHtml(html) : null;
}

// Create new event for club — must be the club account itself.
router.post('/:clubId/events', verifyClubAccess, async (req, res) => {
  const clubId = req.params.clubId;
  const {
    title, description, event_date, max_capacity, location, status, poster_url,
    custom_html,
  } = req.body;

  let safeCustomHtml;
  try {
    safeCustomHtml = eventHtml(custom_html);
  } catch (err) {
    return identity.sendError(res, err, 'Could not save event');
  }

  try {
    const result = await pool.query(`
      INSERT INTO events (
        club_id, title, description, event_date, max_capacity, location,
        status, poster_url, is_custom_html, custom_html
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      clubId, title, description, event_date, max_capacity, location,
      status, poster_url, Boolean(safeCustomHtml), safeCustomHtml,
    ]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create event error:', err);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// GET single event by ID
router.get('/:clubId/events/:eventId', async (req, res) => {
  try {
    const event = await findVisibleEvent(req, req.params.eventId, req.params.clubId);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (err) {
    console.error('Get event error:', err);
    res.status(500).json({ error: 'Could not load event' });
  }
});

// PUT (edit) event
router.put('/:clubId/events/:eventId', verifyClubAccess, async (req, res) => {
  const { eventId } = req.params;
  const {
    title, description, event_date, max_capacity, location, status, poster_url,
    custom_html,
  } = req.body;

  let safeCustomHtml;
  try {
    safeCustomHtml = eventHtml(custom_html);
  } catch (err) {
    return identity.sendError(res, err, 'Could not save event');
  }

  // Scope the UPDATE to the club from the verified session as well as the
  // event id. Without the club_id predicate, a club account could edit another
  // club's event by guessing its id — verifyClubAccess only proves the caller
  // owns the club named in the path, not that the event belongs to it.
  try {
    const result = await pool.query(`
      UPDATE events
         SET title = $1, description = $2, event_date = $3, max_capacity = $4,
             location = $5, status = $6, poster_url = $7,
             is_custom_html = $8, custom_html = $9
       WHERE id = $10 AND club_id = $11
       RETURNING *
    `, [
      title, description, event_date, max_capacity, location, status, poster_url,
      Boolean(safeCustomHtml), safeCustomHtml, eventId, req.params.clubId,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Event not found for this club' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    // Previously unguarded: a failing query rejected the handler's promise and
    // left the request hanging until the client timed out.
    console.error('Update event error:', err);
    res.status(500).json({ error: 'Failed to update event' });
  }
});


router.delete('/:clubId/events/:eventId', verifyClubAccess, async (req, res) => {
  const { eventId, clubId } = req.params;
  try {
    // Scoped to club_id for the same reason as the UPDATE above: prevent one
    // club from deleting another club's event by id.
    const result = await pool.query(
      'DELETE FROM events WHERE id = $1 AND club_id = $2',
      [eventId, clubId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Event not found for this club' });
    }

    res.status(204).end();
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: 'Delete failed' });
  }
});

// GET /api/users/search?q=term&universityId=...
// Directory lookup used by the club dashboard when appointing committee
// members. Returns names and email addresses, so it requires a session — it
// was previously open, which let anyone enumerate a university's students.
// Only club accounts may search, and only inside their own university: the
// universityId query parameter used to be trusted, so any logged-in user could
// list names and emails from any university.
router.get('/users/search', ensureAuthenticated, restrictTo('club'), async (req, res) => {
  const q = String(req.query.q || '').trim();
  const universityId = req.user.university_id;

  if (!q) return res.status(400).json({ error: 'Missing query' });
  if (!universityId) return res.json([]);

  try {
    const result = await pool.query(
      `
      SELECT id, name, email, profile_pic 
      FROM users 
      WHERE university_id = $1 
        AND role = 'student'
        AND (name ILIKE $2 OR email ILIKE $2 OR roll_number ILIKE $2)
      LIMIT 10
      `,
      [universityId, `%${q}%`]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Server error' });
  }
});



// Get registrations for event
router.get('/:clubId/events/:eventId/registrations', verifyClubAccess, async (req, res) => {
  const { eventId } = req.params;
  const result = await pool.query(`
    SELECT er.id, u.name, u.email
    FROM event_registrations er
    JOIN users u ON er.user_id = u.id
    WHERE er.event_id = $1
  `, [eventId]);
  res.json(result.rows);
});


//Route for fetching all clubs
router.get('/', async (req, res) => {
  try {
    // Explicit column list rather than SELECT *. This endpoint is public, and
    // `clubs` also holds `google_id` and the club's login `email`, neither of
    // which belongs in a public directory response.
    const { rows } = await pool.query(`
      SELECT id, name, description, logo_url, about_html, university_id, created_at, social_links
      FROM clubs
      WHERE setup_completed_at IS NOT NULL
      ORDER BY created_at DESC
    `);

    return res.status(200).json({ clubs: rows });
  } catch (err) {
    console.error('Error fetching clubs:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});


router.get('/events/all', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT events.*, clubs.name AS club_name
       FROM events
       JOIN clubs ON events.club_id = clubs.id
       WHERE status = 'Published'
       ORDER BY event_date DESC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching all events:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});


// Search events by name and date
router.get('/events/search', async (req, res) => {
  const { query } = req.query;

  if (!query || query.trim() === '') {
    return res.json([]);
  }

  try {
    const result = await pool.query(
      `
      SELECT * FROM events 
      WHERE status = 'Published' AND LOWER(title) LIKE LOWER($1)
      ORDER BY event_date DESC
      `,
      [`%${query}%`]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Event search error:', err.message);
    res.status(500).json({ error: 'Failed to search events' });
  }
});


router.get('/events/:eventId', async (req, res) => {
  try {
    const event = await findVisibleEvent(req, req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (err) {
    console.error('Error fetching event by ID:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/clubs/search', async (req, res) => {
  const query = req.query.query;

  if (!query || query.trim() === '') {
    return res.status(400).json({ error: 'Missing search query' });
  }

  try {
    const searchText = `%${query.trim().toLowerCase()}%`;
    // Same reasoning as the club directory above: no SELECT * on a public
    // endpoint over a table holding google_id and the club login email.
    const result = await pool.query(
      `SELECT id, name, description, logo_url, about_html, university_id, created_at
         FROM clubs
        WHERE LOWER(name) LIKE $1 AND setup_completed_at IS NOT NULL
        ORDER BY name LIMIT 20`,
      [searchText]
    );

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error searching clubs:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 🔜 (Planned) GET club events — we’ll add this later
// router.get('/:id/events', async (req, res) => { ... });

// 🔜 (Planned) GET/POST committee members

module.exports = router;
