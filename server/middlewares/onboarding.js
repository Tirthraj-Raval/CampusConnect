const { studentNeedsOnboarding } = require('../utils/identity');

// Blocks student data routes until onboarding is finished, so the wizard cannot
// be skipped by opening the dashboard URL directly. The client redirects to
// /onboarding/student when it sees code ONBOARDING_REQUIRED.
function requireOnboardedStudent(req, res, next) {
  if (studentNeedsOnboarding(req.user)) {
    return res.status(403).json({ error: 'Finish onboarding first', code: 'ONBOARDING_REQUIRED' });
  }
  next();
}

module.exports = { requireOnboardedStudent };
