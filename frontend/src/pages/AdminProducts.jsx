import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { FileText, Plus, X, AlertCircle } from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [rate, setRate] = useState('');
  const [tenure, setTenure] = useState('');
  const [minAmt, setMinAmt] = useState('');
  const [maxAmt, setMaxAmt] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/admin/loan-types');
      setProducts(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch loan types list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!name || !rate || !tenure || !minAmt || !maxAmt) {
      return toast.error('All fields are required');
    }

    try {
      await api.post('/admin/loan-types', {
        name,
        description: desc,
        interest_rate: parseFloat(rate),
        max_tenure_months: parseInt(tenure),
        min_amount: parseFloat(minAmt),
        max_amount: parseFloat(maxAmt)
      });
      toast.success('Loan product configured successfully!');
      setShowAddModal(false);

      // Clear
      setName('');
      setDesc('');
      setRate('');
      setTenure('');
      setMinAmt('');
      setMaxAmt('');

      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add product');
    }
  };

  const handleToggleActive = async (product) => {
    try {
      await api.put(`/admin/loan-types/${product.id}`, {
        active: product.active ? 0 : 1
      });
      toast.success(`Product ${product.name} ${product.active ? 'deactivated' : 'activated'}`);
      fetchProducts();
    } catch (err) {
      toast.error('Failed to change product status');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-slide-up pb-16">
      <ToastContainer position="bottom-right" autoClose={3000} theme="dark" />

      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Loan Products Configuration</h2>
          <p className="text-slate-400 text-xs mt-0.5">Manage credit limits, interest rates, and loan categories</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-lg shadow-md font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Loan Type
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 flex items-start gap-3 text-rose-600 dark:text-rose-400 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid of products */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map(p => (
          <div key={p.id} className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-4 flex flex-col justify-between transition-card">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-violet-100 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <button
                  onClick={() => handleToggleActive(p)}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer
                    ${p.active ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' : 'bg-red-50 text-red-650 dark:bg-red-950/20 dark:text-red-400'}`}
                >
                  {p.active ? 'Active' : 'Inactive'}
                </button>
              </div>
              <div>
                <h4 className="font-bold text-md">{p.name}</h4>
                <p className="text-xs text-slate-400 mt-1">{p.description || 'No description provided'}</p>
              </div>
              <span className="block w-full h-px bg-slate-200/30 dark:bg-slate-800/30" />
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block">Interest Rate</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{p.interest_rate}% p.a.</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Max Tenure</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{p.max_tenure_months} Months</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 block">Borrowing Limit</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    ${parseFloat(p.min_amount).toLocaleString()} - ${parseFloat(p.max_amount).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* --- ADD MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs px-4">
          <div className="w-full max-w-md glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 p-6 animate-scale-in">
            <div className="flex justify-between items-center border-b border-slate-200/30 pb-3 mb-5">
              <h3 className="font-bold text-lg">Spawn Loan Product</h3>
              <button onClick={() => setShowAddModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>
            <form onSubmit={handleAddProduct} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Product Name</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  className="input-field text-sm" 
                  placeholder="e.g. Home Loan" 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Interest Rate (%)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={rate} 
                  onChange={(e) => setRate(e.target.value)} 
                  className="input-field text-sm" 
                  placeholder="e.g. 8.50" 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Max Tenure (Months)</label>
                <input 
                  type="number" 
                  value={tenure} 
                  onChange={(e) => setTenure(e.target.value)} 
                  className="input-field text-sm" 
                  placeholder="e.g. 180" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Min Amount ($)</label>
                  <input 
                    type="number" 
                    value={minAmt} 
                    onChange={(e) => setMinAmt(e.target.value)} 
                    className="input-field text-sm" 
                    placeholder="e.g. 10000" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Max Amount ($)</label>
                  <input 
                    type="number" 
                    value={maxAmt} 
                    onChange={(e) => setMaxAmt(e.target.value)} 
                    className="input-field text-sm" 
                    placeholder="e.g. 5000000" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Description</label>
                <textarea 
                  value={desc} 
                  onChange={(e) => setDesc(e.target.value)} 
                  rows="2" 
                  className="input-field text-sm resize-none" 
                  placeholder="Details of the product features..." 
                />
              </div>
              <button 
                type="submit" 
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm rounded-lg transition-all shadow-md shadow-violet-500/10 cursor-pointer"
              >
                Spawn Configuration
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
