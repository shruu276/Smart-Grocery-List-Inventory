const Recipe = require('../models/Recipe');
const GroceryList = require('../models/GroceryList');
const Item = require('../models/Item');

// @desc    Create new recipe
// @route   POST /api/recipes
// @access  Private (verifyHousehold)
exports.createRecipe = async (req, res) => {
  try {
    const { title, stepsMd, ingredients } = req.body;
    const householdId = req.household._id;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Recipe title is required' });
    }

    const recipe = await Recipe.create({
      household: householdId,
      title,
      stepsMd,
      ingredients: ingredients || [],
    });

    res.status(201).json({ success: true, data: recipe });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all recipes for household
// @route   GET /api/recipes/:householdId
// @access  Private (verifyHousehold)
exports.getRecipes = async (req, res) => {
  try {
    const householdId = req.household._id;
    const recipes = await Recipe.find({ household: householdId }).populate('ingredients.item');
    res.status(200).json({ success: true, data: recipes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add all ingredients of a recipe to the household's grocery list
// @route   POST /api/recipes/:recipeId/add-to-list
// @access  Private
exports.addRecipeIngredientsToList = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const { householdId } = req.body;

    const recipe = await Recipe.findById(recipeId);
    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    const list = await GroceryList.findOne({ household: householdId });
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    for (const ing of recipe.ingredients) {
      // Check if item already exists on list unchecked
      let existingEntry = null;
      if (ing.item) {
        existingEntry = list.entries.find(
          (entry) => entry.item && entry.item.toString() === ing.item.toString() && !entry.checked
        );
      } else {
        existingEntry = list.entries.find(
          (entry) => entry.customText.toLowerCase() === ing.name.toLowerCase() && !entry.checked
        );
      }

      if (existingEntry) {
        existingEntry.qty += ing.qty;
      } else {
        list.entries.push({
          item: ing.item || null,
          customText: ing.item ? '' : ing.name,
          qty: ing.qty,
          unit: ing.unit,
          source: 'recipe',
        });
      }
    }

    await list.save();

    res.status(200).json({
      success: true,
      message: `All ingredients from "${recipe.title}" added to shopping list.`,
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
