const express = require('express');
const router = express.Router();
const { createHousehold, inviteMember, getMembers } = require('../controllers/householdController');
const { protect, verifyHousehold } = require('../middleware/auth');

router.post('/', protect, createHousehold);
router.post('/:householdId/invite', protect, verifyHousehold, inviteMember);
router.get('/:householdId/members', protect, verifyHousehold, getMembers);

module.exports = router;
