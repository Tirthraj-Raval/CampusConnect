// Committee members shown on a club's page (club_members). Decorative only:
// a member has no permissions, the club account does all the writing.
// Every change is audited in the same transaction as the write.
const pool = require('../utils/db');
const images = require('../services/storage/images');
const { audit, diff } = require('../services/audit');
const identity = require('../utils/identity');
const { notFound } = require('../middlewares/tenant');

const MAX_MEMBERS = 60;
const MEMBER_FIELDS = ['name', 'role_label'];

// Columns the dashboard needs. `photo` is what pages show: the uploaded card
// photo, else the linked student's own profile photo.
const SELECT_MEMBERS = `
  SELECT m.id, m.user_id, m.name, m.role_label, m.photo_url,
         COALESCE(m.photo_url, u.profile_pic) AS photo,
         m.display_order, m.created_at, m.updated_at,
         u.name AS student_name, u.roll_number
    FROM club_members m
    LEFT JOIN users u ON u.id = m.user_id
   WHERE m.club_id = $1`;
const ORDER_MEMBERS = ' ORDER BY m.display_order, m.id';

function memberId(value) {
  return /^\d{1,18}$/.test(String(value)) ? String(value) : null;
}

function memberName(value) {
  const v = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (v.length < 1 || v.length > 80) throw new identity.ValidationError('name', 'Name must be 1-80 characters');
  return v;
}

function roleLabel(value) {
  const v = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (v.length < 1 || v.length > 40) {
    throw new identity.ValidationError('role_label', 'Give a role like Secretary or Tech Lead (up to 40 characters)');
  }
  return v;
}

async function loadMember(client, clubId, id, lock = false) {
  const { rows } = await client.query(
    `SELECT * FROM club_members WHERE id = $1 AND club_id = $2${lock ? ' FOR UPDATE' : ''}`,
    [id, clubId]
  );
  if (!rows[0]) throw notFound('Member not found');
  return rows[0];
}

async function listMembers(clubId, client = pool) {
  const { rows } = await client.query(SELECT_MEMBERS + ORDER_MEMBERS, [clubId]);
  return rows;
}

exports.listMembers = listMembers;

exports.getMembers = async (req, res) => {
  try {
    res.json(await listMembers(req.params.clubId));
  } catch (err) {
    identity.sendError(res, err, 'Could not load committee');
  }
};

exports.addMember = async (req, res) => {
  const { clubId } = req.params;
  const body = req.body || {};
  try {
    const role = roleLabel(body.role_label);
    const created = await pool.transaction(async (client) => {
      // Serialise adds per club so the order and the limit stay right.
      await client.query('SELECT id FROM clubs WHERE id = $1 FOR UPDATE', [clubId]);
      const count = await client.query('SELECT count(*)::int AS n, COALESCE(max(display_order) + 1, 0) AS next FROM club_members WHERE club_id = $1', [clubId]);
      if (count.rows[0].n >= MAX_MEMBERS) {
        throw new identity.ValidationError('_form', `A committee can list up to ${MAX_MEMBERS} people`);
      }

      let userId = null;
      let name = body.name;
      if (body.user_id) {
        // Only students of the club's own university can be linked.
        const student = await client.query(
          `SELECT u.id, u.name FROM users u JOIN clubs c ON c.university_id = u.university_id
            WHERE c.id = $1 AND u.id = $2 AND u.role = 'student'`,
          [clubId, String(body.user_id)]
        );
        if (!student.rows[0]) throw notFound('Student not found in your university');
        userId = student.rows[0].id;
        if (identity.blank(name)) name = student.rows[0].name;
      }

      const { rows } = await client.query(
        `INSERT INTO club_members (club_id, user_id, name, role_label, display_order)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING
         RETURNING *`,
        [clubId, userId, memberName(name), role, count.rows[0].next]
      );
      if (!rows[0]) {
        const err = new Error('Already on the committee');
        err.status = 409;
        throw err;
      }
      await audit(req, {
        action: 'member.add', targetType: 'club_member', targetId: rows[0].id, clubId,
        after: { name: rows[0].name, role_label: rows[0].role_label, user_id: userId },
      }, client);
      return rows[0];
    });
    const members = await listMembers(clubId);
    res.status(201).json({ member: members.find((m) => String(m.id) === String(created.id)), members });
  } catch (err) {
    if (err.status === 409) return res.status(409).json({ error: err.message });
    identity.sendError(res, err, 'Could not add member');
  }
};

exports.updateMember = async (req, res) => {
  const { clubId } = req.params;
  const id = memberId(req.params.memberId);
  const body = req.body || {};
  if (!id) return res.status(404).json({ error: 'Member not found' });
  try {
    const next = {};
    if (identity.has(body, 'name')) next.name = memberName(body.name);
    if (identity.has(body, 'role_label')) next.role_label = roleLabel(body.role_label);
    await pool.transaction(async (client) => {
      const before = await loadMember(client, clubId, id, true);
      const change = diff(before, { ...before, ...next }, MEMBER_FIELDS);
      if (!change) return;
      await client.query(
        `UPDATE club_members SET name = $1, role_label = $2, updated_at = now() WHERE id = $3`,
        [next.name ?? before.name, next.role_label ?? before.role_label, id]
      );
      await audit(req, {
        action: 'member.update', targetType: 'club_member', targetId: id, clubId, label: before.name, ...change,
      }, client);
    });
    res.json(await listMembers(clubId));
  } catch (err) {
    identity.sendError(res, err, 'Could not update member');
  }
};

