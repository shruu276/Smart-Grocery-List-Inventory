const Item = require('../models/Item');
const InventoryLot = require('../models/InventoryLot');
const PriceHistory = require('../models/PriceHistory');

// Helper to upsert catalog item
const upsertItem = async (householdId, name, category, defaultUnit) => {
  let item = await Item.findOne({
    household: householdId,
    name: { $regex: new RegExp(`^${name}$`, 'i') },
  });

  if (!item) {
    item = await Item.create({
      household: householdId,
      name,
      category: category || 'Misc',
      defaultUnit: defaultUnit || 'PIECE',
    });
  }
  return item;
};

// @desc    Mock receipt OCR upload and automatic inventory creation
// @route   POST /api/import/receipt
// @access  Private (verifyHousehold)
exports.importReceipt = async (req, res) => {
  try {
    const householdId = req.household._id;
    const store = req.body.store || 'Supermarket';

    // Mock OCR items list
    const mockItems = [
      { name: 'Fresh Milk', category: 'Dairy', unit: 'L', qty: 2, price: 3.5, expiryDays: 7 },
      { name: 'Red Tomatoes', category: 'Produce', unit: 'KG', qty: 1.5, price: 2.2, expiryDays: 5 },
      { name: 'Chocolate Cookies', category: 'Bakery', unit: 'PACK', qty: 3, price: 1.8, expiryDays: 60 },
    ];

    const imported = [];

    for (const mockItem of mockItems) {
      // 1. Upsert the catalog item
      const item = await upsertItem(householdId, mockItem.name, mockItem.category, mockItem.unit);

      // Calculate expiry date if applicable
      let expiryAt = null;
      if (mockItem.expiryDays) {
        const d = new Date();
        d.setDate(d.getDate() + mockItem.expiryDays);
        expiryAt = d;
      }

      // 2. Create inventory lot
      const lot = await InventoryLot.create({
        item: item._id,
        qty: mockItem.qty,
        unit: mockItem.unit,
        expiryAt,
        notes: `Imported via ${store} receipt`,
      });

      // 3. Create price history entry
      const priceRecord = await PriceHistory.create({
        item: item._id,
        store,
        price: mockItem.price,
      });

      imported.push({
        itemName: item.name,
        qty: lot.qty,
        unit: lot.unit,
        price: priceRecord.price,
        expiryAt: lot.expiryAt,
      });
    }

    res.status(200).json({
      success: true,
      message: `Successfully parsed receipt and imported ${imported.length} items.`,
      data: imported,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Resolve barcode code to item metadata (Mock scanner lookup)
// @route   GET /api/import/barcode/:code
// @access  Private
exports.barcodeLookup = async (req, res) => {
  try {
    const { code } = req.params;

    if (!code) {
      return res.status(400).json({ success: false, message: 'Barcode is required' });
    }

    let itemDetails = {
      barcode: code,
      name: `Unknown Brand Product (${code})`,
      category: 'Misc',
      defaultUnit: 'PIECE',
    };

    // Preset lookup maps for demo simulation
    if (code.startsWith('890')) {
      itemDetails = {
        barcode: code,
        name: 'Amul Organic Milk 1L',
        category: 'Dairy',
        defaultUnit: 'L',
        suggestedPrice: 65,
      };
    } else if (code.startsWith('490') || code.startsWith('049')) {
      itemDetails = {
        barcode: code,
        name: 'Premium Japanese Green Tea Pack',
        category: 'Beverage',
        defaultUnit: 'PACK',
        suggestedPrice: 120,
      };
    } else if (code.startsWith('012') || code.startsWith('120')) {
      itemDetails = {
        barcode: code,
        name: 'Heinz Tomato Ketchup',
        category: 'Pantry',
        defaultUnit: 'PACK',
        suggestedPrice: 45,
      };
    }

    res.status(200).json({ success: true, data: itemDetails });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
