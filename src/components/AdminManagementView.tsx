import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ExternalLink,
  KeyRound,
  Layers,
  Pencil,
  Plus,
  School,
  Table2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AuthUser,
  ClassroomRecord,
  SchoolRecord,
  UserRole,
} from '../types/classroom';
import { apiRequest } from '../utils/api';
import { formatFullLocation, isStudentActive } from '../utils/calculations';
import { GoogleSheetsMasterPanel } from './GoogleSheetsMasterPanel';

interface AdminManagementViewProps {
  currentUser: AuthUser;
  token: string;
  schools: SchoolRecord[];
  classrooms: ClassroomRecord[];
  accounts: AuthUser[];
  onRefresh: () => Promise<void>;
  onEnterClassroom: (classroomId: string) => void;
}

export const AdminManagementView: React.FC<AdminManagementViewProps> = ({
  currentUser,
  token,
  schools,
  classrooms,
  accounts,
  onRefresh,
  onEnterClassroom,
}) => {
  const [subTab, setSubTab] = useState<'schools' | 'accounts' | 'sheets'>('schools');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // School modal
  const [schoolModalOpen, setSchoolModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<SchoolRecord | null>(null);
  const [schoolForm, setSchoolForm] = useState({
    schoolName: '',
    village: '',
    commune: '',
    district: '',
    province: '',
  });

  // Classroom modal
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassroomRecord | null>(null);
  const [classForm, setClassForm] = useState({
    schoolId: '',
    gradeLevel: '',
    academicYear: '២០២៥ - ២០២៦',
    referenceYearForAge: 2026,
    teacherName: '',
  });

  // Account modal
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'classroom_teacher' as UserRole,
    schoolId: '',
    classroomId: '',
  });

  // Reset Password modal
  const [resetTarget, setResetTarget] = useState<AuthUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  // Inline delete confirm
  const [confirmDeleteSchoolId, setConfirmDeleteSchoolId] = useState<string | null>(null);
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const isSuperAdmin = currentUser.role === 'super_admin';

  const openNewSchool = () => {
    setErrorMsg('');
    setEditingSchool(null);
    setSchoolForm({
      schoolName: '',
      village: '',
      commune: '',
      district: '',
      province: '',
    });
    setSchoolModalOpen(true);
  };

  const openEditSchool = (s: SchoolRecord) => {
    setErrorMsg('');
    setEditingSchool(s);
    setSchoolForm({
      schoolName: s.schoolName,
      village: s.village,
      commune: s.commune,
      district: s.district,
      province: s.province,
    });
    setSchoolModalOpen(true);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBusy(true);
    try {
      if (editingSchool) {
        await apiRequest(`/api/schools/${editingSchool.id}`, {
          method: 'PUT',
          body: schoolForm,
          token,
        });
      } else {
        await apiRequest('/api/schools', {
          method: 'POST',
          body: schoolForm,
          token,
        });
      }
      await onRefresh();
      setSchoolModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការរក្សាទុកសាលារៀន');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSchool = async (schoolId: string) => {
    setErrorMsg('');
    setBusy(true);
    try {
      await apiRequest(`/api/schools/${schoolId}`, {
        method: 'DELETE',
        token,
      });
      setConfirmDeleteSchoolId(null);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចលុបសាលារៀនបានទេ');
    } finally {
      setBusy(false);
    }
  };

  const openNewClass = (schoolId: string) => {
    setErrorMsg('');
    setEditingClass(null);
    setClassForm({
      schoolId,
      gradeLevel: '',
      academicYear: '២០២៥ - ២០២៦',
      referenceYearForAge: 2026,
      teacherName: '',
    });
    setClassModalOpen(true);
  };

  const openEditClass = (cls: ClassroomRecord) => {
    setErrorMsg('');
    setEditingClass(cls);
    setClassForm({
      schoolId: cls.schoolId,
      gradeLevel: cls.gradeLevel,
      academicYear: cls.academicYear,
      referenceYearForAge: cls.referenceYearForAge,
      teacherName: cls.teacherName,
    });
    setClassModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBusy(true);
    try {
      if (editingClass) {
        await apiRequest(`/api/classrooms/${editingClass.id}`, {
          method: 'PUT',
          body: classForm,
          token,
        });
      } else {
        await apiRequest(`/api/schools/${classForm.schoolId}/classrooms`, {
          method: 'POST',
          body: classForm,
          token,
        });
      }
      await onRefresh();
      setClassModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការរក្សាទុកថ្នាក់រៀន');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteClass = async (classroomId: string) => {
    setErrorMsg('');
    setBusy(true);
    try {
      await apiRequest(`/api/classrooms/${classroomId}`, {
        method: 'DELETE',
        token,
      });
      setConfirmDeleteClassId(null);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចលុបថ្នាក់រៀនបានទេ');
    } finally {
      setBusy(false);
    }
  };

  const openNewAccount = (preset?: {
    role: UserRole;
    schoolId: string;
    classroomId?: string;
    displayName?: string;
  }) => {
    setErrorMsg('');
    const defaultSchoolId = preset?.schoolId || schools[0]?.id || '';
    const schoolClasses = classrooms.filter((c) => c.schoolId === defaultSchoolId);
    setAccountForm({
      username: '',
      displayName: preset?.displayName || '',
      password: '',
      role: preset?.role || (isSuperAdmin ? 'school_admin' : 'classroom_teacher'),
      schoolId: defaultSchoolId,
      classroomId: preset?.classroomId || schoolClasses[0]?.id || '',
    });
    setAccountModalOpen(true);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBusy(true);
    try {
      await apiRequest('/api/accounts', {
        method: 'POST',
        body: accountForm,
        token,
      });
      await onRefresh();
      setAccountModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចបង្កើតគណនីបានទេ');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setErrorMsg('');
    setBusy(true);
    try {
      await apiRequest(`/api/accounts/${resetTarget.id}/password`, {
        method: 'PUT',
        body: { password: resetPassword },
        token,
      });
      setResetTarget(null);
      setResetPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចប្តូរពាក្យសម្ងាត់បានទេ');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (userId: string) => {
    setErrorMsg('');
    setBusy(true);
    try {
      await apiRequest(`/api/accounts/${userId}`, {
        method: 'DELETE',
        token,
      });
      setConfirmDeleteUserId(null);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចលុបគណនីបានទេ');
    } finally {
      setBusy(false);
    }
  };

  const totalActiveStudents = classrooms.reduce(
    (sum, c) => sum + c.students.filter((s) => isStudentActive(s)).length,
    0
  );

  const selectedSchoolClasses = classrooms.filter(
    (c) => c.schoolId === accountForm.schoolId
  );

  const getRoleLabel = (role: UserRole) => {
    if (role === 'super_admin') return 'អ្នកគ្រប់គ្រងប្រព័ន្ធ';
    if (role === 'school_admin') return 'គណនីសាលារៀន';
    return 'គណនីថ្នាក់រៀន';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            {isSuperAdmin ? 'កម្រិតអ្នកគ្រប់គ្រងប្រព័ន្ធ (ច្រើនសាលារៀន)' : 'កម្រិតគណនីគ្រប់គ្រងសាលារៀន'}
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            គ្រប់គ្រងសាលារៀន ថ្នាក់រៀន និងគណនីចូលប្រើប្រាស់
          </h1>
          <div className="text-xs text-slate-500 mt-1 font-mono-num">
            សាលារៀន {schools.length} · ថ្នាក់រៀន {classrooms.length} · សិស្សកំពុងសិក្សា {totalActiveStudents} នាក់ · គណនី {accounts.length}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('schools')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === 'schools'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              សាលារៀន និងថ្នាក់រៀន
            </button>
            <button
              type="button"
              onClick={() => setSubTab('accounts')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === 'accounts'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              គណនីសាលា និងថ្នាក់រៀន ({accounts.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('sheets')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === 'sheets'
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Google Sheets Master Data</span>
            </button>
          </div>

          {isSuperAdmin && subTab === 'schools' && (
            <button
              type="button"
              onClick={openNewSchool}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>បង្កើតសាលារៀនថ្មី</span>
            </button>
          )}

          {subTab === 'accounts' && (
            <button
              type="button"
              onClick={() => openNewAccount()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>បង្កើតគណនីថ្មី</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {subTab === 'sheets' ? (
        <GoogleSheetsMasterPanel
          mode="admin"
          currentUser={currentUser}
          token={token}
          schools={schools}
          classrooms={classrooms}
          onRefresh={onRefresh}
        />
      ) : subTab === 'schools' ? (
        <div className="space-y-5">
          {schools.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-medium text-slate-700">
                មិនទាន់មានសាលារៀននៅឡើយទេ
              </div>
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={openNewSchool}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  <Plus className="w-4 h-4" />
                  <span>បង្កើតសាលារៀនដំបូង</span>
                </button>
              )}
            </div>
          ) : (
            schools.map((school) => {
              const schoolClasses = classrooms.filter(
                (c) => c.schoolId === school.id
              );
              const schoolAccounts = accounts.filter(
                (a) => a.schoolId === school.id && a.role === 'school_admin'
              );
              const schoolStudentCount = schoolClasses.reduce(
                (sum, c) =>
                  sum + c.students.filter((s) => isStudentActive(s)).length,
                0
              );

              return (
                <div
                  key={school.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  {/* School Header */}
                  <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/50">
                    <div>
                      <div className="flex items-center gap-2">
                        <School className="w-4 h-4 text-blue-700 shrink-0" />
                        <h2 className="text-base font-bold text-slate-900">
                          {school.schoolName}
                        </h2>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        {formatFullLocation({
                          schoolName: school.schoolName,
                          village: school.village,
                          commune: school.commune,
                          district: school.district,
                          province: school.province,
                          gradeLevel: '',
                          academicYear: '',
                          referenceYearForAge: 2026,
                          teacherName: '',
                        }) || 'មិនទាន់កំណត់ទីតាំង'}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 font-mono-num flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>
                          ថ្នាក់រៀន {schoolClasses.length} · សិស្សកំពុងសិក្សា {schoolStudentCount} នាក់ · គណនីសាលា{' '}
                          {schoolAccounts.length > 0
                            ? schoolAccounts.map((a) => a.username).join(', ')
                            : 'មិនទាន់មាន'}
                        </span>
                        {school.masterSheetId && (
                          <a
                            href={`https://docs.google.com/spreadsheets/d/${school.masterSheetId}/edit`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                          >
                            <Table2 className="w-3.5 h-3.5" />
                            <span>
                              Master Sheet: {school.masterSheetTitle || school.masterSheetId}
                            </span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditSchool(school)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>កែសាលា</span>
                      </button>

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            openNewAccount({
                              role: 'school_admin',
                              schoolId: school.id,
                              displayName: `នាយកសាលា ${school.schoolName}`,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                          <span>+ គណនីសាលារៀន</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openNewClass(school.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>បង្កើតថ្នាក់រៀន</span>
                      </button>

                      {isSuperAdmin &&
                        (confirmDeleteSchoolId === school.id ? (
                          <div className="inline-flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteSchool(school.id)}
                              className="px-2.5 py-1.5 text-xs font-medium bg-rose-600 text-white rounded-lg hover:bg-rose-700"
                            >
                              បញ្ជាក់លុប
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSchoolId(null)}
                              className="px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                            >
                              ទេ
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSchoolId(school.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                            title="លុបសាលារៀន"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Classrooms Table inside School */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/40 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4 w-12">ល.រ</th>
                          <th className="py-3 px-4">ថ្នាក់រៀន</th>
                          <th className="py-3 px-4">ឆ្នាំសិក្សា</th>
                          <th className="py-3 px-4">គ្រូបន្ទុកថ្នាក់</th>
                          <th className="py-3 px-4 text-right">ចំនួនសិស្ស</th>
                          <th className="py-3 px-4">គណនីថ្នាក់រៀន</th>
                          <th className="py-3 px-4 text-right">សកម្មភាព</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {schoolClasses.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                              មិនទាន់មានថ្នាក់រៀនក្នុងសាលានេះទេ — ចុច «បង្កើតថ្នាក់រៀន» ដើម្បីបន្ថែម
                            </td>
                          </tr>
                        ) : (
                          schoolClasses.map((cls, idx) => {
                            const activeCount = cls.students.filter((s) =>
                              isStudentActive(s)
                            ).length;
                            const femaleCount = cls.students.filter(
                              (s) => isStudentActive(s) && s.gender === 'female'
                            ).length;
                            const classAccounts = accounts.filter(
                              (a) =>
                                a.classroomId === cls.id &&
                                a.role === 'classroom_teacher'
                            );

                            return (
                              <tr key={cls.id} className="hover:bg-slate-50/70">
                                <td className="py-3 px-4 font-mono-num text-xs text-slate-500">
                                  {idx + 1}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-900">
                                  <div className="flex items-center gap-2">
                                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{cls.gradeLevel}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-xs text-slate-600">
                                  {cls.academicYear}
                                </td>
                                <td className="py-3 px-4 text-slate-700">
                                  {cls.teacherName}
                                </td>
                                <td className="py-3 px-4 text-right font-mono-num text-xs">
                                  <span className="font-bold text-slate-900">
                                    {activeCount}
                                  </span>{' '}
                                  <span className="text-slate-500">
                                    (ស្រី {femaleCount})
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-xs">
                                  {classAccounts.length > 0 ? (
                                    <span className="font-mono-num font-medium text-blue-800">
                                      {classAccounts.map((a) => a.username).join(', ')}
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openNewAccount({
                                          role: 'classroom_teacher',
                                          schoolId: school.id,
                                          classroomId: cls.id,
                                          displayName: cls.teacherName || cls.gradeLevel,
                                        })
                                      }
                                      className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                                    >
                                      + បង្កើតគណនីថ្នាក់
                                    </button>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onEnterClassroom(cls.id)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
                                    >
                                      <span>ចូលធ្វើការក្នុងថ្នាក់</span>
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        openNewAccount({
                                          role: 'classroom_teacher',
                                          schoolId: school.id,
                                          classroomId: cls.id,
                                          displayName: cls.teacherName || cls.gradeLevel,
                                        })
                                      }
                                      className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-md"
                                      title="បង្កើតគណនីថ្នាក់រៀន"
                                    >
                                      <UserPlus className="w-4 h-4" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => openEditClass(cls)}
                                      className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                                      title="កែប្រែថ្នាក់រៀន"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>

                                    {confirmDeleteClassId === cls.id ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteClass(cls.id)}
                                          className="px-2 py-1 text-xs font-medium bg-rose-600 text-white rounded hover:bg-rose-700"
                                        >
                                          លុប
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteClassId(null)}
                                          className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
                                        >
                                          ទេ
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteClassId(cls.id)}
                                        className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                                        title="លុបថ្នាក់រៀន"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Accounts Management Table */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm font-bold text-slate-900">
                បញ្ជីគណនីចូលប្រើប្រាស់របស់សាលារៀន និងថ្នាក់រៀន
              </h2>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-12">ល.រ</th>
                  <th className="py-3 px-4">ឈ្មោះគណនី (Username)</th>
                  <th className="py-3 px-4">ឈ្មោះអ្នកប្រើប្រាស់</th>
                  <th className="py-3 px-4">ប្រភេទគណនី</th>
                  <th className="py-3 px-4">សាលារៀន</th>
                  <th className="py-3 px-4">ថ្នាក់រៀន</th>
                  <th className="py-3 px-4 text-right">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((acc, idx) => {
                  const school = schools.find((s) => s.id === acc.schoolId);
                  const cls = classrooms.find((c) => c.id === acc.classroomId);
                  const canManageThis =
                    acc.id !== currentUser.id &&
                    acc.role !== 'super_admin' &&
                    (isSuperAdmin ||
                      (acc.role === 'classroom_teacher' &&
                        acc.schoolId === currentUser.schoolId));

                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono-num text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-mono-num font-bold text-blue-800">
                        {acc.username}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {acc.displayName}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700">
                        {getRoleLabel(acc.role)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {school?.schoolName || (acc.role === 'super_admin' ? 'គ្រប់សាលារៀន' : '-')}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {cls?.gradeLevel || (acc.role === 'classroom_teacher' ? '-' : 'គ្រប់ថ្នាក់ក្នុងសាលា')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {(isSuperAdmin || acc.id === currentUser.id || canManageThis) && (
                            <button
                              type="button"
                              onClick={() => {
                                setErrorMsg('');
                                setResetTarget(acc);
                                setResetPassword('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                              <span>ប្តូរពាក្យសម្ងាត់</span>
                            </button>
                          )}

                          {canManageThis &&
                            (confirmDeleteUserId === acc.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAccount(acc.id)}
                                  className="px-2 py-1 text-xs font-medium bg-rose-600 text-white rounded hover:bg-rose-700"
                                >
                                  លុប
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
                                >
                                  ទេ
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(acc.id)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                                title="លុបគណនី"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* School Modal */}
      {schoolModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingSchool ? 'កែប្រែព័ត៌មានសាលារៀន' : 'បង្កើតសាលារៀនថ្មី'}
              </h2>
              <button
                type="button"
                onClick={() => setSchoolModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSchool} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ឈ្មោះសាលាបឋមសិក្សា *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ឧ. សាលាបឋមសិក្សា វត្តបូព៌"
                    value={schoolForm.schoolName}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, schoolName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ភូមិ
                  </label>
                  <input
                    type="text"
                    value={schoolForm.village}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, village: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ឃុំ / សង្កាត់
                  </label>
                  <input
                    type="text"
                    value={schoolForm.commune}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, commune: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ស្រុក / ក្រុង / ខណ្ឌ
                  </label>
                  <input
                    type="text"
                    value={schoolForm.district}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, district: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    រាជធានី / ខេត្ត
                  </label>
                  <input
                    type="text"
                    value={schoolForm.province}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, province: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSchoolModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  រក្សាទុក
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Classroom Modal */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingClass ? 'កែប្រែថ្នាក់រៀន' : 'បង្កើតថ្នាក់រៀនថ្មី'}
              </h2>
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  កម្រិតថ្នាក់រៀន *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ឧ. ថ្នាក់ទី ១ «ក» ឬ ថ្នាក់ទី ៥ «ខ»"
                  value={classForm.gradeLevel}
                  onChange={(e) =>
                    setClassForm({ ...classForm, gradeLevel: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឆ្នាំសិក្សា *
                </label>
                <input
                  type="text"
                  required
                  value={classForm.academicYear}
                  onChange={(e) =>
                    setClassForm({ ...classForm, academicYear: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឈ្មោះគ្រូបន្ទុកថ្នាក់ *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ឧ. លោកគ្រូ សុខ ដារ៉ា"
                  value={classForm.teacherName}
                  onChange={(e) =>
                    setClassForm({ ...classForm, teacherName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឆ្នាំគោលសម្រាប់គណនាអាយុ
                </label>
                <input
                  type="number"
                  required
                  min={2020}
                  max={2040}
                  value={classForm.referenceYearForAge}
                  onChange={(e) =>
                    setClassForm({
                      ...classForm,
                      referenceYearForAge: parseInt(e.target.value, 10) || 2026,
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  រក្សាទុក
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Account Modal */}
      {accountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                បង្កើតគណនីសាលារៀន ឬថ្នាក់រៀន
              </h2>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAccount} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ប្រភេទគណនី
                </label>
                <select
                  value={accountForm.role}
                  disabled={!isSuperAdmin}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      role: e.target.value as UserRole,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  {isSuperAdmin && (
                    <option value="school_admin">គណនីសាលារៀន (នាយកសាលា)</option>
                  )}
                  <option value="classroom_teacher">
                    គណនីថ្នាក់រៀន (គ្រូបន្ទុកថ្នាក់)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  សាលារៀន
                </label>
                <select
                  required
                  value={accountForm.schoolId}
                  disabled={!isSuperAdmin}
                  onChange={(e) => {
                    const nextSchoolId = e.target.value;
                    const firstClass = classrooms.find(
                      (c) => c.schoolId === nextSchoolId
                    );
                    setAccountForm({
                      ...accountForm,
                      schoolId: nextSchoolId,
                      classroomId: firstClass?.id || '',
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.schoolName}
                    </option>
                  ))}
                </select>
              </div>

              {accountForm.role === 'classroom_teacher' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ថ្នាក់រៀន *
                  </label>
                  <select
                    required
                    value={accountForm.classroomId}
                    onChange={(e) =>
                      setAccountForm({ ...accountForm, classroomId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {selectedSchoolClasses.length === 0 ? (
                      <option value="">-- មិនទាន់មានថ្នាក់រៀនទេ --</option>
                    ) : (
                      selectedSchoolClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.gradeLevel} ({c.teacherName})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឈ្មោះគណនីសម្រាប់ចូលប្រព័ន្ធ (Username) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ឧ. watbo_4a (អក្សរឡាតាំង លេខ . _ -)"
                  value={accountForm.username}
                  onChange={(e) =>
                    setAccountForm({ ...accountForm, username: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឈ្មោះអ្នកប្រើប្រាស់ *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ឧ. អ្នកគ្រូ សុខ ចន្ទ្រា"
                  value={accountForm.displayName}
                  onChange={(e) =>
                    setAccountForm({ ...accountForm, displayName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ពាក្យសម្ងាត់ (យ៉ាងតិច ៦ តួអក្សរ) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={accountForm.password}
                  onChange={(e) =>
                    setAccountForm({ ...accountForm, password: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAccountModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={
                    busy ||
                    (accountForm.role === 'classroom_teacher' &&
                      !accountForm.classroomId)
                  }
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  បង្កើតគណនី
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                ប្តូរពាក្យសម្ងាត់គណនី
              </h2>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <div className="text-xs text-slate-600">
                គណនី៖ <strong className="font-mono-num text-slate-900">{resetTarget.username}</strong> ({resetTarget.displayName})
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៦ តួអក្សរ)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  រក្សាទុកពាក្យសម្ងាត់
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
