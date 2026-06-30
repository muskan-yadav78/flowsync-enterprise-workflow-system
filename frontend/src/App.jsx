import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Public Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';

// Layout
import DashboardLayout from './layouts/DashboardLayout';

// Protected Pages
import Dashboard from './pages/Dashboard';
import ApplyLoan from './pages/ApplyLoan';
import LoanDetails from './pages/LoanDetails';
import EMICalculator from './pages/EMICalculator';
import ProfileSettings from './pages/ProfileSettings';

// Admin Pages
import AdminUsers from './pages/AdminUsers';
import AdminBranches from './pages/AdminBranches';
import AdminProducts from './pages/AdminProducts';
import AdminLogs from './pages/AdminLogs';

// ----- Protected Route Wrapper -----
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// ----- App -----
const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Protected Dashboard Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route
            path="apply"
            element={
              <ProtectedRoute allowedRoles={['Customer']}>
                <ApplyLoan />
              </ProtectedRoute>
            }
          />
          <Route path="loans/:id" element={<LoanDetails />} />
          <Route
            path="calculator"
            element={
              <ProtectedRoute allowedRoles={['Customer']}>
                <EMICalculator />
              </ProtectedRoute>
            }
          />
          <Route path="profile" element={<ProfileSettings />} />

          {/* Admin-only Routes */}
          <Route
            path="admin/users"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/branches"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminBranches />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/products"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/logs"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminLogs />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* 404 Fallback */}
        <Route
          path="*"
          element={
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 gap-4">
              <h1 className="font-display font-extrabold text-8xl text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-600">404</h1>
              <p className="text-slate-400 text-sm">Page not found.</p>
              <a href="/dashboard" className="px-5 py-2 bg-violet-600 text-white rounded-lg text-sm font-semibold hover:bg-violet-700 transition-colors">
                Back to Dashboard
              </a>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
