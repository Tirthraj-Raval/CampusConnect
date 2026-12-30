const express = require('express');
const router = express.Router();
const members = require('../controllers/membersController');
const verifyClubAccess = require('../middlewares/verifyClubAccess');
const { parseImage } = require('../services/storage/images');

// Committee cards (club_members). Owner-only: the public reads them through
// GET /api/club/:clubId/template-context, which leaves out ids and roll numbers.
router.get('/:clubId/members', verifyClubAccess, members.getMembers);
router.post('/:clubId/members', verifyClubAccess, members.addMember);
router.put('/:clubId/members/order', verifyClubAccess, members.reorderMembers);
router.put('/:clubId/members/:memberId', verifyClubAccess, members.updateMember);
router.post('/:clubId/members/:memberId/photo', verifyClubAccess, parseImage, members.uploadPhoto);
router.delete('/:clubId/members/:memberId/photo', verifyClubAccess, members.removePhoto);
router.delete('/:clubId/members/:memberId', verifyClubAccess, members.removeMember);
router.post('/:clubId/search', verifyClubAccess, members.searchStudents);

module.exports = router;
