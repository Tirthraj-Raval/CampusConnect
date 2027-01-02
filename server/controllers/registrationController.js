// Form-based event registration (Phase 6).
//
//   form               student answers the club's questions -> confirmed at once
//   form_with_payment  student also uploads a payment screenshot -> held as
//                      pending_payment_verification (the seat is kept) until the
//                      club approves (confirmed) or rejects (seat freed, reason
//                      shown, student may submit again)
//
// Every registration also has an rsvps row, so capacity, exports, analytics and
// certificates keep working from one place. All writes are audited.
const pool = require('../utils/db');
const identity = require('../utils/identity');
const { audit } = require('../services/audit');
const { validateAnswers, answerText } = require('../utils/formSchema');
const privateFiles = require('../services/storage/privateFiles');
const { broadcastRsvpUpdate, sendUserNotification } = require('../utils/realtime');
const { sendCsv } = require('../utils/csv');

const REVIEW_STATUSES = ['pending_payment_verification', 'confirmed', 'rejected', 'cancelled', 'submitted'];

function httpError(status, message, extra = {}) {
  const err = new Error(message);
  err.status = status;
  Object.assign(err, extra);
  return err;
}

function sendFailure(res, err, fallback) {
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message, ...(err.field ? { field: err.field } : {}), ...(err.code ? { code: err.code } : {}) });
  }
  return identity.sendError(res, err, fallback);
}

function eventId(value) {
  return /^\d{1,10}$/.test(String(value)) ? Number(value) : null;
}

/** Saves a notification for the student and pushes it live if they are online. */
async function notifyStudent(client, { userId, clubId, eventId: evId, message }) {
  const { rows } = await client.query(
    `INSERT INTO scheduled_notifications (event_id, user_id, notify_at, sent, club_id, message)
     VALUES ($1, $2, now(), true, $3, $4) RETURNING id, notify_at`,
    [evId, userId, clubId, message]
  );
  return { id: rows[0].id, eventId: evId, clubId, notifyAt: rows[0].notify_at, message };
}

// ---- Student --------------------------------------------------------------------

/** GET /api/student/registrations/:eventId -> the student's own registration or null. */
exports.getMyRegistration = async (req, res) => {
  const id = eventId(req.params.eventId);
  if (!id) return res.status(404).json({ error: 'Event not found' });
  try {
    const { rows } = await pool.query(
      `SELECT r.id, r.status, r.answers, r.rejection_reason, r.submitted_at, r.reviewed_at,
              (r.payment_screenshot_key IS NOT NULL) AS has_payment_screenshot,
              ARRAY(SELECT jsonb_object_keys(r.files)) AS file_fields
         FROM form_responses r
         JOIN events e ON e.id = r.event_id AND e.registration_form_id = r.form_id
        WHERE r.event_id = $1 AND r.user_id = $2`,
      [id, req.user.id]
    );
    res.set('Cache-Control', 'no-store');
    res.json(rows[0] || null);
  } catch (err) {
    identity.sendError(res, err, 'Could not load your registration');
  }
};

