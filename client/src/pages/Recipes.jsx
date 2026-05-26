import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';
import { Plus, BookOpen, ChevronDown, ChevronUp, ShoppingCart, CheckCircle, PackageOpen } from 'lucide-react';

export default function Recipes() {
  const [recipes, setRecipes] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedRecipe, setExpandedRecipe] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Form State
  const [title, setTitle] = useState('');
  const [stepsMd, setStepsMd] = useState('');
  const [ingredients, setIngredients] = useState([{ name: '', qty: 1, unit: 'PIECE', itemId: '' }]);

  const householdId = localStorage.getItem('activeHouseholdId');
  const navigate = useNavigate();

  useEffect(() => {
    if (!householdId) {
      navigate('/login');
      return;
    }
    loadRecipeData();
  }, [householdId]);

  const loadRecipeData = async () => {
    try {
      setLoading(true);
      const res = await api.getRecipes(householdId);
      setRecipes(res.data || []);

      const itemsRes = await api.getItems(householdId);
      setItems(itemsRes.data || []);
    } catch (err) {
      console.error('Failed to load recipe detail data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddIngredientRow = () => {
    setIngredients([...ingredients, { name: '', qty: 1, unit: 'PIECE', itemId: '' }]);
  };

  const handleIngredientChange = (index, field, value) => {
    const updated = ingredients.map((ing, idx) => {
      if (idx !== index) return ing;
      if (field === 'itemId') {
        const matchingItem = items.find((i) => i._id === value);
        return {
          ...ing,
          itemId: value,
          name: matchingItem ? matchingItem.name : ing.name,
          unit: matchingItem ? matchingItem.defaultUnit : ing.unit,
        };
      }
      return { ...ing, [field]: value };
    });
    setIngredients(updated);
  };

  const handleRemoveIngredientRow = (index) => {
    setIngredients(ingredients.filter((_, idx) => idx !== index));
  };

  const handleSubmitRecipe = async (e) => {
    e.preventDefault();
    if (!title) return;

    try {
      const payload = {
        householdId,
        title,
        stepsMd,
        ingredients: ingredients
          .filter((ing) => ing.name)
          .map((ing) => ({
            name: ing.name,
            qty: parseFloat(ing.qty) || 1,
            unit: ing.unit,
            item: ing.itemId || null,
          })),
      };

      await api.createRecipe(payload);
      setTitle('');
      setStepsMd('');
      setIngredients([{ name: '', qty: 1, unit: 'PIECE', itemId: '' }]);
      loadRecipeData();
    } catch (err) {
      alert(err.message || 'Failed to create recipe');
    }
  };

  const handleAddRecipeToList = async (recipeId, recipeTitle) => {
    try {
      await api.addRecipeIngredientsToList(recipeId, householdId);
      setSuccessMsg(`All ingredients for "${recipeTitle}" added to shopping list!`);
      setTimeout(() => setSuccessMsg(''), 4500);
    } catch (err) {
      alert(err.message || 'Failed to add ingredients to list');
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 mt-8">
        <header className="mb-8">
          <h1 className="text-4xl font-extrabold text-white tracking-tight">Recipe Book</h1>
          <p className="text-slate-400 mt-1.5 text-sm">Save cooking recipes and auto-populate your shopping list with missing items.</p>
        </header>

        {successMsg && (
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 p-4 rounded-2xl mb-6 shadow-lg shadow-emerald-500/5 animate-pulse-subtle">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-semibold text-sm">{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Create Recipe Panel */}
          <div className="lg:col-span-1">
            <div className="premium-glass p-6 rounded-3xl border border-white/5 shadow-xl sticky top-28">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-2">
                <Plus className="w-5 h-5 text-brand-primary shrink-0" />
                <span>Save New Recipe</span>
              </h3>
              <form onSubmit={handleSubmitRecipe} className="space-y-4">
                <div>
                  <input
                    type="text"
                    placeholder="Recipe Title (e.g. Pasta Marinara)"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <textarea
                    placeholder="Steps / Instructions (Markdown allowed)"
                    rows="3"
                    value={stepsMd}
                    onChange={(e) => setStepsMd(e.target.value)}
                    className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                  />
                </div>

                {/* Ingredients lines items */}
                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Ingredients</p>
                  <div className="max-h-72 overflow-y-auto pr-1 space-y-3">
                    {ingredients.map((ing, idx) => (
                      <div key={idx} className="space-y-2 p-3 bg-slate-900/40 rounded-2xl border border-white/5 relative">
                        <select
                          value={ing.itemId}
                          onChange={(e) => handleIngredientChange(idx, 'itemId', e.target.value)}
                          className="premium-input w-full px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                        >
                          <option value="">Link Catalog Item...</option>
                          {items.map((i) => (
                            <option key={i._id} value={i._id}>
                              {i.name}
                            </option>
                          ))}
                        </select>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Ingredient Name..."
                            required
                            value={ing.name}
                            onChange={(e) => handleIngredientChange(idx, 'name', e.target.value)}
                            className="premium-input w-full px-2.5 py-1.5 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            step="0.01"
                            placeholder="Qty"
                            required
                            value={ing.qty}
                            onChange={(e) => handleIngredientChange(idx, 'qty', e.target.value)}
                            className="premium-input w-16 px-2 py-1.5 rounded-lg text-xs text-center"
                          />
                          <select
                            value={ing.unit}
                            onChange={(e) => handleIngredientChange(idx, 'unit', e.target.value)}
                            className="premium-input px-2 py-1.5 rounded-lg text-xs w-18 cursor-pointer"
                          >
                            <option value="PIECE">Pc</option>
                            <option value="L">L</option>
                            <option value="KG">Kg</option>
                            <option value="G">g</option>
                            <option value="PACK">Pk</option>
                          </select>
                        </div>

                        {ingredients.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveIngredientRow(index)}
                            className="text-[10px] text-brand-danger font-bold hover:underline block ml-auto mt-1 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddIngredientRow}
                    className="text-xs text-brand-primary hover:text-emerald-300 font-bold cursor-pointer"
                  >
                    + Add Ingredient Line
                  </button>
                </div>

                <button
                  type="submit"
                  className="btn-emerald w-full py-2.5 rounded-xl transition-all text-sm cursor-pointer"
                >
                  Save to Recipe Book
                </button>
              </form>
            </div>
          </div>

          {/* Recipes Listing Panel */}
          <div className="lg:col-span-2">
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-brand-primary" />
              </div>
            ) : recipes.length === 0 ? (
              <div className="premium-glass p-12 text-center text-slate-500 rounded-3xl flex flex-col items-center justify-center gap-3 shadow-xl">
                <BookOpen className="w-12 h-12 text-slate-700 animate-pulse-subtle" />
                <p className="font-bold text-slate-300 text-sm">Your Recipe Book is empty!</p>
                <p className="text-xs text-slate-500 font-medium">Create your first recipe using the card on the left.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recipes.map((recipe) => {
                  const isExpanded = expandedRecipe === recipe._id;
                  return (
                    <div key={recipe._id} className="premium-glass-card p-6 rounded-3xl border border-white/5 shadow-lg relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full blur-3xl pointer-events-none" />
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <h4 className="text-xl font-bold text-slate-100">{recipe.title}</h4>
                          <p className="text-xs text-slate-400 mt-1 font-medium">{recipe.ingredients.length} ingredients mapped</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAddRecipeToList(recipe._id, recipe.title)}
                            className="flex items-center gap-1.5 bg-brand-primary/10 border border-brand-primary/25 hover:bg-brand-primary/20 text-brand-primary text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Add Ingredients</span>
                          </button>
                          <button
                            onClick={() => setExpandedRecipe(isExpanded ? null : recipe._id)}
                            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            {isExpanded ? <ChevronUp className="w-5 h-5 text-brand-primary" /> : <ChevronDown className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-6 border-t border-white/5 pt-4 space-y-4">
                          <div>
                            <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 mb-2">Ingredients Requirements</p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-300">
                              {recipe.ingredients.map((ing, idx) => (
                                <li key={idx} className="flex items-center gap-2.5 bg-slate-900/40 p-2.5 rounded-xl border border-white/5 hover:border-brand-primary/10 transition-colors">
                                  <span className="w-1.5 h-1.5 bg-brand-primary rounded-full shrink-0" />
                                  <span className="font-medium text-xs">
                                    {ing.name} ({ing.qty} {ing.unit})
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {recipe.stepsMd && (
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 mb-2">Instructions</p>
                              <div className="bg-slate-900/40 p-4 rounded-2xl border border-white/5 text-xs text-slate-300 leading-relaxed whitespace-pre-line font-medium">
                                {recipe.stepsMd}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
