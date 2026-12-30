const db = require('../../utils/db');
const {
  broadcastNewSubscription,
  broadcastSubscriptionRemoved,
} = require('../../utils/realtime');
const { audit } = require('../../services/audit');
const { sendError } = require('../../utils/identity');

const CLUB_LIST_COLUMNS = `clubs.id, clubs.name, clubs.description, clubs.logo_url, clubs.about_html,
  clubs.university_id, clubs.created_at, clubs.social_links`;

exports.subscribeClub = async (req, res) => {
  const studentId = req.user.id;
  // The route is declared as POST /subscriptions/:club_id, but this handler
  // previously read the id from the body only. It worked purely because the
  // client happens to send it in both places — any caller that followed the
  // route signature alone got a silent failure. Accept either, preferring the
  // path parameter since that is what the route advertises.
  const club_id = req.params.club_id || req.body?.club_id;

  if (!club_id || !/^[0-9a-f-]{36}$/i.test(String(club_id))) {
    return res.status(400).json({ message: 'club_id is required' });
  }

  try {
    // Only published clubs of the student's own university can be followed.
    // club_subscriptions carries UNIQUE(user_id, club_id), so a double-click
    // is a no-op rather than an error.
    const result = await db.transaction(async (client) => {
      const club = await client.query(
        'SELECT id FROM clubs WHERE id = $1 AND university_id = $2 AND setup_completed_at IS NOT NULL',
        [club_id, req.universityId]
      );
      if (!club.rows[0]) return null;
      const inserted = await client.query(
        `INSERT INTO club_subscriptions (user_id, club_id)
         VALUES ($1, $2)
         ON CONFLICT (user_id, club_id) DO NOTHING`,
        [studentId, club_id]
      );
      if (inserted.rowCount) {
        await audit(req, { action: 'subscription.create', targetType: 'club', targetId: club_id, clubId: club_id }, client);
      }
      return inserted;
    });
    if (!result) return res.status(404).json({ message: 'Club not found' });

    // Only announce genuinely new subscriptions, so a repeated click does not
    // spam the club dashboard with duplicate toasts.
    if (result.rowCount > 0) {
      broadcastNewSubscription(req, {
        clubId: club_id,
        userId: studentId,
        userName: req.user.name,
      });
    }

    res.json({ message: 'Subscribed' });
  } catch (error) {
    sendError(res, error, 'Could not follow this club');
  }
};

exports.unsubscribeClub = async (req, res) => {
  const userId = req.user.id;
  const clubId = req.params.clubId;

  try {
    if (!/^[0-9a-f-]{36}$/i.test(String(clubId))) return res.status(404).json({ message: 'Club not found' });
    const result = await db.transaction(async (client) => {
      const deleted = await client.query(
        'DELETE FROM club_subscriptions WHERE user_id = $1 AND club_id = $2',
        [userId, clubId]
      );
      if (deleted.rowCount) {
        await audit(req, { action: 'subscription.delete', targetType: 'club', targetId: clubId, clubId }, client);
      }
      return deleted;
    });

    if (result.rowCount > 0) {
      broadcastSubscriptionRemoved(req, { clubId, userId });
    }

    res.json({ message: 'Unsubscribed' });
  } catch (error) {
    console.error('Error unsubscribing from club:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

exports.getSubscriptions = async (req, res) => {
  const userId = req.user.id;
  try {
    // Explicit columns: clubs.* sent each club's login email and Google id.
    const result = await db.query(`
      SELECT ${CLUB_LIST_COLUMNS} FROM clubs
      JOIN club_subscriptions ON clubs.id = club_subscriptions.club_id
      WHERE club_subscriptions.user_id = $1
    `, [userId]);
    res.json(result.rows);
  } catch (error) {
    sendError(res, error, 'Could not load your clubs');
  }
};

// controller: controllers/clubController.js

exports.getSubscribedClubEvents = async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await db.query(
      `SELECT e.*, c.name AS club_name
       FROM events e
       JOIN clubs c ON e.club_id = c.id
       WHERE e.status = 'Published'
         AND e.club_id IN (
           SELECT club_id
           FROM club_subscriptions
           WHERE user_id = $1
         )
       ORDER BY e.event_date DESC`,
      [userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching subscribed club events:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
