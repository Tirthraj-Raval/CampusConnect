const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const {restrictTo, ensureAuthenticated} = require("../middlewares/auth");
const verifyClubAccess = require('../middlewares/verifyClubAccess'); // Middleware to verify club access
const identity = require('../utils/identity');
const images = require('../services/storage/images');
const { audit, diff } = require('../services/audit');
const { viewerUniversity } = require('../middlewares/tenant');
const { validateSchema } = require('../utils/formSchema');
const privateFiles = require('../services/storage/privateFiles');

// Lists (directory, all events, searches) are public for signed-out visitors,
// who only ever see published content. A signed-in student or club sees its
// own university only. Returns null for "no filter", or a university id
// (-1 when a signed-in account has no university, which matches nothing).
async function listScope(req) {
  if (!req.user) return null;
  return (await viewerUniversity(req)) ?? -1;
}

/** ILIKE pattern that treats %, _ and \ in the user's text literally. */
function likePattern(text) {
  return `%${String(text).trim().replace(/[\\%_]/g, '\\$&')}%`;
}

// Columns safe for public responses: no google_id, no login email.
const PUBLIC_CLUB_COLUMNS = `id, name, description, logo_url, about_html, university_id, created_at,
  social_links, setup_step, setup_completed_at`;

// Data for template tokens ({{club.name}}, {{club.members}}, ...) in About and
// event pages. Public, so it returns only what those pages show: no emails or
// ids for members. Unpublished clubs are visible to themselves only (preview).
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

    // Committee cards in the club's chosen order (club_members).
    const members = await pool.query(
      `SELECT m.name, COALESCE(m.photo_url, u.profile_pic) AS photo, m.role_label AS role
         FROM club_members m
         LEFT JOIN users u ON u.id = m.user_id
        WHERE m.club_id = $1
        ORDER BY m.display_order, m.id`,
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

// GET club by ID (dashboard, About page). A club still in setup is visible
// to itself only, the same as the directory and template context.
router.get('/:clubId', async (req, res) => {
  const clubId = req.params.clubId;
  if (!/^[0-9a-f-]{36}$/i.test(clubId)) return res.status(404).json({ error: 'Club not found' });

  try {
    const result = await pool.query(
      `SELECT ${PUBLIC_CLUB_COLUMNS}
       FROM clubs
       WHERE id = $1`,
      [clubId]
    );

    const club = result.rows[0];
    const isOwner = req.user?.type === 'club' && String(req.user.id).toLowerCase() === clubId.toLowerCase();
    if (!club || (!club.setup_completed_at && !isOwner)) {
      return res.status(404).json({ error: 'Club not found' });
    }

    res.json(club);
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

const AUDITED_CLUB_FIELDS = ['name', 'description', 'logo_url', 'about_html', 'social_links', 'setup_step'];

// Partial update: only fields present in the body change (the old version
// overwrote every column, so saving one field blanked the rest). The change
// and its audit record are written together; a save that changes nothing
// (autosave of the same text) leaves no audit row.
async function updateClubFields(req, clubId, body) {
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

  return pool.transaction(async (client) => {
    const select = `SELECT ${PUBLIC_CLUB_COLUMNS} FROM clubs WHERE id = $1`;
    const before = (await client.query(select + ' FOR UPDATE', [clubId])).rows[0];
    if (!before || !sets.length) return before;
    values.push(clubId);
    await client.query(`UPDATE clubs SET ${sets.join(', ')} WHERE id = $${values.length}`, values);
    const after = (await client.query(select, [clubId])).rows[0];
    const change = diff(before, after, AUDITED_CLUB_FIELDS);
    if (change) {
      await audit(req, { action: 'club.update', targetType: 'club', targetId: clubId, clubId, ...change }, client);
    }
    return after;
  });
}

router.put('/:clubId', verifyClubAccess, async (req, res) => {
  try {
    const club = await updateClubFields(req, req.params.clubId, req.body || {});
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
    res.json(await updateClubFields(req, req.params.clubId, req.body || {}));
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
    await pool.transaction(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE clubs SET setup_completed_at = now(), setup_step = ${identity.CLUB_SETUP_STEPS}
          WHERE id = $1 AND setup_completed_at IS NULL`,
        [req.params.clubId]
      );
      if (rowCount) {
        await audit(req, { action: 'club.publish', targetType: 'club', targetId: req.params.clubId, clubId: req.params.clubId }, client);
      }
    });
    const club = await pool.query(`SELECT ${PUBLIC_CLUB_COLUMNS} FROM clubs WHERE id = $1`, [req.params.clubId]);
    res.json(club.rows[0]);
  } catch (err) {
    identity.sendError(res, err, 'Could not publish club');
  }
});

router.post('/:clubId/logo', verifyClubAccess, images.parseImage, async (req, res) => {
  try {
    const url = await images.saveImage('clubs', req.params.clubId, req.file.buffer);
    const previous = await pool.transaction(async (client) => {
      const { rows } = await client.query(
        'UPDATE clubs c SET logo_url = $1 FROM clubs old WHERE c.id = old.id AND c.id = $2 RETURNING old.logo_url AS previous',
        [url, req.params.clubId]
      );
      await audit(req, {
        action: 'club.logo_update', targetType: 'club', targetId: req.params.clubId, clubId: req.params.clubId,
        before: { logo_url: rows[0]?.previous ?? null }, after: { logo_url: url },
      }, client);
      return rows[0]?.previous;
    });
    await images.removeImageByUrl(previous);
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
//
// Drafts are listed for the owning club only; everyone else gets the club's
// public events.
router.get('/:clubId/events', async (req, res) => {
  const clubId = req.params.clubId;
  if (!/^[0-9a-f-]{36}$/i.test(clubId)) return res.status(404).json({ error: 'Club not found' });
  const isOwner = req.user?.type === 'club' && String(req.user.id).toLowerCase() === clubId.toLowerCase();

  try {
    const result = await pool.query(
      `SELECT e.*, COUNT(r.id)::int AS rsvps
         FROM events e
         LEFT JOIN rsvps r ON r.event_id = e.id
        WHERE e.club_id = $1 AND ($2::boolean OR e.status <> 'Draft')
        GROUP BY e.id
        ORDER BY e.event_date DESC`,
      [clubId, isOwner]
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

const EVENT_STATUSES = ['Draft', 'Published', 'Completed', 'Cancelled'];
const AUDITED_EVENT_FIELDS = [
  'title', 'description', 'event_date', 'max_capacity', 'location', 'status', 'poster_url', 'custom_html',
  'registration_type', 'fee_amount', 'payment_qr_url', 'payment_instructions',
];
const REGISTRATION_TYPES = ['one_click', 'form', 'form_with_payment', 'closed'];

// How students register (Phase 6). Returns null when the request does not
// mention registration at all, so older callers keep the event's settings.
function registrationInput(body) {
  if (!identity.has(body, 'registration_type')) return null;
  const type = identity.blank(body.registration_type) ? 'one_click' : String(body.registration_type);
  if (!REGISTRATION_TYPES.includes(type)) throw new identity.ValidationError('registration_type', 'Choose how students register');
  const usesForm = type === 'form' || type === 'form_with_payment';
  const schema = usesForm || body.registration_form ? validateSchema(body.registration_form || { fields: [] }) : null;
  if (type === 'form' && !schema.fields.length) {
    throw new identity.ValidationError('registration_form', 'Add at least one question, or choose One-click RSVP');
  }
  const out = { type, schema, fee: null, qr: null, instructions: null };
  if (type === 'form_with_payment') {
    const fee = Number(body.fee_amount);
    if (!Number.isFinite(fee) || fee <= 0 || fee > 100000) {
      throw new identity.ValidationError('fee_amount', 'Enter the fee in rupees, from 1 to 1,00,000');
    }
    out.fee = Math.round(fee * 100) / 100;
    // Only a QR uploaded through this server (POST /:clubId/payment-qr).
    const qr = String(body.payment_qr_url || '');
    if (!images.keyFromUrl(qr)?.startsWith('images/events/')) {
      throw new identity.ValidationError('payment_qr_url', 'Upload the UPI QR code students should pay to');
    }
    out.qr = qr;
    out.instructions = optionalText(body.payment_instructions, 'payment_instructions', 1000, 'payment instructions');
  }
  return out;
}

// Saves the registration settings (and the form, when there is one) for an
// event inside the caller's transaction. Returns the updated event row.
async function saveRegistration(req, client, clubId, event, reg) {
  let formId = event.registration_form_id;
  if (reg.schema) {
    if (formId) {
      const before = await client.query('SELECT schema FROM forms WHERE id = $1 AND club_id = $2 FOR UPDATE', [formId, clubId]);
      if (JSON.stringify(before.rows[0]?.schema) !== JSON.stringify(reg.schema)) {
        await client.query('UPDATE forms SET schema = $1, title = $2, updated_at = now() WHERE id = $3', [reg.schema, event.title, formId]);
        await audit(req, {
          action: 'form.update', targetType: 'event', targetId: event.id, clubId, label: event.title,
          before: { questions: before.rows[0]?.schema?.fields?.length ?? 0 }, after: { questions: reg.schema.fields.length },
        }, client);
      }
    } else {
      formId = (await client.query(
        `INSERT INTO forms (club_id, purpose, title, schema) VALUES ($1, 'event_registration', $2, $3) RETURNING id`,
        [clubId, event.title, reg.schema]
      )).rows[0].id;
      await audit(req, {
        action: 'form.create', targetType: 'event', targetId: event.id, clubId, label: event.title,
        after: { questions: reg.schema.fields.length },
      }, client);
    }
  }
  const { rows } = await client.query(
    `UPDATE events SET registration_type = $1, registration_form_id = $2, fee_amount = $3,
            payment_qr_url = $4, payment_instructions = $5
      WHERE id = $6 AND club_id = $7 RETURNING *`,
    [reg.type, formId, reg.fee, reg.qr, reg.instructions, event.id, clubId]
  );
  return rows[0];
}

function optionalText(value, field, limit, label) {
  if (identity.blank(value)) return null;
  const v = String(value).trim();
  if (v.length > limit) throw new identity.ValidationError(field, `Keep the ${label} under ${limit} characters`);
  return v;
}

// Checks the event form before it reaches the database, so a missing date or
// a capacity of 0 (which made every RSVP fail as "Event is full") comes back
// as a clear message on the right field instead of a generic failure.
function eventInput(body) {
  const title = String(body.title ?? '').trim().replace(/\s+/g, ' ');
  if (title.length < 2 || title.length > 200) throw new identity.ValidationError('title', 'Give the event a title (2-200 characters)');
  const date = String(body.event_date ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z'))) {
    throw new identity.ValidationError('event_date', 'Pick the event date');
  }
  const capacity = Number(body.max_capacity);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) {
    throw new identity.ValidationError('max_capacity', 'Capacity must be a whole number from 1 to 100,000');
  }
  const status = identity.blank(body.status) ? 'Draft' : String(body.status);
  if (!EVENT_STATUSES.includes(status)) throw new identity.ValidationError('status', 'Choose a valid status');
  return {
    title,
    description: optionalText(body.description, 'description', 5000, 'description'),
    event_date: date,
    max_capacity: capacity,
    location: optionalText(body.location, 'location', 200, 'location'),
    status,
    poster_url: identity.httpUrl(body.poster_url, 'poster_url'),
    custom_html: eventHtml(body.custom_html),
    registration: registrationInput(body),
  };
}

// UPI QR for a paid event. Uploaded on its own (the event may not exist yet);
// the event then stores the returned URL.
router.post('/:clubId/payment-qr', verifyClubAccess, images.parseImage, async (req, res) => {
  try {
    const url = await images.saveImage('events', req.params.clubId, req.file.buffer);
    res.status(201).json({ url });
  } catch (err) {
    if (err.status === 400) return res.status(400).json({ error: err.message });
    identity.sendError(res, err, 'Could not upload the QR code');
  }
});

// How to register for an event: the form questions and, for paid events, the
// fee, QR and instructions. Same visibility as the event itself.
router.get('/events/:eventId/registration-form', async (req, res) => {
  try {
    const event = await findVisibleEvent(req, req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    const form = event.registration_form_id
      ? (await pool.query('SELECT schema FROM forms WHERE id = $1', [event.registration_form_id])).rows[0]
      : null;
    res.set('Cache-Control', 'no-store');
    res.json({
      registration_type: event.registration_type,
      fee_amount: event.fee_amount,
      payment_qr_url: event.registration_type === 'form_with_payment' ? event.payment_qr_url : null,
      payment_instructions: event.registration_type === 'form_with_payment' ? event.payment_instructions : null,
      fields: form?.schema?.fields || [],
    });
  } catch (err) {
    identity.sendError(res, err, 'Could not load the registration form');
  }
});

// Create new event for club — must be the club account itself.
router.post('/:clubId/events', verifyClubAccess, async (req, res) => {
  const clubId = req.params.clubId;
  try {
    const input = eventInput(req.body || {});
    const event = await pool.transaction(async (client) => {
      const { rows } = await client.query(`
        INSERT INTO events (
          club_id, title, description, event_date, max_capacity, location,
          status, poster_url, is_custom_html, custom_html
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `, [
        clubId, input.title, input.description, input.event_date, input.max_capacity, input.location,
        input.status, input.poster_url, Boolean(input.custom_html), input.custom_html,
      ]);
      const created = input.registration ? await saveRegistration(req, client, clubId, rows[0], input.registration) : rows[0];
      const after = {};
      for (const key of AUDITED_EVENT_FIELDS) after[key] = created[key];
      await audit(req, { action: 'event.create', targetType: 'event', targetId: created.id, clubId, after }, client);
      return created;
    });
    res.status(201).json(event);
  } catch (err) {
    identity.sendError(res, err, 'Failed to create event');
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

// PUT (edit) event. Scoped to the club from the verified session as well as
// the event id: verifyClubAccess only proves the caller owns the club in the
// path, not that the event belongs to it.
router.put('/:clubId/events/:eventId', verifyClubAccess, async (req, res) => {
  const { clubId, eventId } = req.params;
  if (!/^\d{1,10}$/.test(eventId)) return res.status(404).json({ error: 'Event not found for this club' });
  let oldQr = null;
  try {
    const input = eventInput(req.body || {});
    const event = await pool.transaction(async (client) => {
      const before = (await client.query(
        'SELECT * FROM events WHERE id = $1 AND club_id = $2 FOR UPDATE', [eventId, clubId]
      )).rows[0];
      if (!before) return null;
      const { rows } = await client.query(`
        UPDATE events
           SET title = $1, description = $2, event_date = $3, max_capacity = $4,
               location = $5, status = $6, poster_url = $7,
               is_custom_html = $8, custom_html = $9
         WHERE id = $10 AND club_id = $11
         RETURNING *
      `, [
        input.title, input.description, input.event_date, input.max_capacity, input.location,
        input.status, input.poster_url, Boolean(input.custom_html), input.custom_html, eventId, clubId,
      ]);
      const updated = input.registration ? await saveRegistration(req, client, clubId, rows[0], input.registration) : rows[0];
      if (before.payment_qr_url && before.payment_qr_url !== updated.payment_qr_url) oldQr = before.payment_qr_url;
      const change = diff(before, updated, AUDITED_EVENT_FIELDS);
      if (change) {
        await audit(req, {
          action: 'event.update', targetType: 'event', targetId: eventId, clubId, label: updated.title, ...change,
        }, client);
      }
      return updated;
    });
    if (!event) return res.status(404).json({ error: 'Event not found for this club' });
    await images.removeImageByUrl(oldQr);
    res.json(event);
  } catch (err) {
    identity.sendError(res, err, 'Failed to update event');
  }
});

router.delete('/:clubId/events/:eventId', verifyClubAccess, async (req, res) => {
  const { eventId, clubId } = req.params;
  if (!/^\d{1,10}$/.test(eventId)) return res.status(404).json({ error: 'Event not found for this club' });
  try {
    // Scoped to club_id, same as the UPDATE above. The audit row keeps the
    // event's details, since the event itself is gone afterwards.
    // Registration responses go with the event (FK cascade); their private
    // files and the QR image are removed from storage after the commit.
    const deleted = await pool.transaction(async (client) => {
      const files = await client.query(
        `SELECT payment_screenshot_key, files FROM form_responses WHERE event_id = $1 AND club_id = $2`,
        [eventId, clubId]
      );
      const { rows } = await client.query(
        'DELETE FROM events WHERE id = $1 AND club_id = $2 RETURNING *',
        [eventId, clubId]
      );
      if (!rows[0]) return null;
      if (rows[0].registration_form_id) {
        await client.query('DELETE FROM forms WHERE id = $1 AND club_id = $2', [rows[0].registration_form_id, clubId]);
      }
      const before = {};
      for (const key of AUDITED_EVENT_FIELDS) before[key] = rows[0][key];
      await audit(req, { action: 'event.delete', targetType: 'event', targetId: eventId, clubId, before }, client);
      const keys = files.rows.flatMap((r) => [r.payment_screenshot_key, ...Object.values(r.files || {})]).filter(Boolean);
      return { qr: rows[0].payment_qr_url, keys };
    });
    if (!deleted) return res.status(404).json({ error: 'Event not found for this club' });
    await privateFiles.removeFiles(deleted.keys);
    await images.removeImageByUrl(deleted.qr);
    res.status(204).end();
  } catch (err) {
    identity.sendError(res, err, 'Delete failed');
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
      SELECT id, name, email, profile_pic, roll_number
      FROM users
      WHERE university_id = $1
        AND role = 'student'
        AND (name ILIKE $2 OR email ILIKE $2 OR roll_number ILIKE $2)
      ORDER BY name
      LIMIT 10
      `,
      [universityId, likePattern(q)]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Server error' });
  }
});



// Registrations for one of this club's events. The event must belong to the
// club in the path: before, any club could read another club's registrant
// names and emails by changing the event id.
router.get('/:clubId/events/:eventId/registrations', verifyClubAccess, async (req, res) => {
  const { clubId, eventId } = req.params;
  if (!/^\d{1,10}$/.test(eventId)) return res.status(404).json({ error: 'Event not found for this club' });
  try {
    const own = await pool.query('SELECT 1 FROM events WHERE id = $1 AND club_id = $2', [eventId, clubId]);
    if (!own.rowCount) return res.status(404).json({ error: 'Event not found for this club' });
    const result = await pool.query(`
      SELECT er.id, u.name, u.email
        FROM event_registrations er
        JOIN events e ON e.id = er.event_id
        JOIN users u ON er.user_id = u.id
       WHERE er.event_id = $1 AND e.club_id = $2
    `, [eventId, clubId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Registrations error:', err);
    res.status(500).json({ error: 'Could not load registrations' });
  }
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
        AND ($1::int IS NULL OR university_id = $1)
      ORDER BY created_at DESC
    `, [await listScope(req)]);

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
         AND ($1::int IS NULL OR clubs.university_id = $1)
       ORDER BY event_date DESC`,
      [await listScope(req)]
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
      SELECT e.*, c.name AS club_name
        FROM events e
        JOIN clubs c ON c.id = e.club_id
       WHERE e.status = 'Published' AND e.title ILIKE $1
         AND ($2::int IS NULL OR c.university_id = $2)
       ORDER BY e.event_date DESC
       LIMIT 50
      `,
      [likePattern(query), await listScope(req)]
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
    // Same reasoning as the club directory above: no SELECT * on a public
    // endpoint over a table holding google_id and the club login email.
    const result = await pool.query(
      `SELECT id, name, description, logo_url, about_html, university_id, created_at
         FROM clubs
        WHERE name ILIKE $1 AND setup_completed_at IS NOT NULL
          AND ($2::int IS NULL OR university_id = $2)
        ORDER BY name LIMIT 20`,
      [likePattern(query), await listScope(req)]
    );

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error searching clubs:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
