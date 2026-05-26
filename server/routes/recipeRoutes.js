const express = require('express');
const router = express.Router();
const { createRecipe, getRecipes, addRecipeIngredientsToList } = require('../controllers/recipeController');
const { protect, verifyHousehold } = require('../middleware/auth');

router.post('/', protect, verifyHousehold, createRecipe);
router.get('/:householdId', protect, verifyHousehold, getRecipes);
router.post('/:recipeId/add-to-list', protect, addRecipeIngredientsToList);

module.exports = router;
