const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const verifyClubAccess = require('../middlewares/verifyClubAccess');

const PAGE_SIZE = 30;

// The club's own history from audit_log: what the club account changed, when,
// and from which IP / browser. Students' actions (RSVPs etc) are left out, so a
// club never sees a student's IP address.
// Paged newest first: ?before=<id of the last row you have>.
router.get('/:clubId/activity', verifyClubAccess, async (req, res) => {
  const before = /^\d{1,18}$/.test(String(req.query.before || '')) ? req.query.before : null;
  try {
    const { rows } = await pool.query(
      `SELECT id, created_at, actor_label, action, target_type, target_id, before, after, ip, user_agent
         FROM audit_log
        WHERE club_id = $1 AND actor_type = 'club_account'
          AND ($2::bigint IS NULL OR id < $2::bigint)
        ORDER BY id DESC
        LIMIT $3`,
      [req.params.clubId, before, PAGE_SIZE + 1]
    );
    res.set('Cache-Control', 'no-store');
    res.json({ items: rows.slice(0, PAGE_SIZE), has_more: rows.length > PAGE_SIZE });
  } catch (err) {
    console.error('Activity log error:', err);
    res.status(500).json({ error: 'Could not load activity' });
  }
});

module.exports = router;
