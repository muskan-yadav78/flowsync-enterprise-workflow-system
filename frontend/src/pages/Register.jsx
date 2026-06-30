import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, ArrowLeft } from 'lucide-react';

const schema = yup.object().shape({
  name: yup.string().required('Name is required'),
  email: yup.string().email('Please enter a valid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  phone: yup.string().matches(/^\d{10}$/, 'Phone number must be exactly 10 digits').required('Phone is required'),
  address: yup.string().required('Address is required'),
  panNumber: yup.string().matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN Card format (e.g. ABCDE1234F)').required('PAN is required'),
  aadhaarNumber: yup.string().matches(/^\d{12}$/, 'Aadhaar must be exactly 12 digits').required('Aadhaar is required'),
  dateOfBirth: yup.string().required('Date of birth is required'),
  employmentStatus: yup.string().oneOf(['Salaried', 'Self-Employed', 'Unemployed']).required('Employment status is required'),
  monthlyIncome: yup.number().typeError('Income must be a number').min(0, 'Income cannot be negative').required('Monthly income is required'),
  monthlyExpenses: yup.number().typeError('Expenses must be a number').min(0, 'Expenses cannot be negative').required('Monthly expenses are required'),
});

const Register = () => {
  const { register: signup } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await signup(data);
      setSuccess('Account created successfully! Redirecting to login page...');
      setTimeout(() => {
        navigate('/login');
      }, 2500);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-6 py-12 flex items-center justify-center transition-colors duration-200">
      <div className="w-full max-w-2xl animate-scale-in">
        {/* Back Link */}
        <div className="mb-6 flex justify-between items-center">
          <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Landing
          </Link>
          <span className="text-xs text-slate-400">Borrower Registration</span>
        </div>

        {/* Card */}
        <div className="glass-card p-8 md:p-10 rounded-3xl border border-slate-200/50 dark:border-slate-800/50">
          <h2 className="font-display font-bold text-2xl mb-1 text-slate-950 dark:text-white">Create Borrower Profile</h2>
          <p className="text-slate-400 text-xs mb-8">Establish credentials and provide standard financial metrics for credit checks.</p>

          {error && (
            <div className="mb-6 p-4 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 flex items-start gap-3 text-rose-600 dark:text-rose-400 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400 text-sm">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-5">
              {/* Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Full Name</label>
                <input type="text" {...register('name')} className="input-field" placeholder="John Doe" />
                {errors.name && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.name.message}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Email Address</label>
                <input type="email" {...register('email')} className="input-field" placeholder="john.doe@example.com" />
                {errors.email && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.email.message}</p>}
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Password</label>
                <input type="password" {...register('password')} className="input-field" placeholder="••••••••" />
                {errors.password && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.password.message}</p>}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Phone Number</label>
                <input type="text" {...register('phone')} className="input-field" placeholder="10 Digit Number" />
                {errors.phone && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.phone.message}</p>}
              </div>

              {/* PAN */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">PAN Number (Format: ABCDE1234F)</label>
                <input type="text" {...register('panNumber')} className="input-field uppercase" placeholder="ABCDE1234F" />
                {errors.panNumber && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.panNumber.message}</p>}
              </div>

              {/* Aadhaar */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Aadhaar Number (12 Digits)</label>
                <input type="text" {...register('aadhaarNumber')} className="input-field" placeholder="12 Digit Identity Number" />
                {errors.aadhaarNumber && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.aadhaarNumber.message}</p>}
              </div>

              {/* DOB */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Date of Birth</label>
                <input type="date" {...register('dateOfBirth')} className="input-field text-slate-500" />
                {errors.dateOfBirth && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.dateOfBirth.message}</p>}
              </div>

              {/* Employment */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Employment Status</label>
                <select {...register('employmentStatus')} className="input-field text-slate-500">
                  <option value="Salaried">Salaried</option>
                  <option value="Self-Employed">Self-Employed</option>
                  <option value="Unemployed">Unemployed</option>
                </select>
                {errors.employmentStatus && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.employmentStatus.message}</p>}
              </div>

              {/* Income */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Monthly Income ($)</label>
                <input type="number" {...register('monthlyIncome')} className="input-field" placeholder="75000" />
                {errors.monthlyIncome && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.monthlyIncome.message}</p>}
              </div>

              {/* Expenses */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Monthly Expenses ($)</label>
                <input type="number" {...register('monthlyExpenses')} className="input-field" placeholder="25000" />
                {errors.monthlyExpenses && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.monthlyExpenses.message}</p>}
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-400">Full Permanent Address</label>
              <textarea {...register('address')} rows="3" className="input-field resize-none" placeholder="Street Address, City, State, ZIP Code" />
              {errors.address && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.address.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 rounded-lg shadow-lg shadow-violet-600/20 disabled:opacity-50 transition-all cursor-pointer mt-4"
            >
              {loading ? 'Creating Account...' : 'Submit Profile'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-400">
            Already have a borrower account?{' '}
            <Link to="/login" className="text-violet-600 dark:text-violet-400 font-semibold hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
