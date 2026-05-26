const express = require('express');
const router = express.Router();
const {
  createItem,
  getItems,
  addLot,
  consumeStock,
  getInventoryOverview,
  getPriceHistory,
  deleteItem,
} = require('../controllers/inventoryController');
const { protect, verifyHousehold } = require('../middleware/auth');

router.post('/items', protect, verifyHousehold, createItem);
router.get('/items/:householdId', protect, verifyHousehold, getItems);
router.post('/lots', protect, verifyHousehold, addLot);
router.post('/consume', protect, verifyHousehold, consumeStock);
router.get('/overview/:householdId', protect, verifyHousehold, getInventoryOverview);
router.get('/items/:itemId/prices', protect, getPriceHistory);
router.delete('/items/:itemId', protect, deleteItem);

module.exports = router;
