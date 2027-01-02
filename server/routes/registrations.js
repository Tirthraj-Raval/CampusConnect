const express = require('express');
const router = express.Router();
const registrations = require('../controllers/registrationController');
const verifyClubAccess = require('../middlewares/verifyClubAccess');

// Club side of form registration: the Verification Queue and exports.
router.get('/:clubId/registrations', verifyClubAccess, registrations.listRegistrations);
router.post('/:clubId/registrations/:responseId/approve', verifyClubAccess, registrations.approveRegistration);
router.post('/:clubId/registrations/:responseId/reject', verifyClubAccess, registrations.rejectRegistration);
router.get('/:clubId/events/:eventId/responses/export', verifyClubAccess, registrations.exportResponses);

module.exports = router;
