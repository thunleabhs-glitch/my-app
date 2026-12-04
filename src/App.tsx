import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  Menu,
  School,
  Settings,
  Table2,
  X,
} from 'lucide-react';
import { AdminManagementView } from './components/AdminManagementView';
import { AttendanceView } from './components/AttendanceView';
import { AuthView } from './components/AuthView';
import { AveragesView } from './components/AveragesView';
import { ClassSettingsModal } from './components/ClassSettingsModal';
import { DashboardView } from './components/DashboardView';
import { GoogleSheetsMasterPanel } from './components/GoogleSheetsMasterPanel';
import { HonorRollView } from './components/HonorRollView';
import { ReportsView } from './components/ReportsView';
import { ScoresView } from './components/ScoresView';
import { Sidebar } from './components/Sidebar';
import { StudentsView } from './components/StudentsView';
import {
  AttendanceBook,
  AttendanceStatus,
  AuthUser,
  ClassConfig,
  ClassroomRecord,
  SchoolRecord,
  ScoreBook,
  ScorePeriod,
  Student,
  SubjectKey,
  SubjectScores,
  TabId,
} from './types/classroom';
import { ApiError, apiRequest } from './utils/api';
import { exportFullReportToExcel } from './utils/excel';

const TAB_TITLES: Record<TabId, string> = {
  dashboard: 'ទិដ្ឋភាពទូទៅ',
  students: 'ចុះឈ្មោះសិស្ស',
  attendance: 'ចុះវត្តមាន',
  scores: 'បញ្ចូលពិន្ទុ',
  averages: 'តារាងមធ្យមភាគ',
  honor_roll: 'តារាងកិត្តិយស',
  reports: 'របាយការណ៍ស្ថិតិ',
};

const ROLE_LABELS: Record<AuthUser['role'], string> = {
  super_admin: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ',
  school_admin: 'គណនីសាលារៀន',
  classroom_teacher: 'គណនីថ្នាក់រៀន',
};