/** POST /api/student/registrations/:eventId (multipart: answers JSON + files). */
exports.submitRegistration = async (req, res) => {
  const id = eventId(req.params.eventId);
  if (!id) return res.status(404).json({ error: 'Event not found' });
  const uploaded = [];
  try {
    let answers;
    try {
      answers = JSON.parse(req.body?.answers || '{}');
    } catch {
      throw httpError(400, 'Could not read your answers');
    }

    // Load the event and form (own university, published, form-based).
    const { rows: found } = await pool.query(
      `SELECT e.id, e.club_id, e.title, e.registration_type, e.registration_form_id, e.max_capacity, f.schema
         FROM events e
         JOIN clubs c ON c.id = e.club_id
         LEFT JOIN forms f ON f.id = e.registration_form_id
        WHERE e.id = $1 AND e.status = 'Published' AND c.university_id = $2`,
      [id, req.universityId]
    );
    const event = found[0];
    if (!event) throw httpError(404, 'Event not found');
    if (event.registration_type === 'closed') throw httpError(409, 'Registration for this event is closed', { code: 'REGISTRATION_CLOSED' });
    if (!['form', 'form_with_payment'].includes(event.registration_type) || !event.schema) {
      throw httpError(409, 'This event uses one-click RSVP', { code: 'ONE_CLICK' });
    }
    const paid = event.registration_type === 'form_with_payment';
    const schema = event.schema;

    const previous = (await pool.query(
      'SELECT * FROM form_responses WHERE form_id = $1 AND user_id = $2',
      [event.registration_form_id, req.user.id]
    )).rows[0];
    if (previous && ['confirmed', 'pending_payment_verification', 'submitted'].includes(previous.status)) {
      throw httpError(409, 'You are already registered for this event');
    }

    // Files: file_<fieldId> for file questions, payment_screenshot for the fee.
    const files = req.files || [];
    const fileFields = new Map(schema.fields.filter((f) => f.type === 'file').map((f) => [f.id, f]));
    const byField = new Map();
    let screenshot = null;
    for (const file of files) {
      if (file.fieldname === 'payment_screenshot') screenshot = file;
      else if (file.fieldname.startsWith('file_') && fileFields.has(file.fieldname.slice(5))) byField.set(file.fieldname.slice(5), file);
    }
    // A student submitting again may keep files from the rejected attempt.
    const kept = new Set(Object.keys(previous?.files || {}).filter((k) => fileFields.has(k) && !byField.has(k)));
    const student = (await pool.query('SELECT roll_number FROM users WHERE id = $1', [req.user.id])).rows[0] || {};
    const clean = validateAnswers(schema, answers, { fileIds: new Set(byField.keys()), keptFileIds: kept, student });
    if (paid && !screenshot) throw httpError(400, 'Attach the screenshot of your payment', { field: 'payment_screenshot' });

    // Check every file's bytes before uploading any of them.
    const checked = [...byField].map(([fieldId, file]) => [fieldId, file, privateFiles.checkFile(file.buffer)]);
    const screenshotExt = screenshot ? privateFiles.checkFile(screenshot.buffer, { imagesOnly: true }) : null;
    const fileKeys = Object.fromEntries([...kept].map((k) => [k, previous.files[k]]));
    for (const [fieldId, file, ext] of checked) {
      fileKeys[fieldId] = await privateFiles.saveFile(file.buffer, ext);
      uploaded.push(fileKeys[fieldId]);
    }
    let screenshotKey = null;
    if (screenshot) {
      screenshotKey = await privateFiles.saveFile(screenshot.buffer, screenshotExt);
      uploaded.push(screenshotKey);
    }

    const status = paid ? 'pending_payment_verification' : 'confirmed';
    const result = await pool.transaction(async (client) => {
      // Lock the event so concurrent registrations serialise on capacity.
      const locked = (await client.query(
        `SELECT id, max_capacity, registration_type, registration_form_id FROM events WHERE id = $1 FOR UPDATE`, [id]
      )).rows[0];
      if (!locked || locked.registration_type !== event.registration_type || String(locked.registration_form_id) !== String(event.registration_form_id)) {
        throw httpError(409, 'The registration form just changed. Reload and try again.');
      }
      const already = await client.query('SELECT 1 FROM rsvps WHERE event_id = $1 AND user_id = $2', [id, req.user.id]);
      if (already.rowCount) throw httpError(409, 'You are already registered for this event');
      const count = Number((await client.query('SELECT count(*) FROM rsvps WHERE event_id = $1', [id])).rows[0].count);
      if (count >= locked.max_capacity) throw httpError(400, 'Event is full');

      const response = (await client.query(
        `INSERT INTO form_responses (form_id, club_id, event_id, user_id, answers, files, payment_screenshot_key, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (form_id, user_id) DO UPDATE
           SET answers = EXCLUDED.answers, files = EXCLUDED.files,
               payment_screenshot_key = EXCLUDED.payment_screenshot_key, status = EXCLUDED.status,
               rejection_reason = NULL, reviewed_at = NULL, submitted_at = now(), updated_at = now()
           WHERE form_responses.status IN ('rejected', 'cancelled')
         RETURNING id`,
        [event.registration_form_id, event.club_id, id, req.user.id, clean, fileKeys, screenshotKey, status]
      )).rows[0];
      if (!response) throw httpError(409, 'You are already registered for this event');

      await client.query(
        `INSERT INTO rsvps (event_id, user_id, club_id, rsvp_time, status, form_response_id)
         VALUES ($1, $2, $3, now(), $4, $5)`,
        [id, req.user.id, event.club_id, paid ? 'pending_payment_verification' : 'confirmed', response.id]
      );
      await audit(req, {
        action: previous ? 'registration.resubmit' : 'registration.submit',
        targetType: 'form_response', targetId: response.id, clubId: event.club_id,
        after: { event_id: id, status },
      }, client);
      return { responseId: response.id, currentCount: count + 1, maxCapacity: locked.max_capacity };
    });

    // Files from the replaced attempt that are no longer referenced.
    if (previous) {
      const stillUsed = new Set(Object.values(fileKeys));
      await privateFiles.removeFiles([previous.payment_screenshot_key, ...Object.values(previous.files || {})].filter((k) => k && !stillUsed.has(k)));
    }
    broadcastRsvpUpdate(req, { eventId: id, clubId: event.club_id, currentCount: result.currentCount, maxCapacity: result.maxCapacity });
    res.status(201).json({ status, currentCount: result.currentCount });
  } catch (err) {
    await privateFiles.removeFiles(uploaded);
    sendFailure(res, err, 'Could not submit your registration');
  }
};

