const mongoose = require('mongoose');

const InventoryLotSchema = new mongoose.Schema({
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true,
  },
  qty: {
    type: Number,
    required: [true, 'Please add a quantity'],
    min: [0, 'Quantity cannot be negative'],
  },
  unit: {
    type: String,
    required: true,
  },
  boughtAt: {
    type: Date,
    default: Date.now,
  },
  expiryAt: {
    type: Date,
    default: null,
  },
  consumedQty: {
    type: Number,
    default: 0,
    min: [0, 'Consumed quantity cannot be negative'],
  },
  notes: {
    type: String,
    default: '',
  },
});

// Virtual property to calculate remaining stock in this lot
InventoryLotSchema.virtual('remainingQty').get(function () {
  return Math.max(0, this.qty - this.consumedQty);
});

// Ensure virtuals are serialized
InventoryLotSchema.set('toObject', { virtuals: true });
InventoryLotSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('InventoryLot', InventoryLotSchema);
