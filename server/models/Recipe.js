const mongoose = require('mongoose');

const RecipeIngredientSchema = new mongoose.Schema({
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    default: null,
  },
  name: {
    type: String,
    required: true,
  },
  qty: {
    type: Number,
    required: true,
  },
  unit: {
    type: String,
    required: true,
  },
});

const RecipeSchema = new mongoose.Schema({
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true,
  },
  title: {
    type: String,
    required: [true, 'Please add a recipe title'],
    trim: true,
  },
  stepsMd: {
    type: String,
    default: '',
  },
  ingredients: [RecipeIngredientSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Recipe', RecipeSchema);
