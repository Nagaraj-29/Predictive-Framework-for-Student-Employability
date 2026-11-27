import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, Lightbulb, Lock, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import ProbabilityGauge from '../../components/ProbabilityGauge';
import { api } from '../../services/api';
import type { CareerRoleDefinition, PredictionRecord, StudentProfile } from '../../types';

export default function PlacementPrediction() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [roles, setRoles] = useState<CareerRoleDefinition[]>([]);
  const [targetRole, setTargetRole] = useState('Software Developer');
  const [form, setForm] = useState({
    internships: '1',
    projects: '2',
    certifications: '1',
    programmingSkills: '7',
    sqlSkills: '6',
    technicalSkills: '7',
    communicationSkills: '7',
    aptitudeScore: '70',
  });

  const [result, setResult] = useState<PredictionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getStudentProfile(), api.getCareerRoles()])
      .then(([profRes, rolesRes]) => {
        const d = profRes.data;
        setProfile(d);
        setRoles(rolesRes.data || []);
        setTargetRole(d.primaryTargetRole || 'Software Developer');
        setForm({
          internships: String(d.internships ?? 0),
          projects: String(d.projects ?? 1),
          certifications: String(d.certifications ?? 0),
          programmingSkills: String(d.programmingSkills ?? 6),
          sqlSkills: String(d.sqlSkills ?? 6),
          technicalSkills: String(d.technicalSkills ?? 6),
          communicationSkills: String(d.communicationSkills ?? 6),
          aptitudeScore: String(d.aptitudeScore ?? 65),
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load profile.'))
      .finally(() => setLoading(false));
  }, []);

  const selectedRoleDef = roles.find((r) => r.name === targetRole) || null;
  const hasApprovedAcademic = Boolean(profile?.approvedAcademic);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasApprovedAcademic) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.predictPlacement({
        targetRole,
        internships: Number(form.internships),
        projects: Number(form.projects),
        certifications: Number(form.certifications),
        programmingSkills: Number(form.programmingSkills),
        sqlSkills: Number(form.sqlSkills),
        technicalSkills: Number(form.technicalSkills),
        communicationSkills: Number(form.communicationSkills),
        aptitudeScore: Number(form.aptitudeScore),
      });
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="Role-Based Employability Prediction">
      {loading && <div className="text-sm text-slate-500">Loading verified records...</div>}

      {!loading && profile && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
            <div className="pb-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                Target Career Role &amp; Verified Evaluation
              </h2>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Select a target career role and evaluate your employability. Academic marks are
                locked to your administrator-approved record.
              </p>
            </div>

            {/* Verified Academic Record Box */}
            <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Official Verified Academic Marks</span>
                </span>
                <span
                  className={`text-xs font-semibold ${
                    profile.verificationStatus === 'Approved'
                      ? 'text-emerald-700'
                      : profile.verificationStatus === 'Pending Admin Verification'
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {profile.verificationStatus}
                </span>
              </div>

              {profile.approvedAcademic ? (
                <div className="mt-3 grid grid-cols-5 gap-2 text-center">
                  <div>
                    <div className="text-[11px] text-slate-500">CGPA</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.cgpa.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">10th</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.tenthPercentage}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">12th</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.twelfthPercentage}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Attend.</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.attendancePercentage}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Backlogs</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.backlogs}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2.5 text-xs text-rose-700 space-y-2">
                  <p>
                    {profile.verificationStatus === 'Pending Admin Verification'
                      ? 'Your academic marks are pending admin verification. Predictions unlock automatically once an administrator approves them.'
                      : 'You do not have an approved academic record yet. Submit your academic marks for admin verification first.'}
                  </p>
                  <Link
                    to="/student/profile"
                    className="inline-block px-3 py-1.5 font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                  >
                    Go to Academic Verification
                  </Link>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="predict-role"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Target Career Role
                </label>
                <select
                  id="predict-role"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name} ({r.category})
                    </option>
                  ))}
                </select>
                {selectedRoleDef && (
                  <div className="mt-2 p-3 bg-indigo-50/50 border border-indigo-100 rounded-lg text-xs text-slate-700 space-y-1">
                    <p>{selectedRoleDef.summary}</p>
                    <p className="text-slate-500">
                      <span className="font-semibold text-slate-700">Core Skills:</span>{' '}
                      {selectedRoleDef.coreSkills.join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Internships
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    required
                    value={form.internships}
                    onChange={(e) => setForm({ ...form, internships: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Projects</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    required
                    value={form.projects}
                    onChange={(e) => setForm({ ...form, projects: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Certifications
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    required
                    value={form.certifications}
                    onChange={(e) => setForm({ ...form, certifications: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Programming Skills (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={form.programmingSkills}
                    onChange={(e) => setForm({ ...form, programmingSkills: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    SQL Skills (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={form.sqlSkills}
                    onChange={(e) => setForm({ ...form, sqlSkills: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Technical Skills (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={form.technicalSkills}
                    onChange={(e) => setForm({ ...form, technicalSkills: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Communication Skills (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={form.communicationSkills}
                    onChange={(e) => setForm({ ...form, communicationSkills: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Aptitude Score (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  required
                  value={form.aptitudeScore}
                  onChange={(e) => setForm({ ...form, aptitudeScore: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !hasApprovedAcademic}
                className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Evaluating Role Readiness...' : 'Run Role-Based Prediction'}
              </button>
            </form>
          </section>

          <section className="lg:col-span-6 space-y-4">
            {result ? (
              <>
                <ProbabilityGauge
                  probability={result.placementProbability}
                  status={result.predictedStatus}
                  riskLevel={result.riskLevel}
                  targetRole={result.targetRole}
                  readinessLevel={result.readinessLevel}
                  roleAlignmentScore={result.roleAlignmentScore}
                  baseMlProbability={result.baseMlProbability}
                />

                {/* Role-Specific Skill Gap Analysis */}
                {result.roleSkillGaps && result.roleSkillGaps.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-lg p-6">
                    <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Role Competency &amp; Skill Gap Breakdown ({result.targetRole})
                      </h3>
                      <Link
                        to="/student/ai-hub"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Prepare in AI Hub</span>
                      </Link>
                    </div>
                    <div className="overflow-x-auto mt-2">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 font-medium">
                            <th className="py-2 pr-3">Competency</th>
                            <th className="py-2 px-2 text-right">Current</th>
                            <th className="py-2 px-2 text-right">Role Target</th>
                            <th className="py-2 pl-2 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {result.roleSkillGaps.map((g, idx) => (
                            <tr key={idx}>
                              <td className="py-2 pr-3 font-medium text-slate-800">{g.skill}</td>
                              <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-700">
                                {g.currentValue}
                                {g.unit}
                              </td>
                              <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-500">
                                {g.targetBenchmark}
                                {g.unit}
                              </td>
                              <td
                                className={`py-2 pl-2 text-right font-semibold ${
                                  g.status === 'Met'
                                    ? 'text-emerald-700'
                                    : g.status === 'Close'
                                    ? 'text-amber-700'
                                    : 'text-rose-700'
                                }`}
                              >
                                {g.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Strongest Skills for {result.targetRole}</span>
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-700 list-disc pl-5">
                      {result.strengths.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-rose-700">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Weak Skills &amp; Gaps</span>
                    </h3>
                    {result.weakSkills.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-700 list-disc pl-5">
                        {result.weakSkills.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">
                        All role competency thresholds are met.
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-indigo-700">
                      <Lightbulb className="w-4 h-4 shrink-0" />
                      <span>Actionable Recommendations</span>
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-700 list-disc pl-5">
                      {result.improvementSuggestions.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                    <span className="font-semibold text-slate-700">
                      Base ML Model: {result.modelUsed}
                    </span>
                    <p className="mt-1">{result.disclaimer}</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
                <Cpu className="w-8 h-8 text-indigo-600 mx-auto" />
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  Role-Specific Employability Output
                </h3>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                  Choose any of the 15 target career roles and submit your verified profile to see
                  role-adjusted probability, readiness level, skill gaps, and tailored suggestions.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </Layout>
  );
}
