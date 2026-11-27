import {
  BarChart3,
  Clock,
  Compass,
  Cpu,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  ListChecks,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const studentLinks = [
  { to: '/student/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/student/profile', icon: UserCheck, label: 'Profile & Verification' },
  { to: '/student/predict', icon: Cpu, label: 'Employability Prediction' },
  { to: '/student/ai-hub', icon: Sparkles, label: 'AI Career Prep Hub' },
  { to: '/student/history', icon: Clock, label: 'Prediction History' },
  { to: '/student/recommendations', icon: Compass, label: 'Career Recommendations' },
];

const adminLinks = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Admin Dashboard' },
  { to: '/admin/academic-verification', icon: FileCheck2, label: 'Academic Verification' },
  { to: '/admin/students', icon: Users, label: 'Student Management' },
  { to: '/admin/predictions', icon: ListChecks, label: 'Prediction Management' },
  { to: '/admin/analytics', icon: BarChart3, label: 'Placement Analytics' },
  { to: '/admin/model-performance', icon: LineChart, label: 'ML Model Performance' },
];

export default function Sidebar({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const links = user?.role === 'admin' ? adminLinks : studentLinks;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <GraduationCap className="w-5 h-5 text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <div
                className="text-base font-bold tracking-tight text-white whitespace-nowrap truncate"
                title="Predictive Framework for Student Employability and Career Readiness"
              >
                PF-SECR
              </div>
              <div className="text-[11px] text-slate-400 whitespace-nowrap truncate">
                {user?.role === 'admin' ? 'Admin Governance Portal' : 'Student Readiness Portal'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <div className="text-[11px] text-slate-500 leading-snug">
            Predictive Framework for Student Employability &amp; Career Readiness
          </div>
          <div className="pt-1.5 truncate font-medium text-slate-300">{user?.fullName}</div>
          <div className="truncate">{user?.email}</div>
        </div>
      </aside>
    </>
  );
}