exports.reorderMembers = async (req, res) => {
  const { clubId } = req.params;
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(memberId) : null;
  if (!ids || ids.some((v) => !v) || new Set(ids).size !== ids.length) {
    return res.status(400).json({ error: 'Send every member id once, in the new order' });
  }
  try {
    await pool.transaction(async (client) => {
      const { rows } = await client.query(
        'SELECT id::text FROM club_members WHERE club_id = $1 ORDER BY display_order, id FOR UPDATE',
        [clubId]
      );
      const current = rows.map((r) => r.id);
      // Must be exactly this club's members: no ids from other clubs, none missing.
      if (current.length !== ids.length || !ids.every((v) => current.includes(v))) {
        throw new identity.ValidationError('ids', 'The committee changed, reload and try again');
      }
      if (current.every((v, i) => v === ids[i])) return;
      await client.query(
        `UPDATE club_members m SET display_order = o.position - 1, updated_at = now()
           FROM unnest($1::bigint[]) WITH ORDINALITY AS o(id, position)
          WHERE m.id = o.id AND m.club_id = $2`,
        [ids, clubId]
      );
      await audit(req, {
        action: 'member.reorder', targetType: 'club', targetId: clubId, clubId,
        before: { order: current }, after: { order: ids },
      }, client);
    });
    res.json(await listMembers(clubId));
  } catch (err) {
    identity.sendError(res, err, 'Could not change the order');
  }
};

exports.uploadPhoto = async (req, res) => {
  const { clubId } = req.params;
  const id = memberId(req.params.memberId);
  if (!id) return res.status(404).json({ error: 'Member not found' });
  let url;
  try {
    await loadMember(pool, clubId, id);
    url = await images.saveImage('clubs', clubId, req.file.buffer);
    const previous = await pool.transaction(async (client) => {
      const before = await loadMember(client, clubId, id, true);
      await client.query('UPDATE club_members SET photo_url = $1, updated_at = now() WHERE id = $2', [url, id]);
      await audit(req, {
        action: 'member.photo_update', targetType: 'club_member', targetId: id, clubId, label: before.name,
        before: { photo_url: before.photo_url }, after: { photo_url: url },
      }, client);
      return before.photo_url;
    });
    await images.removeImageByUrl(previous);
    res.json(await listMembers(clubId));
  } catch (err) {
    // The upload happened but the row did not change: do not leave the file behind.
    if (url) await images.removeImageByUrl(url);
    if (err.status === 400) return res.status(400).json({ error: err.message });
    identity.sendError(res, err, 'Could not upload photo');
  }
};

exports.removePhoto = async (req, res) => {
  const { clubId } = req.params;
  const id = memberId(req.params.memberId);
  if (!id) return res.status(404).json({ error: 'Member not found' });
  try {
    const previous = await pool.transaction(async (client) => {
      const before = await loadMember(client, clubId, id, true);
      if (!before.photo_url) return null;
      await client.query('UPDATE club_members SET photo_url = NULL, updated_at = now() WHERE id = $1', [id]);
      await audit(req, {
        action: 'member.photo_remove', targetType: 'club_member', targetId: id, clubId, label: before.name,
        before: { photo_url: before.photo_url }, after: { photo_url: null },
      }, client);
      return before.photo_url;
    });
    await images.removeImageByUrl(previous);
    res.json(await listMembers(clubId));
  } catch (err) {
    identity.sendError(res, err, 'Could not remove photo');
  }
};

exports.removeMember = async (req, res) => {
  const { clubId } = req.params;
  const id = memberId(req.params.memberId);
  if (!id) return res.status(404).json({ error: 'Member not found' });
  try {
    const removed = await pool.transaction(async (client) => {
      const before = await loadMember(client, clubId, id, true);
      await client.query('DELETE FROM club_members WHERE id = $1', [id]);
      await audit(req, {
        action: 'member.remove', targetType: 'club_member', targetId: id, clubId,
        before: { name: before.name, role_label: before.role_label, user_id: before.user_id, photo_url: before.photo_url },
      }, client);
      return before;
    });
    await images.removeImageByUrl(removed.photo_url);
    res.json(await listMembers(clubId));
  } catch (err) {
    identity.sendError(res, err, 'Could not remove member');
  }
};

// Student lookup for linking a committee card to an account. Own university only.
exports.searchStudents = async (req, res) => {
  const query = String(req.body?.query ?? req.query?.q ?? '').trim();
  if (query.length < 2) return res.json([]);
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.name, u.email, u.profile_pic, u.roll_number
         FROM users u JOIN clubs c ON c.university_id = u.university_id
        WHERE c.id = $1 AND u.role = 'student'
          AND (u.name ILIKE $2 OR u.email ILIKE $2 OR u.roll_number ILIKE $2)
        ORDER BY u.name
        LIMIT 10`,
      [req.params.clubId, `%${query.replace(/[\\%_]/g, '\\$&')}%`]
    );
    res.json(rows);
  } catch (err) {
    identity.sendError(res, err, 'Could not search students');
  }
};
