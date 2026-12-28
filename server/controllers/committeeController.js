const pool = require("../utils/db");

exports.getCommitteeMembers = async (req, res) => {
  const { clubId } = req.params;
  try {
    const result = await pool.query(
      "SELECT u.id, u.name, u.profile_pic, c.role, c.joined_at FROM users u JOIN club_committee_members c ON u.id = c.user_id WHERE c.club_id = $1",
      [clubId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error loading committee:', err);
    res.status(500).json({ error: 'Could not load committee' });
  }
};

const ROLES = ['member', 'editor', 'secretary'];
const normalRole = (value) => String(value || '').trim().toLowerCase();

exports.addCommitteeMember = async (req, res) => {
  const { clubId } = req.params;
  const { userId } = req.body;
  const role = ROLES.includes(normalRole(req.body.role)) ? normalRole(req.body.role) : 'member';
  try {
    // Only students from the club's own university can be appointed.
    const result = await pool.query(
      `INSERT INTO club_committee_members (club_id, user_id, role)
       SELECT c.id, u.id, $3
         FROM clubs c JOIN users u ON u.university_id = c.university_id
        WHERE c.id = $1 AND u.id = $2 AND u.role = 'student'
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [clubId, userId, role]
    );
    if (!result.rowCount) {
      const exists = await pool.query(
        'SELECT 1 FROM club_committee_members WHERE club_id = $1 AND user_id = $2',
        [clubId, userId]
      );
      if (exists.rowCount) return res.status(409).json({ error: 'Already on the committee' });
      return res.status(400).json({ error: 'Student not found in this university' });
    }
    res.status(201).json({ message: "Member added" });
  } catch (err) {
    console.error('Error adding committee member:', err);
    res.status(500).json({ error: 'Could not add member' });
  }
};

exports.removeCommitteeMember = async (req, res) => {
  const { clubId, userId } = req.params;
  try {
    await pool.query(
      "DELETE FROM club_committee_members WHERE club_id = $1 AND user_id = $2",
      [clubId, userId]
    );
    res.json({ message: "Member removed" });
  } catch (err) {
    console.error('Error removing committee member:', err);
    res.status(500).json({ error: 'Could not remove member' });
  }
};

exports.updateCommitteeMember = async (req, res) => {
  const { clubId, userId } = req.params;
  const role = normalRole(req.body.role);
  if (!ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role' });
  try {
    // Scoped to this club: without club_id the update changed the person's
    // role on every committee they belong to, including other clubs'.
    const result = await pool.query(
      'UPDATE club_committee_members SET role = $1 WHERE club_id = $2 AND user_id = $3',
      [role, clubId, userId]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Member not found' });
    res.json({ message: "Position updated." });
  } catch(err) {
    console.error('Error updating committee member:', err);
    res.status(500).json({ error: "Update failed." });
  }
};

exports.searchStudentInUniversity = async (req, res) => {
  const { clubId } = req.params;
  const { query } = req.body;

  try {
    const university = await pool.query(
      `SELECT university_id FROM clubs WHERE id = $1`,
      [clubId]
    );

    const universityId = university.rows[0]?.university_id;
    if (!universityId) return res.status(404).json({ error: 'Club or university not found' });

    const result = await pool.query(
      `SELECT id, name, email, profile_pic FROM users
       WHERE university_id = $1 AND role = 'student'
         AND (name ILIKE $2 OR email ILIKE $2 OR roll_number ILIKE $2)
       LIMIT 10`,
      [universityId, `%${query}%`]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Committee search error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};
