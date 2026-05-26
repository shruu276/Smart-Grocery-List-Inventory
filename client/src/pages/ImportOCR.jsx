import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import { api } from '../services/api';
import { Camera, FileSpreadsheet, Upload, Check, AlertTriangle, ArrowRight, Barcode, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ImportOCR() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [importedItems, setImportedItems] = useState([]);
  const [store, setStore] = useState('Supermarket');

  // Barcode State
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [barcodeResult, setBarcodeResult] = useState(null);
  const [barcodeError, setBarcodeError] = useState('');
  const [loadingBarcode, setLoadingBarcode] = useState(false);

  // Barcode Lot state
  const [barcodeLotQty, setBarcodeLotQty] = useState('1');
  const [barcodeLotExpiry, setBarcodeLotExpiry] = useState('');
  const [barcodeLotNotes, setBarcodeLotNotes] = useState('Barcode Scan import');
  const [barcodeLotPrice, setBarcodeLotPrice] = useState('');

  const householdId = localStorage.getItem('activeHouseholdId');
  const navigate = useNavigate();

  const handleReceiptUpload = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const blob = new Blob(['mock receipt image content'], { type: 'image/png' });
      const file = new File([blob], 'receipt_simulation.png', { type: 'image/png' });

      const res = await api.importReceipt(householdId, file, store);
      setImportedItems(res.data || []);
      setSuccess(true);
    } catch (err) {
      alert(err.message || 'Failed to parse receipt');
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeLookup = async (e) => {
    e.preventDefault();
    if (!barcodeQuery) return;

    setLoadingBarcode(true);
    setBarcodeError('');
    setBarcodeResult(null);

    try {
      const res = await api.lookupBarcode(barcodeQuery);
      setBarcodeResult(res.data);
      if (res.data.suggestedPrice) {
        setBarcodeLotPrice(res.data.suggestedPrice.toString());
      }
    } catch (err) {
      setBarcodeError('Failed to lookup barcode. Try starting with "890" (Milk) or "490" (Tea) for demo presets.');
    } finally {
      setLoadingBarcode(false);
    }
  };

  const handleAddBarcodeLot = async (e) => {
    e.preventDefault();
    if (!barcodeResult) return;

    try {
      const itemRes = await api.createItem({
        householdId,
        name: barcodeResult.name,
        category: barcodeResult.category,
        defaultUnit: barcodeResult.defaultUnit,
        barcode: barcodeResult.barcode,
      }).catch((err) => {
        return api.getItems(householdId).then((list) => {
          const matched = list.data.find(
            (i) => i.name.toLowerCase() === barcodeResult.name.toLowerCase()
          );
          if (matched) return { data: matched };
          throw new Error('Item match failed');
        });
      });

      const itemId = itemRes.data._id;

      await api.addLot({
        householdId,
        itemId,
        qty: parseFloat(barcodeLotQty) || 1,
        unit: barcodeResult.defaultUnit,
        expiryAt: barcodeLotExpiry || undefined,
        notes: barcodeLotNotes,
        price: barcodeLotPrice ? parseFloat(barcodeLotPrice) : undefined,
      });

      alert(`Successfully added ${barcodeResult.name} to Pantry!`);
      setBarcodeResult(null);
      setBarcodeQuery('');
      setBarcodeLotQty('1');
      setBarcodeLotExpiry('');
    } catch (err) {
      alert(err.message || 'Failed to add item via Barcode');
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 mt-8">
        <header className="mb-8">
          <h1 className="text-4xl font-extrabold text-white tracking-tight">Smart Ingest</h1>
          <p className="text-slate-400 mt-1.5 text-sm">
            Mock sandbox to test receipts OCR parsing and barcodes lookup algorithms.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Mock Receipt OCR Scanner */}
          <div className="premium-glass p-6 rounded-3xl border border-white/5 flex flex-col justify-between shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full blur-2xl pointer-events-none" />
            <div>
              <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2 border-b border-white/5 pb-2">
                <Camera className="w-5 h-5 text-brand-primary shrink-0" />
                <span>Supermarket Receipt OCR</span>
              </h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed font-medium">
                Simulate bulk imports by posting a supermarket invoice picture. The server extracts descriptions, weights, billing totals, and compiles pricing models.
              </p>

              <form onSubmit={handleReceiptUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                    Supermarket Name
                  </label>
                  <input
                    type="text"
                    required
                    value={store}
                    onChange={(e) => setStore(e.target.value)}
                    className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div className="border border-dashed border-white/15 rounded-2xl p-8 text-center bg-slate-900/30 hover:bg-slate-900/50 transition-all cursor-pointer hover:border-brand-primary/40">
                  <Upload className="w-8 h-8 mx-auto text-brand-primary mb-3 animate-pulse-subtle" />
                  <p className="text-sm font-bold text-slate-200">supermarket_receipt.png</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-semibold">Simulated drag-and-drop frame</p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-emerald w-full py-3 rounded-xl transition-all shadow-lg text-sm cursor-pointer"
                >
                  {loading ? 'Processing Document...' : 'Simulate Receipt Scan'}
                </button>
              </form>

              {success && (
                <div className="mt-6 space-y-4">
                  <div className="flex items-center gap-2 badge-success p-3 rounded-xl text-xs font-semibold">
                    <Check className="w-4 h-4 text-brand-primary" />
                    <span>Receipt processed! Logged lots and Price Histories.</span>
                  </div>

                  <div className="overflow-x-auto bg-slate-950/40 p-4 rounded-2xl border border-white/5">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-slate-400 uppercase tracking-wider text-[10px] font-bold">
                          <th className="py-2.5">Product Name</th>
                          <th className="py-2.5">Category</th>
                          <th className="py-2.5 text-center">Qty</th>
                          <th className="py-2.5">Price</th>
                          <th className="py-2.5 text-right">Expiry Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-slate-300">
                        {importedItems.map((item, idx) => (
                          <tr key={idx} className="hover:bg-white/5 transition-colors">
                            <td className="py-2 font-bold text-slate-200">{item.itemName}</td>
                            <td className="py-2 text-[11px]">{item.category}</td>
                            <td className="py-2 text-center font-bold">
                              {item.qty} {item.unit}
                            </td>
                            <td className="py-2 font-bold text-brand-primary">${item.price.toFixed(2)}</td>
                            <td className="py-2 text-right text-brand-warning font-semibold">
                              {item.expiryAt ? new Date(item.expiryAt).toLocaleDateString() : 'N/A'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button
                    onClick={() => navigate('/pantry')}
                    className="text-xs text-brand-primary font-bold hover:underline block text-right w-full"
                  >
                    View pantry database &rarr;
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mock Barcode Scanner Lookup */}
          <div className="premium-glass p-6 rounded-3xl border border-white/5 flex flex-col justify-between shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-secondary/5 rounded-full blur-2xl pointer-events-none" />
            <div>
              <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2 border-b border-white/5 pb-2">
                <Barcode className="w-5 h-5 text-brand-secondary shrink-0" />
                <span>Barcode Scanner Lookup</span>
              </h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed font-medium">
                Resolve scanned barcodes to item descriptions, category catalogs, and unit properties automatically. Choose barcode presets for simulation:
              </p>

              <div className="flex gap-2.5 mb-6 flex-wrap">
                {[
                  { code: '890101', name: 'Organic Milk' },
                  { code: '490202', name: 'Green Tea' },
                  { code: '012303', name: 'Ketchup' },
                ].map((item) => (
                  <button
                    key={item.code}
                    onClick={() => setBarcodeQuery(item.code)}
                    className="text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-300 px-3.5 py-2 rounded-xl border border-white/5 transition-colors cursor-pointer font-bold"
                  >
                    {item.name} ({item.code})
                  </button>
                ))}
              </div>

              <form onSubmit={handleBarcodeLookup} className="flex gap-2.5 mb-6">
                <input
                  type="text"
                  placeholder="Enter barcode string (e.g. 890101)..."
                  required
                  value={barcodeQuery}
                  onChange={(e) => setBarcodeQuery(e.target.value)}
                  className="premium-input w-full px-4 py-2.5 rounded-xl text-sm"
                />
                <button
                  type="submit"
                  disabled={loadingBarcode}
                  className="bg-brand-secondary hover:bg-cyan-400 text-slate-950 font-bold px-5 rounded-xl text-xs transition-colors shrink-0 cursor-pointer"
                >
                  {loadingBarcode ? 'Scanning...' : 'Lookup'}
                </button>
              </form>

              {barcodeError && (
                <div className="flex items-center gap-2 bg-brand-danger/10 text-rose-300 border border-brand-danger/20 p-3.5 rounded-xl text-xs font-semibold">
                  <AlertTriangle className="w-4 h-4 text-brand-danger" />
                  <span>{barcodeError}</span>
                </div>
              )}

              {barcodeResult && (
                <div className="bg-slate-900/40 border border-brand-primary/20 p-5 rounded-2xl animate-pulse-subtle">
                  <h4 className="font-extrabold text-brand-primary text-xs uppercase tracking-widest mb-3">Barcode Resolved:</h4>
                  <div className="grid grid-cols-2 gap-3 text-xs text-slate-300 mb-4 bg-slate-950/40 p-4 rounded-xl border border-white/5">
                    <p className="font-medium text-slate-400">Product: <span className="font-bold text-slate-200 block mt-0.5">{barcodeResult.name}</span></p>
                    <p className="font-medium text-slate-400">Category: <span className="font-bold text-slate-200 block mt-0.5">{barcodeResult.category}</span></p>
                    <p className="font-medium text-slate-400">Default Unit: <span className="font-bold text-slate-200 block mt-0.5">{barcodeResult.defaultUnit}</span></p>
                    <p className="font-medium text-slate-400">UPC Code: <span className="font-bold text-slate-200 block mt-0.5">{barcodeResult.barcode}</span></p>
                  </div>

                  {/* Add resolved lot form */}
                  <form onSubmit={handleAddBarcodeLot} className="space-y-3 border-t border-white/5 pt-3">
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Add stock lot for this resolved item:</p>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        placeholder="Qty"
                        required
                        value={barcodeLotQty}
                        onChange={(e) => setBarcodeLotQty(e.target.value)}
                        className="premium-input px-2.5 py-1.5 rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Price paid"
                        value={barcodeLotPrice}
                        onChange={(e) => setBarcodeLotPrice(e.target.value)}
                        className="premium-input px-2.5 py-1.5 rounded-lg text-xs"
                      />
                      <input
                        type="date"
                        value={barcodeLotExpiry}
                        onChange={(e) => setBarcodeLotExpiry(e.target.value)}
                        className="premium-input px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                        title="Expiry Date"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-1.5 btn-emerald py-2 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Lot to Pantry</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
