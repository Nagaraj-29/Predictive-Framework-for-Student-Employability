import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Lock, ShieldAlert, Send } from 'lucide-react';
import Layout from '../../components/Layout';
import { api, type AcademicVerificationStatusResponse } from '../../services/api';
import type { CareerRoleDefinition, StudentProfile } from '../../types';

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [verifStatus, setVerifStatus] = useState<AcademicVerificationStatusResponse | null>(null);
  const [roles, setRoles] = useState<CareerRoleDefinition[]>([]);
  const [loading, setLoading] = useState(true);

  const [acadForm, setAcadForm] = useState({
    cgpa: '7.8',
    tenthPercentage: '80',
    twelfthPercentage: '78',
    attendancePercentage: '85',
    backlogs: '0',
    studentNote: '',
  });

  const [skillsForm, setSkillsForm] = useState({
    fullName: '',
    primaryTargetRole: 'Software Developer',
    secondaryTargetRoles: [] as string[],
    internships: '0',
    projects: '1',
    certifications: '1',
    programmingSkills: '6',
    sqlSkills: '6',
    technicalSkills: '6',
    communicationSkills: '6',
    aptitudeScore: '65',
  });

  const [submittingAcad, setSubmittingAcad] = useState(false);
  const [acadMsg, setAcadMsg] = useState('');
  const [acadErr, setAcadErr] = useState('');

  const [savingSkills, setSavingSkills] = useState(false);
  const [skillsMsg, setSkillsMsg] = useState('');
  const [skillsErr, setSkillsErr] = useState('');

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.getStudentProfile(),
      api.getAcademicVerificationStatus(),
      api.getCareerRoles(),
    ])
      .then(([profRes, verRes, rolesRes]) => {
        const p = profRes.data;
        const v = verRes.data;
        setProfile(p);
        setVerifStatus(v);
        setRoles(rolesRes.data || []);

        const sourceAcad = v.latestRequest?.submittedAcademic || p.approvedAcademic;
        if (sourceAcad) {
          setAcadForm({
            cgpa: String(sourceAcad.cgpa),
            tenthPercentage: String(sourceAcad.tenthPercentage),
            twelfthPercentage: String(sourceAcad.twelfthPercentage),
            attendancePercentage: String(sourceAcad.attendancePercentage),
            backlogs: String(sourceAcad.backlogs),
            studentNote: '',
          });
        }

        setSkillsForm({
          fullName: p.fullName || '',
          primaryTargetRole: p.primaryTargetRole || 'Software Developer',
          secondaryTargetRoles: p.secondaryTargetRoles || [],
          internships: String(p.internships ?? 0),
          projects: String(p.projects ?? 1),
          certifications: String(p.certifications ?? 0),
          programmingSkills: String(p.programmingSkills ?? 6),
          sqlSkills: String(p.sqlSkills ?? 6),
          technicalSkills: String(p.technicalSkills ?? 6),
          communicationSkills: String(p.communicationSkills ?? 6),
          aptitudeScore: String(p.aptitudeScore ?? 65),
        });
      })
      .catch((err) => {
        setSkillsErr(err instanceof Error ? err.message : 'Failed to load profile.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmitAcademicRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingAcad(true);
    setAcadMsg('');
    setAcadErr('');
    try {
      await api.submitAcademicVerification({
        cgpa: Number(acadForm.cgpa),
        tenthPercentage: Number(acadForm.tenthPercentage),
        twelfthPercentage: Number(acadForm.twelfthPercentage),
        attendancePercentage: Number(acadForm.attendancePercentage),
        backlogs: Number(acadForm.backlogs),
        studentNote: acadForm.studentNote.trim() || undefined,
      });
      setAcadMsg(
        'Academic marks submitted for administrator verification. Your previous verified record remains active until approved.',
      );
      loadAll();
    } catch (err) {
      setAcadErr(err instanceof Error ? err.message : 'Failed to submit verification request.');
    } finally {
      setSubmittingAcad(false);
    }
  };

  const handleSaveSkillsAndRoles = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSkills(true);
    setSkillsMsg('');
    setSkillsErr('');
    try {
      const res = await api.updateStudentProfile({
        fullName: skillsForm.fullName,
        primaryTargetRole: skillsForm.primaryTargetRole,
        secondaryTargetRoles: skillsForm.secondaryTargetRoles,
        internships: Number(skillsForm.internships),
        projects: Number(skillsForm.projects),
        certifications: Number(skillsForm.certifications),
        programmingSkills: Number(skillsForm.programmingSkills),
        sqlSkills: Number(skillsForm.sqlSkills),
        technicalSkills: Number(skillsForm.technicalSkills),
        communicationSkills: Number(skillsForm.communicationSkills),
        aptitudeScore: Number(skillsForm.aptitudeScore),
      });
      setProfile(res.data);
      setSkillsMsg(
        res.message ||
          'Target career role and skill metrics updated. Official verified academic marks were preserved.',
      );
    } catch (err) {
      setSkillsErr(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingSkills(false);
    }
  };

  const toggleSecondaryRole = (roleName: string) => {
    if (roleName === skillsForm.primaryTargetRole) return;
    setSkillsForm((prev) => {
      const exists = prev.secondaryTargetRoles.includes(roleName);
      if (exists) {
        return {
          ...prev,
          secondaryTargetRoles: prev.secondaryTargetRoles.filter((r) => r !== roleName),
        };
      }
      if (prev.secondaryTargetRoles.length >= 3) {
        return prev;
      }
      return {
        ...prev,
        secondaryTargetRoles: [...prev.secondaryTargetRoles, roleName],
      };
    });
  };

  return (
    <Layout title="Profile & Academic Verification">
      {loading && <div className="text-sm text-slate-500">Loading student profile...</div>}

      {!loading && profile && (
        <div className="space-y-6">
          {/* Official Verified Academic Record (Read-Only) */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Official Verified Academic Record
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Protected academic metrics approved by placement administrators. Only verified
                    marks are used by ML employability predictions.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold">
                {profile.verificationStatus === 'Approved' && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approved</span>
                  </span>
                )}
                {profile.verificationStatus === 'Pending Admin Verification' && (
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <Clock className="w-4 h-4" />
                    <span>Pending Admin Verification</span>
                  </span>
                )}
                {profile.verificationStatus === 'Rejected' && (
                  <span className="inline-flex items-center gap-1.5 text-rose-700">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Rejected</span>
                  </span>
                )}
                {profile.verificationStatus === 'Not Submitted' && (
                  <span className="text-slate-500">Not Submitted</span>
                )}
              </div>
            </div>

            {profile.approvedAcademic ? (
              <div className="mt-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Verified CGPA</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.cgpa.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">10th Percentage</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.tenthPercentage}%
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">12th Percentage</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.twelfthPercentage}%
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Attendance</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.attendancePercentage}%
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Active Backlogs</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {profile.approvedAcademic.backlogs}
                    </div>
                  </div>
                </div>
                {profile.lastVerifiedAt && (
                  <div className="mt-3 text-xs text-slate-500">
                    Verified by{' '}
                    <span className="font-medium text-slate-700">
                      {profile.lastVerifiedBy || 'Placement Administrator'}
                    </span>{' '}
                    on{' '}
                    <span className="font-mono tabular-nums">
                      {new Date(profile.lastVerifiedAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                No official verified academic record is currently on file. Submit your marks below
                for administrator verification.
              </div>
            )}
          </section>

          {/* Submit / Update Academic Marks Verification Request */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Submit or Update Academic Marks for Admin Verification
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Any new or updated academic marks are queued as &quot;Pending Admin
                Verification&quot; and never overwrite verified marks until approved.
              </p>
            </div>

            {verifStatus?.latestRequest?.status === 'Rejected' && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                <span className="font-semibold">Latest Submission Rejected:</span>{' '}
                {verifStatus.latestRequest.adminRemarks || 'Please correct your marks and resubmit.'}
              </div>
            )}

            {acadMsg && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {acadMsg}
              </div>
            )}
            {acadErr && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {acadErr}
              </div>
            )}

            <form onSubmit={handleSubmitAcademicRequest} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    CGPA (0 - 10)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    required
                    value={acadForm.cgpa}
                    onChange={(e) => setAcadForm({ ...acadForm, cgpa: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    10th Percentage
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={acadForm.tenthPercentage}
                    onChange={(e) => setAcadForm({ ...acadForm, tenthPercentage: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    12th Percentage
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={acadForm.twelfthPercentage}
                    onChange={(e) =>
                      setAcadForm({ ...acadForm, twelfthPercentage: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Attendance (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={acadForm.attendancePercentage}
                    onChange={(e) =>
                      setAcadForm({ ...acadForm, attendancePercentage: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Active Backlogs
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    required
                    value={acadForm.backlogs}
                    onChange={(e) => setAcadForm({ ...acadForm, backlogs: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-4">
                <div className="flex-1 min-w-[240px]">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Supporting Note / Transcript Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={acadForm.studentNote}
                    onChange={(e) => setAcadForm({ ...acadForm, studentNote: e.target.value })}
                    placeholder="e.g., Semester 6 consolidated marksheet updated"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingAcad}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submittingAcad ? 'Submitting...' : 'Submit for Admin Verification'}
                  </span>
                </button>
              </div>
            </form>

            {/* Verification History Table */}
            {verifStatus && verifStatus.history.length > 0 && (
              <div className="mt-6 pt-5 border-t border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Verification Request History
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2 pr-3">Submitted Date</th>
                        <th className="py-2 px-3">Submitted Academic Details</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 pl-3">Admin Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {verifStatus.history.map((req) => (
                        <tr key={req.id} className="hover:bg-slate-50">
                          <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {new Date(req.submittedAt).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                            CGPA {req.submittedAcademic.cgpa.toFixed(2)} · 10th{' '}
                            {req.submittedAcademic.tenthPercentage}% · 12th{' '}
                            {req.submittedAcademic.twelfthPercentage}% · Att{' '}
                            {req.submittedAcademic.attendancePercentage}% · Backlogs{' '}
                            {req.submittedAcademic.backlogs}
                          </td>
                          <td
                            className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                              req.status === 'Approved'
                                ? 'text-emerald-700'
                                : req.status === 'Pending Admin Verification'
                                ? 'text-amber-700'
                                : 'text-rose-700'
                            }`}
                          >
                            {req.status}
                          </td>
                          <td className="py-2.5 pl-3 text-slate-600">
                            {req.adminRemarks || req.studentNote || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Target Career Role & Non-Academic Skills Form */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Target Career Role, Experience &amp; Skill Ratings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Students can freely update career goals, projects, internships, certifications, and
                technical skill ratings.
              </p>
            </div>

            {skillsMsg && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {skillsMsg}
              </div>
            )}
            {skillsErr && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {skillsErr}
              </div>
            )}

            <form onSubmit={handleSaveSkillsAndRoles} className="mt-5 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={skillsForm.fullName}
                    onChange={(e) => setSkillsForm({ ...skillsForm, fullName: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 text-slate-500 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Primary Target Career Role
                  </label>
                  <select
                    value={skillsForm.primaryTargetRole}
                    onChange={(e) =>
                      setSkillsForm({
                        ...skillsForm,
                        primaryTargetRole: e.target.value,
                        secondaryTargetRoles: skillsForm.secondaryTargetRoles.filter(
                          (r) => r !== e.target.value,
                        ),
                      })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-2">
                  Optional Secondary Career Interests (select up to 3)
                </div>
                <div className="flex flex-wrap gap-2">
                  {roles.map((r) => {
                    const isPrimary = r.name === skillsForm.primaryTargetRole;
                    const isSelected = skillsForm.secondaryTargetRoles.includes(r.name);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        disabled={isPrimary}
                        onClick={() => toggleSecondaryRole(r.name)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          isPrimary
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700 opacity-75 cursor-not-allowed'
                            : isSelected
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {r.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Internships
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    required
                    value={skillsForm.internships}
                    onChange={(e) => setSkillsForm({ ...skillsForm, internships: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Projects Completed
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    required
                    value={skillsForm.projects}
                    onChange={(e) => setSkillsForm({ ...skillsForm, projects: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Certifications
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    required
                    value={skillsForm.certifications}
                    onChange={(e) =>
                      setSkillsForm({ ...skillsForm, certifications: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Programming (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={skillsForm.programmingSkills}
                    onChange={(e) =>
                      setSkillsForm({ ...skillsForm, programmingSkills: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    SQL Skills (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={skillsForm.sqlSkills}
                    onChange={(e) => setSkillsForm({ ...skillsForm, sqlSkills: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Technical (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={skillsForm.technicalSkills}
                    onChange={(e) =>
                      setSkillsForm({ ...skillsForm, technicalSkills: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Communication (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    required
                    value={skillsForm.communicationSkills}
                    onChange={(e) =>
                      setSkillsForm({ ...skillsForm, communicationSkills: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Aptitude Score (0-100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    required
                    value={skillsForm.aptitudeScore}
                    onChange={(e) =>
                      setSkillsForm({ ...skillsForm, aptitudeScore: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={savingSkills}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingSkills ? 'Saving...' : 'Save Target Role & Skills'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </Layout>
  );
}
