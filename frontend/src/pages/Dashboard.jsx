import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  FileText, Plus, Eye, CheckCircle2, AlertTriangle, 
  Hourglass, XCircle, ArrowUpRight, Award, ShieldAlert,
  Building, Users2, Calendar
} from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loans, setLoans] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [stats, setStats] = useState({ draft: 0, review: 0, approved: 0, rejected: 0 });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        // Fetch loans list
        const loanResponse = await api.get('/loans', { params: { limit: 20 } });
        setLoans(loanResponse.data.loans);

        // Fetch analytics metrics if Manager or Admin
        if (user.role === 'Manager' || user.role === 'Admin') {
          const analyticResponse = await api.get('/reports/analytics');
          setAnalytics(analyticResponse.data);
        }

        // Calculate simple counts for statistics
        const allLoans = loanResponse.data.loans;
        setStats({
          draft: allLoans.filter(l => l.status === 'Draft').length,
          review: allLoans.filter(l => ['Submitted', 'Under_Review', 'Pending_Officer', 'Pending_Manager', 'Changes_Requested'].includes(l.status)).length,
          approved: allLoans.filter(l => l.status === 'Approved').length,
          rejected: allLoans.filter(l => l.status === 'Rejected').length,
        });

      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  const handleLoanClick = (loanId) => {
    navigate(`/loans/${loanId}`);
  };

  const getStatusBadge = (status) => {
    const styles = {
      Draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
      Submitted: 'bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30',
      Under_Review: 'bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400 border border-purple-100 dark:border-purple-900/30',
      Pending_Officer: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-950/20 dark:text-yellow-400 border border-yellow-100 dark:border-yellow-900/30',
      Pending_Manager: 'bg-orange-50 text-orange-700 dark:bg-orange-950/20 dark:text-orange-400 border border-orange-100 dark:border-orange-900/30',
      Approved: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30',
      Rejected: 'bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30',
      Changes_Requested: 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30',
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${styles[status] || styles.Draft}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-600"></div>
      </div>
    );
  }

  // --- RENDERING PORTALS ---

  // 1. CUSTOMER PORTAL
  const renderCustomerDashboard = () => (
    <div className="space-y-8 animate-slide-up">
      {/* Welcome Banner */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl shadow-indigo-600/10">
        <div>
          <h2 className="font-display font-bold text-2xl md:text-3xl">Hello, {user.name}!</h2>
          <p className="text-violet-100 text-sm mt-1 max-w-lg">
            Track your borrowing applications, calculate loan options dynamically, or submit documents to our verify agents.
          </p>
        </div>
        <Link 
          to="/apply" 
          className="px-5 py-3 rounded-xl bg-white text-violet-700 font-semibold text-sm hover:bg-slate-100 transition-all shadow-md inline-flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Apply for Loan
        </Link>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        <div className="glass-card p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-slate-150 dark:bg-slate-850 flex items-center justify-center text-slate-500">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Drafts</p>
            <h4 className="text-xl font-bold">{stats.draft}</h4>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Hourglass className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Pending Review</p>
            <h4 className="text-xl font-bold text-amber-600 dark:text-amber-400">{stats.review}</h4>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Approved Loans</p>
            <h4 className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{stats.approved}</h4>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Rejected</p>
            <h4 className="text-xl font-bold text-rose-600 dark:text-rose-400">{stats.rejected}</h4>
          </div>
        </div>
      </div>

      {/* Applications List */}
      <div className="glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
          <h3 className="font-display font-bold text-lg">My Loan Requests</h3>
          <span className="text-xs text-slate-400 font-medium">Showing latest applications</span>
        </div>
        
        {loans.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-25" />
            <p className="text-sm">You haven't applied for any loans yet.</p>
            <Link to="/apply" className="text-violet-600 dark:text-violet-400 font-semibold hover:underline text-xs mt-2 inline-block">Apply Now</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4">Application ID</th>
                  <th className="px-6 py-4">Loan Type</th>
                  <th className="px-6 py-4">Amount Requested</th>
                  <th className="px-6 py-4">Tenure</th>
                  <th className="px-6 py-4">Monthly EMI</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/40 text-sm">
                {loans.map(loan => (
                  <tr key={loan.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-semibold">#EW-LN-{loan.id}</td>
                    <td className="px-6 py-4 font-semibold">{loan.loan_type_name}</td>
                    <td className="px-6 py-4 font-semibold">${parseFloat(loan.amount_requested).toLocaleString()}</td>
                    <td className="px-6 py-4 text-slate-400">{loan.tenure_months} Months</td>
                    <td className="px-6 py-4 font-medium">${parseFloat(loan.monthly_emi || 0).toLocaleString()}</td>
                    <td className="px-6 py-4">{getStatusBadge(loan.status)}</td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleLoanClick(loan.id)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // 2. STAFF PORTAL (OFFICER & MANAGER)
  const renderStaffDashboard = () => (
    <div className="space-y-8 animate-slide-up">
      {/* Summary KPI Panel (Manager Only) */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Approved Value</p>
            <h3 className="text-2xl font-bold mt-2 text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400">
              ${parseFloat(analytics.summary.approvedAmount).toLocaleString()}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">{analytics.summary.approvedLoans} loans fully sanctioned</p>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Under Evaluation</p>
            <h3 className="text-2xl font-bold mt-2 text-amber-600 dark:text-amber-400">
              {analytics.summary.pendingLoans}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Awaiting verification signatures</p>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Approval Success Ratio</p>
            <h3 className="text-2xl font-bold mt-2 text-emerald-600">
              {analytics.summary.approvalRatio}%
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">{analytics.summary.approvedLoans} approvals / {analytics.summary.rejectedLoans} rejections</p>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Submissions</p>
            <h3 className="text-2xl font-bold mt-2">
              {analytics.summary.totalApplications}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Overall portal database volume</p>
          </div>
        </div>
      )}

      {/* Analytics Charts (Manager Only) */}
      {analytics && (
        <div className="grid md:grid-cols-3 gap-6">
          {/* Monthly Loans Trend Chart */}
          <div className="md:col-span-2 glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <h3 className="font-display font-bold text-md mb-6">Monthly Lending Volume (Approved)</h3>
            <div className="h-64">
              <Bar 
                data={{
                  labels: analytics.monthlyLoans.map(d => d.month),
                  datasets: [{
                    label: 'Loan Value ($)',
                    data: analytics.monthlyLoans.map(d => parseFloat(d.amount)),
                    backgroundColor: 'rgba(109, 40, 217, 0.75)',
                    borderRadius: 6,
                  }]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { grid: { color: 'rgba(0,0,0,0.05)' } } }
                }}
              />
            </div>
          </div>

          {/* Categories Chart */}
          <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <h3 className="font-display font-bold text-md mb-6">Distribution by Categories</h3>
            <div className="h-64 flex items-center justify-center">
              <Doughnut 
                data={{
                  labels: analytics.categories.map(c => c.category),
                  datasets: [{
                    data: analytics.categories.map(c => c.count),
                    backgroundColor: [
                      '#6d28d9', '#059669', '#d97706', '#be123c'
                    ],
                    borderWidth: 0,
                  }]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 15 } } }
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Review Task List */}
      <div className="glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200/50 dark:border-slate-800/50 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-lg">Evaluation Pipelines</h3>
            <p className="text-xs text-slate-400 mt-0.5">Manage credit check files assigned to your branch</p>
          </div>
          {/* Status Filter */}
          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none"
            >
              <option value="">All Pipelines</option>
              <option value="Submitted">Submitted</option>
              <option value="Under_Review">Under Review</option>
              <option value="Pending_Officer">Pending Officer</option>
              <option value="Pending_Manager">Pending Manager</option>
              <option value="Changes_Requested">Changes Requested</option>
            </select>
          </div>
        </div>

        {loans.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-emerald-500 opacity-75" />
            <p className="text-sm font-semibold">Inbox Zero!</p>
            <p className="text-xs text-slate-400 mt-1">No pending loan application reviews at this branch.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4">Application ID</th>
                  <th className="px-6 py-4">Customer Name</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Sanction Amount</th>
                  <th className="px-6 py-4">EMI Value</th>
                  <th className="px-6 py-4">Assigned To</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Review Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/40 text-sm">
                {loans
                  .filter(l => !filterStatus || l.status === filterStatus)
                  .map(loan => (
                    <tr key={loan.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                      <td className="px-6 py-4 font-mono font-semibold">#EW-LN-{loan.id}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold">{loan.customer_name}</div>
                        <div className="text-[10px] text-slate-400">{loan.customer_email}</div>
                      </td>
                      <td className="px-6 py-4 font-medium">{loan.loan_type_name}</td>
                      <td className="px-6 py-4 font-semibold">${parseFloat(loan.amount_requested).toLocaleString()}</td>
                      <td className="px-6 py-4 text-slate-400">${parseFloat(loan.monthly_emi || 0).toLocaleString()}/mo</td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-slate-400 font-medium">
                          {user.role === 'Loan Officer' ? (loan.officer_name || 'Unassigned') : (loan.manager_name || 'Unassigned')}
                        </span>
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(loan.status)}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleLoanClick(loan.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium text-xs shadow-md shadow-violet-500/10 transition-all inline-flex items-center gap-1 cursor-pointer"
                        >
                          Evaluate <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // 3. ADMIN PORTAL
  const renderAdminDashboard = () => (
    <div className="space-y-8 animate-slide-up">
      {/* Welcome & Admin stats */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-violet-100 dark:bg-violet-950/50 flex items-center justify-center text-violet-600 dark:text-violet-400">
            <Building className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Active Branches</p>
            <h3 className="text-2xl font-bold mt-0.5">3 Branches</h3>
            <Link to="/admin/branches" className="text-xs text-violet-600 hover:underline">Manage branches</Link>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Users2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Staff & User Logs</p>
            <h3 className="text-2xl font-bold mt-0.5">Registered</h3>
            <Link to="/admin/users" className="text-xs text-violet-600 hover:underline">Manage profiles</Link>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Security Trails</p>
            <h3 className="text-2xl font-bold mt-0.5">Logs Active</h3>
            <Link to="/admin/logs" className="text-xs text-violet-600 hover:underline">View audit records</Link>
          </div>
        </div>
      </div>

      {/* Main Admin Overview Panel */}
      <div className="p-8 rounded-3xl bg-slate-900 text-white flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800 shadow-xl">
        <div>
          <h2 className="font-display font-bold text-2xl flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-violet-400" /> Admin Controls Active
          </h2>
          <p className="text-slate-400 text-sm mt-2 max-w-xl">
            You have full authorization capabilities. You can manage internal bank staffs (Officers, Managers), add physical branches, edit loan product interest rates, and review the security audit logs trail.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/users" className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 font-semibold text-xs rounded-xl shadow-md cursor-pointer transition-all">
            Configure Staff Accounts
          </Link>
        </div>
      </div>

      {/* Quick list of latest application statuses */}
      <div className="glass-card rounded-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200/50 dark:border-slate-800/50">
          <h3 className="font-display font-bold text-lg">System-Wide Loan Records</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-4">Application ID</th>
                <th className="px-6 py-4">Customer Name</th>
                <th className="px-6 py-4">Loan Type</th>
                <th className="px-6 py-4">Sanction Amount</th>
                <th className="px-6 py-4">EMI</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/40 text-sm">
              {loans.map(loan => (
                <tr key={loan.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                  <td className="px-6 py-4 font-mono font-semibold">#EW-LN-{loan.id}</td>
                  <td className="px-6 py-4 font-semibold">{loan.customer_name}</td>
                  <td className="px-6 py-4">{loan.loan_type_name}</td>
                  <td className="px-6 py-4 font-semibold">${parseFloat(loan.amount_requested).toLocaleString()}</td>
                  <td className="px-6 py-4 font-medium">${parseFloat(loan.monthly_emi || 0).toLocaleString()}</td>
                  <td className="px-6 py-4">{getStatusBadge(loan.status)}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleLoanClick(loan.id)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {user.role === 'Customer' && renderCustomerDashboard()}
      {(user.role === 'Loan Officer' || user.role === 'Manager') && renderStaffDashboard()}
      {user.role === 'Admin' && renderAdminDashboard()}
    </>
  );
};

export default Dashboard;
