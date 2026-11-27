import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { PredictedStatus, ReadinessLevel, RiskLevel } from '../types';

export default function ProbabilityGauge({
  probability,
  status,
  riskLevel,
  targetRole,
  readinessLevel,
  roleAlignmentScore,
  baseMlProbability,
}: {
  probability: number;
  status: PredictedStatus;
  riskLevel: RiskLevel;
  targetRole?: string;
  readinessLevel?: ReadinessLevel;
  roleAlignmentScore?: number;
  baseMlProbability?: number;
}) {
  const clamped = Math.min(100, Math.max(0, probability));

  const barColor =
    clamped >= 70 ? 'bg-emerald-600' : clamped >= 45 ? 'bg-amber-500' : 'bg-rose-600';

  const riskTextColor =
    riskLevel === 'Low'
      ? 'text-emerald-700'
      : riskLevel === 'Medium'
      ? 'text-amber-700'
      : 'text-rose-700';

  const RiskIcon =
    riskLevel === 'Low' ? CheckCircle2 : riskLevel === 'Medium' ? AlertTriangle : ShieldAlert;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
        <span>Role-Adjusted Employability Probability</span>
        {targetRole && <span className="text-indigo-700 truncate">{targetRole}</span>}
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-4">
        <span className="text-4xl font-bold font-mono tabular-nums text-slate-900">
          {clamped.toFixed(1)}%
        </span>
        <div className="text-right">
          <span
            className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
              status === 'Placed' ? 'text-emerald-700' : 'text-slate-700'
            }`}
          >
            {status === 'Placed' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            )}
            <span>{readinessLevel || status}</span>
          </span>
          <div className="text-[11px] text-slate-500 mt-0.5">Classification: {status}</div>
        </div>
      </div>

      <div className="mt-4 h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>

      {(typeof baseMlProbability === 'number' || typeof roleAlignmentScore === 'number') && (
        <div className="mt-4 grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
          <div>
            <span className="text-slate-500">Base ML Score</span>
            <div className="font-mono tabular-nums font-semibold text-slate-800 mt-0.5">
              {typeof baseMlProbability === 'number' ? `${baseMlProbability.toFixed(1)}%` : '-'}
            </div>
          </div>
          <div>
            <span className="text-slate-500">Role Competency Alignment</span>
            <div className="font-mono tabular-nums font-semibold text-indigo-700 mt-0.5">
              {typeof roleAlignmentScore === 'number' ? `${roleAlignmentScore.toFixed(1)}%` : '-'}
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-500">Placement Threshold: 50.0%</span>
        <span className={`inline-flex items-center gap-1.5 font-semibold ${riskTextColor}`}>
          <RiskIcon className="w-3.5 h-3.5" />
          <span>{riskLevel} Risk</span>
        </span>
      </div>
    </div>
  );
}
