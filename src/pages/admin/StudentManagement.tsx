import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { StudentProfile } from '../../types';

export default function StudentManagement() {
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminStudents()
      .then((res) => setStudents(res.data || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load students.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = students.filter(
    (s) =>
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      (s.primaryTargetRole || '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Layout title="Student Management">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Registered Students ({filtered.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified academic records, target career roles, and profile readiness across the
              cohort.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or target role..."
              className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {loading && <div className="py-8 text-sm text-slate-500">Loading students...</div>}
        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {!loading && (
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Target Role</th>
                  <th className="py-2.5 px-3">Verification</th>
                  <th className="py-2.5 px-3 text-right">Verified CGPA</th>
                  <th className="py-2.5 px-3 text-right">Backlogs</th>
                  <th className="py-2.5 px-3 text-right">Aptitude</th>
                  <th className="py-2.5 pl-3 text-right">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((s) => (
                  <tr key={s.uid} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                      {s.fullName}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {s.email}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {s.primaryTargetRole || 'Software Developer'}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-xs font-semibold whitespace-nowrap ${
                        s.verificationStatus === 'Approved'
                          ? 'text-emerald-700'
                          : s.verificationStatus === 'Pending Admin Verification'
                          ? 'text-amber-700'
                          : s.verificationStatus === 'Rejected'
                          ? 'text-rose-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {s.verificationStatus}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {s.approvedAcademic ? s.approvedAcademic.cgpa.toFixed(2) : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {s.approvedAcademic ? s.approvedAcademic.backlogs : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {s.aptitudeScore !== null ? `${s.aptitudeScore}%` : '-'}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-medium text-indigo-700">
                      {s.profileCompletion ?? 0}%
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                      No matching student records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
