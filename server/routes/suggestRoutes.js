const express = require('express');
const router = express.Router();
const { getSuggestions, applySuggestions } = require('../controllers/suggestController');
const { protect, verifyHousehold } = require('../middleware/auth');

router.get('/:householdId', protect, verifyHousehold, getSuggestions);
router.post('/:householdId/apply', protect, verifyHousehold, applySuggestions);

module.exports = router;
