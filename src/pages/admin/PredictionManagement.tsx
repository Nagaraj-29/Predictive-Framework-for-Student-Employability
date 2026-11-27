import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { PredictionRecord } from '../../types';

export default function PredictionManagement() {
  const [predictions, setPredictions] = useState<PredictionRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'Placed' | 'Not Placed'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminPredictions()
      .then((res) => setPredictions(res.data || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load predictions.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = predictions.filter((p) =>
    filterStatus === 'ALL' ? true : p.predictedStatus === filterStatus,
  );

  return (
    <Layout title="Prediction Management">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              All Role-Based Predictions ({filtered.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Audit log of employability evaluations computed strictly from verified academic records.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'Placed', 'Not Placed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterStatus === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL' ? 'All Statuses' : status}
              </button>
            ))}
          </div>
        </div>

        {loading && <div className="py-8 text-sm text-slate-500">Loading predictions...</div>}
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
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 px-3">Target Role</th>
                  <th className="py-2.5 px-3 text-right">CGPA</th>
                  <th className="py-2.5 px-3 text-right">Employability</th>
                  <th className="py-2.5 px-3">Readiness</th>
                  <th className="py-2.5 px-3">Risk</th>
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 pl-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{p.studentName}</div>
                      <div className="text-[11px] text-slate-500">{p.studentEmail}</div>
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {p.targetRole || 'Software Developer'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                      {p.inputFeatures?.cgpa?.toFixed(2) ?? '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {p.placementProbability.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2.5 px-3 text-xs font-semibold whitespace-nowrap ${
                        p.predictedStatus === 'Placed' ? 'text-emerald-700' : 'text-slate-700'
                      }`}
                    >
                      {p.readinessLevel || p.predictedStatus}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-xs font-semibold whitespace-nowrap ${
                        p.riskLevel === 'Low'
                          ? 'text-emerald-700'
                          : p.riskLevel === 'Medium'
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {p.riskLevel}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {p.modelUsed}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                      No prediction records match this filter.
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
