// server/controllers/certificatesController.js
const pool = require('../utils/db');
const { generatePdfFromHtml } = require('../utils/pdf');
const { sanitizeRichHtml } = require('../utils/htmlSanitize');
const storage = require('../services/storage');
const { withCertificateUrl, certificateUrl } = require('../services/storage/certificateUrls');
const { randomUUID } = require('crypto');
const { audit } = require('../services/audit');

exports.getCertificates = async (req, res) => {
  const { clubId } = req.params;
  const q = `
    SELECT c.id, c.event_id, e.title AS event_name, u.id AS user_id, u.name AS recipient, u.email AS user_email,
           c.generated_at, c.certificate_url
    FROM certificates c
    JOIN events e ON e.id = c.event_id
    JOIN users u ON u.id = c.user_id
    WHERE e.club_id = $1
    ORDER BY c.generated_at DESC`;
  try {
    const result = await pool.query(q, [clubId]);
    res.json(result.rows.map(withCertificateUrl));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch certificates' });
  }
};

const MAX_RECIPIENTS = 500;

// Names go into HTML that is rendered to PDF by a headless browser, so they
// are escaped: a student named "<img src=http://...>" used to be rendered as
// markup (and fetched) inside the certificate.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

exports.issueCertificates = async (req, res) => {
  const { clubId } = req.params;
  const { eventId, userIds, customHtml } = req.body;

  if (!/^\d{1,10}$/.test(String(eventId ?? '')) || !Array.isArray(userIds) || !userIds.length || !customHtml) {
    return res.status(400).json({ error: 'Invalid input.' });
  }
  if (userIds.length > MAX_RECIPIENTS) {
    return res.status(400).json({ error: `Issue at most ${MAX_RECIPIENTS} certificates at a time.` });
  }

  // Sanitize the user-supplied template ONCE, up front. All downstream steps
  // (placeholder substitution, PDF render, DB insert) use the safe copy.
  const safeTemplate = sanitizeRichHtml(customHtml);
  if (!safeTemplate) {
    return res.status(400).json({ error: 'Certificate template failed sanitization.' });
  }

  const uploaded = [];
  try {
    const eventRes = await pool.query(
      'SELECT title FROM events WHERE id = $1 AND club_id = $2',
      [eventId, clubId]
    );
    if (eventRes.rowCount === 0) return res.status(404).json({ error: 'Event not found.' });
    const eventTitle = eventRes.rows[0].title;

    // Recipients must be students of the club's own university (tenant guard).
    const ids = [...new Set(userIds.map(String))].filter((v) => /^[0-9a-f-]{36}$/i.test(v));
    const { rows: recipients } = await pool.query(
      `SELECT u.id, u.name FROM users u JOIN clubs c ON c.university_id = u.university_id
        WHERE c.id = $1 AND u.id = ANY($2::uuid[]) AND u.role = 'student'`,
      [clubId, ids]
    );
    if (!recipients.length) return res.status(400).json({ error: 'None of the selected students are in your university.' });

    // Render and upload first (slow), then save every row and the audit record
    // in one transaction. If saving fails, the uploaded PDFs are removed.
    for (const user of recipients) {
      const html = safeTemplate
        .replace(/{{name}}/g, escapeHtml(user.name))
        .replace(/{{event}}/g, escapeHtml(eventTitle));
      const pdfBuffer = await generatePdfFromHtml(html);
      const key = 'certificates/' + randomUUID() + '.pdf';
      await storage.uploadBuffer(key, pdfBuffer, 'application/pdf');
      uploaded.push({ userId: user.id, key });
    }

    await pool.transaction(async (client) => {
      for (const item of uploaded) {
        await client.query(
          `INSERT INTO certificates (user_id, event_id, certificate_url, custom_html, club_id)
           VALUES ($1, $2, $3, $4, $5)`,
          [item.userId, eventId, 'blob:' + item.key, safeTemplate, clubId]
        );
      }
      await audit(req, {
        action: 'certificate.issue', targetType: 'event', targetId: eventId, clubId, label: eventTitle,
        after: { count: uploaded.length, user_ids: uploaded.map((u) => u.userId) },
      }, client);
    });

    const generated = uploaded.map((item) => ({ userId: item.userId, url: certificateUrl('blob:' + item.key) }));
    res.status(201).json({ message: 'Certificates generated', generated, skipped: ids.length - recipients.length });
  } catch (err) {
    await Promise.all(uploaded.map((item) => storage.remove(item.key).catch(() => {})));
    console.error(err);
    res.status(500).json({ error: 'Certificate generation failed' });
  }
};

exports.getCertificateThroughId = async (req, res) => {
  const { certificateId, clubId } = req.params;

  try {
    const result = await pool.query(`
      SELECT 
        c.id, 
        c.certificate_url, 
        u.name AS recipient, 
        e.title AS event
      FROM certificates c
      JOIN users u ON u.id = c.user_id
      LEFT JOIN events e ON e.id = c.event_id
      WHERE c.id = $1 AND c.club_id = $2
    `, [certificateId, clubId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    res.json(withCertificateUrl(result.rows[0]));
  } catch (err) {
    console.error('Certificate error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};
