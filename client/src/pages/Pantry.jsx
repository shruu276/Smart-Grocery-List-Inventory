import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';
import { Plus, Trash2, Calendar, Search, Filter, AlertTriangle, Eye, EyeOff, PackageMinus, Layers, ShoppingCart } from 'lucide-react';

export default function Pantry() {
  const [items, setItems] = useState([]);
  const [lots, setLots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const navigate = useNavigate();

  // Item Form State
  const [newItemName, setNewItemName] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('PIECE');
  const [newItemCategory, setNewItemCategory] = useState('Misc');
  const [newItemAisle, setNewItemAisle] = useState('General');
  const [newItemMinStock, setNewItemMinStock] = useState(1);
  const [newItemBarcode, setNewItemBarcode] = useState('');

  // Lot Form State
  const [selectedItemIdForLot, setSelectedItemIdForLot] = useState('');
  const [newLotQty, setNewLotQty] = useState('');
  const [newLotUnit, setNewLotUnit] = useState('PIECE');
  const [newLotExpiry, setNewLotExpiry] = useState('');
  const [newLotNotes, setNewLotNotes] = useState('');
  const [newLotPrice, setNewLotPrice] = useState('');

  // Consume State
  const [consumeQtys, setConsumeQtys] = useState({});

  // Expanded Items List
  const [expandedItems, setExpandedItems] = useState({});

  const householdId = localStorage.getItem('activeHouseholdId');

  useEffect(() => {
    if (!householdId) {
      navigate('/login');
      return;
    }
    loadPantryData();
  }, [householdId]);

  const loadPantryData = async () => {
    try {
      setLoading(true);
      const itemsRes = await api.getItems(householdId);
      setItems(itemsRes.data || []);

      const lotsRes = await api.getInventoryOverview(householdId);
      setLots(lotsRes.data || []);
    } catch (err) {
      console.error('Error loading pantry details:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateItem = async (e) => {
    e.preventDefault();
    if (!newItemName) return;

    try {
      const payload = {
        householdId,
        name: newItemName,
        defaultUnit: newItemUnit,
        category: newItemCategory,
        preferredAisle: newItemAisle,
        minStockLevel: newItemMinStock,
        barcode: newItemBarcode,
      };

      await api.createItem(payload);
      setNewItemName('');
      setNewItemBarcode('');
      loadPantryData();
    } catch (err) {
      alert(err.message || 'Failed to create item');
    }
  };

  const handleAddLot = async (e) => {
    e.preventDefault();
    if (!selectedItemIdForLot || !newLotQty || !newLotUnit) return;

    try {
      const payload = {
        householdId,
        itemId: selectedItemIdForLot,
        qty: parseFloat(newLotQty),
        unit: newLotUnit,
        expiryAt: newLotExpiry || undefined,
        notes: newLotNotes,
        price: newLotPrice ? parseFloat(newLotPrice) : undefined,
      };

      await api.addLot(payload);
      setNewLotQty('');
      setNewLotExpiry('');
      setNewLotNotes('');
      setNewLotPrice('');
      setSelectedItemIdForLot('');
      loadPantryData();
    } catch (err) {
      alert(err.message || 'Failed to add inventory lot');
    }
  };

  const handleConsume = async (lotId, maxQty) => {
    const qtyToConsume = parseFloat(consumeQtys[lotId]);
    if (!qtyToConsume || qtyToConsume <= 0 || qtyToConsume > maxQty) {
      alert('Please enter a valid consume quantity within available stock');
      return;
    }

    try {
      await api.consumeStock(lotId, qtyToConsume);
      setConsumeQtys({ ...consumeQtys, [lotId]: '' });
      loadPantryData();
    } catch (err) {
      alert(err.message || 'Failed to consume stock');
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Delete this catalog product and remove all active stock lots?')) return;
    try {
      await api.deleteItem(itemId);
      loadPantryData();
    } catch (err) {
      alert(err.message || 'Failed to delete item');
    }
  };

  const toggleExpand = (itemId) => {
    setExpandedItems({
      ...expandedItems,
      [itemId]: !expandedItems[itemId],
    });
  };

  const getDaysLeft = (expiry) => {
    if (!expiry) return null;
    const diff = new Date(expiry) - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const categories = ['All', 'Dairy', 'Produce', 'Pantry', 'Bakery', 'Meat', 'Beverage', 'Misc'];

  return (
    <div className="min-h-screen pb-16">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 mt-8">
        <header className="mb-8">
          <h1 className="text-4xl font-extrabold text-white tracking-tight">Pantry Inventory</h1>
          <p className="text-slate-400 mt-1.5 text-sm">Add catalog items, log new batches, and consume stock levels.</p>
        </header>

        {/* Section Forms: Add Item / Add Lot */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
          
          {/* Create Catalog Item Card */}
          <div className="premium-glass p-6 rounded-3xl shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full blur-2xl pointer-events-none" />
            <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2 border-b border-white/5 pb-2">
              <Plus className="w-5 h-5 text-brand-primary shrink-0" />
              <span>Catalog Product Creator</span>
            </h3>
            <form onSubmit={handleCreateItem} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  placeholder="Item Name (e.g. Fresh Milk)"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
              </div>

              <div>
                <select
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm cursor-pointer"
                >
                  <option value="Misc">Misc Category</option>
                  <option value="Dairy">Dairy</option>
                  <option value="Produce">Produce</option>
                  <option value="Pantry">Pantry</option>
                  <option value="Bakery">Bakery</option>
                  <option value="Meat">Meat</option>
                  <option value="Beverage">Beverage</option>
                </select>
              </div>

              <div>
                <select
                  value={newItemUnit}
                  onChange={(e) => setNewItemUnit(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm cursor-pointer"
                >
                  <option value="PIECE">Piece</option>
                  <option value="L">Liters (L)</option>
                  <option value="KG">Kilograms (KG)</option>
                  <option value="G">Grams (G)</option>
                  <option value="PACK">Pack</option>
                  <option value="ML">Milliliters (ML)</option>
                </select>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Preferred Aisle (e.g. Aisle 4)"
                  value={newItemAisle}
                  onChange={(e) => setNewItemAisle(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
              </div>

              <div>
                <input
                  type="number"
                  placeholder="Alert Stock Limit (e.g. 2)"
                  min="0"
                  value={newItemMinStock}
                  onChange={(e) => setNewItemMinStock(parseInt(e.target.value) || 0)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <input
                  type="text"
                  placeholder="Barcode EAN/UPC (Optional)"
                  value={newItemBarcode}
                  onChange={(e) => setNewItemBarcode(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
              </div>

              <button
                type="submit"
                className="btn-emerald sm:col-span-2 py-3 rounded-xl transition-all text-sm cursor-pointer"
              >
                Save to Catalog
              </button>
            </form>
          </div>

          {/* Add Stock Lot Card */}
          <div className="premium-glass p-6 rounded-3xl shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-secondary/5 rounded-full blur-2xl pointer-events-none" />
            <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2 border-b border-white/5 pb-2">
              <Layers className="w-5 h-5 text-brand-secondary shrink-0" />
              <span>Log Stock Batch (Lot)</span>
            </h3>
            <form onSubmit={handleAddLot} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <select
                  required
                  value={selectedItemIdForLot}
                  onChange={(e) => {
                    setSelectedItemIdForLot(e.target.value);
                    const selected = items.find((i) => i._id === e.target.value);
                    if (selected) setNewLotUnit(selected.defaultUnit);
                  }}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm cursor-pointer"
                >
                  <option value="">Select Catalog Product...</option>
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
                  placeholder="Quantity"
                  required
                  value={newLotQty}
                  onChange={(e) => setNewLotQty(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
              </div>

              <div>
                <select
                  value={newLotUnit}
                  onChange={(e) => setNewLotUnit(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm cursor-pointer"
                >
                  <option value="PIECE">Piece</option>
                  <option value="L">Liters (L)</option>
                  <option value="KG">Kilograms (KG)</option>
                  <option value="G">Grams (G)</option>
                  <option value="PACK">Pack</option>
                </select>
              </div>

              <div>
                <input
                  type="date"
                  placeholder="Expiry Date"
                  value={newLotExpiry}
                  onChange={(e) => setNewLotExpiry(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm cursor-pointer"
                  title="Expiry Date"
                />
              </div>

              <div>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Price paid (Optional)"
                  value={newLotPrice}
                  onChange={(e) => setNewLotPrice(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <input
                  type="text"
                  placeholder="Purchase Store / Batch Notes (e.g. Costco)"
                  value={newLotNotes}
                  onChange={(e) => setNewLotNotes(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={!selectedItemIdForLot}
                className="btn-emerald sm:col-span-2 py-3 rounded-xl transition-all disabled:opacity-50 text-sm cursor-pointer"
              >
                Log Stock Lot
              </button>
            </form>
          </div>
        </div>

        {/* Catalog Search & Filters */}
        <section className="premium-glass p-6 rounded-3xl mb-8 flex flex-col md:flex-row items-center gap-4 justify-between shadow-lg">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search pantry catalog..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="premium-input w-full pl-10 pr-4 py-2 rounded-xl text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            <Filter className="w-4 h-4 text-slate-400 hidden sm:inline mr-2" />
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-brand-primary text-slate-950 shadow-md shadow-brand-primary/15'
                    : 'bg-slate-800/60 text-slate-400 hover:text-white border border-white/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Pantry Catalog List */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-brand-primary" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="premium-glass p-12 text-center text-slate-500 rounded-3xl shadow-lg">
            No pantry items match your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const itemLots = lots.filter((lot) => lot.itemId === item._id);
              const isExpanded = !!expandedItems[item._id];

              return (
                <div key={item._id} className="premium-glass-card p-6 rounded-3xl flex flex-col justify-between shadow-xl">
                  <div>
                    {/* Item Name & Category */}
                    <div className="flex justify-between items-start gap-2 mb-4">
                      <div>
                        <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full border ${
                          item.category === 'Dairy' ? 'badge-info' :
                          item.category === 'Produce' ? 'badge-success' :
                          item.category === 'Pantry' ? 'badge-warning' : 'bg-slate-800/40 text-slate-300 border-white/5'
                        }`}>
                          {item.category}
                        </span>
                        <h4 className="text-xl font-bold text-slate-100 mt-2">{item.name}</h4>
                      </div>
                      <button
                        onClick={() => handleDeleteItem(item._id)}
                        className="text-slate-400 hover:text-brand-danger p-2 rounded-xl hover:bg-brand-danger/10 transition-colors cursor-pointer"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-400 font-medium">Aisle: <span className="text-slate-300 font-bold">{item.preferredAisle}</span> {item.barcode ? `| Barcode: ${item.barcode}` : ''}</p>

                    {/* Stock Status Bar */}
                    <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4">
                      <div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Current Stock</p>
                        <p className="text-xl font-extrabold text-white mt-0.5">
                          {item.stock} <span className="text-xs font-semibold text-slate-400">{item.defaultUnit}</span>
                        </p>
                      </div>
                      {item.stock < (item.minStockLevel || 1) && (
                        <div className="flex items-center gap-1 badge-warning px-3 py-1.5 rounded-xl text-xs font-bold animate-pulse-subtle">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Low Stock</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Lot display expander */}
                  <div className="mt-6 border-t border-white/5 pt-4">
                    <button
                      onClick={() => toggleExpand(item._id)}
                      className="flex items-center justify-between w-full text-xs font-extrabold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <span>Show Active Batches ({itemLots.length})</span>
                      {isExpanded ? <EyeOff className="w-4 h-4 text-brand-primary" /> : <Eye className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-3 pt-2">
                        {itemLots.length === 0 ? (
                          <p className="text-xs text-slate-500 py-2">No active batches. Log a stock batch above!</p>
                        ) : (
                          itemLots.map((lot) => {
                            const days = getDaysLeft(lot.expiryAt);
                            const badge = days === null
                              ? 'bg-slate-800 text-slate-400 border-white/5 border'
                              : days < 0
                                ? 'badge-expired font-extrabold'
                                : days <= 3
                                  ? 'badge-warning font-extrabold animate-pulse-subtle'
                                  : 'badge-success';

                            return (
                              <div key={lot.lotId} className="bg-slate-900/60 p-3 rounded-2xl border border-white/5 text-xs">
                                <div className="flex justify-between items-center mb-1.5">
                                  <span className="font-bold text-slate-200">
                                    Qty: {lot.qty} {lot.unit}
                                  </span>
                                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold ${badge}`}>
                                    {days === null ? 'No Expiry' : days < 0 ? 'Expired' : days === 0 ? 'Today' : `${days}d left`}
                                  </span>
                                </div>
                                {lot.notes && <p className="text-slate-400 italic text-[11px] mb-2">"{lot.notes}"</p>}

                                {/* Consume stock controller */}
                                <div className="flex items-center gap-2 mt-2.5 pt-2 border-t border-white/5">
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    max={lot.qty}
                                    placeholder="Qty"
                                    value={consumeQtys[lot.lotId] || ''}
                                    onChange={(e) =>
                                      setConsumeQtys({ ...consumeQtys, [lot.lotId]: e.target.value })
                                    }
                                    className="premium-input px-2.5 py-1.5 rounded-lg w-20 text-center text-xs"
                                  />
                                  <button
                                    onClick={() => handleConsume(lot.lotId, lot.qty)}
                                    className="flex items-center justify-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 px-3.5 py-1.5 rounded-lg w-full font-bold transition-all text-xs cursor-pointer"
                                  >
                                    <PackageMinus className="w-3.5 h-3.5 shrink-0" />
                                    <span>Consume</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
