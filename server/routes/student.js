const express = require('express');
const router = express.Router();
const studentController = require('../controllers/students/studentController');
const rsvpController = require('../controllers/students/rsvpController');
const feedbackController = require('../controllers/students/feedbackController');
const certificateController = require('../controllers/students/certificatesController');
const subscriptionController = require('../controllers/students/subscriptionController');
const notificationController = require('../controllers/students/notificationController');
const {ensureAuthenticated, restrictTo} = require('../middlewares/auth');
const { requireOnboardedStudent } = require('../middlewares/onboarding');
const { requireUniversity } = require('../middlewares/tenant');
const { parseImage } = require('../services/storage/images');
const { parseUploads } = require('../services/storage/privateFiles');
const registrationController = require('../controllers/registrationController');

// Every route here acts on the logged-in student. Club sessions were let
// through before and got empty or wrong results.
router.use(ensureAuthenticated, restrictTo('student', 'superadmin'));

// Profile + onboarding: reachable while onboarding is still open.
router.get('/me', studentController.getStudentProfile);
router.put('/me', studentController.updateStudentProfile);
router.post('/me/photo', parseImage, studentController.uploadPhoto);
router.post('/onboarding/complete', studentController.completeOnboarding);
router.get('/programs', studentController.getPrograms);
router.delete('/me', studentController.deleteStudentAccount);

// Everything below needs onboarding finished and a university (tenant guard:
// handlers scope their queries with req.universityId).
router.use(requireOnboardedStudent, requireUniversity);

// Subscriptions
router.get('/subscriptions', ensureAuthenticated, subscriptionController.getSubscriptions);
router.post('/subscriptions/:club_id', ensureAuthenticated, subscriptionController.subscribeClub);
router.delete('/subscriptions/:clubId', ensureAuthenticated, subscriptionController.unsubscribeClub);
router.get('/subscriptions/events', ensureAuthenticated, subscriptionController.getSubscribedClubEvents)

// RSVPs
router.get('/rsvps', ensureAuthenticated, rsvpController.getStudentRSVPs);
router.post('/rsvps', ensureAuthenticated, rsvpController.rsvpEvent);
router.delete('/rsvps/:eventId', ensureAuthenticated, rsvpController.cancelRSVP);
router.get('/event-capacity', ensureAuthenticated, rsvpController.getEventCapacities);

// Form registrations (events that use a form, with or without a fee)
router.get('/registrations/:eventId', registrationController.getMyRegistration);
router.post('/registrations/:eventId', parseUploads, registrationController.submitRegistration);

// Feedback
router.post('/feedback', ensureAuthenticated, feedbackController.submitFeedback);
router.get('/feedback/:eventId', ensureAuthenticated, feedbackController.getStudentFeedback);

// Certificates
router.get('/certificates', ensureAuthenticated, certificateController.getStudentCertificates);

// Notifications
router.get('/notifications', ensureAuthenticated, notificationController.getStudentNotifications);
router.post('/notifications/:notificationId/read', ensureAuthenticated, notificationController.markNotificationAsRead);
router.get('/notifications/unread', ensureAuthenticated, notificationController.getUnreadNotifications);
router.get('/activity-status', ensureAuthenticated, notificationController.getActivityStatus);

// Search For anything
router.get('/search', ensureAuthenticated, studentController.globalSearch);


module.exports = router;
