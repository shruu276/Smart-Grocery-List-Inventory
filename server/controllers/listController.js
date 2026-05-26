const GroceryList = require('../models/GroceryList');
const Item = require('../models/Item');

// @desc    Get active grocery list for household
// @route   GET /api/list/:householdId
// @access  Private (verifyHousehold)
exports.getList = async (req, res) => {
  try {
    const householdId = req.household._id;

    let list = await GroceryList.findOne({ household: householdId }).populate('entries.item');
    if (!list) {
      list = await GroceryList.create({
        household: householdId,
        title: 'Main List',
        entries: [],
      });
    }

    res.status(200).json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add entry to grocery list
// @route   POST /api/list/:householdId/add
// @access  Private (verifyHousehold)
exports.addEntry = async (req, res) => {
  try {
    const householdId = req.household._id;
    const { itemId, customText, qty, unit, source } = req.body;

    const list = await GroceryList.findOne({ household: householdId });
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    // Check if item is already on list and unchecked
    let existingEntry = null;
    if (itemId) {
      existingEntry = list.entries.find(
        (entry) => entry.item && entry.item.toString() === itemId && !entry.checked
      );
    } else if (customText) {
      existingEntry = list.entries.find(
        (entry) => entry.customText.toLowerCase() === customText.toLowerCase() && !entry.checked
      );
    }

    if (existingEntry) {
      // Accumulate quantity
      existingEntry.qty = (existingEntry.qty || 1) + (qty || 1);
      if (source) existingEntry.source = source;
    } else {
      // Add new entry
      const newEntry = {
        item: itemId || null,
        customText: customText || '',
        qty: qty || 1,
        unit: unit || 'PIECE',
        source: source || 'manual',
      };
      list.entries.push(newEntry);
    }

    await list.save();

    // Reload with population
    const updatedList = await GroceryList.findById(list._id).populate('entries.item');
    res.status(200).json({ success: true, data: updatedList });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle check status of a grocery entry
// @route   PATCH /api/list/entry/:entryId
// @access  Private
exports.toggleEntry = async (req, res) => {
  try {
    const { entryId } = req.params;
    const { checked } = req.body;

    const list = await GroceryList.findOne({ 'entries._id': entryId });
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery entry not found' });
    }

    const entry = list.entries.id(entryId);
    entry.checked = checked !== undefined ? checked : !entry.checked;
    await list.save();

    res.status(200).json({ success: true, message: 'Entry toggled successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove entry from list
// @route   DELETE /api/list/entry/:entryId
// @access  Private
exports.removeEntry = async (req, res) => {
  try {
    const { entryId } = req.params;

    const list = await GroceryList.findOne({ 'entries._id': entryId });
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery entry not found' });
    }

    // Pull entry out of array
    list.entries.pull({ _id: entryId });
    await list.save();

    res.status(200).json({ success: true, message: 'Entry removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Clear all checked items
// @route   POST /api/list/:householdId/clear-checked
// @access  Private (verifyHousehold)
exports.clearChecked = async (req, res) => {
  try {
    const householdId = req.household._id;

    const list = await GroceryList.findOne({ household: householdId });
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    // Remove all checked entries
    list.entries = list.entries.filter((entry) => !entry.checked);
    await list.save();

    res.status(200).json({ success: true, message: 'Checked items cleared', data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
