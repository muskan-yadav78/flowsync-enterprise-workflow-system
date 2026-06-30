import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Settings, ShieldAlert, AlertCircle, Search } from 'lucide-react';

const AdminLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await api.get('/admin/audit-logs');
        setLogs(response.data);
      } catch (err) {
        console.error(err);
        setError('Failed to fetch system logs');
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
      </div>
    );
  }

  // Filter logs by search keyword
  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(search.toLowerCase()) ||
    (log.user_email && log.user_email.toLowerCase().includes(search.toLowerCase())) ||
    (log.details && log.details.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-8 animate-slide-up pb-16">
      {/* Title */}
      <div className="flex justify-between items-center flex-wrap gap-4 border-b border-slate-200/50 dark:border-slate-800/50 pb-5">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-rose-500" /> Security Audit Trail
          </h2>
          <p className="text-slate-400 text-xs mt-0.5">Chronological system action logs and administrative security trails</p>
        </div>
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search logs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10 text-xs py-1.5 w-64 bg-white dark:bg-slate-900"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 flex items-start gap-3 text-rose-600 dark:text-rose-400 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Logs Table */}
      <div className="glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Action Type</th>
                <th className="px-6 py-4">Triggered By</th>
                <th className="px-6 py-4">IP Address</th>
                <th className="px-6 py-4">Log Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/40 font-mono text-[11px]">
              {filteredLogs.map(l => (
                <tr key={l.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                  <td className="px-6 py-4 text-slate-400 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-200">{l.action}</td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-700 dark:text-slate-300">{l.user_name || 'System / Guest'}</div>
                    <div className="text-[9px] text-slate-400 mt-0.5">{l.user_email || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 text-slate-500">{l.ip_address || 'N/A'}</td>
                  <td className="px-6 py-4 text-slate-400 max-w-xs truncate" title={l.details}>
                    {l.details}
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400 font-sans">
                    No matching audit records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminLogs;
