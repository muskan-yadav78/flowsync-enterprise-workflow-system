import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, TrendingUp, Users, Cpu, FileText, CheckCircle } from 'lucide-react';

const Landing = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Navbar Header */}
      <header className="h-20 flex items-center justify-between px-6 lg:px-12 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-md">
            E
          </div>
          <span className="font-display font-bold text-xl tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400">
            EWLOS Bank
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="px-4.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
            Sign In
          </Link>
          <Link to="/register" className="px-5 py-2 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-lg shadow-lg shadow-violet-600/20 hover:shadow-violet-600/30 transition-all">
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 lg:py-32 max-w-4xl mx-auto animate-slide-up">
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400 border border-violet-200 dark:border-violet-850/50 mb-6">
          Enterprise Loan Origination Platform
        </span>
        <h1 className="font-display font-extrabold text-4xl md:text-6xl tracking-tight leading-tight text-slate-900 dark:text-white">
          Digitized Workflows for{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400">
            Modern Corporate Lending
          </span>
        </h1>
        <p className="mt-6 text-lg text-slate-500 dark:text-slate-400 max-w-2xl">
          Apply, verify, and approve loan contracts securely in one unified portal. Designed with multi-level RBAC authorization, instant amortization logging, and detailed analytics.
        </p>
        <div className="mt-10 flex flex-wrap gap-4 justify-center">
          <Link to="/register" className="px-8 py-3.5 text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 rounded-xl shadow-xl shadow-violet-600/25 transition-all">
            Create Customer Account
          </Link>
          <Link to="/login" className="px-8 py-3.5 text-base font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all">
            Staff Portal Login
          </Link>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="px-6 lg:px-12 py-16 bg-white dark:bg-slate-900 border-y border-slate-200/50 dark:border-slate-800/50 transition-colors">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-center font-display font-bold text-2xl md:text-3xl mb-12">
            Why Enterprise Workflow & Loan Origination (EWLOS)?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50">
              <div className="w-12 h-12 rounded-lg bg-violet-100 dark:bg-violet-950/50 flex items-center justify-center text-violet-600 dark:text-violet-400 mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Automated RBAC Security</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Role-based access locks down folders and actions. Customer requests escalate automatically from Loan Officers to Managers.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50">
              <div className="w-12 h-12 rounded-lg bg-indigo-100 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Real-time EMI Calculations</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Customers calculate monthly interest repayments. Managers approve loans, triggering database transaction schedule generations.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50">
              <div className="w-12 h-12 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Audit Trails & Logs</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Every request action (login, profile updates, approvals, uploads) compiles IP, user agents, and timeline details.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="h-16 flex items-center justify-between px-6 lg:px-12 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-400 bg-slate-50 dark:bg-slate-950">
        <span>&copy; {new Date().getFullYear()} EWLOS Bank. All Rights Reserved.</span>
        <span>A Secure College Project Portfolio Demonstration.</span>
      </footer>
    </div>
  );
};

export default Landing;
