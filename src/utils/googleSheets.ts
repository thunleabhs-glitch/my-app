import {
  AttendanceBook,
  AttendanceStatus,
  ClassroomRecord,
  DisabilityType,
  EnrollmentStatus,
  Gender,
  HealthStatus,
  HearingDifficulty,
  LocationFields,
  MentalIssueType,
  MigrantStatus,
  OrphanStatus,
  PovertyStatus,
  ScholarshipType,
  SchoolRecord,
  ScoreBook,
  ScorePeriod,
  Student,
  StudentHealthDetails,
  StudentType,
  SubjectKey,
  VisionDifficulty,
} from '../types/classroom';
import {
  buildHealthSummary,
  calculateBMI,
  DISABILITY_OPTIONS,
  formatGender,
  formatLocationFields,
  formatMigrantStatus,
  formatOrphanStatus,
  formatPovertyStatus,
  formatScholarships,
  formatStudentType,
  HEARING_DIFFICULTY_OPTIONS,
  isStudentActive,
  MENTAL_ISSUE_OPTIONS,
  SCORE_PERIODS,
  SUBJECTS,
  VISION_DIFFICULTY_OPTIONS,
} from './calculations';

export interface DriveSpreadsheetItem {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  sheets: { sheetId: number; title: string }[];
}

export const MASTER_TAB_NAMES = {
  schools: 'Schools',
  classrooms: 'Classrooms',
  students: 'Students',
  scores: 'Scores',
  attendance: 'Attendance',
} as const;

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

async function googleFetch<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string; code?: number };
  } & T;

  if (!res.ok) {
    const msg =
      data.error?.message ||
      (res.status === 401
        ? 'សម័យភ្ជាប់ Google ផុតកំណត់ សូមចុចភ្ជាប់គណនី Google ម្តងទៀត'
        : 'មានបញ្ហាក្នុងការទាក់ទង Google Sheets API');
    throw new Error(msg);
  }
  return data;
}

export async function listGoogleSpreadsheets(
  accessToken: string,
  searchQuery = ''
): Promise<DriveSpreadsheetItem[]> {
  const cleanQ = searchQuery.trim().replace(/'/g, "\\'");
  const qParts = [
    "mimeType='application/vnd.google-apps.spreadsheet'",
    'trashed=false',
  ];
  if (cleanQ) {
    qParts.push(`name contains '${cleanQ}'`);
  }
  const params = new URLSearchParams({
    q: qParts.join(' and '),
    fields: 'files(id,name,modifiedTime,webViewLink)',
    orderBy: 'modifiedTime desc',
    pageSize: '25',
  });
  const res = await googleFetch<{ files?: DriveSpreadsheetItem[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken
  );
  return res.files || [];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const res = await googleFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      cleanId
    )}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title)`,
    accessToken
  );

  return {
    spreadsheetId: res.spreadsheetId,
    title: res.properties?.title || 'Master Data',
    sheets: (res.sheets || [])
      .map((s) => ({
        sheetId: s.properties?.sheetId ?? 0,
        title: s.properties?.title || 'Sheet1',
      }))
      .filter((s) => Boolean(s.title)),
  };
}

export async function createMasterSpreadsheet(
  accessToken: string,
  title: string
): Promise<{ spreadsheetId: string; title: string; spreadsheetUrl: string }> {
  const res = await googleFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    spreadsheetUrl?: string;
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: title.trim() || 'Master Data - ប្រព័ន្ធគ្រប់គ្រងសាលារៀន' },
      sheets: [
        { properties: { title: MASTER_TAB_NAMES.schools } },
        { properties: { title: MASTER_TAB_NAMES.classrooms } },
        { properties: { title: MASTER_TAB_NAMES.students } },
        { properties: { title: MASTER_TAB_NAMES.scores } },
        { properties: { title: MASTER_TAB_NAMES.attendance } },
      ],
    }),
  });

  return {
    spreadsheetId: res.spreadsheetId,
    title: res.properties?.title || title,
    spreadsheetUrl:
      res.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${res.spreadsheetId}/edit`,
  };
}

function quoteTab(tabName: string): string {
  return `'${tabName.replace(/'/g, "''")}'`;
}

