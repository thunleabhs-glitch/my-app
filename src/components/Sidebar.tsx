import React from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpenCheck,
  CalendarCheck2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Settings,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { AuthUser, ClassConfig, TabId } from '../types/classroom';

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  config: ClassConfig;
  currentUser: AuthUser;
  onBackToManagement?: () => void;
  onOpenSettings: () => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'ទិដ្ឋភាពទូទៅ', icon: LayoutDashboard },
  { id: 'students', label: 'ចុះឈ្មោះសិស្ស', icon: Users },
  { id: 'attendance', label: 'ចុះវត្តមាន', icon: CalendarCheck2 },
  { id: 'scores', label: 'បញ្ចូលពិន្ទុ', icon: BookOpenCheck },
  { id: 'averages', label: 'តារាងមធ្យមភាគ', icon: Table2 },
  { id: 'honor_roll', label: 'តារាងកិត្តិយស', icon: Award },
  { id: 'reports', label: 'របាយការណ៍ស្ថិតិ', icon: BarChart3 },
];

const ROLE_LABELS: Record<AuthUser['role'], string> = {
  super_admin: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ',
  school_admin: 'គណនីសាលារៀន',
  classroom_teacher: 'គណនីថ្នាក់រៀន',
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  config,
  currentUser,
  onBackToManagement,
  onOpenSettings,
  onOpenChangePassword,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64 select-none">
      {/* Brand header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-base font-bold text-slate-900 truncate">
            គ្រប់គ្រងថ្នាក់រៀន
          </div>
          <div className="text-xs text-slate-500 truncate mt-0.5">
            {config.gradeLevel} · {config.academicYear}
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="បិទម៉ឺនុយ"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {onBackToManagement && (
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => {
              onBackToManagement();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">ត្រឡប់ទៅគ្រប់គ្រងសាលា</span>
          </button>
        </div>
      )}

      {/* Navigation items */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* School, Account & Settings Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-2.5">
        <div>
          <div className="text-xs font-semibold text-slate-900 truncate">
            {config.schoolName}
          </div>
          <div className="text-xs text-slate-500 truncate mt-0.5">
            {config.teacherName}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200/80">
          <div className="text-xs font-medium text-slate-800 truncate">
            {currentUser.displayName}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {ROLE_LABELS[currentUser.role]} · <span className="font-mono-num">{currentUser.username}</span>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
            <span>កំណត់ព័ត៌មានថ្នាក់រៀន</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                onOpenChangePassword();
                onCloseMobile();
              }}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-3 h-3 text-slate-500" />
              <span>ប្តូរលេខសម្ងាត់</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onLogout();
                onCloseMobile();
              }}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3 h-3" />
              <span>ចាកចេញ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">{navContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
