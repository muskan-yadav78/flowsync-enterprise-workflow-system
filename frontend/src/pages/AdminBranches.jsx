import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { GitBranch, Plus, X, AlertCircle } from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';

const AdminBranches = () => {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');

  const fetchBranches = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/admin/branches');
      setBranches(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch branches list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const handleAddBranch = async (e) => {
    e.preventDefault();
    if (!name || !code || !address) {
      return toast.error('All fields are required');
    }

    try {
      await api.post('/admin/branches', { name, branch_code: code, address });
      toast.success('Branch created successfully!');
      setShowAddModal(false);
      
      // Clear
      setName('');
      setCode('');
      setAddress('');
      
      fetchBranches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add branch');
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
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Branch Office configurations</h2>
          <p className="text-slate-400 text-xs mt-0.5">Define corporate branch networks and physical jurisdictions</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-lg shadow-md font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Branch Hub
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 flex items-start gap-3 text-rose-600 dark:text-rose-400 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid of branches */}
      <div className="grid md:grid-cols-3 gap-6">
        {branches.map(b => (
          <div key={b.id} className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-4 transition-card">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-violet-100 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <GitBranch className="w-5 h-5" />
              </div>
              <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                {b.branch_code}
              </span>
            </div>
            <div>
              <h4 className="font-bold text-md">{b.name}</h4>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">{b.address}</p>
            </div>
          </div>
        ))}
      </div>

      {/* --- ADD MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs px-4">
          <div className="w-full max-w-md glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 p-6 animate-scale-in">
            <div className="flex justify-between items-center border-b border-slate-200/30 pb-3 mb-5">
              <h3 className="font-bold text-lg">Spawn Branch Hub</h3>
              <button onClick={() => setShowAddModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>
            <form onSubmit={handleAddBranch} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Branch Name</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  className="input-field text-sm" 
                  placeholder="e.g. North Side Hub" 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Branch Identifier Code</label>
                <input 
                  type="text" 
                  value={code} 
                  onChange={(e) => setCode(e.target.value)} 
                  className="input-field text-sm uppercase" 
                  placeholder="e.g. NB002" 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Hub Address</label>
                <textarea 
                  value={address} 
                  onChange={(e) => setAddress(e.target.value)} 
                  rows="3" 
                  className="input-field text-sm resize-none" 
                  placeholder="Permanent Street Address..." 
                />
              </div>
              <button 
                type="submit" 
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm rounded-lg transition-all shadow-md shadow-violet-500/10 cursor-pointer"
              >
                Launch Hub
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBranches;
