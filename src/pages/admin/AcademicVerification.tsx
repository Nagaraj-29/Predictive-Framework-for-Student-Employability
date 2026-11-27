import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ShieldAlert, X } from 'lucide-react';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type { AcademicVerificationRequest } from '../../types';

type FilterTab = 'ALL' | 'Pending Admin Verification' | 'Approved' | 'Rejected';

export default function AcademicVerification() {
  const [requests, setRequests] = useState<AcademicVerificationRequest[]>([]);
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  // Modal state for Approve / Reject
  const [modalReq, setModalReq] = useState<AcademicVerificationRequest | null>(null);
  const [modalAction, setModalAction] = useState<'approve' | 'reject' | null>(null);
  const [remarksInput, setRemarksInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = () => {
    setLoading(true);
    api
      .getAdminAcademicRequests()
      .then((res) => setRequests(res.data || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load requests.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const openModal = (req: AcademicVerificationRequest, action: 'approve' | 'reject') => {
    setModalReq(req);
    setModalAction(action);
    setRemarksInput('');
    setError('');
  };

  const closeModal = () => {
    setModalReq(null);
    setModalAction(null);
    setRemarksInput('');
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalReq || !modalAction) return;
    if (modalAction === 'reject' && !remarksInput.trim()) {
      setError('A rejection reason is required when rejecting academic marks.');
      return;
    }

    setSubmitting(true);
    setError('');
    setActionMessage('');
    try {
      if (modalAction === 'approve') {
        await api.approveAcademicRequest(modalReq.id, remarksInput.trim() || undefined);
        setActionMessage(
          `Approved academic marks for ${modalReq.studentName}. Official record updated and student notified.`,
        );
      } else {
        await api.rejectAcademicRequest(modalReq.id, remarksInput.trim());
        setActionMessage(
          `Rejected academic verification request for ${modalReq.studentName}. Previous verified record preserved and student notified.`,
        );
      }
      closeModal();
      loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'Pending Admin Verification').length;
  const approvedCount = requests.filter((r) => r.status === 'Approved').length;
  const rejectedCount = requests.filter((r) => r.status === 'Rejected').length;

  const filtered = requests.filter((r) => (filter === 'ALL' ? true : r.status === filter));

  return (
    <Layout title="Academic Verification">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Pending Admin Verification</div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
              {pendingCount}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Approved Submissions</div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {approvedCount}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Rejected Submissions</div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-rose-700">
              {rejectedCount}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Academic Marks Verification Queue ({filtered.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify student-submitted academic marks before enabling them for ML employability
                predictions.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                ['ALL', 'Pending Admin Verification', 'Approved', 'Rejected'] as const
              ).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ALL'
                    ? 'All Requests'
                    : tab === 'Pending Admin Verification'
                    ? 'Pending'
                    : tab}
                </button>
              ))}
            </div>
          </div>

          {actionMessage && (
            <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
              {actionMessage}
            </div>
          )}
          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-8 text-sm text-slate-500">Loading verification requests...</div>
          ) : (
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-3">Student Name</th>
                    <th className="py-2.5 px-3">Student ID</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Academic Details Submitted</th>
                    <th className="py-2.5 px-3">Submission Date</th>
                    <th className="py-2.5 px-3">Verification Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50 align-top">
                      <td className="py-3 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                        {req.studentName}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {req.studentId}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {req.studentEmail}
                      </td>
                      <td className="py-3 px-3 text-slate-800">
                        <div className="font-mono tabular-nums whitespace-nowrap">
                          CGPA {req.submittedAcademic.cgpa.toFixed(2)} · 10th{' '}
                          {req.submittedAcademic.tenthPercentage}% · 12th{' '}
                          {req.submittedAcademic.twelfthPercentage}% · Att{' '}
                          {req.submittedAcademic.attendancePercentage}% · Backlogs{' '}
                          {req.submittedAcademic.backlogs}
                        </div>
                        {req.studentNote && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Note: {req.studentNote}
                          </div>
                        )}
                        {req.adminRemarks && (
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            Admin Remarks: {req.adminRemarks}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {new Date(req.submittedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {req.status === 'Approved' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approved</span>
                          </span>
                        ) : req.status === 'Pending Admin Verification' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending Admin Verification</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Rejected</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        {req.status === 'Pending Admin Verification' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openModal(req, 'approve')}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => openModal(req, 'reject')}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            {req.verifiedAt
                              ? `Reviewed ${new Date(req.verifiedAt).toLocaleDateString()}`
                              : 'Reviewed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                        No verification requests match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Approve / Reject Confirmation Modal */}
      {modalReq && modalAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                {modalAction === 'approve'
                  ? 'Approve Academic Marks'
                  : 'Reject Academic Verification'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAction} className="mt-4 space-y-4">
              <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <strong className="text-slate-900">{modalReq.studentName}</strong> (
                  {modalReq.studentEmail})
                </div>
                <div className="font-mono tabular-nums text-slate-800">
                  CGPA {modalReq.submittedAcademic.cgpa.toFixed(2)} · 10th{' '}
                  {modalReq.submittedAcademic.tenthPercentage}% · 12th{' '}
                  {modalReq.submittedAcademic.twelfthPercentage}% · Att{' '}
                  {modalReq.submittedAcademic.attendancePercentage}% · Backlogs{' '}
                  {modalReq.submittedAcademic.backlogs}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {modalAction === 'approve'
                    ? 'Admin Verification Remarks (Optional)'
                    : 'Rejection Reason (Required)'}
                </label>
                <textarea
                  rows={3}
                  required={modalAction === 'reject'}
                  value={remarksInput}
                  onChange={(e) => setRemarksInput(e.target.value)}
                  placeholder={
                    modalAction === 'approve'
                      ? 'Verified against official semester transcript.'
                      : 'Specify discrepancy (e.g., CGPA does not match semester 6 marksheet).'
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer disabled:opacity-60 ${
                    modalAction === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submitting
                    ? 'Saving...'
                    : modalAction === 'approve'
                    ? 'Confirm Approval'
                    : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
