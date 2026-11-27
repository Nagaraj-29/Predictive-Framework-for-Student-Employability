import { useEffect, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { AdminStatistics } from '../../types';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

export default function AdminDashboard() {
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

  const summary = stats?.summary;

  const placementDistData = {
    labels: ['Predicted Placed', 'Predicted Not Placed'],
    datasets: [
      {
        data: [summary?.placedPredictions ?? 0, summary?.notPlacedPredictions ?? 0],
        backgroundColor: ['#16a34a', '#dc2626'],
        borderWidth: 0,
      },
    ],
  };

  const cgpaChartData = {
    labels: Object.keys(stats?.cgpaDistribution || {}),
    datasets: [
      {
        label: 'Students',
        data: Object.values(stats?.cgpaDistribution || {}),
        backgroundColor: '#4f46e5',
        borderRadius: 4,
      },
    ],
  };

  const roleDistChartData = {
    labels: (stats?.roleDistribution || []).map((r) => r.role),
    datasets: [
      {
        label: 'Students Targeting Role',
        data: (stats?.roleDistribution || []).map((r) => r.studentCount),
        backgroundColor: '#0f172a',
        borderRadius: 4,
      },
    ],
  };

  return (
    <Layout title="Admin Dashboard">
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-lg p-5 h-24 animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 mb-6 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!loading && stats && summary && (
        <div className="space-y-6">
          {/* Primary KPI Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Registered Students</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {summary.totalStudents}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {summary.approvedStudentsCount} with approved academic records
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Pending Verifications</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
                {summary.pendingVerificationsCount}
              </div>
              <div className="mt-1 text-xs">
                <Link
                  to="/admin/academic-verification"
                  className="text-indigo-600 font-semibold hover:underline"
                >
                  Open Verification Queue ({summary.rejectedVerificationsCount} rejected)
                </Link>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Total ML Predictions</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {summary.totalPredictions}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                <span className="text-emerald-700 font-semibold">{summary.placedPredictions}</span>{' '}
                Placed /{' '}
                <span className="text-rose-700 font-semibold">{summary.notPlacedPredictions}</span>{' '}
                Not Placed
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Overall Placement Rate</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-indigo-600">
                {summary.placementPercentage.toFixed(1)}%
              </div>
              <div className="mt-1 text-xs text-slate-500">
                AI Prep Active Learners: {stats.aiPreparationUsage.activeLearners}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Placement Prediction Distribution
              </h2>
              <div className="h-72 flex items-center justify-center">
                <Doughnut
                  data={placementDistData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom' } },
                  }}
                />
              </div>
            </section>

            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Cohort CGPA Distribution (Approved Records)
              </h2>
              <div className="h-72">
                <Bar
                  data={cgpaChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                  }}
                />
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Role-Wise Student Distribution
              </h2>
              <div className="h-72">
                <Bar
                  data={roleDistChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                  }}
                />
              </div>
            </section>

            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                AI Preparation Usage &amp; Common Skill Gaps
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Roadmaps Generated</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {stats.aiPreparationUsage.totalRoadmaps}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Interview Evals / Mocks</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {stats.aiPreparationUsage.totalInterviewEvaluations} /{' '}
                    {stats.aiPreparationUsage.totalMockInterviews}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Resume Reviews</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {stats.aiPreparationUsage.totalResumeReviews}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Aptitude Avg Score</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-teal-700 mt-0.5">
                    {stats.aiPreparationUsage.totalAptitudeAttempts > 0
                      ? `${stats.aiPreparationUsage.avgAptitudeScore}%`
                      : 'N/A'}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Top Observed Role Skill Gaps
                </div>
                {stats.commonSkillGaps.length > 0 ? (
                  <ul className="space-y-1.5 text-xs">
                    {stats.commonSkillGaps.slice(0, 5).map((g) => (
                      <li key={g.skill} className="flex justify-between">
                        <span className="text-slate-700">{g.skill}</span>
                        <span className="font-mono tabular-nums font-semibold text-rose-700">
                          {g.count} evaluations
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">
                    Run role-based evaluations to track cohort skill gaps.
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </Layout>
  );
}
