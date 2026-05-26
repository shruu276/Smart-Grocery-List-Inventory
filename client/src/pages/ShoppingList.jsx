import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';
import { Plus, CheckSquare, Square, Trash2, ShoppingCart, SlidersHorizontal, Trash, PackageOpen, AlertCircle } from 'lucide-react';

export default function ShoppingList() {
  const [list, setList] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groupByAisle, setGroupByAisle] = useState(false);

  // Quick Add State
  const [customText, setCustomText] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [addQty, setAddQty] = useState(1);
  const [addUnit, setAddUnit] = useState('PIECE');

  const householdId = localStorage.getItem('activeHouseholdId');
  const navigate = useNavigate();

  useEffect(() => {
    if (!householdId) {
      navigate('/login');
      return;
    }
    loadListData();
  }, [householdId]);

  const loadListData = async () => {
    try {
      setLoading(true);
      const listRes = await api.getList(householdId);
      setList(listRes.data || null);

      const itemsRes = await api.getItems(householdId);
      setItems(itemsRes.data || []);
    } catch (err) {
      console.error('Failed to load list details:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!customText && !selectedItemId) return;

    try {
      const payload = {
        itemId: selectedItemId || undefined,
        customText: selectedItemId ? '' : customText,
        qty: parseFloat(addQty) || 1,
        unit: addUnit,
        source: 'manual',
      };

      await api.addListEntry(householdId, payload);
      setCustomText('');
      setSelectedItemId('');
      setAddQty(1);
      loadListData();
    } catch (err) {
      alert(err.message || 'Failed to add item to list');
    }
  };

  const handleToggleEntry = async (entryId, currentChecked) => {
    try {
      await api.toggleListEntry(entryId, !currentChecked);
      if (list) {
        const updatedEntries = list.entries.map((entry) =>
          entry._id === entryId ? { ...entry, checked: !currentChecked } : entry
        );
        setList({ ...list, entries: updatedEntries });
      }
    } catch (err) {
      console.error('Failed to check item:', err.message);
    }
  };

  const handleDeleteEntry = async (entryId) => {
    try {
      await api.deleteListEntry(entryId);
      loadListData();
    } catch (err) {
      console.error('Failed to delete list entry:', err.message);
    }
  };

  const handleClearChecked = async () => {
    try {
      await api.clearChecked(householdId);
      loadListData();
    } catch (err) {
      console.error('Failed to clear checked entries:', err.message);
    }
  };

  const getGroupedEntries = () => {
    if (!list || !list.entries) return {};

    const grouped = {};
    list.entries.forEach((entry) => {
      const aisle = entry.item?.preferredAisle || 'General';
      if (!grouped[aisle]) {
        grouped[aisle] = [];
      }
      grouped[aisle].push(entry);
    });

    return grouped;
  };

  if (loading && !list) {
    return (
      <div className="min-h-screen bg-slate-950 flex justify-center items-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-brand-primary" />
      </div>
    );
  }

  const grouped = getGroupedEntries();

  return (
    <div className="min-h-screen pb-16">
      <Navbar />

      <main className="max-w-4xl mx-auto px-6 mt-8">
        <header className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold text-white tracking-tight">Shopping List</h1>
            <p className="text-slate-400 mt-1.5 text-sm">Coordinate purchases live with household members.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setGroupByAisle(!groupByAisle)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all border cursor-pointer ${
                groupByAisle
                  ? 'bg-brand-primary text-slate-950 border-brand-primary shadow-md shadow-brand-primary/10'
                  : 'bg-slate-800/80 text-slate-300 border-white/5 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>Group by Aisle</span>
            </button>
            <button
              onClick={handleClearChecked}
              className="flex items-center gap-2 bg-brand-danger/10 border border-brand-danger/25 hover:bg-brand-danger/20 text-rose-300 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer"
            >
              <Trash className="w-4 h-4 shrink-0" />
              <span>Clear Checked</span>
            </button>
          </div>
        </header>

        {/* Quick Add Form Card */}
        <section className="premium-glass p-6 rounded-3xl mb-8 border border-white/5 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full blur-2xl pointer-events-none" />
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-2">
            <Plus className="w-5 h-5 text-brand-primary shrink-0" />
            <span>Add Shopping Item</span>
          </h3>
          <form onSubmit={handleAddEntry} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <input
                type="text"
                placeholder="Type custom product (e.g. Eggs)..."
                value={customText}
                onChange={(e) => {
                  setCustomText(e.target.value);
                  setSelectedItemId('');
                }}
                disabled={!!selectedItemId}
                className="premium-input w-full px-4 py-2.5 rounded-xl text-sm disabled:opacity-50"
              />
            </div>

            <div className="sm:col-span-2">
              <select
                value={selectedItemId}
                onChange={(e) => {
                  setSelectedItemId(e.target.value);
                  setCustomText('');
                  const item = items.find((i) => i._id === e.target.value);
                  if (item) setAddUnit(item.defaultUnit);
                }}
                disabled={!!customText}
                className="premium-input w-full px-4 py-2.5 rounded-xl text-sm disabled:opacity-50 cursor-pointer"
              >
                <option value="">...Or select Catalog Product</option>
                {items.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.name} ({i.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <input
                type="number"
                step="0.01"
                placeholder="Qty"
                value={addQty}
                onChange={(e) => setAddQty(e.target.value)}
                className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
              />
            </div>

            <div>
              <select
                value={addUnit}
                onChange={(e) => setAddUnit(e.target.value)}
                className="premium-input w-full px-4 py-2.5 rounded-xl text-sm cursor-pointer"
              >
                <option value="PIECE">Piece</option>
                <option value="L">Liters (L)</option>
                <option value="KG">Kilograms (KG)</option>
                <option value="G">Grams (G)</option>
                <option value="PACK">Pack</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={!customText && !selectedItemId}
              className="btn-emerald sm:col-span-2 py-2.5 rounded-xl transition-all disabled:opacity-50 text-sm cursor-pointer"
            >
              Add To List
            </button>
          </form>
        </section>

        {/* Grocery Entries List */}
        {list?.entries?.length === 0 ? (
          <div className="premium-glass p-12 rounded-3xl text-center text-slate-500 flex flex-col items-center justify-center gap-3 shadow-xl">
            <PackageOpen className="w-12 h-12 text-slate-700 animate-pulse-subtle" />
            <p className="text-slate-300 font-bold text-sm">Your shopping list is empty!</p>
            <p className="text-xs text-slate-500">Log low stock suggestions from Dashboard, select recipes, or type custom entries above.</p>
          </div>
        ) : groupByAisle ? (
          /* Render Grouped by Aisle */
          <div className="space-y-6">
            {Object.keys(grouped).map((aisle) => (
              <div key={aisle} className="premium-glass p-6 rounded-3xl border border-white/5 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full blur-3xl pointer-events-none" />
                <h4 className="text-xs font-extrabold text-brand-primary uppercase tracking-widest mb-4 pb-2 border-b border-white/5">
                  {aisle} Aisle
                </h4>
                <ul className="space-y-3">
                  {grouped[aisle].map((entry) => (
                    <li
                      key={entry._id}
                      className={`flex items-center justify-between p-3.5 rounded-2xl transition-all border ${
                        entry.checked
                          ? 'bg-slate-900/10 border-transparent opacity-40'
                          : 'bg-slate-800/30 border-white/5 hover:border-brand-primary/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleToggleEntry(entry._id, entry.checked)}
                          className="text-brand-primary hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          {entry.checked ? (
                            <CheckSquare className="w-5 h-5 shrink-0" />
                          ) : (
                            <Square className="w-5 h-5 shrink-0" />
                          )}
                        </button>
                        <div>
                          <p className={`font-bold text-sm ${entry.checked ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                            {entry.item?.name || entry.customText}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                            Needed: {entry.qty} {entry.unit} {entry.source ? `• via ${entry.source}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteEntry(entry._id)}
                        className="text-slate-500 hover:text-brand-danger p-2 rounded-xl hover:bg-brand-danger/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          /* Render Default List */
          <div className="premium-glass p-6 rounded-3xl border border-white/5 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full blur-3xl pointer-events-none" />
            <ul className="space-y-3">
              {list?.entries?.map((entry) => (
                <li
                  key={entry._id}
                  className={`flex items-center justify-between p-3.5 rounded-2xl transition-all border ${
                    entry.checked
                      ? 'bg-slate-900/10 border-transparent opacity-40'
                      : 'bg-slate-800/30 border-white/5 hover:border-brand-primary/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggleEntry(entry._id, entry.checked)}
                      className="text-brand-primary hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      {entry.checked ? (
                        <CheckSquare className="w-5 h-5 shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 shrink-0" />
                      )}
                    </button>
                    <div>
                      <p className={`font-bold text-sm ${entry.checked ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                        {entry.item?.name || entry.customText}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                        Needed: {entry.qty} {entry.unit} {entry.source ? `• via ${entry.source}` : ''}
                        {entry.item?.preferredAisle ? ` • Aisle: ${entry.item.preferredAisle}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteEntry(entry._id)}
                    className="text-slate-500 hover:text-brand-danger p-2 rounded-xl hover:bg-brand-danger/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
