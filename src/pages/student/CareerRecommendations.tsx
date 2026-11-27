import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { CareerRecommendationsData, StudentProfile } from '../../types';

export default function CareerRecommendations() {
  const [data, setData] = useState<CareerRecommendationsData | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getRecommendations(), api.getStudentProfile()])
      .then(([recRes, profRes]) => {
        setData(recRes.data);
        setProfile(profRes.data);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load recommendations.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout title="Career Recommendations">
      {loading && <div className="text-sm text-slate-500">Loading personalized roadmap...</div>}
      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!loading && data && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">Primary Target Career Role</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                {profile?.primaryTargetRole || 'Software Developer'}
              </div>
              {profile && profile.verificationStatus !== 'Approved' && (
                <div className="text-xs text-amber-700 mt-1">
                  Academic verification status: {profile.verificationStatus}. Approved marks unlock
                  verified role-based ML predictions.
                </div>
              )}
            </div>
            <Link
              to="/student/ai-hub"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Launch AI Career Prep Hub</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-6">
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                  Recommended Career Tracks
                </h2>
                <div className="divide-y divide-slate-100 mt-1">
                  {data.careerTracks.map((track, idx) => (
                    <div key={idx} className="py-3.5 first:pt-3 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">{track.role}</h3>
                        <span className="text-xs font-semibold text-indigo-700 whitespace-nowrap">
                          {track.fit}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        {track.rationale}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-emerald-700">Profile Strengths</h3>
                  {data.strengths.length > 0 ? (
                    <div className="mt-2 text-xs text-slate-700 leading-relaxed">
                      {data.strengths.join(' · ')}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Complete your profile to highlight strengths.
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h3 className="text-sm font-semibold text-rose-700">Areas Needing Attention</h3>
                  {data.weakAreas.length > 0 ? (
                    <div className="mt-2 text-xs text-slate-700 leading-relaxed">
                      {data.weakAreas.join(' · ')}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">All benchmark thresholds met.</p>
                  )}
                </div>
              </section>
            </div>

            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                  Personalized Skill &amp; Action Roadmap
                </h2>
                <Link
                  to="/student/profile"
                  className="text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap"
                >
                  Edit Target Role &amp; Skills
                </Link>
              </div>

              {data.items.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {data.items.map((item, idx) => (
                    <div key={idx} className="py-4 first:pt-4 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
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
                      <div className="mt-1 text-xs text-slate-500">
                        <span>{item.category}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{item.reason}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                        {item.actionPlan}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-sm text-slate-500">
                  No pending skill gaps detected. Launch the AI Career Preparation Hub for mock
                  interviews and timed coding practice.
                </p>
              )}
            </section>
          </div>
        </div>
      )}
    </Layout>
  );
}
