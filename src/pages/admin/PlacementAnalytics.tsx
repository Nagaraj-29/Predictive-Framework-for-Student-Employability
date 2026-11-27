import { useEffect, useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Radar } from 'react-chartjs-2';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { AdminStatistics } from '../../types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
);

export default function PlacementAnalytics() {
  const [stats, setStats] = useState<AdminStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminStatistics()
      .then((res) => setStats(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  const skillRadarData = {
    labels: Object.keys(stats?.averageSkills || {}),
    datasets: [
      {
        label: 'Cohort Average Rating (out of 10)',
        data: Object.values(stats?.averageSkills || {}),
        backgroundColor: 'rgba(79, 70, 229, 0.2)',
        borderColor: '#4f46e5',
        borderWidth: 2,
        pointBackgroundColor: '#4f46e5',
      },
    ],
  };

  const studentPerfData = {
    labels: (stats?.studentPerformance || []).map((s) => s.studentName),
    datasets: [
      {
        label: 'Employability Probability (%)',
        data: (stats?.studentPerformance || []).map((s) => s.probability),
        backgroundColor: '#0d9488',
        borderRadius: 4,
      },
    ],
  };

  const roleEmployabilityData = {
    labels: (stats?.roleEmployability || []).map((r) => r.role),
    datasets: [
      {
        label: 'Avg Employability (%)',
        data: (stats?.roleEmployability || []).map((r) => r.avgProbability),
        backgroundColor: '#4f46e5',
        borderRadius: 4,
      },
      {
        label: 'Avg Role Alignment (%)',
        data: (stats?.roleEmployability || []).map((r) => r.avgAlignment),
        backgroundColor: '#0d9488',
        borderRadius: 4,
      },
    ],
  };

  return (
    <Layout title="Placement Analytics">
      {loading && <div className="text-sm text-slate-500">Loading cohort analytics...</div>}
      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!loading && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Low Risk Predictions</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                {stats.riskDistribution.Low}
              </div>
              <div className="mt-1 text-xs text-slate-500">Probability &ge; 70%</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Medium Risk Predictions</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
                {stats.riskDistribution.Medium}
              </div>
              <div className="mt-1 text-xs text-slate-500">Probability 45% - 69.9%</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">High Risk Predictions</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-rose-700">
                {stats.riskDistribution.High}
              </div>
              <div className="mt-1 text-xs text-slate-500">Probability &lt; 45%</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Skill-Wise Cohort Analysis
              </h2>
              <div className="h-80">
                <Radar
                  data={skillRadarData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: { r: { min: 0, max: 10 } },
                  }}
                />
              </div>
            </section>

            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Student Performance Analysis (Latest Predictions)
              </h2>
              <div className="h-80">
                <Bar
                  data={studentPerfData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: { y: { min: 0, max: 100 } },
                  }}
                />
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Role-Wise Employability &amp; Competency Alignment (%)
              </h2>
              <div className="h-80">
                <Bar
                  data={roleEmployabilityData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: { y: { min: 0, max: 100 } },
                  }}
                />
              </div>
            </section>

            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                Role Readiness Table &amp; AI Hub Activity
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-medium">
                      <th className="py-2 pr-2">Career Role</th>
                      <th className="py-2 px-2 text-right">Runs</th>
                      <th className="py-2 pl-2 text-right">Avg Prob</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.roleEmployability.map((r) => (
                      <tr key={r.role}>
                        <td className="py-2 pr-2 font-medium text-slate-800">{r.role}</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                          {r.predictionCount}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums font-semibold text-indigo-700">
                          {r.avgProbability.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-slate-200 text-xs space-y-1.5 text-slate-600">
                <div className="font-semibold text-slate-800">AI Preparation Hub Metrics</div>
                <div className="flex justify-between">
                  <span>Active Learners</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {stats.aiPreparationUsage.activeLearners}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Coding Exercises / Aptitude Tests</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {stats.aiPreparationUsage.totalCodingExercises} /{' '}
                    {stats.aiPreparationUsage.totalAptitudeAttempts}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Avg Interview Evaluation Score</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {stats.aiPreparationUsage.totalInterviewEvaluations > 0
                      ? `${stats.aiPreparationUsage.avgInterviewScore}/10`
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </Layout>
  );
}
