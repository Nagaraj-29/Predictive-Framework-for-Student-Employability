import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { PredictionRecord } from '../../types';

export default function PredictionHistory() {
  const [history, setHistory] = useState<PredictionRecord[]>([]);
  const [selected, setSelected] = useState<PredictionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getPredictionHistory()
      .then((res) => {
        const list = res.data || [];
        setHistory(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load history.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout title="Prediction History">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Past Role-Based Evaluations
            </h2>
            <Link
              to="/student/predict"
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
            >
              Run New Prediction
            </Link>
          </div>

          {loading && <div className="py-8 text-sm text-slate-500">Loading history...</div>}
          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          {!loading && history.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">
              No predictions recorded yet. Run your first role-based employability evaluation to see
              history here.
            </div>
          )}

          {!loading && history.length > 0 && (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-3">Evaluated At</th>
                    <th className="py-2.5 px-3">Target Role</th>
                    <th className="py-2.5 px-3 text-right">Probability</th>
                    <th className="py-2.5 px-3">Readiness</th>
                    <th className="py-2.5 pl-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {history.map((item) => {
                    const isActive = selected?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        className={isActive ? 'bg-indigo-50/60' : 'hover:bg-slate-50'}
                      >
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {item.targetRole || 'Software Developer'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {item.placementProbability.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {item.readinessLevel || item.predictedStatus}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelected(item)}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
          {selected ? (
            <div className="space-y-4">
              <div className="pb-3 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                  {selected.targetRole || 'Software Developer'} — Snapshot
                </h2>
                <div className="mt-1 text-xs text-slate-500">
                  <span>{new Date(selected.createdAt).toLocaleString()}</span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>Model: {selected.modelUsed}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center py-2 border-b border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">Employability</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                    {selected.placementProbability.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Role Alignment</div>
                  <div className="text-base font-bold font-mono tabular-nums text-indigo-700">
                    {typeof selected.roleAlignmentScore === 'number'
                      ? `${selected.roleAlignmentScore.toFixed(1)}%`
                      : '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Risk</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      selected.riskLevel === 'Low'
                        ? 'text-emerald-700'
                        : selected.riskLevel === 'Medium'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {selected.riskLevel}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2">
                  Verified Academic &amp; Skill Inputs
                </h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Verified CGPA</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.cgpa}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Backlogs</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.backlogs}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Internships</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.internships}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Projects</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.projects}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Programming</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.programmingSkills}/10
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SQL</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.sqlSkills}/10
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Aptitude</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.aptitudeScore}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Communication</span>
                    <span className="font-mono tabular-nums font-medium">
                      {selected.inputFeatures.communicationSkills}/10
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <h3 className="text-xs font-semibold text-indigo-700 mb-2">
                  Actionable Suggestions
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                  {selected.improvementSuggestions.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-slate-500">
              Select a prediction record to inspect its target role parameters and feedback.
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
