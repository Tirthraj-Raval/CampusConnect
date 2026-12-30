// Tenant guard: every student and club belongs to one university, and nothing
// they read in lists or write may cross into another university.
//
// Two layers:
//   - here (route layer): the viewer's university is resolved once per request
//     and handlers scope their SQL with it;
//   - the database (query layer): the enforce_same_university trigger refuses
//     any RSVP, subscription, feedback, certificate or committee row that links
//     a student to a club from another university (sql/05_committee_audit.sql).
const pool = require('../utils/db');
const { universityIdForEmail } = require('../utils/identity');

/**
 * The signed-in viewer's university id, or null when signed out / unknown.
 * Students who signed up before their email domain was registered are
 * attached on the fly, the same way login does it.
 */
async function viewerUniversity(req) {
  const user = req.user;
  if (!user || !['student', 'club', 'superadmin'].includes(user.type)) return null;
  if (user.university_id != null) return user.university_id;
  if (user.type !== 'student') return null;
  const found = await universityIdForEmail(user.email);
  if (!found) return null;
  await pool.query('UPDATE users SET university_id = $1 WHERE id = $2 AND university_id IS NULL', [found, user.id]);
  user.university_id = found;
  return found;
}

/** Blocks campus routes for an account that is not linked to any university. */
async function requireUniversity(req, res, next) {
  try {
    const universityId = await viewerUniversity(req);
    if (universityId == null) {
      return res.status(403).json({
        error: 'Your account is not linked to a university yet. Ask your university admin to add your email domain.',
        code: 'NO_UNIVERSITY',
      });
    }
    req.universityId = universityId;
    next();
  } catch (err) {
    next(err);
  }
}

/** Error for handlers: 404 hides whether the thing exists in another university. */
function notFound(message) {
  const err = new Error(message);
  err.status = 404;
  return err;
}

module.exports = { viewerUniversity, requireUniversity, notFound };