// ---- Club -----------------------------------------------------------------------

const LIST_SQL = `
  SELECT r.id, r.event_id, r.status, r.answers, r.rejection_reason, r.submitted_at, r.reviewed_at,
         (r.payment_screenshot_key IS NOT NULL) AS has_payment_screenshot,
         ARRAY(SELECT jsonb_object_keys(r.files)) AS file_fields,
         u.name AS student_name, u.email AS student_email, u.roll_number,
         e.title AS event_title, e.event_date, e.fee_amount, e.registration_type,
         f.schema
    FROM form_responses r
    JOIN users u ON u.id = r.user_id
    JOIN events e ON e.id = r.event_id
    JOIN forms f ON f.id = r.form_id
   WHERE r.club_id = $1`;

/** GET /api/clubs/:clubId/registrations?status=&eventId=  (the Verification Queue). */
exports.listRegistrations = async (req, res) => {
  const { clubId } = req.params;
  const status = REVIEW_STATUSES.includes(req.query.status) ? req.query.status : 'pending_payment_verification';
  const evId = req.query.eventId ? eventId(req.query.eventId) : null;
  try {
    const { rows } = await pool.query(
      `${LIST_SQL} AND r.status = $2 AND ($3::int IS NULL OR r.event_id = $3)
       ORDER BY r.submitted_at ${status === 'pending_payment_verification' ? 'ASC' : 'DESC'}
       LIMIT 200`,
      [clubId, status, evId]
    );
    const counts = await pool.query(
      `SELECT status, count(*)::int AS n FROM form_responses WHERE club_id = $1 AND ($2::int IS NULL OR event_id = $2) GROUP BY status`,
      [clubId, evId]
    );
    res.set('Cache-Control', 'no-store');
    res.json({
      items: rows.map(({ schema, ...row }) => ({ ...row, fields: schema?.fields || [] })),
      counts: Object.fromEntries(counts.rows.map((c) => [c.status, c.n])),
    });
  } catch (err) {
    identity.sendError(res, err, 'Could not load registrations');
  }
};

async function review(req, res, decision) {
  const { clubId } = req.params;
  const id = /^\d{1,18}$/.test(String(req.params.responseId)) ? req.params.responseId : null;
  if (!id) return res.status(404).json({ error: 'Registration not found' });
  const reason = decision === 'reject' ? String(req.body?.reason || '').trim().slice(0, 500) : null;
  if (decision === 'reject' && reason.length < 3) {
    return res.status(400).json({ error: 'Tell the student why (for example: amount does not match)', field: 'reason' });
  }
  try {
    const outcome = await pool.transaction(async (client) => {
      const row = (await client.query(
        `SELECT r.*, e.title, e.max_capacity FROM form_responses r JOIN events e ON e.id = r.event_id
          WHERE r.id = $1 AND r.club_id = $2 FOR UPDATE OF r`,
        [id, clubId]
      )).rows[0];
      if (!row) throw httpError(404, 'Registration not found');
      if (row.status !== 'pending_payment_verification') throw httpError(409, 'This registration was already reviewed');

      let message;
      if (decision === 'approve') {
        await client.query(`UPDATE form_responses SET status = 'confirmed', reviewed_at = now(), updated_at = now() WHERE id = $1`, [id]);
        await client.query(`UPDATE rsvps SET status = 'confirmed' WHERE form_response_id = $1`, [id]);
        message = `Your payment for "${row.title}" was verified. You're registered!`;
      } else {
        await client.query(
          `UPDATE form_responses SET status = 'rejected', rejection_reason = $2, reviewed_at = now(), updated_at = now() WHERE id = $1`,
          [id, reason]
        );
        // Frees the seat. The student can submit again with a new screenshot.
        await client.query('DELETE FROM rsvps WHERE form_response_id = $1', [id]);
        message = `Your registration for "${row.title}" was not accepted: ${reason}. You can submit it again from the event page.`;
      }
      await audit(req, {
        action: decision === 'approve' ? 'registration.approve' : 'registration.reject',
        targetType: 'form_response', targetId: id, clubId, label: row.title,
        before: { status: row.status }, after: { status: decision === 'approve' ? 'confirmed' : 'rejected', ...(reason ? { reason } : {}) },
      }, client);
      const notification = await notifyStudent(client, { userId: row.user_id, clubId, eventId: row.event_id, message });
      const count = Number((await client.query('SELECT count(*) FROM rsvps WHERE event_id = $1', [row.event_id])).rows[0].count);
      return { notification, userId: row.user_id, eventId: row.event_id, count, maxCapacity: row.max_capacity };
    });
    sendUserNotification(req, outcome.userId, outcome.notification);
    if (decision === 'reject') {
      broadcastRsvpUpdate(req, { eventId: outcome.eventId, clubId, currentCount: outcome.count, maxCapacity: outcome.maxCapacity });
    }
    res.json({ status: decision === 'approve' ? 'confirmed' : 'rejected' });
  } catch (err) {
    sendFailure(res, err, 'Could not save the review');
  }
}

