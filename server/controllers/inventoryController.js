const Item = require('../models/Item');
const InventoryLot = require('../models/InventoryLot');
const PriceHistory = require('../models/PriceHistory');

// @desc    Create new item catalog entry
// @route   POST /api/inventory/items
// @access  Private (verifyHousehold)
exports.createItem = async (req, res) => {
  try {
    const { name, defaultUnit, category, preferredAisle, minStockLevel, barcode } = req.body;
    const householdId = req.household._id;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Item name is required' });
    }

    // Check if item already exists in this household
    let item = await Item.findOne({ household: householdId, name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (item) {
      return res.status(400).json({ success: false, message: 'Item already exists in catalog. Try updating its inventory lots instead.' });
    }

    item = await Item.create({
      household: householdId,
      name,
      defaultUnit,
      category,
      preferredAisle,
      minStockLevel,
      barcode,
    });

    res.status(201).json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all items in household with total stock counts
// @route   GET /api/inventory/items/:householdId
// @access  Private (verifyHousehold)
exports.getItems = async (req, res) => {
  try {
    const householdId = req.household._id;

    const items = await Item.find({ household: householdId });
    const itemsWithStock = await Promise.all(
      items.map(async (item) => {
        const lots = await InventoryLot.find({ item: item._id });
        const stock = lots.reduce((total, lot) => total + Math.max(0, lot.qty - lot.consumedQty), 0);
        return {
          ...item.toObject(),
          stock,
        };
      })
    );

    res.status(200).json({ success: true, data: itemsWithStock });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add fresh inventory lot
// @route   POST /api/inventory/lots
// @access  Private (verifyHousehold)
exports.addLot = async (req, res) => {
  try {
    const { itemId, qty, unit, expiryAt, notes, price } = req.body;

    if (!itemId || !qty || !unit) {
      return res.status(400).json({ success: false, message: 'itemId, qty, and unit are required' });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const lot = await InventoryLot.create({
      item: itemId,
      qty,
      unit,
      expiryAt: expiryAt ? new Date(expiryAt) : null,
      notes,
    });

    // If price is provided, add to PriceHistory
    if (price && price > 0) {
      await PriceHistory.create({
        item: itemId,
        store: notes || 'General Store',
        price,
      });
    }

    res.status(201).json({ success: true, data: lot });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Consume quantity from a specific inventory lot
// @route   POST /api/inventory/consume
// @access  Private (verifyHousehold)
exports.consumeStock = async (req, res) => {
  try {
    const { lotId, qty } = req.body;

    if (!lotId || qty === undefined || qty < 0) {
      return res.status(400).json({ success: false, message: 'lotId and non-negative qty are required' });
    }

    const lot = await InventoryLot.findById(lotId);
    if (!lot) {
      return res.status(404).json({ success: false, message: 'Inventory lot not found' });
    }

    // Ensure we do not consume more than available
    const available = lot.qty - lot.consumedQty;
    if (qty > available) {
      return res.status(400).json({
        success: false,
        message: `Cannot consume ${qty} ${lot.unit}. Only ${available} ${lot.unit} remaining in this lot.`,
      });
    }

    lot.consumedQty += qty;
    await lot.save();

    res.status(200).json({ success: true, data: lot });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get complete inventory lot overview (expiry dates, badges, etc.)
// @route   GET /api/inventory/overview/:householdId
// @access  Private (verifyHousehold)
exports.getInventoryOverview = async (req, res) => {
  try {
    const householdId = req.household._id;

    // Find all items in this household
    const items = await Item.find({ household: householdId });
    const itemIds = items.map((i) => i._id);

    // Find all lots that are not fully consumed
    const lots = await InventoryLot.find({ item: { $in: itemIds } }).populate('item');
    
    const overview = lots
      .map((lot) => {
        const remaining = lot.qty - lot.consumedQty;
        if (remaining <= 0) return null;

        return {
          lotId: lot._id,
          itemId: lot.item._id,
          itemName: lot.item.name,
          category: lot.item.category,
          qty: remaining,
          unit: lot.unit,
          boughtAt: lot.boughtAt,
          expiryAt: lot.expiryAt,
          notes: lot.notes,
        };
      })
      .filter(Boolean);

    res.status(200).json({ success: true, data: overview });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get price history of an item
// @route   GET /api/inventory/items/:itemId/prices
// @access  Private
exports.getPriceHistory = async (req, res) => {
  try {
    const { itemId } = req.params;

    const history = await PriceHistory.find({ item: itemId })
      .sort({ recordedAt: -1 })
      .limit(5);

    res.status(200).json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete catalog item and all associated lots
// @route   DELETE /api/inventory/items/:itemId
// @access  Private
exports.deleteItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    
    await InventoryLot.deleteMany({ item: itemId });
    await PriceHistory.deleteMany({ item: itemId });
    await Item.findByIdAndDelete(itemId);

    res.status(200).json({ success: true, message: 'Item and associated lots deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
