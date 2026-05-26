const express = require('express');
const router = express.Router();
const { getList, addEntry, toggleEntry, removeEntry, clearChecked } = require('../controllers/listController');
const { protect, verifyHousehold } = require('../middleware/auth');

router.get('/:householdId', protect, verifyHousehold, getList);
router.post('/:householdId/add', protect, verifyHousehold, addEntry);
router.patch('/entry/:entryId', protect, toggleEntry);
router.delete('/entry/:entryId', protect, removeEntry);
router.post('/:householdId/clear-checked', protect, verifyHousehold, clearChecked);

module.exports = router;
