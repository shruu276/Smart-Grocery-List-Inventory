import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { AlertTriangle, ShieldCheck, ShoppingCart, Calendar, ArrowRight, CheckCircle2, ChevronRight, Package, AlertCircle } from 'lucide-react';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    itemCount: 0,
    lowStockCount: 0,
    expiryCount: 0,
    listCount: 0,
  });
  const [lowStockItems, setLowStockItems] = useState([]);
  const [expiringItems, setExpiringItems] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [applyingRestocks, setApplyingRestocks] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const navigate = useNavigate();

  const householdId = localStorage.getItem('activeHouseholdId');
  const householdName = localStorage.getItem('activeHouseholdName') || 'My Household';

  useEffect(() => {
    if (!householdId) {
      navigate('/login');
      return;
    }
    loadDashboardData();
  }, [householdId]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const itemsRes = await api.getItems(householdId);
      const items = itemsRes.data || [];

      const listRes = await api.getList(householdId);
      const activeEntries = (listRes.data?.entries || []).filter((e) => !e.checked);

      const suggestRes = await api.getSuggestions(householdId);
      const restocks = suggestRes.data?.restockSuggestions || [];
      const expiries = suggestRes.data?.expiryAlerts || [];

      setLowStockItems(restocks);
      setExpiringItems(expiries);

      setStats({
        itemCount: items.length,
        lowStockCount: restocks.length,
        expiryCount: expiries.length,
        listCount: activeEntries.length,
      });

      const categoryTotals = {};
      items.forEach((item) => {
        const cat = item.category || 'Misc';
        categoryTotals[cat] = (categoryTotals[cat] || 0) + (item.stock || 0);
      });

      const formattedChart = Object.keys(categoryTotals).map((cat) => ({
        category: cat,
        quantity: categoryTotals[cat],
      })).filter(c => c.quantity > 0);

      setChartData(formattedChart.length > 0 ? formattedChart : [{ category: 'Empty', quantity: 0 }]);
    } catch (err) {
      console.error('Error loading dashboard data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyRestocks = async () => {
    if (lowStockItems.length === 0) return;
    try {
      setApplyingRestocks(true);
      const payloads = lowStockItems.map((item) => ({
        itemId: item.itemId,
        qty: item.suggestedQty,
        unit: item.unit,
      }));
      await api.applySuggestions(householdId, payloads);
      setSuccessMessage('All low-stock items have been auto-added to your shopping list!');
      setTimeout(() => setSuccessMessage(''), 4500);
      loadDashboardData();
    } catch (err) {
      console.error('Failed to restock low items:', err.message);
    } finally {
      setApplyingRestocks(false);
    }
  };

  const COLORS = ['#10b981', '#06b6d4', '#8b5cf6', '#3b82f6', '#f59e0b', '#f43f5e', '#ec4899'];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex justify-center items-center">
        <div className="relative flex flex-col items-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-brand-primary" />
          <p className="text-slate-400 mt-4 font-bold text-sm uppercase tracking-widest animate-pulse">Loading Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 mt-8">
        {/* Dashboard Header Banner */}
        <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/40 border border-white/5 p-6 rounded-3xl premium-glass relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primary/5 rounded-full blur-3xl pointer-events-none" />
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest bg-brand-primary/10 text-brand-primary px-3 py-1 rounded-full border border-brand-primary/20">
              MERN Course Proof of Work
            </span>
            <h1 className="text-4xl font-extrabold text-white mt-3 tracking-tight">Smart Dashboard</h1>
            <p className="text-slate-400 mt-1.5 text-sm">
              Real-time restock triggers, expiry warnings, and shared list synchronization.
            </p>
          </div>
          <button
            onClick={() => navigate('/ingest')}
            className="btn-emerald flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl cursor-pointer"
          >
            <span>Scan Receipt / Barcode</span>
            <ChevronRight className="w-4 h-4 shrink-0 stroke-[3]" />
          </button>
        </header>

        {successMessage && (
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 p-4 rounded-2xl mb-6 shadow-lg shadow-emerald-500/5 animate-pulse-subtle">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
            <span className="font-semibold text-sm">{successMessage}</span>
          </div>
        )}

        {/* Dynamic Metric Display Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { label: 'Pantry Products', value: stats.itemCount, icon: Package, badge: 'badge-info', color: 'text-brand-info' },
            { label: 'Low Stock Triggers', value: stats.lowStockCount, icon: AlertTriangle, badge: stats.lowStockCount > 0 ? 'badge-warning' : 'bg-slate-800/40 text-slate-400 border-white/5 border', color: stats.lowStockCount > 0 ? 'text-brand-warning' : 'text-slate-500' },
            { label: 'Expiring Batches', value: stats.expiryCount, icon: Calendar, badge: stats.expiryCount > 0 ? 'badge-expired' : 'bg-slate-800/40 text-slate-400 border-white/5 border', color: stats.expiryCount > 0 ? 'text-brand-danger' : 'text-slate-500' },
            { label: 'List Requirements', value: stats.listCount, icon: ShoppingCart, badge: 'badge-success', color: 'text-brand-primary' },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="premium-glass-card p-6 rounded-3xl relative overflow-hidden flex flex-col justify-between h-36">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">{card.label}</span>
                  <div className={`p-2.5 rounded-xl ${card.badge}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                  </div>
                </div>
                <h3 className="text-4xl font-extrabold text-white tracking-tight mt-auto">{card.value}</h3>
              </div>
            );
          })}
        </section>

        {/* Analytics & Alerts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left panel: Category charts */}
          <div className="lg:col-span-2 space-y-8">
            <div className="premium-glass p-6 rounded-3xl shadow-xl">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-white">Stock Breakdown</h3>
                  <p className="text-xs text-slate-400">Total volume count aggregated by product categories</p>
                </div>
              </div>

              {chartData[0]?.category === 'Empty' ? (
                <div className="h-72 flex flex-col justify-center items-center text-slate-500 bg-slate-900/20 rounded-2xl border border-dashed border-white/5">
                  <AlertCircle className="w-10 h-10 text-slate-600 mb-2" />
                  <p className="text-sm">No inventory lot stock added yet.</p>
                  <button onClick={() => navigate('/pantry')} className="text-brand-primary text-xs font-bold hover:underline mt-2">
                    Add Items to Pantry &rarr;
                  </button>
                </div>
              ) : (
                <div className="h-72 w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <XAxis dataKey="category" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', backdropFilter: 'blur(8px)' }}
                        labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                        itemStyle={{ color: '#10b981' }}
                      />
                      <Bar dataKey="quantity" radius={[6, 6, 0, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Smart Ingest Promo widget */}
            <div className="premium-glass p-6 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-6 border-l-4 border-brand-primary shadow-xl">
              <div>
                <h4 className="text-lg font-bold text-slate-100">Supermarket Receipt OCR Sandbox</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Instantly import inventory items, log lots, and establish historical price points by uploading a simulated receipt.
                </p>
              </div>
              <button
                onClick={() => navigate('/ingest')}
                className="shrink-0 flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-700 border border-white/5 font-semibold text-xs text-slate-200 py-3 px-5 rounded-2xl transition-all"
              >
                <span>Try Quick Scanner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right panel: Active Low Stock and Expiry Warn lists */}
          <div className="space-y-8">
            
            {/* Low stock notifications */}
            <div className="premium-glass p-6 rounded-3xl shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">Low Stock Warnings</h3>
                  <p className="text-[10px] text-slate-400">Items below minimum stock limit</p>
                </div>
                {lowStockItems.length > 0 && (
                  <button
                    onClick={handleApplyRestocks}
                    disabled={applyingRestocks}
                    className="text-xs bg-brand-primary hover:bg-emerald-400 text-slate-950 font-extrabold px-3 py-1.5 rounded-xl transition-all disabled:opacity-50"
                  >
                    {applyingRestocks ? 'Restocking...' : 'Add All to List'}
                  </button>
                )}
              </div>

              {lowStockItems.length === 0 ? (
                <div className="text-center py-8 text-slate-500 bg-slate-900/10 rounded-2xl border border-white/5">
                  <CheckCircle2 className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                  <p className="text-xs">All products are fully stocked!</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {lowStockItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-slate-900/40 p-3 rounded-2xl border border-white/5 text-xs hover:border-brand-warning/30 transition-all">
                      <div>
                        <p className="font-bold text-slate-200">{item.itemName}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Stock: {item.currentStock} / Min: {item.minStockLevel} {item.unit}</p>
                      </div>
                      <span className="text-[10px] font-extrabold badge-warning px-2.5 py-1 rounded-full">
                        Need {item.suggestedQty}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Expiries notification list */}
            <div className="premium-glass p-6 rounded-3xl shadow-xl">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-white">Expiry Warnings</h3>
                <p className="text-[10px] text-slate-400">Batches expiring in less than 3 days</p>
              </div>

              {expiringItems.length === 0 ? (
                <div className="text-center py-8 text-slate-500 bg-slate-900/10 rounded-2xl border border-white/5">
                  <CheckCircle2 className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                  <p className="text-xs">No expiries alerts to display.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {expiringItems.map((lot, idx) => {
                    const days = lot.daysLeft;
                    const badge = days < 0
                      ? 'badge-expired'
                      : days === 0
                        ? 'badge-warning animate-pulse-subtle'
                        : 'bg-brand-warning/10 text-brand-warning border-brand-warning/20 border';
                    return (
                      <div key={idx} className="flex justify-between items-center bg-slate-900/40 p-3 rounded-2xl border border-white/5 text-xs hover:border-brand-danger/30 transition-all">
                        <div>
                          <p className="font-bold text-slate-200">{lot.itemName}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">Batch Qty: {lot.qty} {lot.unit}</p>
                        </div>
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-extrabold ${badge}`}>
                          {days < 0 ? 'Expired' : days === 0 ? 'Today' : `${days}d left`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
