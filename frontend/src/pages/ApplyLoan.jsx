import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AlertCircle, HelpCircle, FileText, ArrowRight } from 'lucide-react';

const ApplyLoan = () => {
  const navigate = useNavigate();
  const [loanTypes, setLoanTypes] = useState([]);
  const [selectedType, setSelectedType] = useState(null);
  
  const [amount, setAmount] = useState('');
  const [tenure, setTenure] = useState('');
  const [purpose, setPurpose] = useState('');

  const [emi, setEmi] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch loan products
  useEffect(() => {
    const fetchLoanTypes = async () => {
      try {
        const response = await api.get('/admin/loan-types');
        // Filter out inactive products
        const activeTypes = response.data.filter(t => t.active);
        setLoanTypes(activeTypes);
        if (activeTypes.length > 0) {
          setSelectedType(activeTypes[0]);
          // Default limits init
          setAmount(activeTypes[0].min_amount);
          setTenure(Math.min(12, activeTypes[0].max_tenure_months));
        }
      } catch (err) {
        console.error('Failed to load loan types:', err);
        setError('Failed to fetch available loan products');
      }
    };
    fetchLoanTypes();
  }, []);

  // Update selected product rules
  const handleProductChange = (e) => {
    const product = loanTypes.find(t => t.id === parseInt(e.target.value));
    if (product) {
      setSelectedType(product);
      setAmount(product.min_amount);
      setTenure(Math.min(12, product.max_tenure_months));
    }
  };

  // Live EMI calculation
  useEffect(() => {
    if (selectedType && amount && tenure) {
      const p = parseFloat(amount);
      const r = parseFloat(selectedType.interest_rate) / 12 / 100;
      const n = parseInt(tenure);

      if (isNaN(p) || isNaN(n) || n <= 0) {
        setEmi(0);
        return;
      }

      if (r === 0) {
        setEmi(parseFloat((p / n).toFixed(2)));
      } else {
        const calculatedEmi = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        setEmi(parseFloat(calculatedEmi.toFixed(2)));
      }
    } else {
      setEmi(0);
    }
  }, [selectedType, amount, tenure]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedType || !amount || !tenure || !purpose) {
      return setError('All fields are required');
    }

    const p = parseFloat(amount);
    const n = parseInt(tenure);

    // Limit Checks
    if (p < parseFloat(selectedType.min_amount) || p > parseFloat(selectedType.max_amount)) {
      return setError(`Amount must be between $${parseFloat(selectedType.min_amount).toLocaleString()} and $${parseFloat(selectedType.max_amount).toLocaleString()}`);
    }

    if (n <= 0 || n > selectedType.max_tenure_months) {
      return setError(`Tenure must be between 1 and ${selectedType.max_tenure_months} months`);
    }

    setLoading(true);
    try {
      const response = await api.post('/loans', {
        loan_type_id: selectedType.id,
        amount_requested: p,
        tenure_months: n,
        purpose
      });
      
      const { loanId } = response.data;
      navigate(`/loans/${loanId}`);
    } catch (err) {
      setError(err.response?.data?.message || err || 'Failed to submit loan draft');
    } finally {
      setLoading(false);
    }
  };

  if (loanTypes.length === 0 && !error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-slide-up">
      {/* Title */}
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Apply for a New Loan</h2>
        <p className="text-slate-400 text-xs mt-1">Submit credit requests and calculate mock repayments</p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 flex items-start gap-3 text-rose-600 dark:text-rose-400 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6 items-start">
        {/* Form panel */}
        <form onSubmit={handleSubmit} className="md:col-span-2 glass-card p-6 md:p-8 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-6">
          <div className="space-y-4">
            {/* Product selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Select Loan Product</label>
              <select 
                value={selectedType?.id || ''} 
                onChange={handleProductChange}
                className="input-field"
              >
                {loanTypes.map(t => (
                  <option key={t.id} value={t.id}>{t.name} (Rate: {t.interest_rate}%)</option>
                ))}
              </select>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">
                Loan Amount ($) 
                <span className="normal-case text-[10px] text-slate-400 ml-1">
                  (Limit: ${parseFloat(selectedType?.min_amount || 0).toLocaleString()} - ${parseFloat(selectedType?.max_amount || 0).toLocaleString()})
                </span>
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input-field"
                placeholder="e.g. 500000"
              />
            </div>

            {/* Tenure */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">
                Repayment Tenure (Months)
                <span className="normal-case text-[10px] text-slate-400 ml-1">
                  (Max: {selectedType?.max_tenure_months} months)
                </span>
              </label>
              <input
                type="number"
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                className="input-field"
                placeholder="e.g. 180"
              />
            </div>

            {/* Purpose */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Purpose of Loan</label>
              <textarea
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                rows="3"
                className="input-field resize-none"
                placeholder="Provide detailed context (e.g. Purchase of a 3BHK Apartment in Central City)"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 rounded-lg shadow-lg shadow-violet-600/20 disabled:opacity-50 transition-all flex items-center justify-center gap-1 cursor-pointer"
          >
            {loading ? 'Creating Draft...' : 'Create Draft File'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Calculation summary info */}
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <h3 className="font-semibold text-sm uppercase text-slate-400 tracking-wider mb-4">Repayment Estimate</h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-400">Calculated Monthly Installment (EMI)</p>
                <h4 className="text-3xl font-extrabold text-violet-600 dark:text-violet-400 mt-1">${emi.toLocaleString()}</h4>
              </div>
              <span className="block w-full h-px bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Interest Rate</span>
                  <span className="font-semibold">{selectedType?.interest_rate}% p.a.</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Borrowing</span>
                  <span className="font-semibold">${parseFloat(amount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Amortization</span>
                  <span className="font-semibold">${(emi * parseInt(tenure || 0)).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/20 text-xs text-amber-700 dark:text-amber-400 flex gap-2">
            <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Next Steps:</span> Creating a draft reserves your calculation. You will be redirected to upload verification documents (Aadhaar, PAN, Salary slips, etc.) before final submission.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplyLoan;
