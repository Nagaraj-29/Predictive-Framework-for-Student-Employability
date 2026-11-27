import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password, 'admin');
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillAdminDemo = () => {
    setEmail('admin@placement.edu');
    setPassword('Admin@123456');
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto bg-white border border-slate-200 rounded-xl p-8 shadow-lg">
        <div className="flex items-start gap-2.5 mb-6">
          <ShieldCheck className="w-6 h-6 text-slate-900 shrink-0 mt-0.5" />
          <div>
            <div className="text-lg font-bold tracking-tight text-slate-900">PF-SECR</div>
            <div className="text-xs text-slate-500 leading-snug">
              Predictive Framework for Student Employability and Career Readiness
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Placement Officer Portal
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Authorized administrative access for academic verification, cohort analytics, and ML
          model governance.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700 mb-1.5">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@placement.edu"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Verifying...' : 'Sign In as Admin'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <button
            type="button"
            onClick={fillAdminDemo}
            className="w-full px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer"
          >
            Fill Demo Officer Credentials
            <span className="block font-mono text-slate-500 mt-0.5">
              admin@placement.edu / Admin@123456
            </span>
          </button>
        </div>

        <div className="mt-6 text-center text-xs">
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">
            Back to Student Login
          </Link>
        </div>
      </div>
    </div>
  );
}
