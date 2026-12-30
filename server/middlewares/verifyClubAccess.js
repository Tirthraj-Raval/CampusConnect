// Club-owner routes: the session must be a club account, and the :clubId in
// the path must be that same club. Anything a handler then does with ids from
// the body (events, members, students) is still checked against this club in
// its own query.
module.exports = function verifyClubAccess(req, res, next) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  if (req.user.type !== 'club') {
    return res.status(403).json({ error: 'Access denied: not a club user' });
  }
  const clubIdFromRoute = String(req.params.clubId || '').trim().toLowerCase();
  const loggedInClubId = String(req.user.id || '').trim().toLowerCase();
  if (!clubIdFromRoute || clubIdFromRoute !== loggedInClubId) {
    return res.status(403).json({ error: 'Unauthorized: Club ID mismatch' });
  }
  next();
};
