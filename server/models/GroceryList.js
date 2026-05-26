const mongoose = require('mongoose');

const GroceryEntrySchema = new mongoose.Schema({
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    default: null,
  },
  customText: {
    type: String,
    default: '',
  },
  qty: {
    type: Number,
    default: 1,
  },
  unit: {
    type: String,
    default: 'PIECE',
  },
  neededBy: {
    type: Date,
    default: null,
  },
  checked: {
    type: Boolean,
    default: false,
  },
  source: {
    type: String,
    enum: ['manual', 'lowstock', 'expiry', 'recipe', 'suggestion'],
    default: 'manual',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const GroceryListSchema = new mongoose.Schema({
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true,
  },
  title: {
    type: String,
    default: 'Main List',
  },
  entries: [GroceryEntrySchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('GroceryList', GroceryListSchema);
