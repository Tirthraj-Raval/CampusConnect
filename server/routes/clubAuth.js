const express = require('express');
const passport = require('passport');
require('../config/clubPassport'); // 🔁 Import club passport config
const { clubNeedsSetup } = require('../utils/identity');

const router = express.Router();
const appUrl = process.env.APP_URL || 'http://localhost:3000';

// 🔁 Route to start OAuth login for club
router.get('/google', passport.authenticate('club-google', {
  scope: ['profile', 'email'],
}));

// ✅ Callback route
router.get('/google/callback',
  passport.authenticate('club-google', {
    failureRedirect: `${appUrl}/club-login`, // custom failure UI
  }),
  (req, res) => {
    // Clubs that have not finished the setup wizard resume it; others go to
    // their dashboard.
    if (clubNeedsSetup({ ...req.user, type: 'club' })) {
      return res.redirect(`${appUrl}/onboarding/club`);
    }
    return res.redirect(`${appUrl}/clubs/${req.user.id}/dashboard`);
  }
);


// 🔁 Logout route
router.get('/logout', (req, res) => {
  req.logout(() => {
    req.session.destroy(err => {
      if (err) console.error(err);
      res.clearCookie('connect.sid');
      res.redirect(`${appUrl}`);
    });
  });
});

module.exports = router;