export default function App() {
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envAdminConfigured, setEnvAdminConfigured] = useState(false);

  // Authentication state held strictly in JavaScript memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  const [bootstrapLoading, setBootstrapLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [saveError, setSaveError] = useState('');

  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>([]);
  const [accounts, setAccounts] = useState<AuthUser[]>([]);

  const [viewMode, setViewMode] = useState<'management' | 'classroom'>('management');
  const [activeClassroomId, setActiveClassroomId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);

  // Change own password modal state
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  // Refs to prevent stale closures or out-of-order writes during rapid edits
  const classroomsRef = useRef<ClassroomRecord[]>([]);
  classroomsRef.current = classrooms;
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const fetchAuthStatus = useCallback(async () => {
    setAuthStatusLoading(true);
    try {
      const status = await apiRequest<{
        needsSetup: boolean;
        envAdminConfigured: boolean;
      }>('/api/auth/status');
      setNeedsSetup(status.needsSetup);
      setEnvAdminConfigured(status.envAdminConfigured);
    } catch {
      setGlobalError('មិនអាចភ្ជាប់ទៅកាន់ម៉ាស៊ីនមេបានទេ សូមព្យាយាមម្តងទៀត');
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAuthStatus();
  }, [fetchAuthStatus]);

  const handleLogout = useCallback(() => {
    setToken(null);
    setCurrentUser(null);
    setSchools([]);
    setClassrooms([]);
    setAccounts([]);
    setActiveClassroomId(null);
    setViewMode('management');
    setActiveTab('dashboard');
    setSettingsOpen(false);
    setSheetsModalOpen(false);
    setChangePwOpen(false);
    setSaveError('');
    setGlobalError('');
    void fetchAuthStatus();
  }, [fetchAuthStatus]);

  const loadBootstrap = useCallback(
    async (authToken: string, user: AuthUser) => {
      setBootstrapLoading(true);
      setGlobalError('');
      try {
        const res = await apiRequest<{
          user: AuthUser;
          schools: SchoolRecord[];
          classrooms: ClassroomRecord[];
          accounts: AuthUser[];
        }>('/api/bootstrap', { token: authToken });

        setCurrentUser(res.user);
        setSchools(res.schools);
        setClassrooms(res.classrooms);
        classroomsRef.current = res.classrooms;
        setAccounts(res.accounts);

        if (res.user.role === 'classroom_teacher') {
          const targetId =
            res.user.classroomId || res.classrooms[0]?.id || null;
          setActiveClassroomId(targetId);
          setViewMode('classroom');
        } else {
          setActiveClassroomId((prev) =>
            prev && res.classrooms.some((c) => c.id === prev) ? prev : null
          );
          if (user.role === 'super_admin' || user.role === 'school_admin') {
            setViewMode((prevMode) => {
              if (prevMode === 'classroom') return 'classroom';
              return 'management';
            });
          }
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleLogout();
          return;
        }
        setGlobalError(
          err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការទាញទិន្នន័យពីម៉ាស៊ីនមេ'
        );
      } finally {
        setBootstrapLoading(false);
      }
    },
    [handleLogout]
  );

  const handleAuthSuccess = (newToken: string, user: AuthUser) => {
    setToken(newToken);
    setCurrentUser(user);
    setNeedsSetup(false);
    setActiveTab('dashboard');
    setViewMode(user.role === 'classroom_teacher' ? 'classroom' : 'management');
    void loadBootstrap(newToken, user);
  };

  const activeClassroom = useMemo(
    () => classrooms.find((c) => c.id === activeClassroomId) || null,
    [classrooms, activeClassroomId]
  );

  const activeSchool = useMemo(
    () =>
      activeClassroom
        ? schools.find((s) => s.id === activeClassroom.schoolId) || null
        : null,
    [schools, activeClassroom]
  );

  const activeConfig: ClassConfig | null = useMemo(() => {
    if (!activeClassroom || !activeSchool) return null;
    return {
      schoolName: activeSchool.schoolName,
      village: activeSchool.village,
      commune: activeSchool.commune,
      district: activeSchool.district,
      province: activeSchool.province,
      gradeLevel: activeClassroom.gradeLevel,
      academicYear: activeClassroom.academicYear,
      referenceYearForAge: activeClassroom.referenceYearForAge,
      teacherName: activeClassroom.teacherName,
    };
  }, [activeSchool, activeClassroom]);

  // Apply an immutable transform to the active classroom and persist sequentially
  const updateActiveClassroomData = useCallback(
    (
      updater: (cls: ClassroomRecord) => {
        students: Student[];
        scores: ScoreBook;
        attendance: AttendanceBook;
      }
    ) => {
      if (!activeClassroomId || !token) return;
      const targetId = activeClassroomId;
      const current = classroomsRef.current.find((c) => c.id === targetId);
      if (!current) return;

      const updatedFields = updater(current);
      const nextClassroom: ClassroomRecord = {
        ...current,
        students: updatedFields.students,
        scores: updatedFields.scores,
        attendance: updatedFields.attendance,
      };

      const nextList = classroomsRef.current.map((c) =>
        c.id === targetId ? nextClassroom : c
      );
      classroomsRef.current = nextList;
      setClassrooms(nextList);
      setSaveError('');

      saveQueueRef.current = saveQueueRef.current
        .then(async () => {
          await apiRequest(`/api/classrooms/${targetId}/data`, {
            method: 'PUT',
            token,
            body: {
              students: nextClassroom.students,
              scores: nextClassroom.scores,
              attendance: nextClassroom.attendance,
            },
          });
        })
        .catch((err) => {
          if (err instanceof ApiError && err.status === 401) {
            handleLogout();
            return;
          }
          setSaveError(
            err instanceof Error
              ? err.message
              : 'មិនអាចរក្សាទុកទិន្នន័យទៅម៉ាស៊ីនមេបានទេ'
          );
        });
    },
    [activeClassroomId, token, handleLogout]
  );

  const handleReplaceClassroomFromSheet = useCallback(
    async (
      classroomId: string,
      data: {
        students: Student[];
        scores: ScoreBook;
        attendance: AttendanceBook;
      }
    ) => {
      if (!token || !currentUser) return;
      await apiRequest(`/api/classrooms/${classroomId}/data`, {
        method: 'PUT',
        token,
        body: data,
      });
      await loadBootstrap(token, currentUser);
    },
    [token, currentUser, loadBootstrap]
  );

  const handleAddStudent = (newStudent: Omit<Student, 'id'>) => {
    const id = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    updateActiveClassroomData((cls) => ({
      students: [...cls.students, { ...newStudent, id }],
      scores: cls.scores,
      attendance: cls.attendance,
    }));
  };

  const handleUpdateStudent = (updated: Student) => {
    updateActiveClassroomData((cls) => ({
      students: cls.students.map((s) => (s.id === updated.id ? updated : s)),
      scores: cls.scores,
      attendance: cls.attendance,
    }));
  };

  const handleDeleteStudent = (id: string) => {
    updateActiveClassroomData((cls) => {
      const nextScores = { ...cls.scores };
      delete nextScores[id];
      return {
        students: cls.students.filter((s) => s.id !== id),
        scores: nextScores,
        attendance: cls.attendance,
      };
    });
  };

  const handleImportStudents = (
    imported: Omit<Student, 'id'>[],
    replaceAll: boolean
  ) => {
    const withIds: Student[] = imported.map((item, idx) => ({
      ...item,
      id: `st-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    }));

    updateActiveClassroomData((cls) => ({
      students: replaceAll ? withIds : [...cls.students, ...withIds],
      scores: replaceAll ? {} : cls.scores,
      attendance: replaceAll ? {} : cls.attendance,
    }));
  };

  const handleSetAttendance = (
    date: string,
    studentId: string,
    status: AttendanceStatus,
    note?: string
  ) => {
    updateActiveClassroomData((cls) => ({
      students: cls.students,
      scores: cls.scores,
      attendance: {
        ...cls.attendance,
        [date]: {
          ...(cls.attendance[date] || {}),
          [studentId]: { status, note },
        },
      },
    }));
  };

  const handleMarkAllPresent = (date: string) => {
    updateActiveClassroomData((cls) => {
      const existing = cls.attendance[date] || {};
      const nextDay: Record<string, { status: AttendanceStatus; note?: string }> = {};
      for (const s of cls.students) {
        nextDay[s.id] = {
          status: 'present',
          note: existing[s.id]?.note || '',
        };
      }
      return {
        students: cls.students,
        scores: cls.scores,
        attendance: {
          ...cls.attendance,
          [date]: nextDay,
        },
      };
    });
  };

  const handleUpdateScore = (
    studentId: string,
    period: ScorePeriod,
    subject: SubjectKey,
    value: number | undefined
  ) => {
    updateActiveClassroomData((cls) => {
      const studentBook = cls.scores[studentId] || {};
      const periodBook = { ...(studentBook[period] || {}) };
      if (value === undefined) {
        delete periodBook[subject];
      } else {
        periodBook[subject] = value;
      }
      return {
        students: cls.students,
        attendance: cls.attendance,
        scores: {
          ...cls.scores,
          [studentId]: {
            ...studentBook,
            [period]: periodBook,
          },
        },
      };
    });
  };

  const handleBulkImportScores = (
    period: ScorePeriod,
    entries: { studentId: string; scores: SubjectScores }[]
  ) => {
    updateActiveClassroomData((cls) => {
      const nextScores = { ...cls.scores };
      for (const entry of entries) {
        const studentBook = nextScores[entry.studentId] || {};
        nextScores[entry.studentId] = {
          ...studentBook,
          [period]: {
            ...(studentBook[period] || {}),
            ...entry.scores,
          },
        };
      }
      return {
        students: cls.students,
        attendance: cls.attendance,
        scores: nextScores,
      };
    });
  };

  const handleSaveSettings = async (updated: ClassConfig) => {
    if (!token || !currentUser || !activeClassroom || !activeSchool) return;
    const canEditSchool =
      currentUser.role === 'super_admin' || currentUser.role === 'school_admin';

    if (canEditSchool) {
      await apiRequest(`/api/schools/${activeSchool.id}`, {
        method: 'PUT',
        token,
        body: {
          schoolName: updated.schoolName,
          village: updated.village,
          commune: updated.commune,
          district: updated.district,
          province: updated.province,
        },
      });
    }

    await apiRequest(`/api/classrooms/${activeClassroom.id}`, {
      method: 'PUT',
      token,
      body: {
        gradeLevel: updated.gradeLevel,
        academicYear: updated.academicYear,
        teacherName: updated.teacherName,
        referenceYearForAge: updated.referenceYearForAge,
      },
    });

    await loadBootstrap(token, currentUser);
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !currentUser) return;
    setPwError('');
    setPwSuccess('');

    if (newPassword.length < 6) {
      setPwError('ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ');
      return;
    }

    setPwSaving(true);
    try {
      await apiRequest(`/api/accounts/${currentUser.id}/password`, {
        method: 'PUT',
        token,
        body: { password: newPassword },
      });
      setPwSuccess('បានផ្លាស់ប្តូរពាក្យសម្ងាត់ដោយជោគជ័យ');
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => {
        setChangePwOpen(false);
        setPwSuccess('');
      }, 900);
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : 'មិនអាចផ្លាស់ប្តូរពាក្យសម្ងាត់បានទេ'
      );
    } finally {
      setPwSaving(false);
    }
  };

  if (authStatusLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">
          កំពុងផ្ទុកប្រព័ន្ធគ្រប់គ្រងសាលារៀន...
        </div>
      </div>
    );
  }

  if (!token || !currentUser) {
    return (
      <AuthView
        needsSetup={needsSetup}
        envAdminConfigured={envAdminConfigured}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (bootstrapLoading && schools.length === 0 && classrooms.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">
          កំពុងទាញទិន្នន័យសាលារៀន និងថ្នាក់រៀន...
        </div>
      </div>
    );
  }

  const isAdmin =
    currentUser.role === 'super_admin' || currentUser.role === 'school_admin';

  // Management Portal Mode (Super Admin & School Admin)
  if (isAdmin && viewMode === 'management') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              <School className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">
                ប្រព័ន្ធគ្រប់គ្រងសាលា និងថ្នាក់រៀនបឋមសិក្សា
              </div>
              <div className="text-xs text-slate-500 truncate">
                {currentUser.displayName} · {ROLE_LABELS[currentUser.role]}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPwError('');
                setPwSuccess('');
                setNewPassword('');
                setConfirmNewPassword('');
                setChangePwOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">ប្តូរពាក្យសម្ងាត់</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>ចាកចេញ</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {globalError && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {globalError}
            </div>
          )}

          <AdminManagementView
            currentUser={currentUser}
            token={token}
            schools={schools}
            classrooms={classrooms}
            accounts={accounts}
            onRefresh={() => loadBootstrap(token, currentUser)}
            onEnterClassroom={(cid) => {
              setActiveClassroomId(cid);
              setActiveTab('dashboard');
              setViewMode('classroom');
            }}
          />
        </main>

        {changePwOpen && (
          <ChangePasswordModal
            newPassword={newPassword}
            confirmNewPassword={confirmNewPassword}
            onChangeNewPassword={setNewPassword}
            onChangeConfirmPassword={setConfirmNewPassword}
            error={pwError}
            success={pwSuccess}
            saving={pwSaving}
            onSubmit={handleChangeOwnPassword}
            onClose={() => setChangePwOpen(false)}
          />
        )}
      </div>
    );
  }

  // Fallback if classroom cannot be resolved
  if (!activeClassroom || !activeSchool || !activeConfig) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md w-full text-center space-y-4">
          <div className="text-base font-bold text-slate-900">
            មិនមានថ្នាក់រៀនត្រូវបានជ្រើសរើស ឬថ្នាក់រៀនត្រូវបានលុប
          </div>
          <p className="text-xs text-slate-600">
            សូមទាក់ទងអ្នកគ្រប់គ្រងសាលារៀន ឬត្រឡប់ទៅផ្ទាំងគ្រប់គ្រងដើម្បីជ្រើសរើសថ្នាក់រៀន។
          </p>
          <div className="flex items-center justify-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setViewMode('management')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>ត្រឡប់ទៅគ្រប់គ្រងសាលា</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>ចាកចេញ</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Classroom Workspace Mode
  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        config={activeConfig}
        currentUser={currentUser}
        onBackToManagement={isAdmin ? () => setViewMode('management') : undefined}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenChangePassword={() => {
          setPwError('');
          setPwSuccess('');
          setNewPassword('');
          setConfirmNewPassword('');
          setChangePwOpen(true);
        }}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="បើកម៉ឺនុយ"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden md:inline whitespace-nowrap truncate max-w-[200px]">
                {activeConfig.schoolName}
              </span>
              <span className="text-slate-300 hidden md:inline">/</span>
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {activeConfig.gradeLevel}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setViewMode('management')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden md:inline">ប្តូរថ្នាក់ / សាលា</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSheetsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
            >
              <Table2 className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Google Sheets</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">កំណត់ថ្នាក់រៀន</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportFullReportToExcel(
                  activeClassroom.students,
                  activeClassroom.scores,
                  activeConfig
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>ទាញចេញ Excel</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {saveError && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2 no-print">
              <span>{saveError}</span>
              <button
                type="button"
                onClick={() => setSaveError('')}
                className="text-rose-700 hover:text-rose-900 font-medium"
              >
                បិទ
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              students={activeClassroom.students}
              scores={activeClassroom.scores}
              attendance={activeClassroom.attendance}
              config={activeConfig}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'students' && (
            <StudentsView
              students={activeClassroom.students}
              config={activeConfig}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
              onImportStudents={handleImportStudents}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendanceView
              students={activeClassroom.students}
              attendance={activeClassroom.attendance}
              config={activeConfig}
              onSetAttendance={handleSetAttendance}
              onMarkAllPresent={handleMarkAllPresent}
            />
          )}

          {activeTab === 'scores' && (
            <ScoresView
              students={activeClassroom.students}
              scores={activeClassroom.scores}
              config={activeConfig}
              onUpdateScore={handleUpdateScore}
              onBulkImportScores={handleBulkImportScores}
            />
          )}

          {activeTab === 'averages' && (
            <AveragesView
              students={activeClassroom.students}
              scores={activeClassroom.scores}
              config={activeConfig}
            />
          )}

          {activeTab === 'honor_roll' && (
            <HonorRollView
              students={activeClassroom.students}
              scores={activeClassroom.scores}
              config={activeConfig}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              students={activeClassroom.students}
              scores={activeClassroom.scores}
              config={activeConfig}
            />
          )}
        </main>
      </div>

      {settingsOpen && (
        <ClassSettingsModal
          config={activeConfig}
          canEditSchool={isAdmin}
          onSave={handleSaveSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {sheetsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl w-full max-w-4xl shadow-2xl max-h-[92vh] overflow-y-auto p-4 sm:p-6">
            <GoogleSheetsMasterPanel
              mode="classroom"
              currentUser={currentUser}
              token={token}
              schools={schools}
              classrooms={classrooms}
              activeSchool={activeSchool}
              activeClassroom={activeClassroom}
              onRefresh={() => loadBootstrap(token, currentUser)}
              onUpdateClassroomData={handleReplaceClassroomFromSheet}
              onClose={() => setSheetsModalOpen(false)}
            />
          </div>
        </div>
      )}

      {changePwOpen && (
        <ChangePasswordModal
          newPassword={newPassword}
          confirmNewPassword={confirmNewPassword}
          onChangeNewPassword={setNewPassword}
          onChangeConfirmPassword={setConfirmNewPassword}
          error={pwError}
          success={pwSuccess}
          saving={pwSaving}
          onSubmit={handleChangeOwnPassword}
          onClose={() => setChangePwOpen(false)}
        />
      )}
    </div>
  );
}

interface ChangePasswordModalProps {
  newPassword: string;
  confirmNewPassword: string;
  onChangeNewPassword: (v: string) => void;
  onChangeConfirmPassword: (v: string) => void;
  error: string;
  success: string;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  newPassword,
  confirmNewPassword,
  onChangeNewPassword,
  onChangeConfirmPassword,
  error,
  success,
  saving,
  onSubmit,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">ផ្លាស់ប្តូរពាក្យសម្ងាត់ផ្ទាល់ខ្លួន</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              ពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៦ តួអក្សរ)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => onChangeNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              បញ្ជាក់ពាក្យសម្ងាត់ថ្មីម្តងទៀត
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmNewPassword}
              onChange={(e) => onChangeConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
              {success}
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកពាក្យសម្ងាត់'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
