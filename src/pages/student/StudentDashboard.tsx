import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type {
  CareerReadinessSummary,
  CareerRecommendationsData,
  PredictionRecord,
} from '../../types';

export default function StudentDashboard() {
  const [readiness, setReadiness] = useState<CareerReadinessSummary | null>(null);
  const [history, setHistory] = useState<PredictionRecord[]>([]);
  const [recommendations, setRecommendations] = useState<CareerRecommendationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.getCareerReadinessSummary(),
      api.getPredictionHistory(),
      api.getRecommendations(),
    ])
      .then(([readyRes, histRes, recRes]) => {
        setReadiness(readyRes.data);
        setHistory(histRes.data || []);
        setRecommendations(recRes.data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkNotificationsRead = async () => {
    try {
      await api.markNotificationsRead();
      setReadiness((prev) =>
        prev
          ? {
              ...prev,
              notifications: prev.notifications.map((n) => ({ ...n, read: true })),
            }
          : prev,
      );
    } catch {
      // Ignore notification dismissal errors
    }
  };

  const profile = readiness?.profile || null;
  const latestReq = readiness?.latestVerificationRequest || null;
  const unreadNotifications = (readiness?.notifications || []).filter((n) => !n.read);
  const latest = history[0] || readiness?.latestPrediction || null;
  const aiSummary = readiness?.aiSummary;

  return (
    <Layout title="Student Employability Dashboard">
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-lg p-5 h-28 animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 mb-6 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!loading && profile && (
        <div className="space-y-6">
          {/* Unread Notifications */}
          {unreadNotifications.length > 0 && (
            <div className="bg-white border border-indigo-200 rounded-lg p-4 flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bell className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-900">
                    Recent Academic Governance Updates ({unreadNotifications.length})
                  </div>
                  {unreadNotifications.slice(0, 3).map((n) => (
                    <div key={n.id} className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{n.title}:</span> {n.message}
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={handleMarkNotificationsRead}
                className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Dismiss Alerts
              </button>
            </div>
          )}

          {/* Academic Verification Governance Banner */}
          {profile.verificationStatus === 'Pending Admin Verification' && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-amber-900">
                    Academic Marks Status: Pending Admin Verification
                  </div>
                  <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                    {latestReq
                      ? `Submitted on ${new Date(latestReq.submittedAt).toLocaleString()} (CGPA ${latestReq.submittedAcademic.cgpa}, 10th ${latestReq.submittedAcademic.tenthPercentage}%, 12th ${latestReq.submittedAcademic.twelfthPercentage}%). `
                      : ''}
                    {profile.approvedAcademic
                      ? 'ML predictions continue using your previously approved official record until an administrator reviews this update.'
                      : 'ML employability predictions will be unlocked once an administrator approves your submitted marks.'}
                  </p>
                </div>
              </div>
              <Link
                to="/student/profile"
                className="px-3.5 py-2 text-xs font-semibold text-amber-900 bg-white border border-amber-300 rounded-lg hover:bg-amber-100/60 whitespace-nowrap"
              >
                View Submission
              </Link>
            </div>
          )}

          {profile.verificationStatus === 'Rejected' && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-rose-900">
                    Academic Verification Rejected — Action Required
                  </div>
                  <p className="text-xs text-rose-800 mt-0.5 leading-relaxed">
                    Admin Reason:{' '}
                    <span className="font-semibold">
                      {latestReq?.adminRemarks ||
                        profile.lastAdminRemarks ||
                        'Please verify and resubmit accurate academic marks.'}
                    </span>
                  </p>
                </div>
              </div>
              <Link
                to="/student/profile"
                className="px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 whitespace-nowrap"
              >
                Resubmit Corrected Marks
              </Link>
            </div>
          )}

          {profile.verificationStatus === 'Not Submitted' && (
            <div className="bg-slate-100 border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Academic Marks Not Yet Submitted for Verification
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Submit your official 10th, 12th, CGPA, attendance, and backlog details for
                    administrator approval to run ML employability predictions.
                  </p>
                </div>
              </div>
              <Link
                to="/student/profile"
                className="px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 whitespace-nowrap"
              >
                Submit Academic Marks
              </Link>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Target Career Role</div>
              <div className="mt-2 text-lg font-bold text-slate-900 truncate">
                {profile.primaryTargetRole || 'Software Developer'}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                Profile completion:{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-700">
                  {profile.profileCompletion ?? 0}%
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Latest Employability Score</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-indigo-600">
                {latest ? `${latest.placementProbability.toFixed(1)}%` : 'N/A'}
              </div>
              <div className="mt-2 text-xs text-slate-500 truncate">
                {latest
                  ? `${latest.readinessLevel || latest.predictedStatus} · ${latest.targetRole || 'General'}`
                  : 'Requires approved marks & run'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Academic Verification</div>
              <div className="mt-2 flex items-center gap-2 text-base font-bold">
                {profile.verificationStatus === 'Approved' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700">Approved</span>
                  </>
                ) : profile.verificationStatus === 'Pending Admin Verification' ? (
                  <>
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-amber-700">Pending Review</span>
                  </>
                ) : profile.verificationStatus === 'Rejected' ? (
                  <>
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className="text-rose-700">Rejected</span>
                  </>
                ) : (
                  <span className="text-slate-500">Not Submitted</span>
                )}
              </div>
              <div className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                {profile.approvedAcademic
                  ? `Official CGPA: ${profile.approvedAcademic.cgpa.toFixed(2)}`
                  : 'No official record approved'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">AI Preparation Progress</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-700">
                {aiSummary ? `${aiSummary.overallProgressPercent}%` : '0%'}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {aiSummary
                  ? `${aiSummary.completedSkillsCount}/${aiSummary.totalTargetSkillsCount} target skills completed`
                  : 'Start in AI Career Prep Hub'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                  Recommended Focus &amp; Skill Gaps
                </h2>
                <Link
                  to="/student/recommendations"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
                >
                  <span>Full Roadmap</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recommendations && recommendations.items.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {recommendations.items.slice(0, 4).map((item, idx) => (
                    <li key={idx} className="py-3.5 first:pt-3 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            item.priority === 'Critical' || item.priority === 'High'
                              ? 'text-rose-700'
                              : item.priority === 'Medium'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {item.priority} Priority
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.actionPlan}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-8 text-center">
                  <p className="text-sm text-slate-500">
                    All core benchmarks met or profile details not yet entered.
                  </p>
                  <Link
                    to="/student/profile"
                    className="inline-block mt-3 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                  >
                    Manage Profile
                  </Link>
                </div>
              )}
            </section>

            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-base font-semibold text-slate-900">
                    AI Career Preparation Hub Summary
                  </h2>
                </div>
                <Link
                  to="/student/ai-hub"
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
                >
                  Open AI Hub
                </Link>
              </div>

              {aiSummary ? (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-3 gap-3 text-center py-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div>
                      <div className="text-[11px] text-slate-500">Interview Avg</div>
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {aiSummary.averageInterviewScore !== null
                          ? `${aiSummary.averageInterviewScore}/10`
                          : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Aptitude Avg</div>
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {aiSummary.averageAptitudeScore !== null
                          ? `${aiSummary.averageAptitudeScore}%`
                          : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Roadmaps / Resumes</div>
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {aiSummary.roadmapsCount} / {aiSummary.resumeReviewsCount}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-1.5">
                      Remaining Skills for {profile.primaryTargetRole || 'Target Role'}
                    </div>
                    {aiSummary.remainingSkills.length > 0 ? (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {aiSummary.remainingSkills.join(' · ')}
                      </p>
                    ) : (
                      <p className="text-xs text-emerald-700 font-medium">
                        All tracked target skills completed! Practice mock interviews to sharpen
                        readiness.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="py-8 text-sm text-slate-500">
                  Launch the AI Career Preparation Hub to generate personalized learning roadmaps
                  and practice interviews.
                </p>
              )}
            </section>
          </div>

          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Role-Based Employability Evaluations
              </h2>
              <Link
                to="/student/predict"
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
              >
                New Evaluation
              </Link>
            </div>

            {history.length > 0 ? (
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2.5 pr-4">Date</th>
                      <th className="py-2.5 px-3">Target Career Role</th>
                      <th className="py-2.5 px-3 text-right">Employability</th>
                      <th className="py-2.5 px-3">Readiness Level</th>
                      <th className="py-2.5 pl-3">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {history.slice(0, 5).map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {p.targetRole || 'Software Developer'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {p.placementProbability.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                          {p.readinessLevel || p.predictedStatus}
                        </td>
                        <td
                          className={`py-2.5 pl-3 text-xs font-semibold whitespace-nowrap ${
                            p.riskLevel === 'Low'
                              ? 'text-emerald-700'
                              : p.riskLevel === 'Medium'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {p.riskLevel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm text-slate-500">
                  No role-based employability evaluations recorded yet.
                </p>
                <Link
                  to="/student/predict"
                  className="inline-block mt-3 px-4 py-2 text-xs font-semibold text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50"
                >
                  Run Employability Evaluation
                </Link>
              </div>
            )}
          </section>
        </div>
      )}
    </Layout>
  );
}
