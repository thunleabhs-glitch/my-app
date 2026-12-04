import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  FolderSearch,
  Link2,
  LogOut,
  RefreshCw,
  Search,
  Table2,
  X,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AttendanceBook,
  AuthUser,
  ClassroomRecord,
  SchoolRecord,
  ScoreBook,
  Student,
} from '../types/classroom';
import { apiRequest } from '../utils/api';
import {
  getGoogleAccessToken,
  googleSignIn,
  googleSignOut,
  initGoogleAuth,
} from '../utils/googleAuth';
import {
  createMasterSpreadsheet,
  DriveSpreadsheetItem,
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  listGoogleSpreadsheets,
  MASTER_TAB_NAMES,
  PulledMasterPreview,
  pullMasterDataFromSheet,
  pushMasterDataToSheet,
  pushSingleClassroomToMasterSheet,
  SpreadsheetMetadata,
} from '../utils/googleSheets';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleSheetsMasterPanelProps {
  mode: 'admin' | 'classroom';
  currentUser: AuthUser;
  token: string;
  schools: SchoolRecord[];
  classrooms: ClassroomRecord[];
  activeSchool?: SchoolRecord | null;
  activeClassroom?: ClassroomRecord | null;
  onRefresh: () => Promise<void>;
  onUpdateClassroomData?: (
    classroomId: string,
    data: {
      students: Student[];
      scores: ScoreBook;
      attendance: AttendanceBook;
    }
  ) => Promise<void>;
  onClose?: () => void;
}

