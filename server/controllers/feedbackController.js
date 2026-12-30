const { parseCSV } = require("../utils/csvParser");
const pool = require("../utils/db");
const { sendCsv } = require("../utils/csv");
const { audit } = require("../services/audit");

exports.getFeedbacks = async (req, res) => {
  const { clubId } = req.params;
  try {
    const result = await pool.query(
      "SELECT * FROM event_feedbacks WHERE club_id = $1 ORDER BY submitted_at DESC",
      [clubId]
    );
    res.json(result.rows);
  } catch (err) {
    console.log('Error fetching feedbacks:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.getFeedbackStats = async (req, res) => {
  const { clubId } = req.params;

  try {
    const result = await pool.query(`
      SELECT rating, COUNT(*) AS count
      FROM event_feedbacks f
      JOIN events e ON e.id = f.event_id
      WHERE e.club_id = $1
      GROUP BY rating
      ORDER BY rating DESC
    `, [clubId]);

    res.json(result.rows);
  } catch (err) {
    console.error('Feedback stats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.exportClubFeedbacks = async (req, res) => {
  const { clubId } = req.params;

  try {
    const result = await pool.query(
      `SELECT u.name, u.email, f.rating, f.comment, f.submitted_at
       FROM event_feedbacks f
       INNER JOIN users u ON u.id = f.user_id
       WHERE f.club_id = $1`,
      [clubId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No feedbacks found for this club' });
    }

    await audit(req, {
      action: 'feedback.export', targetType: 'club', targetId: clubId, clubId,
      after: { rows: result.rows.length },
    });
    sendCsv(res, 'feedback.csv', [
      { key: 'name', title: 'Name' },
      { key: 'email', title: 'Email' },
      { key: 'rating', title: 'Rating' },
      { key: 'comment', title: 'Comment' },
      { key: 'submitted_at', title: 'Submitted At' },
    ], result.rows);
  } catch (error) {
    console.error('Error exporting feedbacks:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};