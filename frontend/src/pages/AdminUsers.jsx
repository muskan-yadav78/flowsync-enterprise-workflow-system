import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Plus, Pencil, Trash, X, AlertCircle } from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';

const AdminUsers = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [roles, setRoles] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [status, setStatus] = useState('Active');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const usersResponse = await api.get('/admin/users');
      setUsers(usersResponse.data);

      const branchesResponse = await api.get('/admin/branches');
      setBranches(branchesResponse.data);

      const rolesResponse = await api.get('/admin/roles');
      setRoles(rolesResponse.data);

    } catch (err) {
      console.error(err);
      setError('Failed to fetch user list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!name || !email || !password || !roleId) {
      return toast.error('Name, email, password and role are required');
    }

    try {
      await api.post('/admin/users', {
        name,
        email,
        password,
        role_id: parseInt(roleId),
        branch_id: branchId ? parseInt(branchId) : null
      });
      toast.success('Staff user created successfully!');
      setShowCreateModal(false);
      
      // Reset fields
      setName('');
      setEmail('');
      setPassword('');
      setRoleId('');
      setBranchId('');
      
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleEditOpen = (user) => {
    setSelectedUser(user);
    setName(user.name);
    setRoleId(user.role_id);
    setBranchId(user.branch_id || '');
    setStatus(user.status);
    setShowEditModal(true);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/users/${selectedUser.id}`, {
        name,
        role_id: parseInt(roleId),
        branch_id: branchId ? parseInt(branchId) : null,
        status
      });
      toast.success('User updated successfully!');
      setShowEditModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  };

  const handleDeactivate = async (userId) => {
    if (!window.confirm('Are you sure you want to deactivate this account? Deactivated users cannot log in.')) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      toast.success('User account deactivated successfully');
      fetchData();
    } catch (err) {
      toast.error('Failed to deactivate user');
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
      
      {/* Title */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Internal User Registry</h2>
          <p className="text-slate-400 text-xs mt-0.5">Manage banking officers, branch managers, and credentials</p>
        </div>
        <button
          onClick={() => {
            if (roles.length > 0) setRoleId(roles[0].id);
            setShowCreateModal(true);
          }}
          className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-lg shadow-md font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Provision Account
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 flex items-start gap-3 text-rose-600 dark:text-rose-400 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email Address</th>
                <th className="px-6 py-4">Role Assigned</th>
                <th className="px-6 py-4">Branch Office</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Created On</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/40">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                  <td className="px-6 py-4 font-semibold">{u.name}</td>
                  <td className="px-6 py-4 font-mono text-xs">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-600 dark:bg-violet-950/20 dark:text-violet-400 text-xs font-semibold">
                      {u.role_name}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-400 text-xs">{u.branch_name || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider
                      ${u.status === 'Active' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' : 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400'}`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-400 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleEditOpen(u)}
                        className="p-1.5 border border-slate-200 dark:border-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                        title="Edit User"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {u.status === 'Active' && u.id !== user.id && (
                        <button
                          onClick={() => handleDeactivate(u.id)}
                          className="p-1.5 border border-slate-200 dark:border-slate-850 hover:bg-rose-50 dark:hover:bg-rose-950/10 rounded-lg text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
                          title="Deactivate User"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- CREATE USER MODAL --- */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs px-4">
          <div className="w-full max-w-md glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 p-6 animate-scale-in">
            <div className="flex justify-between items-center border-b border-slate-200/30 pb-3 mb-5">
              <h3 className="font-bold text-lg">Provision Bank Account</h3>
              <button onClick={() => setShowCreateModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Full Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field text-sm" placeholder="e.g. Officer John" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Email Address</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field text-sm" placeholder="e.g. officer@ewlos.com" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Password</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field text-sm" placeholder="••••••••" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Role Title</label>
                <select value={roleId} onChange={(e) => setRoleId(e.target.value)} className="input-field text-sm">
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Branch Office Assignment</label>
                <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field text-sm">
                  <option value="">No Branch Assigned</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.branch_code})</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm rounded-lg transition-all shadow-md shadow-violet-500/10 cursor-pointer">
                Submit Account Provision
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT USER MODAL --- */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs px-4">
          <div className="w-full max-w-md glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 p-6 animate-scale-in">
            <div className="flex justify-between items-center border-b border-slate-200/30 pb-3 mb-5">
              <h3 className="font-bold text-lg">Modify Account Profile</h3>
              <button onClick={() => setShowEditModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>
            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Display Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Role Title</label>
                <select value={roleId} onChange={(e) => setRoleId(e.target.value)} className="input-field text-sm">
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Branch Office</label>
                <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field text-sm">
                  <option value="">No Branch Assigned</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.branch_code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-400">Status State</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field text-sm">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
              <button type="submit" className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm rounded-lg transition-all shadow-md shadow-violet-500/10 cursor-pointer">
                Save Profile Changes
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
