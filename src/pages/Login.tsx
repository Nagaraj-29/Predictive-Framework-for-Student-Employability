import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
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
      await login(email, password, 'student');
      navigate('/student/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Student@123456');
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto bg-white border border-slate-200 rounded-xl p-8 shadow-lg">
        <div className="flex items-start gap-2.5 mb-6">
          <GraduationCap className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-lg font-bold tracking-tight text-slate-900">PF-SECR</div>
            <div className="text-xs text-slate-500 leading-snug">
              Predictive Framework for Student Employability and Career Readiness
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Student Portal Sign In</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Access verified academic records, role-based employability evaluations, and your AI Career
          Preparation Hub.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="student-email" className="block text-sm font-medium text-slate-700 mb-1.5">
              Email Address
            </label>
            <input
              id="student-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@student.edu"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="student-password" className="block text-sm font-medium text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="student-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <div className="text-xs font-medium text-slate-500 mb-2.5">
            Demo Student Accounts (Password: <span className="font-mono">Student@123456</span>)
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('aarav.sharma@student.edu')}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer"
            >
              Aarav Sharma
              <span className="block text-slate-500 font-normal">Verified · High Readiness</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('rohan.verma@student.edu')}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors cursor-pointer"
            >
              Rohan Verma
              <span className="block text-slate-500 font-normal">Verified · Developing</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-xs text-slate-600">
          <span>
            New student?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
              Create account
            </Link>
          </span>
          <Link to="/admin/login" className="font-medium text-slate-700 hover:text-slate-900 hover:underline">
            Admin Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
