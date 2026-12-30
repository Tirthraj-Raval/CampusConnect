const pool = require("../utils/db");
const { sendUserNotification } = require("../utils/realtime");
const { audit } = require("../services/audit");


// Schedules a reminder for one follower of this club about one of its events.
// The event and the student used to be taken from the body unchecked, so a
// club could schedule messages to any student about any club's event.
exports.scheduleNotification = async (req, res) => {
  const { clubId } = req.params;
  const { eventId, userId, notifyAt } = req.body || {};
  const when = new Date(notifyAt);
  if (!/^\d{1,10}$/.test(String(eventId ?? '')) || !/^[0-9a-f-]{36}$/i.test(String(userId ?? '')) || Number.isNaN(when.getTime())) {
    return res.status(400).json({ error: 'eventId, userId and a valid notifyAt are required' });
  }
  try {
    const created = await pool.transaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO scheduled_notifications (club_id, event_id, user_id, notify_at, sent)
         SELECT $1, e.id, s.user_id, $4, false
           FROM events e
           JOIN club_subscriptions s ON s.club_id = e.club_id AND s.user_id = $3
          WHERE e.id = $2 AND e.club_id = $1
         RETURNING id`,
        [clubId, eventId, userId, when]
      );
      if (!rows[0]) return null;
      await audit(req, {
        action: 'notification.schedule', targetType: 'event', targetId: eventId, clubId, label: (await client.query('SELECT title FROM events WHERE id = $1', [eventId])).rows[0]?.title,
        after: { user_id: userId, notify_at: when.toISOString() },
      }, client);
      return rows[0];
    });
    if (!created) return res.status(404).json({ error: 'Event or follower not found for this club' });
    res.status(201).json({ message: "Notification scheduled" });
  } catch (err) {
    console.error('Schedule notification error:', err);
    res.status(500).json({ error: 'Could not schedule notification' });
  }
};

exports.getScheduledNotifications = async (req, res) => {
  const { clubId } = req.params;
  try {
    const result = await pool.query(
      "SELECT * FROM scheduled_notifications WHERE club_id = $1",
      [clubId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Scheduled notifications error:', err);
    res.status(500).json({ error: 'Could not load notifications' });
  }
};

// Emits to all connected subscribers via socket
exports.sendNotificationNow = async (req, res) => {
  const { clubId } = req.params;
  const { message } = req.body || {};
  const eventId = req.body?.eventId ?? req.params.eventId;

  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'A message is required' });
  }

  // eventId is optional (a club may broadcast without tying it to an event),
  // but when present it must be a valid integer or the FK insert will fail.
  let normalisedEventId = null;
  if (eventId !== undefined && eventId !== null && eventId !== '') {
    normalisedEventId = Number(eventId);
    if (!Number.isInteger(normalisedEventId)) {
      return res.status(400).json({ error: 'eventId must be an integer when provided' });
    }
  }
  const text = String(message).trim();
  if (text.length > 1000) return res.status(400).json({ error: 'Keep the message under 1000 characters' });

  try {
    // The event, when given, must be this club's own.
    if (normalisedEventId !== null) {
      const own = await pool.query('SELECT 1 FROM events WHERE id = $1 AND club_id = $2', [normalisedEventId, clubId]);
      if (!own.rowCount) return res.status(404).json({ error: 'Event not found for this club' });
    }

    const { rows: subscribers } = await pool.query(
      `SELECT cs.user_id, u.name
         FROM club_subscriptions cs
         JOIN users u ON u.id = cs.user_id
        WHERE cs.club_id = $1
          AND u.is_active = true`,
      [clubId]
    );

    if (subscribers.length === 0) {
      return res.status(200).json({ message: 'No subscribers to notify', sent: 0 });
    }

    const notifyAt = new Date();
    const userIds = subscribers.map((s) => s.user_id);

    // Single bulk INSERT rather than one round trip per subscriber. The old
    // loop issued N sequential queries, so a club with 500 followers held the
    // request open for 500 round trips and partially completed on any failure.
    // UNNEST expands the id array into rows server-side.
    const inserted = await pool.transaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO scheduled_notifications (event_id, user_id, notify_at, sent, club_id, message)
         SELECT $1, unnest($2::uuid[]), $3, true, $4, $5
         RETURNING id, user_id`,
        [normalisedEventId, userIds, notifyAt, clubId, text]
      );
      await audit(req, {
        action: 'notification.broadcast', targetType: normalisedEventId === null ? 'club' : 'event',
        targetId: normalisedEventId ?? clubId, clubId,
        after: { message: text, recipients: rows.length },
      }, client);
      return rows;
    });

    // Fan out over the persisted rows so each client receives the row id it
    // needs in order to mark the notification read.
    for (const row of inserted) {
      sendUserNotification(req, row.user_id, {
        id: row.id,
        eventId: normalisedEventId,
        clubId,
        notifyAt,
        message: text,
      });
    }

    console.log(
      `Sent notification for event ${normalisedEventId} in club ${clubId} to ${inserted.length} subscribers`
    );
    return res
      .status(200)
      .json({ message: 'Notifications sent successfully', sent: inserted.length });
  } catch (err) {
    console.error("Error sending notification:", err);
    return res.status(500).json({ error: 'Could not send notification' });
  }
};