exports.approveRegistration = (req, res) => review(req, res, 'approve');
exports.rejectRegistration = (req, res) => review(req, res, 'reject');

/** GET /api/clubs/:clubId/events/:eventId/responses/export -> CSV of every answer. */
exports.exportResponses = async (req, res) => {
  const { clubId } = req.params;
  const id = eventId(req.params.eventId);
  if (!id) return res.status(404).json({ error: 'Event not found for this club' });
  try {
    const event = (await pool.query(
      `SELECT e.title, f.schema FROM events e LEFT JOIN forms f ON f.id = e.registration_form_id
        WHERE e.id = $1 AND e.club_id = $2`,
      [id, clubId]
    )).rows[0];
    if (!event) return res.status(404).json({ error: 'Event not found for this club' });
    const fields = event.schema?.fields || [];
    const { rows } = await pool.query(`${LIST_SQL} AND r.event_id = $2 ORDER BY r.submitted_at`, [clubId, id]);
    const columns = [
      { key: 'student_name', title: 'Name' },
      { key: 'student_email', title: 'Email' },
      { key: 'roll_number', title: 'Roll number' },
      { key: 'status', title: 'Status' },
      { key: 'submitted_at', title: 'Submitted' },
      ...fields.map((f) => ({ key: 'q_' + f.id, title: f.label })),
      { key: 'rejection_reason', title: 'Rejection reason' },
    ];
    const data = rows.map((r) => {
      const row = { ...r };
      for (const f of fields) row['q_' + f.id] = f.type === 'file' ? (r.file_fields.includes(f.id) ? 'Attached' : '') : answerText(f, r.answers[f.id]);
      return row;
    });
    await audit(req, {
      action: 'registration.export', targetType: 'event', targetId: id, clubId, label: event.title, after: { rows: data.length },
    });
    sendCsv(res, `responses-event-${id}.csv`, columns, data);
  } catch (err) {
    identity.sendError(res, err, 'Could not export responses');
  }
};

// ---- Files ----------------------------------------------------------------------

/**
 * GET /api/forms/responses/:responseId/files/:field  (field = a file question id or 'payment')
 * Only the student who sent it and the club it was sent to can open it.
 */
exports.downloadFile = async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  const id = /^\d{1,18}$/.test(String(req.params.responseId)) ? req.params.responseId : null;
  const field = String(req.params.field || '');
  if (!id || !/^[a-z][a-z0-9_]{0,39}$/.test(field)) return res.sendStatus(404);
  try {
    const column = req.user.type === 'club' ? 'club_id' : 'user_id';
    const row = (await pool.query(
      `SELECT payment_screenshot_key, files FROM form_responses WHERE id = $1 AND ${column} = $2`,
      [id, req.user.id]
    )).rows[0];
    const key = row && (field === 'payment' ? row.payment_screenshot_key : row.files?.[field]);
    if (!key || !privateFiles.KEY_PATTERN.test(key)) return res.sendStatus(404);
    const blob = await require('../services/storage').download(key);
    res.set('Content-Type', privateFiles.contentTypeFor(key));
    res.set('Content-Disposition', `inline; filename="${field}.${key.split('.').pop()}"`);
    res.set('Cache-Control', 'private, no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    await require('stream/promises').pipeline(blob.readableStreamBody, res);
  } catch (err) {
    if (res.headersSent) return res.destroy();
    res.sendStatus(err.statusCode === 404 ? 404 : 503);
  }
};