async function readSheetValues(
  accessToken: string,
  spreadsheetId: string,
  tabName: string
): Promise<string[][]> {
  const range = encodeURIComponent(`${quoteTab(tabName)}!A:AZ`);
  const res = await googleFetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}`,
    accessToken
  );
  return res.values || [];
}

async function ensureMasterTabsExist(
  accessToken: string,
  spreadsheetId: string,
  requiredTabs: string[]
): Promise<SpreadsheetMetadata> {
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const existing = new Set(meta.sheets.map((s) => s.title));
  const missing = requiredTabs.filter((t) => !existing.has(t));
  if (missing.length > 0) {
    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missing.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
      }
    );
    return getSpreadsheetMetadata(accessToken, spreadsheetId);
  }
  return meta;
}

const SCHOOLS_HEADER = [
  'ID សាលា',
  'ឈ្មោះសាលារៀន',
  'ភូមិ',
  'ឃុំ / សង្កាត់',
  'ស្រុក / ក្រុង / ខណ្ឌ',
  'ខេត្ត / រាជធានី',
];

const CLASSROOMS_HEADER = [
  'ID ថ្នាក់រៀន',
  'ID សាលា',
  'ឈ្មោះសាលារៀន',
  'កម្រិតថ្នាក់រៀន',
  'ឆ្នាំសិក្សា',
  'ឆ្នាំគោលអាយុ',
  'គ្រូបន្ទុកថ្នាក់',
];

const STUDENTS_HEADER = [
  'ID ថ្នាក់រៀន',
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ភេទ',
  'ថ្ងៃខែឆ្នាំកំណើត',
  'ជាសិស្ស',
  'ភូមិកំណើត',
  'ឃុំកំណើត',
  'ស្រុកកំណើត',
  'ខេត្តកំណើត',
  'ភូមិបច្ចុប្បន្ន',
  'ឃុំបច្ចុប្បន្ន',
  'ស្រុកបច្ចុប្បន្ន',
  'ខេត្តបច្ចុប្បន្ន',
  'ឈ្មោះឪពុក',
  'មុខរបរឪពុក',
  'ទូរស័ព្ទឪពុក',
  'ឈ្មោះម្ដាយ',
  'មុខរបរម្ដាយ',
  'ទូរស័ព្ទម្ដាយ',
  'កម្ពស់ (cm)',
  'ទម្ងន់ (kg)',
  'BMI',
  'ជំងឺប្រចាំកាយ',
  'ពិការភាព',
  'ពិបាក (មើល/ស្ដាប់/និយាយ/ចលនា)',
  'ផ្នែកបញ្ញាស្មារតី',
  'ស្ថានភាពសុខភាព',
  'កំណត់ចំណាំសុខភាព',
  'ស្ថានភាពគ្រួសារ',
  'កូនកំព្រា',
  'គ្រួសារចំណាកស្រុក',
  'អាហារូបករណ៍',
  'ថ្ងៃបោះបង់ / ផ្ទេរចេញ',
  'មូលហេតុបោះបង់',
  'ថ្ងៃចុះឈ្មោះ',
];

const SCORES_HEADER = [
  'ID ថ្នាក់រៀន',
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'កាលបរិច្ឆេទពិន្ទុ',
  ...SUBJECTS.map((s) => s.label),
];

const ATTENDANCE_HEADER = [
  'ID ថ្នាក់រៀន',
  'កាលបរិច្ឆេទ (YYYY-MM-DD)',
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ស្ថានភាពវត្តមាន',
  'កំណត់ចំណាំ',
];

function serializeStudentRow(classroomId: string, s: Student): (string | number)[] {
  const bmi =
    s.healthDetails?.bmi ??
    calculateBMI(s.healthDetails?.heightCm, s.healthDetails?.weightKg);
  const disabilitiesText =
    s.healthDetails?.disabilities && s.healthDetails.disabilities.length > 0
      ? s.healthDetails.disabilities
          .map((d) => DISABILITY_OPTIONS.find((o) => o.value === d)?.label || d)
          .join(', ')
      : 'មិនមាន';

  const diffParts: string[] = [];
  if (s.healthDetails?.difficultyVision?.length) {
    diffParts.push(
      `មើល (${s.healthDetails.difficultyVision
        .map((v) => VISION_DIFFICULTY_OPTIONS.find((o) => o.value === v)?.label || v)
        .join(', ')})`
    );
  }
  if (s.healthDetails?.difficultyHearing?.length) {
    diffParts.push(
      `ស្ដាប់ (${s.healthDetails.difficultyHearing
        .map((h) => HEARING_DIFFICULTY_OPTIONS.find((o) => o.value === h)?.label || h)
        .join(', ')})`
    );
  }
  if (s.healthDetails?.difficultySpeaking) diffParts.push('និយាយ');
  if (s.healthDetails?.difficultyMobility) diffParts.push('ធ្វើចលនា');

  const mentalText =
    s.healthDetails?.mentalIssues && s.healthDetails.mentalIssues.length > 0
      ? s.healthDetails.mentalIssues
          .map((m) => MENTAL_ISSUE_OPTIONS.find((o) => o.value === m)?.label || m)
          .join(', ')
      : '';

  return [
    classroomId,
    s.studentCode,
    s.fullName,
    formatGender(s.gender),
    s.dob,
    formatStudentType(s.studentType, s.enrollmentStatus),
    s.birthPlace?.village || '',
    s.birthPlace?.commune || '',
    s.birthPlace?.district || '',
    s.birthPlace?.province || '',
    s.currentAddress?.village || '',
    s.currentAddress?.commune || '',
    s.currentAddress?.district || '',
    s.currentAddress?.province || '',
    s.father?.name || s.guardianName || '',
    s.father?.occupation || '',
    s.father?.phone || s.guardianPhone || '',
    s.mother?.name || '',
    s.mother?.occupation || '',
    s.mother?.phone || '',
    s.healthDetails?.heightCm ?? '',
    s.healthDetails?.weightKg ?? '',
    bmi ?? '',
    s.healthDetails?.hasChronicIllness ? s.healthDetails.chronicIllness || 'មាន' : '',
    disabilitiesText,
    diffParts.join(', '),
    mentalText,
    s.healthStatus === 'has_issue' ? 'មានបញ្ហាសុខភាព' : 'ធម្មតា',
    s.healthNote || '',
    formatPovertyStatus(s.povertyStatus),
    formatOrphanStatus(s.orphanStatus),
    formatMigrantStatus(s.migrantStatus),
    formatScholarships(s.scholarships, s.scholarshipOther),
    !isStudentActive(s) ? s.dropoutDate || '' : '',
    !isStudentActive(s) ? s.dropoutReason || '' : '',
    s.enrolledDate || '',
  ];
}

function buildClassroomScoreRows(cls: ClassroomRecord): (string | number)[][] {
  const rows: (string | number)[][] = [];
  for (const student of cls.students) {
    const book = cls.scores[student.id];
    if (!book) continue;
    for (const p of SCORE_PERIODS) {
      const subjScores = book[p.key];
      if (!subjScores) continue;
      const hasAny = SUBJECTS.some(
        (subj) => typeof subjScores[subj.key] === 'number'
      );
      if (!hasAny) continue;
      rows.push([
        cls.id,
        student.studentCode,
        student.fullName,
        p.label,
        ...SUBJECTS.map((subj) => subjScores[subj.key] ?? ''),
      ]);
    }
  }
  return rows;
}

function buildClassroomAttendanceRows(cls: ClassroomRecord): (string | number)[][] {
  const rows: (string | number)[][] = [];
  const studentMap = new Map(cls.students.map((s) => [s.id, s]));
  const dates = Object.keys(cls.attendance).sort();
  for (const date of dates) {
    const dayBook = cls.attendance[date] || {};
    for (const [studentId, entry] of Object.entries(dayBook)) {
      const st = studentMap.get(studentId);
      if (!st) continue;
      const statusLabel =
        entry.status === 'present'
          ? 'មានវត្តមាន'
          : entry.status === 'excused'
          ? 'ច្បាប់'
          : entry.status === 'unexcused'
          ? 'អត់ច្បាប់'
          : 'មកយឺត';
      rows.push([
        cls.id,
        date,
        st.studentCode,
        st.fullName,
        statusLabel,
        entry.note || '',
      ]);
    }
  }
  return rows;
}

async function clearAndWriteTabs(
  accessToken: string,
  spreadsheetId: string,
  tabWrites: { tabName: string; rows: (string | number)[][] }[]
): Promise<void> {
  const rangesToClear = tabWrites.map((w) => `${quoteTab(w.tabName)}!A:AZ`);
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ ranges: rangesToClear }),
    }
  );

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: tabWrites.map((w) => ({
          range: `${quoteTab(w.tabName)}!A1`,
          majorDimension: 'ROWS',
          values: w.rows,
        })),
      }),
    }
  );
}

/**
 * Push all schools, classrooms, students, scores, and attendance (Admin Master Sync)
 */
export async function pushMasterDataToSheet(
  accessToken: string,
  spreadsheetId: string,
  schools: SchoolRecord[],
  classrooms: ClassroomRecord[]
): Promise<void> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  await ensureMasterTabsExist(accessToken, cleanId, Object.values(MASTER_TAB_NAMES));

  const schoolMap = new Map(schools.map((s) => [s.id, s]));

  const schoolRows: (string | number)[][] = [
    SCHOOLS_HEADER,
    ...schools.map((s) => [
      s.id,
      s.schoolName,
      s.village || '',
      s.commune || '',
      s.district || '',
      s.province || '',
    ]),
  ];

  const classroomRows: (string | number)[][] = [
    CLASSROOMS_HEADER,
    ...classrooms.map((c) => [
      c.id,
      c.schoolId,
      schoolMap.get(c.schoolId)?.schoolName || '',
      c.gradeLevel,
      c.academicYear,
      c.referenceYearForAge,
      c.teacherName,
    ]),
  ];

  const studentRows: (string | number)[][] = [STUDENTS_HEADER];
  const scoreRows: (string | number)[][] = [SCORES_HEADER];
  const attendanceRows: (string | number)[][] = [ATTENDANCE_HEADER];

  for (const cls of classrooms) {
    for (const s of cls.students) {
      studentRows.push(serializeStudentRow(cls.id, s));
    }
    scoreRows.push(...buildClassroomScoreRows(cls));
    attendanceRows.push(...buildClassroomAttendanceRows(cls));
  }

  await clearAndWriteTabs(accessToken, cleanId, [
    { tabName: MASTER_TAB_NAMES.schools, rows: schoolRows },
    { tabName: MASTER_TAB_NAMES.classrooms, rows: classroomRows },
    { tabName: MASTER_TAB_NAMES.students, rows: studentRows },
    { tabName: MASTER_TAB_NAMES.scores, rows: scoreRows },
    { tabName: MASTER_TAB_NAMES.attendance, rows: attendanceRows },
  ]);
}

/**
 * Push ONLY a single classroom's Students, Scores, Attendance while preserving other classrooms in the shared Master Sheet
 */
export async function pushSingleClassroomToMasterSheet(
  accessToken: string,
  spreadsheetId: string,
  school: SchoolRecord,
  classroom: ClassroomRecord
): Promise<void> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  await ensureMasterTabsExist(accessToken, cleanId, Object.values(MASTER_TAB_NAMES));

  const [existingSchools, existingClassrooms, existingStudents, existingScores, existingAttendance] =
    await Promise.all([
      readSheetValues(accessToken, cleanId, MASTER_TAB_NAMES.schools).catch(() => []),
      readSheetValues(accessToken, cleanId, MASTER_TAB_NAMES.classrooms).catch(() => []),
      readSheetValues(accessToken, cleanId, MASTER_TAB_NAMES.students).catch(() => []),
      readSheetValues(accessToken, cleanId, MASTER_TAB_NAMES.scores).catch(() => []),
      readSheetValues(accessToken, cleanId, MASTER_TAB_NAMES.attendance).catch(() => []),
    ]);

  const keepOtherRows = (rows: string[][], colIdx = 0) =>
    rows.slice(1).filter((r) => (r[colIdx] || '').trim() !== classroom.id);

  const otherSchoolRows = existingSchools
    .slice(1)
    .filter((r) => (r[0] || '').trim() !== school.id);
  const schoolRows: (string | number)[][] = [
    SCHOOLS_HEADER,
    ...otherSchoolRows,
    [
      school.id,
      school.schoolName,
      school.village || '',
      school.commune || '',
      school.district || '',
      school.province || '',
    ],
  ];

  const otherClassRows = keepOtherRows(existingClassrooms, 0);
  const classroomRows: (string | number)[][] = [
    CLASSROOMS_HEADER,
    ...otherClassRows,
    [
      classroom.id,
      school.id,
      school.schoolName,
      classroom.gradeLevel,
      classroom.academicYear,
      classroom.referenceYearForAge,
      classroom.teacherName,
    ],
  ];

  const studentRows: (string | number)[][] = [
    STUDENTS_HEADER,
    ...keepOtherRows(existingStudents, 0),
    ...classroom.students.map((s) => serializeStudentRow(classroom.id, s)),
  ];

  const scoreRows: (string | number)[][] = [
    SCORES_HEADER,
    ...keepOtherRows(existingScores, 0),
    ...buildClassroomScoreRows(classroom),
  ];

  const attendanceRows: (string | number)[][] = [
    ATTENDANCE_HEADER,
    ...keepOtherRows(existingAttendance, 0),
    ...buildClassroomAttendanceRows(classroom),
  ];

  await clearAndWriteTabs(accessToken, cleanId, [
    { tabName: MASTER_TAB_NAMES.schools, rows: schoolRows },
    { tabName: MASTER_TAB_NAMES.classrooms, rows: classroomRows },
    { tabName: MASTER_TAB_NAMES.students, rows: studentRows },
    { tabName: MASTER_TAB_NAMES.scores, rows: scoreRows },
    { tabName: MASTER_TAB_NAMES.attendance, rows: attendanceRows },
  ]);
}

function rowsToObjects(rows: string[][]): Record<string, string>[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => String(h || '').trim());
  const objects: Record<string, string>[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    if (!r || r.every((c) => String(c || '').trim() === '')) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = String(r[idx] ?? '').trim();
    });
    objects.push(obj);
  }
  return objects;
}

function getCol(row: Record<string, string>, keys: string[]): string {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== '') return row[k];
  }
  const rowKeys = Object.keys(row);
  for (const rk of rowKeys) {
    const clean = rk.trim().toLowerCase();
    for (const k of keys) {
      if (clean === k.toLowerCase() && row[rk]) return row[rk];
    }
  }
  return '';
}

function parseGender(val: string): Gender {
  const low = val.trim().toLowerCase();
  return low === 'ស្រី' || low === 'female' || low === 'f' || low === 'ស'
    ? 'female'
    : 'male';
}

function parsePoverty(val: string): PovertyStatus {
  const low = val.trim().toLowerCase();
  if (low.includes('ជាក់ស្ដែង') || low.includes('ជាក់ស្តែង') || low === 'actual_poor') {
    return 'actual_poor';
  }
  if (low.includes('១') || low.includes('1') || low === 'poor1') return 'poor1';
  if (low.includes('២') || low.includes('2') || low === 'poor2') return 'poor2';
  if (low.includes('ងាយរង') || low.includes('ហានិភ័យ') || low === 'vulnerable') {
    return 'vulnerable';
  }
  return 'none';
}

function parseStudentType(val: string): {
  studentType: StudentType;
  enrollmentStatus: EnrollmentStatus;
} {
  const low = val.trim().toLowerCase();
  if (low.includes('ឡើងថ្នាក់') || low === 'promoted') {
    return { studentType: 'promoted', enrollmentStatus: 'active' };
  }
  if (low.includes('ផ្ទេរចូល') || low === 'transfer_in') {
    return { studentType: 'transfer_in', enrollmentStatus: 'active' };
  }
  if (low.includes('ផ្ទេរចេញ') || low === 'transfer_out') {
    return { studentType: 'transfer_out', enrollmentStatus: 'active' };
  }
  if (low.includes('ឡើងវិញ') || low === 're_enrolled') {
    return { studentType: 're_enrolled', enrollmentStatus: 'active' };
  }
  if (low.includes('ត្រួតថ្នាក់') || low === 'repeating') {
    return { studentType: 'repeating', enrollmentStatus: 'active' };
  }
  if (low.includes('បោះបង់') || low === 'dropout') {
    return { studentType: 'dropout', enrollmentStatus: 'dropout' };
  }
  return { studentType: 'new', enrollmentStatus: 'active' };
}

function parseOrphan(val: string): OrphanStatus {
  const low = val.trim().toLowerCase();
  if (low.includes('ឪពុកម្ដាយ') || low.includes('ឪពុកម្តាយ') || low === 'both') return 'both';
  if (low.includes('ឪពុក') || low === 'father') return 'father';
  if (low.includes('ម្ដាយ') || low.includes('ម្តាយ') || low === 'mother') return 'mother';
  return 'none';
}

function parseMigrant(val: string): MigrantStatus {
  const low = val.trim().toLowerCase();
  if (low.includes('ឪពុកម្ដាយ') || low.includes('ឪពុកម្តាយ') || low === 'both') return 'both';
  if (low.includes('ឪពុក') || low === 'father') return 'father';
  if (low.includes('ម្ដាយ') || low.includes('ម្តាយ') || low === 'mother') return 'mother';
  return 'none';
}

function parseScholarships(str: string): {
  scholarships: ScholarshipType[];
  scholarshipOther: string;
} {
  const trimmed = str.trim();
  const low = trimmed.toLowerCase();
  if (!trimmed || low === 'មិនមាន' || low === 'none' || low === '-') {
    return { scholarships: [], scholarshipOther: '' };
  }
  const list: ScholarshipType[] = [];
  if (low.includes('pb')) list.push('pb');
  if (trimmed.includes('មជជ')) list.push('mjj');
  let other = '';
  const match = trimmed.match(/ផ្សេងៗ\s*\(([^)]+)\)/);
  if (match) {
    list.push('other');
    other = match[1].trim();
  } else if (trimmed.includes('ផ្សេងៗ') || list.length === 0) {
    list.push('other');
    if (!trimmed.includes('ផ្សេងៗ')) other = trimmed;
  }
  return { scholarships: list, scholarshipOther: other };
}

function parseStudentRowObj(
  row: Record<string, string>,
  index: number
): { classroomId: string; student: Student } | null {
  const fullName = getCol(row, [
    'គោត្តនាម និងនាម',
    'គោត្តនាម-នាម',
    'ឈ្មោះសិស្ស',
    'ឈ្មោះ',
    'fullName',
    'Name',
  ]);
  if (!fullName) return null;

  const classroomId = getCol(row, ['ID ថ្នាក់រៀន', 'classroomId']);
  const studentCode =
    getCol(row, ['អត្តលេខ', 'studentCode', 'ID']) ||
    String(index + 1).padStart(3, '0');
  const gender = parseGender(getCol(row, ['ភេទ', 'gender', 'Gender']));
  const dob = getCol(row, ['ថ្ងៃខែឆ្នាំកំណើត', 'ថ្ងៃកំណើត', 'dob']) || '2016-01-01';

  const birthPlace: LocationFields = {
    village: getCol(row, ['ភូមិកំណើត']),
    commune: getCol(row, ['ឃុំកំណើត']),
    district: getCol(row, ['ស្រុកកំណើត']),
    province: getCol(row, ['ខេត្តកំណើត']),
  };

  const currentAddress: LocationFields = {
    village: getCol(row, ['ភូមិបច្ចុប្បន្ន']),
    commune: getCol(row, ['ឃុំបច្ចុប្បន្ន']),
    district: getCol(row, ['ស្រុកបច្ចុប្បន្ន']),
    province: getCol(row, ['ខេត្តបច្ចុប្បន្ន']),
  };

  const fatherName = getCol(row, ['ឈ្មោះឪពុក', 'ឈ្មោះអាណាព្យាបាល']);
  const fatherOccupation = getCol(row, ['មុខរបរឪពុក']);
  const fatherPhone = getCol(row, ['ទូរស័ព្ទឪពុក', 'លេខទូរស័ព្ទ']);

  const motherName = getCol(row, ['ឈ្មោះម្ដាយ', 'ឈ្មោះម្តាយ']);
  const motherOccupation = getCol(row, ['មុខរបរម្ដាយ', 'មុខរបរម្តាយ']);
  const motherPhone = getCol(row, ['ទូរស័ព្ទម្ដាយ', 'ទូរស័ព្ទម្តាយ']);

  const heightRaw = Number(getCol(row, ['កម្ពស់ (cm)', 'កំពស់']));
  const weightRaw = Number(getCol(row, ['ទម្ងន់ (kg)', 'ទំងន់']));
  const heightCm = !Number.isNaN(heightRaw) && heightRaw > 0 ? heightRaw : undefined;
  const weightKg = !Number.isNaN(weightRaw) && weightRaw > 0 ? weightRaw : undefined;
  const bmi = calculateBMI(heightCm, weightKg);

  const chronicStr = getCol(row, ['ជំងឺប្រចាំកាយ']);
  const disabilityStr = getCol(row, ['ពិការភាព']);
  const disabilities: DisabilityType[] = [];
  if (disabilityStr && disabilityStr !== 'មិនមាន') {
    if (disabilityStr.includes('ភ្នែក')) disabilities.push('vision');
    if (disabilityStr.includes('ដៃ')) disabilities.push('arm');
    if (disabilityStr.includes('ជើង')) disabilities.push('leg');
    if (disabilityStr.includes('គរថ្លង់')) disabilities.push('deaf_mute');
    if (disabilityStr.includes('សរីរាង្គ')) disabilities.push('internal');
  }

  const diffStr = getCol(row, ['ពិបាក (មើល/ស្ដាប់/និយាយ/ចលនា)', 'ពិបាក']);
  const difficultyVision: VisionDifficulty[] = [];
  if (diffStr.includes('ភ្នែកឆ្វេង')) difficultyVision.push('left_eye');
  if (diffStr.includes('ភ្នែកស្ដាំ') || diffStr.includes('ភ្នែកស្តាំ'))
    difficultyVision.push('right_eye');
  const difficultyHearing: HearingDifficulty[] = [];
  if (diffStr.includes('ត្រចៀកឆ្វេង')) difficultyHearing.push('left_ear');
  if (diffStr.includes('ត្រចៀកស្ដាំ') || diffStr.includes('ត្រចៀកស្តាំ'))
    difficultyHearing.push('right_ear');

  const mentalStr = getCol(row, ['ផ្នែកបញ្ញាស្មារតី']);
  const mentalIssues: MentalIssueType[] = [];
  if (mentalStr.includes('ស្មារតី')) mentalIssues.push('mental');
  if (mentalStr.includes('សតិបញ្ញា')) mentalIssues.push('intellectual');
  if (mentalStr.includes('ផ្លូវចិត្ត')) mentalIssues.push('emotional');

  const healthDetails: StudentHealthDetails = {
    heightCm,
    weightKg,
    bmi,
    hasChronicIllness: chronicStr.length > 0 && chronicStr !== 'មិនមាន',
    chronicIllness: chronicStr.length > 0 && chronicStr !== 'មិនមាន' ? chronicStr : '',
    disabilities,
    difficultyVision,
    difficultyHearing,
    difficultySpeaking: diffStr.includes('និយាយ'),
    difficultyMobility: diffStr.includes('ចលនា'),
    mentalIssues,
  };

  const manualHealthNote = getCol(row, ['កំណត់ចំណាំសុខភាព', 'បញ្ហាសុខភាព']);
  const builtHealth = buildHealthSummary(healthDetails, manualHealthNote);
  const healthStatusRaw = getCol(row, ['ស្ថានភាពសុខភាព', 'សុខភាព']);
  const healthStatus: HealthStatus =
    builtHealth.hasIssue || healthStatusRaw.includes('មានបញ្ហា')
      ? 'has_issue'
      : 'normal';

  const povertyStatus = parsePoverty(
    getCol(row, ['ស្ថានភាពគ្រួសារ', 'ស្ថានភាពគ្រួសារក្រីក្រ', 'ក្រីក្រ'])
  );
  const orphanStatus = parseOrphan(getCol(row, ['កូនកំព្រា']));
  const migrantStatus = parseMigrant(getCol(row, ['គ្រួសារចំណាកស្រុក', 'ចំណាកស្រុក']));
  const { scholarships, scholarshipOther } = parseScholarships(
    getCol(row, ['អាហារូបករណ៍'])
  );

  const { studentType, enrollmentStatus } = parseStudentType(
    getCol(row, ['ជាសិស្ស', 'ស្ថានភាពសិក្សា'])
  );
  const dropoutDate = getCol(row, ['ថ្ងៃបោះបង់ / ផ្ទេរចេញ', 'ថ្ងៃបោះបង់']);
  const dropoutReason = getCol(row, ['មូលហេតុបោះបង់']);
  const enrolledDate =
    getCol(row, ['ថ្ងៃចុះឈ្មោះ']) || new Date().toISOString().split('T')[0];

  const address =
    formatLocationFields(currentAddress) || getCol(row, ['អាសយដ្ឋានសង្ខេប', 'អាសយដ្ឋាន']);

  return {
    classroomId,
    student: {
      id: `st-gs-${studentCode}-${index}`,
      studentCode,
      fullName,
      gender,
      dob,
      birthPlace,
      currentAddress,
      father: {
        name: fatherName,
        occupation: fatherOccupation,
        phone: fatherPhone,
      },
      mother: {
        name: motherName,
        occupation: motherOccupation,
        phone: motherPhone,
      },
      studentType,
      enrollmentStatus,
      dropoutDate: !['new', 'promoted', 'transfer_in', 're_enrolled', 'repeating'].includes(
        studentType
      )
        ? dropoutDate
        : '',
      dropoutReason: !['new', 'promoted', 'transfer_in', 're_enrolled', 'repeating'].includes(
        studentType
      )
        ? dropoutReason
        : '',
      healthDetails,
      povertyStatus,
      orphanStatus,
      migrantStatus,
      scholarships,
      scholarshipOther,
      healthStatus,
      healthNote: builtHealth.summary || manualHealthNote,
      guardianName: fatherName || motherName,
      guardianPhone: fatherPhone || motherPhone,
      address,
      enrolledDate,
    },
  };
}

export interface PulledMasterPreview {
  spreadsheetId: string;
  spreadsheetTitle: string;
  availableTabs: string[];
  schools: SchoolRecord[];
  classrooms: ClassroomRecord[];
  totalStudents: number;
  totalScoreRows: number;
  totalAttendanceRows: number;
}

export async function pullMasterDataFromSheet(
  accessToken: string,
  spreadsheetId: string,
  options?: {
    fallbackSchoolId?: string;
    fallbackClassroom?: ClassroomRecord;
    customStudentTab?: string;
  }
): Promise<PulledMasterPreview> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const meta = await getSpreadsheetMetadata(accessToken, cleanId);
  const tabNames = meta.sheets.map((s) => s.title);
  const tabLookup = new Map(tabNames.map((t) => [t.toLowerCase(), t]));

  const resolveTab = (expected: string) => tabLookup.get(expected.toLowerCase()) || null;

  const schoolsTab = resolveTab(MASTER_TAB_NAMES.schools);
  const classroomsTab = resolveTab(MASTER_TAB_NAMES.classrooms);
  const studentsTab =
    options?.customStudentTab && tabNames.includes(options.customStudentTab)
      ? options.customStudentTab
      : resolveTab(MASTER_TAB_NAMES.students) ||
        (!schoolsTab && !classroomsTab && tabNames[0] ? tabNames[0] : null);
  const scoresTab = resolveTab(MASTER_TAB_NAMES.scores);
  const attendanceTab = resolveTab(MASTER_TAB_NAMES.attendance);

  const [schoolRaw, classRaw, studentRaw, scoreRaw, attRaw] = await Promise.all([
    schoolsTab ? readSheetValues(accessToken, cleanId, schoolsTab) : Promise.resolve([]),
    classroomsTab ? readSheetValues(accessToken, cleanId, classroomsTab) : Promise.resolve([]),
    studentsTab ? readSheetValues(accessToken, cleanId, studentsTab) : Promise.resolve([]),
    scoresTab ? readSheetValues(accessToken, cleanId, scoresTab) : Promise.resolve([]),
    attendanceTab ? readSheetValues(accessToken, cleanId, attendanceTab) : Promise.resolve([]),
  ]);

  const now = new Date().toISOString();

  const schools: SchoolRecord[] = rowsToObjects(schoolRaw)
    .map((r) => {
      const schoolName = getCol(r, ['ឈ្មោះសាលារៀន', 'schoolName']);
      if (!schoolName) return null;
      return {
        id: getCol(r, ['ID សាលា', 'schoolId', 'id']) || `sch-${Math.random().toString(36).slice(2, 8)}`,
        schoolName,
        village: getCol(r, ['ភូមិ']),
        commune: getCol(r, ['ឃុំ / សង្កាត់', 'ឃុំ']),
        district: getCol(r, ['ស្រុក / ក្រុង / ខណ្ឌ', 'ស្រុក']),
        province: getCol(r, ['ខេត្ត / រាជធានី', 'ខេត្ត']),
        createdAt: now,
      } as SchoolRecord;
    })
    .filter((x): x is SchoolRecord => x !== null);

  const classroomMap = new Map<string, ClassroomRecord>();
  for (const r of rowsToObjects(classRaw)) {
    const gradeLevel = getCol(r, ['កម្រិតថ្នាក់រៀន', 'gradeLevel']);
    if (!gradeLevel) continue;
    const id = getCol(r, ['ID ថ្នាក់រៀន', 'classroomId', 'id']) || `cls-${Math.random().toString(36).slice(2, 8)}`;
    const schoolId = getCol(r, ['ID សាលា', 'schoolId']) || options?.fallbackSchoolId || schools[0]?.id || '';
    const refYearRaw = Number(getCol(r, ['ឆ្នាំគោលអាយុ', 'referenceYearForAge']));
    classroomMap.set(id, {
      id,
      schoolId,
      gradeLevel,
      academicYear: getCol(r, ['ឆ្នាំសិក្សា', 'academicYear']) || '២០២៥ - ២០២៦',
      referenceYearForAge:
        !Number.isNaN(refYearRaw) && refYearRaw >= 2020 ? refYearRaw : 2026,
      teacherName: getCol(r, ['គ្រូបន្ទុកថ្នាក់', 'teacherName']) || 'គ្រូបន្ទុកថ្នាក់',
      students: [],
      scores: {},
      attendance: {},
      createdAt: now,
    });
  }

  // Ensure fallback classroom exists if reading a single student sheet or classroom mode
  if (options?.fallbackClassroom && !classroomMap.has(options.fallbackClassroom.id)) {
    classroomMap.set(options.fallbackClassroom.id, {
      ...options.fallbackClassroom,
      students: [],
      scores: {},
      attendance: {},
    });
  }

  let totalStudents = 0;
  const studentCodeLookup = new Map<string, Map<string, string>>();

  rowsToObjects(studentRaw).forEach((r, idx) => {
    const parsed = parseStudentRowObj(r, idx);
    if (!parsed) return;
    const targetClsId =
      parsed.classroomId ||
      options?.fallbackClassroom?.id ||
      Array.from(classroomMap.keys())[0];
    if (!targetClsId || !classroomMap.has(targetClsId)) return;

    const cls = classroomMap.get(targetClsId)!;
    // Preserve original student ID if studentCode matches existing classroom student
    const existingStudent = options?.fallbackClassroom?.students.find(
      (es) => es.studentCode === parsed.student.studentCode
    );
    const finalStudent: Student = {
      ...parsed.student,
      id: existingStudent?.id || `st-${targetClsId}-${parsed.student.studentCode}-${idx}`,
    };
    cls.students.push(finalStudent);
    totalStudents += 1;

    if (!studentCodeLookup.has(targetClsId)) {
      studentCodeLookup.set(targetClsId, new Map());
    }
    studentCodeLookup.get(targetClsId)!.set(finalStudent.studentCode, finalStudent.id);
  });

  // Parse scores
  let totalScoreRows = 0;
  const periodLabelToKey = new Map(SCORE_PERIODS.map((p) => [p.label, p.key]));
  for (const r of rowsToObjects(scoreRaw)) {
    const clsId =
      getCol(r, ['ID ថ្នាក់រៀន', 'classroomId']) || options?.fallbackClassroom?.id;
    if (!clsId || !classroomMap.has(clsId)) continue;
    const code = getCol(r, ['អត្តលេខ', 'studentCode']);
    const periodRaw = getCol(r, ['កាលបរិច្ឆេទពិន្ទុ', 'period']);
    const periodKey =
      (periodLabelToKey.get(periodRaw) as ScorePeriod | undefined) ||
      (SCORE_PERIODS.some((p) => p.key === periodRaw)
        ? (periodRaw as ScorePeriod)
        : undefined);
    const studentId = studentCodeLookup.get(clsId)?.get(code);
    if (!studentId || !periodKey) continue;

    const cls = classroomMap.get(clsId)!;
    const book: ScoreBook = cls.scores;
    if (!book[studentId]) book[studentId] = {};
    const subjScores: Partial<Record<SubjectKey, number>> = {};
    for (const subj of SUBJECTS) {
      const valStr = getCol(r, [subj.label, subj.shortLabel, subj.key]);
      if (valStr !== '') {
        const n = Number(valStr);
        if (!Number.isNaN(n) && n >= 0 && n <= 10) {
          subjScores[subj.key] = Math.round(n * 100) / 100;
        }
      }
    }
    if (Object.keys(subjScores).length > 0) {
      book[studentId][periodKey] = subjScores;
      totalScoreRows += 1;
    }
  }

  // Parse attendance
  let totalAttendanceRows = 0;
  for (const r of rowsToObjects(attRaw)) {
    const clsId =
      getCol(r, ['ID ថ្នាក់រៀន', 'classroomId']) || options?.fallbackClassroom?.id;
    if (!clsId || !classroomMap.has(clsId)) continue;
    const date = getCol(r, ['កាលបរិច្ឆេទ (YYYY-MM-DD)', 'date']);
    const code = getCol(r, ['អត្តលេខ', 'studentCode']);
    const studentId = studentCodeLookup.get(clsId)?.get(code);
    if (!date || !studentId) continue;

    const statusRaw = getCol(r, ['ស្ថានភាពវត្តមាន', 'status']);
    let status: AttendanceStatus = 'present';
    if (statusRaw.includes('អត់ច្បាប់') || statusRaw === 'unexcused') status = 'unexcused';
    else if (statusRaw.includes('ច្បាប់') || statusRaw === 'excused') status = 'excused';
    else if (statusRaw.includes('យឺត') || statusRaw === 'late') status = 'late';

    const note = getCol(r, ['កំណត់ចំណាំ', 'note']);
    const cls = classroomMap.get(clsId)!;
    const att: AttendanceBook = cls.attendance;
    if (!att[date]) att[date] = {};
    att[date][studentId] = { status, note };
    totalAttendanceRows += 1;
  }

  return {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.title,
    availableTabs: tabNames,
    schools,
    classrooms: Array.from(classroomMap.values()),
    totalStudents,
    totalScoreRows,
    totalAttendanceRows,
  };
}
