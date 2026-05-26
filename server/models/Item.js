const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Please add an item name'],
    trim: true,
  },
  barcode: {
    type: String,
    default: '',
  },
  defaultUnit: {
    type: String,
    enum: ['PIECE', 'G', 'GRAM', 'KG', 'ML', 'L', 'TBSP', 'TSP', 'PACK'],
    default: 'PIECE',
  },
  category: {
    type: String,
    default: 'Misc', // Produce, Dairy, Bakery, Pantry, Meat, Beverage, Misc
  },
  preferredAisle: {
    type: String,
    default: 'General',
  },
  minStockLevel: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index to ensure item names are unique within a household
ItemSchema.index({ household: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Item', ItemSchema);
