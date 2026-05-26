const mongoose = require('mongoose');

const HouseholdSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a household name'],
    trim: true,
  },
  members: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      role: {
        type: String,
        enum: ['OWNER', 'MEMBER'],
        default: 'MEMBER',
      },
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Household', HouseholdSchema);
