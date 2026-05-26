const Item = require('../models/Item');
const InventoryLot = require('../models/InventoryLot');
const GroceryList = require('../models/GroceryList');

// @desc    Analyze inventory stock levels and expiries, return suggestions
// @route   GET /api/suggest/:householdId
// @access  Private (verifyHousehold)
exports.getSuggestions = async (req, res) => {
  try {
    const householdId = req.household._id;

    // Fetch all catalog items
    const items = await Item.find({ household: householdId });
    const suggestions = [];
    const activeExpiries = [];

    const now = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(now.getDate() + 3);

    for (const item of items) {
      // Find all active lots for this item
      const lots = await InventoryLot.find({ item: item._id });
      const currentStock = lots.reduce(
        (total, lot) => total + Math.max(0, lot.qty - lot.consumedQty),
        0
      );

      // 1. Check Low Stock Suggestion
      // Default minStockLevel to 1 if not set/zero, to demonstrate the feature
      const threshold = item.minStockLevel || 1;
      if (currentStock < threshold) {
        suggestions.push({
          itemId: item._id,
          itemName: item.name,
          category: item.category,
          currentStock,
          minStockLevel: threshold,
          unit: item.defaultUnit,
          reason: 'lowstock',
          suggestedQty: Math.max(1, threshold - currentStock),
        });
      }

      // 2. Check Expiry Alerts
      const expiringLots = lots.filter((lot) => {
        const remaining = lot.qty - lot.consumedQty;
        return (
          remaining > 0 &&
          lot.expiryAt &&
          new Date(lot.expiryAt) <= threeDaysFromNow
        );
      });

      for (const lot of expiringLots) {
        const remaining = lot.qty - lot.consumedQty;
        const daysLeft = Math.ceil((new Date(lot.expiryAt) - now) / (1000 * 60 * 60 * 24));
        activeExpiries.push({
          lotId: lot._id,
          itemId: item._id,
          itemName: item.name,
          category: item.category,
          qty: remaining,
          unit: lot.unit,
          expiryAt: lot.expiryAt,
          daysLeft,
          status: daysLeft < 0 ? 'expired' : daysLeft === 0 ? 'today' : 'soon',
        });
      }
    }

    res.status(200).json({
      success: true,
      data: {
        restockSuggestions: suggestions,
        expiryAlerts: activeExpiries,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Auto-add all low-stock suggestions to the grocery list
// @route   POST /api/suggest/:householdId/apply
// @access  Private (verifyHousehold)
exports.applySuggestions = async (req, res) => {
  try {
    const householdId = req.household._id;
    const { itemsToRestock } = req.body; // Array of { itemId, qty, unit }

    if (!itemsToRestock || !Array.isArray(itemsToRestock)) {
      return res.status(400).json({ success: false, message: 'Please provide itemsToRestock array' });
    }

    const list = await GroceryList.findOne({ household: householdId });
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    for (const restock of itemsToRestock) {
      // Verify item exists
      const item = await Item.findById(restock.itemId);
      if (!item) continue;

      // Check if item already exists on list and unchecked
      const existingEntry = list.entries.find(
        (entry) => entry.item && entry.item.toString() === restock.itemId && !entry.checked
      );

      if (existingEntry) {
        existingEntry.qty = Math.max(existingEntry.qty, restock.qty);
      } else {
        list.entries.push({
          item: restock.itemId,
          qty: restock.qty,
          unit: restock.unit || item.defaultUnit,
          source: 'lowstock',
        });
      }
    }

    await list.save();

    res.status(200).json({
      success: true,
      message: 'Suggestions applied to shopping list successfully',
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
