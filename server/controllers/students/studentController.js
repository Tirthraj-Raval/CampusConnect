const db = require('../../utils/db');

const identity = require('../../utils/identity');
const images = require('../../services/storage/images');
const { audit } = require('../../services/audit');

// Students' personal details (phone, roll number...) are kept out of the audit
// log on purpose: it records which fields changed, not their values, so the
// log holds nothing personal once an account is deleted.
const PROFILE_FIELDS = ['name', 'roll_number', 'year', 'program', 'phone', 'profile_pic'];

const PROFILE_COLUMNS = `id, name, email, profile_pic, university_id, roll_number, year, program, phone,
  onboarding_completed_at`;

async function loadProfile(userId) {
  const { rows } = await db.query(
    `SELECT ${PROFILE_COLUMNS}, (SELECT name FROM universities v WHERE v.id = users.university_id) AS university_name
       FROM users WHERE id = $1`,
    [userId]
  );
  const profile = rows[0];
  if (!profile) return null;
  profile.onboarding_required = !profile.onboarding_completed_at;
  profile.missing_fields = identity.missingOnboardingFields(profile);
  return profile;
}

exports.getStudentProfile = async (req, res) => {
  try {
    const profile = await loadProfile(req.user.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    identity.sendError(res, err, 'Could not load profile');
  }
};

// Partial update: only the fields present in the body change. Used by the
// onboarding autosave and the Profile tab. Returns the full updated profile.
exports.updateStudentProfile = async (req, res) => {
  const body = req.body || {};
  const sets = [];
  const values = [];
  const set = (column, value) => { values.push(value); sets.push(`${column} = $${values.length}`); };

  try {
    if (identity.has(body, 'name')) set('name', identity.name(body.name));
    if (identity.has(body, 'roll_number')) set('roll_number', identity.rollNumber(body.roll_number));
    if (identity.has(body, 'year')) set('year', identity.year(body.year));
    if (identity.has(body, 'program')) set('program', identity.program(body.program));
    if (identity.has(body, 'phone')) set('phone', identity.phone(body.phone));
    // Pasting a picture link still works; uploads go through POST /me/photo.
    if (identity.has(body, 'profile_pic')) set('profile_pic', identity.httpUrl(body.profile_pic, 'profile_pic'));

    // Once onboarding is done the required fields cannot be cleared again.
    if (req.user.onboarding_completed_at) {
      for (const key of ['roll_number', 'year', 'program']) {
        if (identity.has(body, key) && identity.blank(body[key])) {
          throw new identity.ValidationError(key, 'This field is required');
        }
      }
    }

    if (sets.length) {
      values.push(req.user.id);
      await db.transaction(async (client) => {
        const before = (await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [req.user.id])).rows[0];
        const after = (await client.query(
          `UPDATE users SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`, values
        )).rows[0];
        const fields = PROFILE_FIELDS.filter((key) => String(before?.[key] ?? '') !== String(after?.[key] ?? ''));
        if (fields.length) {
          await audit(req, {
            action: 'student.profile_update', targetType: 'user', targetId: req.user.id, after: { fields },
          }, client);
        }
      });
    }
    res.json(await loadProfile(req.user.id));
  } catch (err) {
    identity.sendError(res, err, 'Could not update profile');
  }
};

