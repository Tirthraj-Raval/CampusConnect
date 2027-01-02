const pool = require('../utils/db');
const { sendCsv } = require('../utils/csv');
const { audit } = require('../services/audit');

exports.getActiveEventRSVPs = async (req, res) => {
  const { clubId } = req.params;

  try {
    const result = await pool.query(`
      SELECT 
        e.id AS event_id,
        e.title,
        e.event_date,
        e.max_capacity,
        r.id AS rsvp_id,
        r.rsvp_time,
        u.name AS user_name,
        u.email AS user_email
      FROM events e
      LEFT JOIN rsvps r ON e.id = r.event_id
      LEFT JOIN users u ON r.user_id = u.id
      WHERE e.club_id = $1 AND e.status = 'Published'
      ORDER BY e.event_date DESC, r.rsvp_time ASC
    `, [clubId]);

    res.json(result.rows);
  } catch (err) {
    console.error('Active RSVP fetch error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};



// Attendee list for one of this club's events. The event must belong to the
// club in the path (before, any club could download any event's attendees by
// id). Exports of student contact details are recorded in the audit log.
exports.downloadRSVPsByEvent = async (req, res) => {
  const { clubId } = req.params;
  const eventId = String(req.query.eventId ?? req.params.eventId ?? '');

  if (!/^\d{1,10}$/.test(eventId)) {
    return res.status(400).json({ error: 'Invalid or missing eventId' });
  }

  try {
    const event = await pool.query('SELECT title FROM events WHERE id = $1 AND club_id = $2', [eventId, clubId]);
    if (!event.rows[0]) return res.status(404).json({ error: 'Event not found for this club' });

    const result = await pool.query(`
      SELECT s.name, s.email, r.rsvp_time,
             CASE r.status WHEN 'confirmed' THEN 'Confirmed' ELSE 'Payment pending' END AS status
      FROM rsvps r
      JOIN users s ON s.id = r.user_id
      WHERE r.event_id = $1
      ORDER BY r.rsvp_time
    `, [eventId]);

    await audit(req, {
      action: 'rsvp.export', targetType: 'event', targetId: eventId, clubId, label: event.rows[0].title,
      after: { rows: result.rows.length },
    });
    sendCsv(res, `rsvps-event-${eventId}.csv`, [
      { key: 'name', title: 'Name' },
      { key: 'email', title: 'Email' },
      { key: 'rsvp_time', title: 'RSVP Time' },
      { key: 'status', title: 'Status' },
    ], result.rows);
  } catch (err) {
    console.error('Download error:', err);
    res.status(500).json({ error: 'Could not export RSVPs' });
  }
};

exports.downloadAllRSVPs = async (req, res) => {
  const { clubId } = req.params;

  try {
    const result = await pool.query(`
      SELECT e.title AS event_name, s.name, s.email, r.rsvp_time,
             CASE r.status WHEN 'confirmed' THEN 'Confirmed' ELSE 'Payment pending' END AS status
      FROM rsvps r
      JOIN users s ON s.id = r.user_id
      JOIN events e ON e.id = r.event_id
      WHERE e.club_id = $1
      ORDER BY e.event_date DESC, r.rsvp_time
    `, [clubId]);

    await audit(req, {
      action: 'rsvp.export', targetType: 'club', targetId: clubId, clubId,
      after: { rows: result.rows.length },
    });
    // The RSVP Time column read a field the query never returned, so it was
    // always empty.
    sendCsv(res, 'rsvps-all-events.csv', [
      { key: 'event_name', title: 'Event' },
      { key: 'name', title: 'Name' },
      { key: 'email', title: 'Email' },
      { key: 'rsvp_time', title: 'RSVP Time' },
      { key: 'status', title: 'Status' },
    ], result.rows);
  } catch (err) {
    console.error('All RSVPs download error:', err);
    res.status(500).json({ error: 'Could not export RSVPs' });
  }
};
