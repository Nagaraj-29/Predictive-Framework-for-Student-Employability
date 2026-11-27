import { useEffect, useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { RefreshCw } from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { ModelPerformanceData } from '../../types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function ModelPerformance() {
  const [perf, setPerf] = useState<ModelPerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getModelPerformance()
      .then((res) => setPerf(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load metrics.'))
      .finally(() => setLoading(false));
  }, []);

  const handleRetrain = async () => {
    setRetraining(true);
    setError('');
    try {
      const res = await api.retrainModel(42);
      setPerf(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retraining failed.');
    } finally {
      setRetraining(false);
    }
  };

  const models = perf?.models || [];

  const comparisonData = {
    labels: models.map((m) => m.modelName),
    datasets: [
      {
        label: 'Accuracy (%)',
        data: models.map((m) => Number((m.accuracy * 100).toFixed(2))),
        backgroundColor: '#4f46e5',
        borderRadius: 4,
      },
      {
        label: 'F1-Score (%)',
        data: models.map((m) => Number((m.f1Score * 100).toFixed(2))),
        backgroundColor: '#0d9488',
        borderRadius: 4,
      },
      {
        label: 'ROC-AUC (%)',
        data: models.map((m) => Number((m.rocAuc * 100).toFixed(2))),
        backgroundColor: '#d97706',
        borderRadius: 4,
      },
    ],
  };

  return (
    <Layout title="ML Model Performance">
      {loading && <div className="text-sm text-slate-500">Loading ML model metrics...</div>}
      {error && (
        <div className="p-4 mb-6 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!loading && perf && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-amber-900 max-w-3xl leading-relaxed">
              <span className="font-semibold">
                {perf.datasetInfo.type} · {perf.datasetInfo.totalRecords} records (
                {perf.datasetInfo.trainRecords} train / {perf.datasetInfo.testRecords} test)
              </span>
              <p className="mt-1">{perf.datasetInfo.limitations}</p>
            </div>
            <button
              type="button"
              onClick={handleRetrain}
              disabled={retraining}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-amber-300 rounded-lg hover:bg-amber-100/60 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retraining ? 'animate-spin' : ''}`} />
              <span>{retraining ? 'Evaluating...' : 'Re-run Evaluation'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Algorithm Comparison (%)
              </h2>
              <div className="h-80">
                <Bar
                  data={comparisonData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: { y: { min: 0, max: 100 } },
                  }}
                />
              </div>
            </section>

            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900">Model Evaluation Summary</h2>
              <div className="mt-2 text-xs text-slate-600 space-y-1 pb-4 border-b border-slate-200">
                <div>
                  Selected Best Model:{' '}
                  <span className="font-semibold text-emerald-700">{perf.selectedModel}</span>
                </div>
                <div>Criterion: {perf.selectionCriterion}</div>
                <div className="font-mono tabular-nums text-slate-500">
                  Evaluated: {new Date(perf.trainedAt).toLocaleString()}
                </div>
              </div>

              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2 pr-2">Algorithm</th>
                      <th className="py-2 px-1.5 text-right">Acc</th>
                      <th className="py-2 px-1.5 text-right">Prec</th>
                      <th className="py-2 px-1.5 text-right">Rec</th>
                      <th className="py-2 px-1.5 text-right">F1</th>
                      <th className="py-2 pl-1.5 text-right">AUC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {models.map((m) => (
                      <tr
                        key={m.modelName}
                        className={m.isSelected ? 'bg-emerald-50/70 font-semibold' : ''}
                      >
                        <td className="py-2.5 pr-2 text-slate-900 whitespace-nowrap">
                          {m.modelName}
                          {m.isSelected ? ' (Active)' : ''}
                        </td>
                        <td className="py-2.5 px-1.5 text-right font-mono tabular-nums">
                          {(m.accuracy * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-1.5 text-right font-mono tabular-nums">
                          {(m.precision * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-1.5 text-right font-mono tabular-nums">
                          {(m.recall * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-1.5 text-right font-mono tabular-nums">
                          {(m.f1Score * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 pl-1.5 text-right font-mono tabular-nums text-indigo-700">
                          {(m.rocAuc * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}
    </Layout>
  );
}