exports.completeOnboarding = async (req, res) => {
  try {
    const profile = await loadProfile(req.user.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    if (profile.missing_fields.length) {
      return res.status(400).json({ error: 'Please fill in the required fields', missing: profile.missing_fields });
    }
    await db.transaction(async (client) => {
      const { rowCount } = await client.query(
        'UPDATE users SET onboarding_completed_at = now() WHERE id = $1 AND onboarding_completed_at IS NULL',
        [req.user.id]
      );
      if (rowCount) await audit(req, { action: 'student.onboarding_complete', targetType: 'user', targetId: req.user.id }, client);
    });
    res.json(await loadProfile(req.user.id));
  } catch (err) {
    identity.sendError(res, err, 'Could not finish onboarding');
  }
};

exports.uploadPhoto = async (req, res) => {
  try {
    const url = await images.saveImage('users', req.user.id, req.file.buffer);
    const previous = await db.transaction(async (client) => {
      const { rows } = await client.query(
        'UPDATE users u SET profile_pic = $1 FROM users old WHERE u.id = old.id AND u.id = $2 RETURNING old.profile_pic AS previous',
        [url, req.user.id]
      );
      await audit(req, {
        action: 'student.profile_update', targetType: 'user', targetId: req.user.id, after: { fields: ['profile_pic'] },
      }, client);
      return rows[0]?.previous;
    });
    await images.removeImageByUrl(previous);
    res.json(await loadProfile(req.user.id));
  } catch (err) {
    if (err.status === 400) return res.status(400).json({ error: err.message });
    identity.sendError(res, err, 'Could not upload photo');
  }
};

// Programme suggestions for the student's university.
exports.getPrograms = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT name FROM university_programs WHERE university_id = $1 ORDER BY name',
      [req.user.university_id]
    );
    res.json(rows.map((r) => r.name));
  } catch (err) {
    identity.sendError(res, err, 'Could not load programmes');
  }
};

exports.deleteStudentAccount = async (req, res) => {
  try {
    const rows = await db.transaction(async (client) => {
      const deleted = await client.query('DELETE FROM users WHERE id = $1 RETURNING profile_pic', [req.user.id]);
      await audit(req, { action: 'student.account_delete', targetType: 'user', targetId: req.user.id }, client);
      return deleted.rows;
    });
    await images.removeImageByUrl(rows[0]?.profile_pic);
    // End the session too, otherwise the browser keeps a cookie for a deleted user.
    req.logout(() => {
      req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.json({ message: 'Account deleted' });
      });
    });
  } catch (err) {
    identity.sendError(res, err, 'Could not delete account');
  }
};

//Global Search
exports.globalSearch = async (req, res) => {
  const { query, type = 'all' } = req.query;
  const userId = req.user.id;

  if (!query || query.trim() === '') {
    return res.status(400).json({ error: 'Query string is required' });
  }

  try {
    // Get current user's university
    const universityQuery = `SELECT university_id FROM users WHERE id = $1`;
    const uniRes = await db.query(universityQuery, [userId]);
    const universityId = uniRes.rows[0]?.university_id;

    const searchTerm = `%${query.trim().toLowerCase().replace(/[\\%_]/g, '\\$&')}%`;

    const results = {};

    // 1. Search clubs
    if (type === 'all' || type === 'clubs') {
      const clubsQuery = `
        SELECT id, name, logo_url, description
        FROM clubs
        WHERE setup_completed_at IS NOT NULL
          AND university_id = $2
          AND (LOWER(name) LIKE $1 OR LOWER(description) LIKE $1)
        LIMIT 10
      `;
      // Own university only (tenant guard); -1 matches nothing.
      const clubsRes = await db.query(clubsQuery, [searchTerm, universityId ?? -1]);
      results.clubs = clubsRes.rows;
    }

    // 2. Search students from same university
    if ((type === 'all' || type === 'students') && universityId) {
      const studentsQuery = `
        SELECT id, name, email
        FROM users
        WHERE university_id = $1 AND (LOWER(name) LIKE $2 OR LOWER(email) LIKE $2)
        LIMIT 10
      `;
      const studentsRes = await db.query(studentsQuery, [universityId, searchTerm]);
      results.students = studentsRes.rows;
    } else if (type === 'all' || type === 'students') {
      results.students = [];
    }

    // 3. Search events
    if (type === 'all' || type === 'events') {
      const eventsQuery = `
        SELECT e.id, e.title, e.description, e.event_date, e.location, c.name AS club_name
        FROM events e
        JOIN clubs c ON c.id = e.club_id
        WHERE e.status = 'Published'
          AND c.university_id = $2
          AND (LOWER(e.title) LIKE $1 OR LOWER(e.description) LIKE $1)
        ORDER BY e.event_date DESC
        LIMIT 10
      `;
      const eventsRes = await db.query(eventsQuery, [searchTerm, universityId ?? -1]);
      results.events = eventsRes.rows;
    }

    return res.status(200).json(results);
  } catch (err) {
    console.error('Search error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

