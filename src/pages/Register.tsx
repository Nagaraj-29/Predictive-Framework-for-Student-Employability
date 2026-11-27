import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { CareerRoleDefinition } from '../types';

export default function Register() {
  const [roles, setRoles] = useState<CareerRoleDefinition[]>([]);
  const [submitAcademicNow, setSubmitAcademicNow] = useState(true);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    primaryTargetRole: 'Software Developer',
    cgpa: '7.8',
    tenthPercentage: '82',
    twelfthPercentage: '80',
    attendancePercentage: '85',
    backlogs: '0',
    studentNote: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getCareerRoles()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setRoles(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await registerStudent({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        primaryTargetRole: form.primaryTargetRole,
        initialAcademic: submitAcademicNow
          ? {
              cgpa: Number(form.cgpa),
              tenthPercentage: Number(form.tenthPercentage),
              twelfthPercentage: Number(form.twelfthPercentage),
              attendancePercentage: Number(form.attendancePercentage),
              backlogs: Number(form.backlogs),
            }
          : null,
        studentNote: form.studentNote.trim() || undefined,
      });
      navigate('/student/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center px-4 py-10">
      <div className="max-w-xl w-full mx-auto bg-white border border-slate-200 rounded-xl p-8 shadow-lg">
        <div className="flex items-start gap-2.5 mb-6">
          <UserPlus className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-lg font-bold tracking-tight text-slate-900">PF-SECR</div>
            <div className="text-xs text-slate-500 leading-snug">
              Predictive Framework for Student Employability and Career Readiness
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Student Registration</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Create your account, select your primary target career role, and optionally submit your
          academic marks for administrator verification.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@university.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-pass" className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <input
                id="reg-pass"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700 mb-1.5">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-role" className="block text-sm font-medium text-slate-700 mb-1.5">
              Primary Target Career Role
            </label>
            <select
              id="reg-role"
              value={form.primaryTargetRole}
              onChange={(e) => setForm({ ...form, primaryTargetRole: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {(roles.length > 0
                ? roles.map((r) => r.name)
                : [
                    'Software Developer',
                    'Full Stack Developer',
                    'Frontend Developer',
                    'Backend Developer',
                    'Data Analyst',
                    'Data Scientist',
                    'Machine Learning Engineer',
                    'AI Engineer',
                    'Python Developer',
                    'Java Developer',
                    'Application Developer',
                    'Cloud Engineer',
                    'Cybersecurity Analyst',
                    'Database Administrator',
                    'Business Analyst',
                  ]
              ).map((roleName) => (
                <option key={roleName} value={roleName}>
                  {roleName}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 border-t border-slate-200">
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={submitAcademicNow}
                onChange={(e) => setSubmitAcademicNow(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300"
              />
              <span>Submit Academic Marks for Admin Verification Now</span>
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Submitted marks enter status &quot;Pending Admin Verification&quot; and cannot be used
              for ML predictions until approved by a placement officer.
            </p>

            {submitAcademicNow && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    CGPA (0-10)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    required
                    value={form.cgpa}
                    onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">10th (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={form.tenthPercentage}
                    onChange={(e) => setForm({ ...form, tenthPercentage: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">12th (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={form.twelfthPercentage}
                    onChange={(e) => setForm({ ...form, twelfthPercentage: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Attendance (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={form.attendancePercentage}
                    onChange={(e) => setForm({ ...form, attendancePercentage: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Backlogs</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    required
                    value={form.backlogs}
                    onChange={(e) => setForm({ ...form, backlogs: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    value={form.studentNote}
                    onChange={(e) => setForm({ ...form, studentNote: e.target.value })}
                    placeholder="Sem transcript ref"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
}
