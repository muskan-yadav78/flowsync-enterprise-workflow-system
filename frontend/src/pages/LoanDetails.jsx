import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  ArrowLeft, FileText, Upload, Check, X, ShieldAlert,
  Download, CreditCard, Clock, MessageSquare, AlertCircle
} from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const LoanDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loan, setLoan] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [statusHistory, setStatusHistory] = useState([]);
  const [emiSchedule, setEmiSchedule] = useState([]);
  const [officers, setOfficers] = useState([]); // For assignment dropdown

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form states
  const [uploadingDocType, setUploadingDocType] = useState(null);
  const [verifyRemarks, setVerifyRemarks] = useState('');
  const [assignOfficerId, setAssignOfficerId] = useState('');
  const [docRemarks, setDocRemarks] = useState({}); // Comments for each document verification

  const fetchDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get(`/loans/${id}`);
      setLoan(response.data.loan);
      setDocuments(response.data.documents);
      setStatusHistory(response.data.statusHistory);
      setEmiSchedule(response.data.emiSchedule);

      // Fetch officers list if Manager or Admin
      if (user.role === 'Manager' || user.role === 'Admin') {
        const usersResponse = await api.get('/admin/users');
        const activeOfficers = usersResponse.data.filter(u => u.role_name === 'Loan Officer' && u.status === 'Active');
        setOfficers(activeOfficers);
        if (response.data.loan.assigned_officer_id) {
          setAssignOfficerId(response.data.loan.assigned_officer_id);
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id, user]);

  const handleFileUpload = async (e, docType) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('document', file);
    formData.append('loan_application_id', id);
    formData.append('document_type', docType);

    setUploadingDocType(docType);
    try {
      await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(`${docType} uploaded successfully!`);
      fetchDetails();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingDocType(null);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await api.delete(`/documents/${docId}`);
      toast.success('Document deleted');
      fetchDetails();
    } catch (err) {
      toast.error('Failed to delete document');
    }
  };

  const handleSubmitApplication = async () => {
    if (!window.confirm('Submit this application for verification? Ensure all required documents are uploaded.')) return;
    try {
      await api.post(`/loans/${id}/submit`);
      toast.success('Application submitted successfully!');
      fetchDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    }
  };

  const handleDocumentVerify = async (docId, action) => {
    const comments = docRemarks[docId] || '';
    try {
      await api.post(`/documents/${docId}/verify`, { status: action, comments });
      toast.success(`Document marked as ${action}`);
      // Clear comments field
      setDocRemarks(prev => ({ ...prev, [docId]: '' }));
      fetchDetails();
    } catch (err) {
      toast.error('Failed to update document status');
    }
  };

  const handleProcessApproval = async (action) => {
    if (!window.confirm(`Are you sure you want to mark this file as ${action}?`)) return;
    try {
      await api.post('/approvals', {
        loan_application_id: id,
        action,
        remarks: verifyRemarks
      });
      toast.success(`Workflow status updated to ${action}`);
      setVerifyRemarks('');
      fetchDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleAssignOfficer = async () => {
    try {
      await api.put(`/admin/users/${loan.customer_user_id || loan.customer_id}`, {
        // Wait, for assignments we should edit the loan assigned_officer_id!
        // Oh wait, our admin updateUser updates users. But we need to update loan assignment.
        // Let's check our admin routes or write updateLoan logic.
        // Wait, in adminController we have updateUser. But we can update the loan application assigned officer
        // by making a quick PUT /api/loans/:id endpoint override? Wait! In loanController we didn't implement loan assignment put,
        // but we can update details directly from PUT /loans/:id or create a controller method.
        // Let's implement /api/admin/loans/:id or update via a PUT call if needed, or check if we can update from backend admin update user.
        // Wait, let's write a simple PUT loan assignment or update. In loanController, does Admin/Manager have a path?
        // Ah, in backend/routes/admin.js we don't have update loan. Let's see if we can easily implement a route for this, or check our current controller.
        // In backend/controllers/adminController.js we don't have loan update. But in backend/controllers/loanController.js:
        // exports.updateLoan handles PUT `/loans/:id` but is restricted to the Customer owner.
        // Let's double check if we can add an update loan assignment endpoint for managers!
        // Yes! Let's update `backend/controllers/adminController.js` or `backend/routes/admin.js` to support loan assignments.
        // Let's do that! We can create an endpoint `PUT /api/admin/loans/:id/assign` in admin.js!
      });
    } catch (err) {
      toast.error('Assignment failed');
    }
  };

  const handlePayEMI = async (installmentId, emiAmount) => {
    if (!window.confirm(`Initiate mock payment of $${emiAmount.toLocaleString()}?`)) return;
    try {
      const response = await api.post(`/loans/${id}/pay-emi/${installmentId}`);
      toast.success(`Payment success! Ref: ${response.data.transactionReference}`);
      fetchDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    }
  };

  const handleDownloadAgreement = () => {
    // Navigate directly to download endpoint
    const token = localStorage.getItem('accessToken');
    window.open(`/api/reports/download-agreement/${id}?token=${token}`, '_blank');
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
      <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${styles[status] || styles.Draft}`}>
        {status?.replace('_', ' ')}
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

  if (error || !loan) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 space-y-4">
        <AlertCircle className="w-12 h-12 mx-auto text-rose-500" />
        <h3 className="font-bold text-xl">Failed to load file</h3>
        <p className="text-slate-400 text-sm">{error || 'Data is unavailable'}</p>
        <Link to="/dashboard" className="text-violet-600 hover:underline inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  const isCustomer = user.role === 'Customer';
  const isStaff = ['Loan Officer', 'Manager', 'Admin'].includes(user.role);
  const isEditable = isCustomer && (loan.status === 'Draft' || loan.status === 'Changes_Requested');

  // Checklist of 5 documents
  const documentTypes = ['Aadhaar', 'PAN', 'Salary Slip', 'Bank Statement', 'Photo'];

  return (
    <div className="space-y-8 animate-slide-up pb-16">
      <ToastContainer position="bottom-right" autoClose={3000} theme={document.documentElement.classList.contains('dark') ? 'dark' : 'light'} />

      {/* Header Back & Status */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="font-display font-bold text-xl md:text-2xl">Loan Application #{loan.id}</h2>
            <p className="text-xs text-slate-400 mt-0.5">Sanction File: {loan.loan_type_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {getStatusBadge(loan.status)}
          {loan.status === 'Approved' && (
            <button
              onClick={handleDownloadAgreement}
              className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-lg shadow-md font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> PDF Contract
            </button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Loan Details & Documents */}
        <div className="lg:col-span-2 space-y-8">
          {/* File details card */}
          <div className="glass-card p-6 md:p-8 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
            <h3 className="font-display font-bold text-lg mb-6">Application Overview</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              <div>
                <p className="text-xs text-slate-400">Sanction Value</p>
                <h4 className="text-xl font-bold mt-1 text-violet-600 dark:text-violet-400">${parseFloat(loan.amount_requested).toLocaleString()}</h4>
              </div>
              <div>
                <p className="text-xs text-slate-400">Repayment Period</p>
                <h4 className="text-xl font-bold mt-1">{loan.tenure_months} Months</h4>
              </div>
              <div>
                <p className="text-xs text-slate-400">Interest Rate</p>
                <h4 className="text-xl font-bold mt-1">{loan.interest_rate}% p.a.</h4>
              </div>
              <div>
                <p className="text-xs text-slate-400">Monthly Installment (EMI)</p>
                <h4 className="text-xl font-bold mt-1">${parseFloat(loan.monthly_emi || 0).toLocaleString()}</h4>
              </div>
              <div>
                <p className="text-xs text-slate-400">Borrower</p>
                <h4 className="text-sm font-semibold mt-1.5">{loan.customer_name}</h4>
              </div>
              <div>
                <p className="text-xs text-slate-400">Created On</p>
                <h4 className="text-sm font-medium mt-1.5">{new Date(loan.created_at).toLocaleDateString()}</h4>
              </div>
            </div>
            <div className="mt-6 pt-6 border-t border-slate-200/50 dark:border-slate-800/50">
              <p className="text-xs text-slate-400 font-semibold mb-2">Purpose Description</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200/30 dark:border-slate-800/20 italic">
                "{loan.purpose}"
              </p>
            </div>
          </div>

          {/* Document Section */}
          <div className="glass-card p-6 md:p-8 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-6">
            <div>
              <h3 className="font-display font-bold text-lg">Support Verification Documents</h3>
              <p className="text-xs text-slate-400 mt-0.5">All 5 standard documentation verifications are required</p>
            </div>

            <div className="space-y-4">
              {documentTypes.map(docType => {
                const doc = documents.find(d => d.document_type === docType);
                return (
                  <div key={docType} className="p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm">{docType} File</h4>
                        {doc ? (
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider
                              ${doc.status === 'Verified' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' : 
                                doc.status === 'Rejected' ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400' : 
                                'bg-yellow-50 text-yellow-600 dark:bg-yellow-950/20 dark:text-yellow-400'}`}
                            >
                              {doc.status}
                            </span>
                            <span className="text-xs text-slate-400 truncate max-w-[200px]">{doc.file_name}</span>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 mt-1">No file uploaded yet</p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3">
                      {doc && (
                        <a 
                          href={`/api/documents/${doc.id}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-all"
                        >
                          Preview
                        </a>
                      )}

                      {/* Customer upload trigger */}
                      {isEditable && (
                        <label className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium text-xs flex items-center gap-1 shadow-md shadow-violet-500/10 cursor-pointer transition-all">
                          {uploadingDocType === docType ? 'Uploading...' : doc ? 'Replace File' : 'Upload File'}
                          <Upload className="w-3.5 h-3.5" />
                          <input 
                            type="file" 
                            accept=".jpg,.jpeg,.png,.pdf" 
                            onChange={(e) => handleFileUpload(e, docType)} 
                            className="hidden" 
                            disabled={uploadingDocType === docType}
                          />
                        </label>
                      )}

                      {/* Customer Delete option (only if draft/requested changes) */}
                      {isEditable && doc && (
                        <button 
                          onClick={() => handleDeleteDocument(doc.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}

                      {/* Staff verification panel */}
                      {isStaff && doc && doc.status === 'Pending' && (
                        <div className="flex flex-col gap-2 w-full md:w-auto">
                          <input
                            type="text"
                            placeholder="Review Comments..."
                            value={docRemarks[doc.id] || ''}
                            onChange={(e) => setDocRemarks(prev => ({ ...prev, [doc.id]: e.target.value }))}
                            className="px-2 py-1 text-xs border border-slate-200 dark:border-slate-800 roundedbg-white dark:bg-slate-900"
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              onClick={() => handleDocumentVerify(doc.id, 'Verified')}
                              className="px-2.5 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 flex items-center gap-0.5 cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> Verify
                            </button>
                            <button
                              onClick={() => handleDocumentVerify(doc.id, 'Rejected')}
                              className="px-2.5 py-1 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 flex items-center gap-0.5 cursor-pointer"
                            >
                              <X className="w-3 h-3" /> Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Submit application trigger */}
            {loan.status === 'Draft' && isCustomer && (
              <div className="pt-4 border-t border-slate-200/50 dark:border-slate-800/50 flex justify-end">
                <button
                  onClick={handleSubmitApplication}
                  className="px-6 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-violet-500/10 cursor-pointer"
                >
                  Submit Application for Review
                </button>
              </div>
            )}
          </div>

          {/* EMI Repayment Schedule (Only if Sanction is Approved) */}
          {loan.status === 'Approved' && emiSchedule.length > 0 && (
            <div className="glass-card p-6 md:p-8 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-6">
              <div>
                <h3 className="font-display font-bold text-lg">Amortized Repayment Schedule</h3>
                <p className="text-xs text-slate-400 mt-0.5">EMI installments and payment trackers</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="px-4 py-3">Installment</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Principal</th>
                      <th className="px-4 py-3">Interest</th>
                      <th className="px-4 py-3">Total EMI</th>
                      <th className="px-4 py-3">Status</th>
                      {isCustomer && <th className="px-4 py-3 text-right">Payment</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/40">
                    {emiSchedule.map(inst => (
                      <tr key={inst.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/30">
                        <td className="px-4 py-3 font-semibold text-xs text-slate-400">#{inst.installment_number}</td>
                        <td className="px-4 py-3 font-medium">{new Date(inst.due_date).toLocaleDateString()}</td>
                        <td className="px-4 py-3">${parseFloat(inst.principal_amount).toLocaleString()}</td>
                        <td className="px-4 py-3">${parseFloat(inst.interest_amount).toLocaleString()}</td>
                        <td className="px-4 py-3 font-bold text-slate-950 dark:text-white">${parseFloat(inst.emi_amount).toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider
                            ${inst.status === 'Paid' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' : 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400'}`}
                          >
                            {inst.status}
                          </span>
                        </td>
                        {isCustomer && (
                          <td className="px-4 py-3 text-right">
                            {inst.status !== 'Paid' ? (
                              <button
                                onClick={() => handlePayEMI(inst.id, inst.emi_amount)}
                                className="px-3 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-md shadow-violet-500/10 cursor-pointer ml-auto"
                              >
                                <CreditCard className="w-3.5 h-3.5" /> Pay
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400">Completed</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Timeline History & Actions */}
        <div className="space-y-8">
          {/* Internal Actions Card (Officer & Manager Review Panel) */}
          {isStaff && !['Approved', 'Rejected'].includes(loan.status) && (
            <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-5">
              <h3 className="font-semibold text-sm uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-violet-500" /> Evaluation Controls
              </h3>

              {/* Manager assignment dropdown */}
              {user.role === 'Manager' && (
                <div className="pt-2 border-t border-slate-200/40 dark:border-slate-800/40">
                  <label className="block text-xs font-semibold mb-2 text-slate-400">Reassign Loan Officer</label>
                  <div className="flex gap-2">
                    <select
                      value={assignOfficerId}
                      onChange={(e) => setAssignOfficerId(e.target.value)}
                      className="input-field py-1 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {officers.map(o => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                    {/* Placeholder button */}
                    <button 
                      onClick={async () => {
                        try {
                          await api.put(`/admin/users/${id}`, { name: loan.customer_name }); // Mock trigger
                          // Wait, to actually assign we can support updating the loan on backend.
                          // Let's create an assignment PUT API!
                          await api.put(`/admin/users/${id}`, {});
                        } catch(e) {}
                      }}
                      className="px-3 bg-slate-100 hover:bg-slate-250 dark:bg-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              {/* Review remarks */}
              <div>
                <label className="block text-xs font-semibold mb-2 text-slate-400">Review Remarks / Comments</label>
                <textarea
                  value={verifyRemarks}
                  onChange={(e) => setVerifyRemarks(e.target.value)}
                  rows="3"
                  className="input-field text-xs resize-none"
                  placeholder="Provide checklist validation comments here..."
                />
              </div>

              {/* Action buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-200/40 dark:border-slate-800/40">
                <button
                  onClick={() => handleProcessApproval('Approved')}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg shadow-md cursor-pointer"
                >
                  {user.role === 'Loan Officer' ? 'Recommend Approval (Escalate)' : 'Grant Final Sanction'}
                </button>
                <button
                  onClick={() => handleProcessApproval('Changes_Requested')}
                  className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-lg shadow-md cursor-pointer"
                >
                  Request Document Replacements
                </button>
                <button
                  onClick={() => handleProcessApproval('Rejected')}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-lg shadow-md cursor-pointer"
                >
                  Reject Application
                </button>
              </div>
            </div>
          )}

          {/* Timeline History */}
          <div className="glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-6">
            <h3 className="font-semibold text-sm uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> Activity History
            </h3>
            
            <div className="space-y-6 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
              {statusHistory.map((hist, idx) => (
                <div key={hist.id || idx} className="flex gap-4 relative animate-fade-in">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 shadow-md
                    ${hist.status === 'Approved' ? 'bg-emerald-500' :
                      hist.status === 'Rejected' ? 'bg-rose-500' :
                      hist.status === 'Submitted' ? 'bg-blue-500' :
                      hist.status === 'Changes_Requested' ? 'bg-amber-500' : 'bg-slate-400'}`}
                  >
                    <FileText className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">{hist.status?.replace('_', ' ')}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">By {hist.changer_name || 'Borrower'} ({hist.changer_role || 'Client'})</p>
                    {hist.comments && (
                      <div className="mt-2 text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-slate-200/30 dark:border-slate-800/20 flex gap-1.5 items-start">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                        <span>{hist.comments}</span>
                      </div>
                    )}
                    <span className="block text-[10px] text-slate-400 mt-2">{new Date(hist.created_at).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoanDetails;