export const GoogleSheetsMasterPanel: React.FC<GoogleSheetsMasterPanelProps> = ({
  mode,
  currentUser,
  token,
  schools,
  classrooms,
  activeSchool,
  activeClassroom,
  onRefresh,
  onUpdateClassroomData,
  onClose,
}) => {
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    getGoogleAccessToken()
  );
  const [authBusy, setAuthBusy] = useState(false);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(
    () => activeSchool?.id || schools[0]?.id || ''
  );

  const targetSchool = useMemo(
    () =>
      mode === 'classroom'
        ? activeSchool || schools[0] || null
        : schools.find((s) => s.id === selectedSchoolId) || schools[0] || null,
    [mode, activeSchool, schools, selectedSchoolId]
  );

  const canManageTargetSchool =
    currentUser.role === 'super_admin' ||
    (currentUser.role === 'school_admin' &&
      targetSchool?.id === currentUser.schoolId);

  const [sheetInput, setSheetInput] = useState<string>(
    () => targetSchool?.masterSheetId || ''
  );
  const [sheetMeta, setSheetMeta] = useState<SpreadsheetMetadata | null>(null);

  const [driveOpen, setDriveOpen] = useState(false);
  const [driveQuery, setDriveQuery] = useState('');
  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetItem[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Mandatory explicit confirmation dialogs before any Workspace or Master Data mutation
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newSheetTitle, setNewSheetTitle] = useState('');

  const [pushConfirmOpen, setPushConfirmOpen] = useState(false);

  const [pullPreview, setPullPreview] = useState<PulledMasterPreview | null>(null);
  const [customStudentTab, setCustomStudentTab] = useState<string>('');

  useEffect(() => {
    const unsub = initGoogleAuth(
      (user, tok) => {
        setGoogleUser(user);
        setAccessToken(tok);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (targetSchool?.masterSheetId) {
      setSheetInput(targetSchool.masterSheetId);
    }
  }, [targetSchool?.id, targetSchool?.masterSheetId]);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setAuthBusy(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setAccessToken(res.accessToken);
        setSuccessMsg('បានភ្ជាប់គណនី Google ដោយជោគជ័យ');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'មិនអាចភ្ជាប់គណនី Google បានទេ'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    await googleSignOut();
    setGoogleUser(null);
    setAccessToken(null);
    setDriveFiles([]);
    setDriveOpen(false);
  };

  const verifySheetMetadata = useCallback(
    async (idOrUrl: string, tok: string) => {
      const cleanId = extractSpreadsheetId(idOrUrl);
      if (!cleanId) {
        setErrorMsg('សូមបញ្ចូល Link ឬ ID របស់ Google Sheet');
        return null;
      }
      setErrorMsg('');
      setBusyAction('verify');
      try {
        const meta = await getSpreadsheetMetadata(tok, cleanId);
        setSheetMeta(meta);
        setSheetInput(meta.spreadsheetId);
        return meta;
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'មិនអាចអានព័ត៌មាន Google Sheet នេះបានទេ'
        );
        return null;
      } finally {
        setBusyAction(null);
      }
    },
    []
  );

  const handleLinkToSchool = async (metaToLink: SpreadsheetMetadata) => {
    if (!targetSchool || !canManageTargetSchool) return;
    setErrorMsg('');
    setBusyAction('link');
    try {
      await apiRequest(`/api/schools/${targetSchool.id}/master-sheet`, {
        method: 'PUT',
        token,
        body: {
          masterSheetId: metaToLink.spreadsheetId,
          masterSheetTitle: metaToLink.title,
        },
      });
      await onRefresh();
      setSuccessMsg(
        `បានភ្ជាប់ Google Sheet «${metaToLink.title}» ជា Master Data របស់ ${targetSchool.schoolName}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'មិនអាចរក្សាទុកការភ្ជាប់ Sheet បានទេ'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadDriveFiles = async (queryText = driveQuery) => {
    if (!accessToken) return;
    setErrorMsg('');
    setDriveLoading(true);
    setDriveOpen(true);
    try {
      const files = await listGoogleSpreadsheets(accessToken, queryText);
      setDriveFiles(files);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'មិនអាចស្វែងរក Google Sheet ក្នុង Google Drive បានទេ'
      );
    } finally {
      setDriveLoading(false);
    }
  };

  const handleConfirmCreateSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setErrorMsg('');
    setSuccessMsg('');
    setBusyAction('create');
    try {
      const created = await createMasterSpreadsheet(accessToken, newSheetTitle);
      setCreateModalOpen(false);
      setSheetInput(created.spreadsheetId);
      const meta: SpreadsheetMetadata = {
        spreadsheetId: created.spreadsheetId,
        title: created.title,
        sheets: Object.values(MASTER_TAB_NAMES).map((title, idx) => ({
          sheetId: idx,
          title,
        })),
      };
      setSheetMeta(meta);

      if (targetSchool && canManageTargetSchool) {
        await apiRequest(`/api/schools/${targetSchool.id}/master-sheet`, {
          method: 'PUT',
          token,
          body: {
            masterSheetId: created.spreadsheetId,
            masterSheetTitle: created.title,
          },
        });
        await onRefresh();
      }
      setSuccessMsg(
        `បានបង្កើត Google Sheet ថ្មី «${created.title}» ដោយជោគជ័យ`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'មិនអាចបង្កើត Google Sheet ថ្មីបានទេ'
      );
    } finally {
      setBusyAction(null);
    }
  };

  // Compute exact counts for Push confirmation dialog
  const pushSummary = useMemo(() => {
    if (mode === 'classroom' && activeClassroom && targetSchool) {
      const scoreCount = Object.values(activeClassroom.scores).reduce(
        (sum, book) => sum + Object.keys(book || {}).length,
        0
      );
      const attCount = Object.values(activeClassroom.attendance).reduce(
        (sum, day) => sum + Object.keys(day || {}).length,
        0
      );
      return {
        schoolCount: 1,
        classroomCount: 1,
        studentCount: activeClassroom.students.length,
        scoreCount,
        attCount,
      };
    }

    const scopedSchools =
      currentUser.role === 'super_admin'
        ? schools
        : schools.filter((s) => s.id === currentUser.schoolId);
    const scopedSchoolIds = new Set(scopedSchools.map((s) => s.id));
    const scopedClasses = classrooms.filter((c) =>
      scopedSchoolIds.has(c.schoolId)
    );
    const studentCount = scopedClasses.reduce(
      (sum, c) => sum + c.students.length,
      0
    );
    const scoreCount = scopedClasses.reduce(
      (sum, c) =>
        sum +
        Object.values(c.scores).reduce(
          (sSum, book) => sSum + Object.keys(book || {}).length,
          0
        ),
      0
    );
    const attCount = scopedClasses.reduce(
      (sum, c) =>
        sum +
        Object.values(c.attendance).reduce(
          (aSum, day) => aSum + Object.keys(day || {}).length,
          0
        ),
      0
    );

    return {
      schoolCount: scopedSchools.length,
      classroomCount: scopedClasses.length,
      studentCount,
      scoreCount,
      attCount,
    };
  }, [mode, activeClassroom, targetSchool, currentUser, schools, classrooms]);

  const handleOpenPushConfirm = async () => {
    if (!accessToken) return;
    const cleanId = extractSpreadsheetId(sheetInput);
    if (!cleanId) {
      setErrorMsg('សូមជ្រើសរើស ឬបង្កើត Google Sheet ជាមុនសិន');
      return;
    }
    setErrorMsg('');
    if (!sheetMeta || sheetMeta.spreadsheetId !== cleanId) {
      const meta = await verifySheetMetadata(cleanId, accessToken);
      if (!meta) return;
    }
    setPushConfirmOpen(true);
  };

  const handleExecutePush = async () => {
    if (!accessToken) return;
    const cleanId = extractSpreadsheetId(sheetInput);
    if (!cleanId) return;

    setErrorMsg('');
    setSuccessMsg('');
    setBusyAction('push');
    try {
      if (mode === 'classroom' && activeClassroom && targetSchool) {
        await pushSingleClassroomToMasterSheet(
          accessToken,
          cleanId,
          targetSchool,
          activeClassroom
        );
      } else {
        const scopedSchools =
          currentUser.role === 'super_admin'
            ? schools
            : schools.filter((s) => s.id === currentUser.schoolId);
        const scopedSchoolIds = new Set(scopedSchools.map((s) => s.id));
        const scopedClasses = classrooms.filter((c) =>
          scopedSchoolIds.has(c.schoolId)
        );
        await pushMasterDataToSheet(
          accessToken,
          cleanId,
          scopedSchools,
          scopedClasses
        );
      }

      if (targetSchool && canManageTargetSchool && sheetMeta) {
        await apiRequest(`/api/schools/${targetSchool.id}/master-sheet`, {
          method: 'PUT',
          token,
          body: {
            masterSheetId: sheetMeta.spreadsheetId,
            masterSheetTitle: sheetMeta.title,
          },
        });
        await onRefresh();
      }

      setPushConfirmOpen(false);
      setSuccessMsg(
        `បានបញ្ជូន Master Data ទៅកាន់ Google Sheet «${
          sheetMeta?.title || cleanId
        }» ដោយជោគជ័យ`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'មានបញ្ហាក្នុងការបញ្ជូនទិន្នន័យទៅ Google Sheets'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleInspectForPull = async (overrideTab?: string) => {
    if (!accessToken) return;
    const cleanId = extractSpreadsheetId(sheetInput);
    if (!cleanId) {
      setErrorMsg('សូមបញ្ចូល Link ឬ ID របស់ Google Sheet ជាមុនសិន');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setBusyAction('inspect');
    try {
      const preview = await pullMasterDataFromSheet(accessToken, cleanId, {
        fallbackSchoolId: targetSchool?.id,
        fallbackClassroom:
          mode === 'classroom' && activeClassroom ? activeClassroom : undefined,
        customStudentTab: overrideTab || undefined,
      });

      setSheetMeta({
        spreadsheetId: preview.spreadsheetId,
        title: preview.spreadsheetTitle,
        sheets: preview.availableTabs.map((t, i) => ({ sheetId: i, title: t })),
      });
      setCustomStudentTab(overrideTab || '');
      setPullPreview(preview);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'មិនអាចអានទិន្នន័យពី Google Sheet បានទេ'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const matchedPulledClassroom = useMemo(() => {
    if (!pullPreview || mode !== 'classroom' || !activeClassroom) return null;
    return (
      pullPreview.classrooms.find((c) => c.id === activeClassroom.id) ||
      pullPreview.classrooms[0] ||
      null
    );
  }, [pullPreview, mode, activeClassroom]);

  const handleConfirmPullImport = async () => {
    if (!pullPreview) return;
    setErrorMsg('');
    setSuccessMsg('');
    setBusyAction('import');
    try {
      if (mode === 'classroom' && activeClassroom && onUpdateClassroomData) {
        if (!matchedPulledClassroom) {
          throw new Error('មិនមានទិន្នន័យថ្នាក់រៀនត្រូវនឹងថ្នាក់នេះទេ');
        }
        await onUpdateClassroomData(activeClassroom.id, {
          students: matchedPulledClassroom.students,
          scores: matchedPulledClassroom.scores,
          attendance: matchedPulledClassroom.attendance,
        });
        setPullPreview(null);
        setSuccessMsg(
          `បានទាញយកសិស្ស ${matchedPulledClassroom.students.length} នាក់ពី Google Sheet ចូលក្នុង ${activeClassroom.gradeLevel} ដោយជោគជ័យ`
        );
      } else {
        const res = await apiRequest<{
          ok: boolean;
          schoolsUpserted: number;
          classroomsUpserted: number;
        }>('/api/master-sync/import', {
          method: 'POST',
          token,
          body: {
            schools: pullPreview.schools,
            classrooms: pullPreview.classrooms,
          },
        });

        if (targetSchool && canManageTargetSchool) {
          await apiRequest(`/api/schools/${targetSchool.id}/master-sheet`, {
            method: 'PUT',
            token,
            body: {
              masterSheetId: pullPreview.spreadsheetId,
              masterSheetTitle: pullPreview.spreadsheetTitle,
            },
          });
        }

        await onRefresh();
        setPullPreview(null);
        setSuccessMsg(
          `បាននាំចូល Master Data ពី Google Sheet ជោគជ័យ (សាលា ${res.schoolsUpserted}, ថ្នាក់រៀន ${res.classroomsUpserted}, សិស្ស ${pullPreview.totalStudents} នាក់)`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'មានបញ្ហាក្នុងការនាំចូលទិន្នន័យពី Google Sheet'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const cleanCurrentId = extractSpreadsheetId(sheetInput);

  return (
    <div className="space-y-5">
      {/* Top Info + Google Account Connection Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Table2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <h2 className="text-base font-bold text-slate-900">
              {mode === 'classroom'
                ? `ភ្ជាប់ Google Sheets Master Data (${activeClassroom?.gradeLevel || ''})`
                : 'គ្រប់គ្រង Google Sheets ជា Master Data'}
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            ប្រើប្រាស់ Google Sheets ដើម្បីរក្សាទុក និងធ្វើបច្ចុប្បន្នភាពទិន្នន័យមេ (សាលារៀន ថ្នាក់រៀន សិស្ស ពិន្ទុ និងវត្តមាន) ក្នុង Google Drive ផ្ទាល់។
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {accessToken ? (
            <div className="flex items-center gap-3 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="text-xs">
                <div className="font-semibold text-emerald-950">
                  {googleUser?.displayName || 'គណនី Google បានភ្ជាប់'}
                </div>
                {googleUser?.email && (
                  <div className="text-emerald-800 font-mono-num">
                    {googleUser.email}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ផ្ដាច់គណនី</span>
              </button>
            </div>
          ) : (
            <GoogleSignInButton
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              label={
                authBusy
                  ? 'កំពុងភ្ជាប់គណនី Google...'
                  : 'ភ្ជាប់គណនី Google (Google Sheets)'
              }
            />
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              title="បិទ"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="font-medium text-rose-700 hover:underline shrink-0"
          >
            បិទ
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
          <span>{successMsg}</span>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            className="font-medium text-emerald-700 hover:underline shrink-0"
          >
            បិទ
          </button>
        </div>
      )}

      {/* Main Workspace Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        {mode === 'admin' && schools.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                សាលារៀនសម្រាប់ភ្ជាប់ Master Sheet
              </label>
              <select
                value={targetSchool?.id || ''}
                disabled={currentUser.role !== 'super_admin'}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedSchoolId(id);
                  const found = schools.find((s) => s.id === id);
                  setSheetInput(found?.masterSheetId || '');
                  setSheetMeta(null);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.schoolName}
                    {s.masterSheetTitle ? ` (បានភ្ជាប់៖ ${s.masterSheetTitle})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-end">
              {targetSchool?.masterSheetId ? (
                <div className="px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-slate-500">Sheet បច្ចុប្បន្ន៖ </span>
                    <span className="font-semibold text-slate-900 truncate">
                      {targetSchool.masterSheetTitle || targetSchool.masterSheetId}
                    </span>
                  </div>
                  <a
                    href={`https://docs.google.com/spreadsheets/d/${targetSchool.masterSheetId}/edit`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 font-medium hover:underline shrink-0 whitespace-nowrap"
                  >
                    <span>បើក Sheet</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <div className="px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500">
                  សាលានេះមិនទាន់បានភ្ជាប់ Google Sheet នៅឡើយទេ
                </div>
              )}
            </div>
          </div>
        )}

        {/* Spreadsheet Link / Picker */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            Link ឬ Spreadsheet ID របស់ Google Sheets Master Data
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="https://docs.google.com/spreadsheets/d/... ឬ Spreadsheet ID"
              value={sheetInput}
              onChange={(e) => {
                setSheetInput(e.target.value);
                setSheetMeta(null);
              }}
              className="flex-1 px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <button
              type="button"
              disabled={!accessToken || !cleanCurrentId || busyAction !== null}
              onClick={() => accessToken && verifySheetMetadata(sheetInput, accessToken)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${busyAction === 'verify' ? 'animate-spin' : ''}`}
              />
              <span>ផ្ទៀងផ្ទាត់ Sheet</span>
            </button>
            <button
              type="button"
              disabled={!accessToken || busyAction !== null}
              onClick={() => handleLoadDriveFiles()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <FolderSearch className="w-3.5 h-3.5 text-amber-600" />
              <span>ជ្រើសពី Google Drive</span>
            </button>
            <button
              type="button"
              disabled={!accessToken || busyAction !== null}
              onClick={() => {
                setNewSheetTitle(
                  targetSchool
                    ? `Master Data - ${targetSchool.schoolName}`
                    : 'Master Data - ប្រព័ន្ធគ្រប់គ្រងសាលារៀន'
                );
                setCreateModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>បង្កើត Sheet ថ្មី</span>
            </button>
          </div>

          {!accessToken && (
            <p className="text-xs text-amber-700">
              សូមចុចប៊ូតុង «ភ្ជាប់គណនី Google» ខាងលើជាមុនសិន ដើម្បីអាចជ្រើស បង្កើត រុញ ឬទាញទិន្នន័យពី Google Sheets។
            </p>
          )}
        </div>

        {/* Verified Metadata Summary */}
        {sheetMeta && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-sm font-bold text-slate-900 truncate">
                  {sheetMeta.title}
                </span>
              </div>
              <div className="text-xs text-slate-600">
                Tabs ({sheetMeta.sheets.length}):{' '}
                <span className="font-mono-num text-slate-800">
                  {sheetMeta.sheets.map((s) => s.title).join(', ')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {canManageTargetSchool &&
                targetSchool &&
                targetSchool.masterSheetId !== sheetMeta.spreadsheetId && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleLinkToSchool(sheetMeta)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>រក្សាទុកជា Master Sheet សាលា</span>
                  </button>
                )}

              <a
                href={`https://docs.google.com/spreadsheets/d/${sheetMeta.spreadsheetId}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                <span>បើកក្នុង Google Sheets</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Drive Picker Panel */}
        {driveOpen && accessToken && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800">
                បញ្ជី Google Sheets ក្នុង Google Drive របស់អ្នក
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="ស្វែងរកឈ្មោះឯកសារ..."
                    value={driveQuery}
                    onChange={(e) => setDriveQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleLoadDriveFiles(driveQuery);
                      }
                    }}
                    className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleLoadDriveFiles(driveQuery)}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  ស្វែងរក
                </button>
                <button
                  type="button"
                  onClick={() => setDriveOpen(false)}
                  className="p-1.5 text-slate-500 hover:bg-slate-200 rounded-lg"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
              {driveLoading ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  កំពុងស្វែងរកឯកសារក្នុង Google Drive...
                </div>
              ) : driveFiles.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  រកមិនឃើញ Google Sheet ទេ
                </div>
              ) : (
                driveFiles.map((f) => (
                  <div
                    key={f.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {f.name}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500 truncate">
                        ID: {f.id}
                        {f.modifiedTime
                          ? ` · កែប្រែ ${new Date(f.modifiedTime).toLocaleDateString('km-KH')}`
                          : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSheetInput(f.id);
                        setDriveOpen(false);
                        if (accessToken) {
                          void verifySheetMetadata(f.id, accessToken);
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 shrink-0 whitespace-nowrap"
                    >
                      ជ្រើសរើស
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Primary Sync Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CloudUpload className="w-4 h-4 text-blue-700" />
                <span>រុញទិន្នន័យទៅ Google Sheets (Export Master Data)</span>
              </div>
              <p className="text-xs text-slate-600">
                {mode === 'classroom'
                  ? 'បញ្ជូនទិន្នន័យសិស្ស ពិន្ទុ និងវត្តមានរបស់ថ្នាក់នេះទៅកាន់ Master Google Sheet (រក្សាទិន្នន័យថ្នាក់ផ្សេងទៀតឱ្យនៅដដែល)។'
                  : 'បញ្ជូនទិន្នន័យសាលារៀន ថ្នាក់រៀន សិស្ស ពិន្ទុ និងវត្តមានទាំងអស់ទៅកាន់ Tabs ទាំង ៥ នៅក្នុង Google Sheets។'}
              </p>
              <div className="text-xs font-mono-num text-slate-500 pt-1">
                ត្រៀមបញ្ជូន៖ សាលា {pushSummary.schoolCount} · ថ្នាក់ {pushSummary.classroomCount} · សិស្ស {pushSummary.studentCount} នាក់
              </div>
            </div>

            <button
              type="button"
              disabled={!accessToken || !cleanCurrentId || busyAction !== null}
              onClick={handleOpenPushConfirm}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
            >
              <CloudUpload className="w-4 h-4" />
              <span>រុញទិន្នន័យទៅ Google Sheets</span>
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CloudDownload className="w-4 h-4 text-emerald-700" />
                <span>ទាញទិន្នន័យពី Google Sheets មកប្រើ (Import Master Data)</span>
              </div>
              <p className="text-xs text-slate-600">
                {mode === 'classroom'
                  ? 'អានបញ្ជីសិស្ស ពិន្ទុ និងវត្តមានពី Google Sheet ហើយបង្ហាញការត្រួតពិនិត្យមុននឹងបញ្ចូលក្នុងថ្នាក់រៀននេះ។'
                  : 'អានទិន្នន័យពី Tabs (Schools, Classrooms, Students, Scores, Attendance) ហើយត្រួតពិនិត្យចំនួនមុននឹងនាំចូល។'}
              </p>
              <div className="text-xs text-slate-500 pt-1">
                ប្រព័ន្ធនឹងបង្ហាញទិន្នន័យសង្ខេបឱ្យអ្នកបញ្ជាក់ជាមុន មុនពេលកែប្រែទិន្នន័យមេ។
              </div>
            </div>

            <button
              type="button"
              disabled={!accessToken || !cleanCurrentId || busyAction !== null}
              onClick={() => void handleInspectForPull()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-900 bg-emerald-100 border border-emerald-300 rounded-lg hover:bg-emerald-200 disabled:opacity-50"
            >
              <CloudDownload className="w-4 h-4" />
              <span>
                {busyAction === 'inspect'
                  ? 'កំពុងអានទិន្នន័យពី Sheet...'
                  : 'ទាញពិនិត្យទិន្នន័យពី Google Sheets'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Create New Master Sheet Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                បញ្ជាក់ការបង្កើត Google Sheet ថ្មី
              </h3>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCreateSheet} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឈ្មោះឯកសារ Google Sheet *
                </label>
                <input
                  type="text"
                  required
                  value={newSheetTitle}
                  onChange={(e) => setNewSheetTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                <div className="font-semibold text-slate-900">
                  ប្រព័ន្ធនឹងបង្កើតឯកសារថ្មីក្នុង Google Drive របស់អ្នក៖
                </div>
                <div className="font-mono-num text-slate-600">
                  Tabs: Schools, Classrooms, Students, Scores, Attendance
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={busyAction === 'create'}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50"
                >
                  {busyAction === 'create'
                    ? 'កំពុងបង្កើត...'
                    : 'បញ្ជាក់បង្កើត Google Sheet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Push to Google Sheets Modal */}
      {pushConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">
                  បញ្ជាក់ការបញ្ជូនទិន្នន័យទៅ Google Sheets
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPushConfirmOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div>
                  គោលដៅ Google Sheet៖{' '}
                  <strong className="text-slate-900">
                    {sheetMeta?.title || cleanCurrentId}
                  </strong>
                </div>
                <div className="font-mono-num text-slate-500">
                  ID: {sheetMeta?.spreadsheetId || cleanCurrentId}
                </div>
                <div>
                  Tabs ដែលនឹងធ្វើបច្ចុប្បន្នភាព៖{' '}
                  <span className="font-mono-num font-medium text-slate-900">
                    Schools, Classrooms, Students, Scores, Attendance
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-num">
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">សាលារៀន</div>
                  <div className="text-sm font-bold text-slate-900">
                    {pushSummary.schoolCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">ថ្នាក់រៀន</div>
                  <div className="text-sm font-bold text-slate-900">
                    {pushSummary.classroomCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">សិស្ស</div>
                  <div className="text-sm font-bold text-slate-900">
                    {pushSummary.studentCount} នាក់
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">ទិន្នន័យពិន្ទុ</div>
                  <div className="text-sm font-bold text-slate-900">
                    {pushSummary.scoreCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">កំណត់ត្រាវត្តមាន</div>
                  <div className="text-sm font-bold text-slate-900">
                    {pushSummary.attCount}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                {mode === 'classroom'
                  ? `សកម្មភាពនេះនឹងសរសេរជាន់លើជួរដេករបស់ ${activeClassroom?.gradeLevel || 'ថ្នាក់នេះ'} នៅក្នុង Google Sheet ខណៈទិន្នន័យថ្នាក់រៀនផ្សេងទៀតនឹងត្រូវរក្សាទុកដដែល។`
                  : 'សកម្មភាពនេះនឹងសរសេរជាន់លើទិន្នន័យចាស់នៅក្នុង Tabs ទាំង ៥ នៃ Google Sheet ខាងលើ។'}
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPushConfirmOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  បោះបង់
                </button>
                <button
                  type="button"
                  disabled={busyAction === 'push'}
                  onClick={() => void handleExecutePush()}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  {busyAction === 'push'
                    ? 'កំពុងបញ្ជូន...'
                    : 'បញ្ជាក់ការបញ្ជូនទិន្នន័យ'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pull Preview & Import Confirmation Modal */}
      {pullPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <CloudDownload className="w-4 h-4 text-emerald-700" />
                <h3 className="text-base font-bold text-slate-900">
                  ត្រួតពិនិត្យទិន្នន័យពី Google Sheet មុននឹងនាំចូល
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPullPreview(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs text-slate-700">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    {pullPreview.spreadsheetTitle}
                  </div>
                  <div className="font-mono-num text-slate-500">
                    ID: {pullPreview.spreadsheetId}
                  </div>
                </div>

                {pullPreview.availableTabs.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 whitespace-nowrap">Tab សិស្ស៖</span>
                    <select
                      value={customStudentTab}
                      onChange={(e) => void handleInspectForPull(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">ស្វ័យប្រវត្តិ (Students)</option>
                      {pullPreview.availableTabs.map((tab) => (
                        <option key={tab} value={tab}>
                          {tab}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono-num">
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">សាលារៀន</div>
                  <div className="text-sm font-bold text-slate-900">
                    {mode === 'classroom' ? 1 : pullPreview.schools.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">ថ្នាក់រៀន</div>
                  <div className="text-sm font-bold text-slate-900">
                    {mode === 'classroom'
                      ? matchedPulledClassroom
                        ? 1
                        : 0
                      : pullPreview.classrooms.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">សិស្ស</div>
                  <div className="text-sm font-bold text-slate-900">
                    {mode === 'classroom'
                      ? matchedPulledClassroom?.students.length || 0
                      : pullPreview.totalStudents}{' '}
                    នាក់
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">ពិន្ទុ</div>
                  <div className="text-sm font-bold text-slate-900">
                    {pullPreview.totalScoreRows}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-500">វត្តមាន</div>
                  <div className="text-sm font-bold text-slate-900">
                    {pullPreview.totalAttendanceRows}
                  </div>
                </div>
              </div>

              {/* Sample Preview of Parsed Students */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 font-semibold text-slate-800">
                  គំរូទិន្នន័យសិស្សដែលអានបាន
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 px-3">អត្តលេខ</th>
                        <th className="py-2 px-3">គោត្តនាម និងនាម</th>
                        <th className="py-2 px-3">ភេទ</th>
                        <th className="py-2 px-3">ជាសិស្ស</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(mode === 'classroom'
                        ? matchedPulledClassroom?.students || []
                        : pullPreview.classrooms.flatMap((c) => c.students)
                      )
                        .slice(0, 6)
                        .map((st, idx) => (
                          <tr key={`${st.id}-${idx}`}>
                            <td className="py-2 px-3 font-mono-num">
                              {st.studentCode}
                            </td>
                            <td className="py-2 px-3 font-medium text-slate-900">
                              {st.fullName}
                            </td>
                            <td className="py-2 px-3">
                              {st.gender === 'female' ? 'ស្រី' : 'ប្រុស'}
                            </td>
                            <td className="py-2 px-3 text-slate-600">
                              {st.studentType}
                            </td>
                          </tr>
                        ))}
                      {(mode === 'classroom'
                        ? matchedPulledClassroom?.students.length || 0
                        : pullPreview.totalStudents) === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-5 text-center text-slate-500"
                          >
                            មិនទាន់រកឃើញទិន្នន័យសិស្សក្នុង Tab ដែលបានជ្រើសទេ
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                {mode === 'classroom'
                  ? `ការបញ្ជាក់នឹងធ្វើបច្ចុប្បន្នភាពទិន្នន័យសិស្ស ពិន្ទុ និងវត្តមានរបស់ ${activeClassroom?.gradeLevel || 'ថ្នាក់នេះ'} ដោយយកទិន្នន័យពី Google Sheet មកជំនួស។`
                  : 'ការបញ្ជាក់នឹងនាំចូល និងធ្វើបច្ចុប្បន្នភាព Master Data នៅក្នុងប្រព័ន្ធដោយផ្អែកលើទិន្នន័យពី Google Sheet ខាងលើ។'}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPullPreview(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                បោះបង់
              </button>
              <button
                type="button"
                disabled={busyAction === 'import'}
                onClick={() => void handleConfirmPullImport()}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50"
              >
                {busyAction === 'import'
                  ? 'កំពុងនាំចូល...'
                  : 'បញ្ជាក់នាំចូល Master Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
