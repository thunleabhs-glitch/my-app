import * as XLSX from 'xlsx';
import {
  AttendanceBook,
  ClassConfig,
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
  ResultPeriod,
  ScholarshipType,
  ScoreBook,
  ScorePeriod,
  Student,
  StudentHealthDetails,
  StudentType,
  SubjectScores,
  VisionDifficulty,
} from '../types/classroom';
import {
  buildHealthSummary,
  calculateAge,
  calculateBMI,
  computeAgeReport,
  computeAttendanceSummary,
  computeExamResultReport,
  computePeriodResults,
  computePovertyReport,
  DISABILITY_OPTIONS,
  formatGender,
  formatLocationFields,
  formatMigrantStatus,
  formatOrphanStatus,
  formatPovertyStatus,
  formatScholarships,
  formatStudentType,
  getPeriodLabel,
  HEARING_DIFFICULTY_OPTIONS,
  isStudentActive,
  MENTAL_ISSUE_OPTIONS,
  SCORE_PERIODS,
  SUBJECTS,
  VISION_DIFFICULTY_OPTIONS,
} from './calculations';

function sanitizeFileName(str: string): string {
  return str.replace(/[\\/:*?"<>|]/g, '_');
}

export function downloadStudentTemplate(): void {
  const rows = [
    {
      'អត្តលេខ': '018',
      'គោត្តនាម និងនាម': 'សុខ រស្មី',
      'ភេទ': 'ស្រី',
      'ថ្ងៃខែឆ្នាំកំណើត': '2016-05-15',
      'ជាសិស្ស': 'ចូលថ្មី',
      'ភូមិកំណើត': 'វត្តបូព៌',
      'ឃុំកំណើត': 'សាលាកំរើក',
      'ស្រុកកំណើត': 'ក្រុងសៀមរាប',
      'ខេត្តកំណើត': 'សៀមរាប',
      'ភូមិបច្ចុប្បន្ន': 'វត្តបូព៌',
      'ឃុំបច្ចុប្បន្ន': 'សាលាកំរើក',
      'ស្រុកបច្ចុប្បន្ន': 'ក្រុងសៀមរាប',
      'ខេត្តបច្ចុប្បន្ន': 'សៀមរាប',
      'ឈ្មោះឪពុក': 'សុខ ដារ៉ា',
      'មុខរបរឪពុក': 'កសិករ',
      'ទូរស័ព្ទឪពុក': '012 345 678',
      'ឈ្មោះម្ដាយ': 'ចាន់ សុខា',
      'មុខរបរម្ដាយ': 'អាជីវករ',
      'ទូរស័ព្ទម្ដាយ': '017 654 321',
      'កម្ពស់ (cm)': 132,
      'ទម្ងន់ (kg)': 28,
      'ជំងឺប្រចាំកាយ': '',
      'ពិការភាព': 'មិនមាន',
      'ពិបាក (មើល/ស្ដាប់/និយាយ/ចលនា)': '',
      'ផ្នែកបញ្ញាស្មារតី': '',
      'ស្ថានភាពគ្រួសារ': 'ធម្មតា',
      'កូនកំព្រា': 'មិនមាន',
      'គ្រួសារចំណាកស្រុក': 'មិនមាន',
      'អាហារូបករណ៍': 'មិនមាន',
      'មូលហេតុបោះបង់': '',
    },
    {
      'អត្តលេខ': '019',
      'គោត្តនាម និងនាម': 'ហេង វុទ្ធី',
      'ភេទ': 'ប្រុស',
      'ថ្ងៃខែឆ្នាំកំណើត': '2016-08-20',
      'ជាសិស្ស': 'ផ្ទេរចូល',
      'ភូមិកំណើត': 'ជ្រាវ',
      'ឃុំកំណើត': 'ជ្រាវ',
      'ស្រុកកំណើត': 'ក្រុងសៀមរាប',
      'ខេត្តកំណើត': 'សៀមរាប',
      'ភូមិបច្ចុប្បន្ន': 'ជ្រាវ',
      'ឃុំបច្ចុប្បន្ន': 'ជ្រាវ',
      'ស្រុកបច្ចុប្បន្ន': 'ក្រុងសៀមរាប',
      'ខេត្តបច្ចុប្បន្ន': 'សៀមរាប',
      'ឈ្មោះឪពុក': 'ហេង សុផល',
      'មុខរបរឪពុក': 'កម្មករ',
      'ទូរស័ព្ទឪពុក': '097 123 4567',
      'ឈ្មោះម្ដាយ': 'លី មុំ',
      'មុខរបរម្ដាយ': 'មេផ្ទះ',
      'ទូរស័ព្ទម្ដាយ': '',
      'កម្ពស់ (cm)': 128,
      'ទម្ងន់ (kg)': 24.5,
      'ជំងឺប្រចាំកាយ': 'ហឺត',
      'ពិការភាព': 'មិនមាន',
      'ពិបាក (មើល/ស្ដាប់/និយាយ/ចលនា)': 'មើល (ភ្នែកឆ្វេង)',
      'ផ្នែកបញ្ញាស្មារតី': '',
      'ស្ថានភាពគ្រួសារ': 'ក្រីក្រកម្រិត១',
      'កូនកំព្រា': 'មិនមាន',
      'គ្រួសារចំណាកស្រុក': 'ឪពុកចំណាកស្រុក',
      'អាហារូបករណ៍': 'PB',
      'មូលហេតុបោះបង់': '',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Array(30).fill({ wch: 18 });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'គំរូចុះឈ្មោះសិស្ស');
  XLSX.writeFile(wb, 'គំរូ_នាំចូលបញ្ជីឈ្មោះសិស្ស.xlsx');
}

export function exportStudentsToExcel(students: Student[], config: ClassConfig): void {
  const rows = students.map((s, idx) => {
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

    return {
      'ល.រ': idx + 1,
      'អត្តលេខ': s.studentCode,
      'គោត្តនាម និងនាម': s.fullName,
      'ភេទ': formatGender(s.gender),
      'ថ្ងៃខែឆ្នាំកំណើត': s.dob,
      'អាយុ': calculateAge(s.dob, config.referenceYearForAge),
      'ជាសិស្ស': formatStudentType(s.studentType, s.enrollmentStatus),
      'ភូមិកំណើត': s.birthPlace?.village || '',
      'ឃុំកំណើត': s.birthPlace?.commune || '',
      'ស្រុកកំណើត': s.birthPlace?.district || '',
      'ខេត្តកំណើត': s.birthPlace?.province || '',
      'ភូមិបច្ចុប្បន្ន': s.currentAddress?.village || '',
      'ឃុំបច្ចុប្បន្ន': s.currentAddress?.commune || '',
      'ស្រុកបច្ចុប្បន្ន': s.currentAddress?.district || '',
      'ខេត្តបច្ចុប្បន្ន': s.currentAddress?.province || '',
      'អាសយដ្ឋានសង្ខេប': formatLocationFields(s.currentAddress) || s.address,
      'ឈ្មោះឪពុក': s.father?.name || s.guardianName || '',
      'មុខរបរឪពុក': s.father?.occupation || '',
      'ទូរស័ព្ទឪពុក': s.father?.phone || s.guardianPhone || '',
      'ឈ្មោះម្ដាយ': s.mother?.name || '',
      'មុខរបរម្ដាយ': s.mother?.occupation || '',
      'ទូរស័ព្ទម្ដាយ': s.mother?.phone || '',
      'កម្ពស់ (cm)': s.healthDetails?.heightCm ?? '',
      'ទម្ងន់ (kg)': s.healthDetails?.weightKg ?? '',
      'BMI': bmi ?? '',
      'ជំងឺប្រចាំកាយ': s.healthDetails?.hasChronicIllness
        ? s.healthDetails.chronicIllness || 'មាន'
        : '',
      'ពិការភាព': disabilitiesText,
      'ពិបាក (មើល/ស្ដាប់/និយាយ/ចលនា)': diffParts.join(', '),
      'ផ្នែកបញ្ញាស្មារតី': mentalText,
      'ស្ថានភាពសុខភាព': s.healthStatus === 'has_issue' ? 'មានបញ្ហាសុខភាព' : 'ធម្មតា',
      'កំណត់ចំណាំសុខភាព': s.healthNote || '',
      'ស្ថានភាពគ្រួសារ': formatPovertyStatus(s.povertyStatus),
      'កូនកំព្រា': formatOrphanStatus(s.orphanStatus),
      'គ្រួសារចំណាកស្រុក': formatMigrantStatus(s.migrantStatus),
      'អាហារូបករណ៍': formatScholarships(s.scholarships, s.scholarshipOther),
      'មូលហេតុបោះបង់': !isStudentActive(s) ? s.dropoutReason || '' : '',
    };
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Array(36).fill({ wch: 18 });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'បញ្ជីឈ្មោះសិស្ស');
  XLSX.writeFile(wb, sanitizeFileName(`បញ្ជីឈ្មោះសិស្ស_${config.gradeLevel}.xlsx`));
}

function parseGenderValue(raw: unknown): Gender {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'ស្រី' || val === 'female' || val === 'f' || val === 'ស') {
    return 'female';
  }
  return 'male';
}

function parsePovertyValue(raw: unknown): PovertyStatus {
  const val = String(raw || '').trim().toLowerCase();
  if (val.includes('ជាក់ស្ដែង') || val.includes('ជាក់ស្តែង') || val === 'actual_poor') {
    return 'actual_poor';
  }
  if (val.includes('១') || val.includes('1') || val.includes('poor1')) return 'poor1';
  if (val.includes('២') || val.includes('2') || val.includes('poor2')) return 'poor2';
  if (val.includes('ងាយរង') || val.includes('ហានិភ័យ') || val.includes('vulnerable')) {
    return 'vulnerable';
  }
  return 'none';
}

function parseStudentTypeValue(raw: unknown): {
  studentType: StudentType;
  enrollmentStatus: EnrollmentStatus;
} {
  const val = String(raw || '').trim().toLowerCase();
  if (val.includes('ឡើងថ្នាក់') || val === 'promoted') {
    return { studentType: 'promoted', enrollmentStatus: 'active' };
  }
  if (val.includes('ផ្ទេរចូល') || val === 'transfer_in') {
    return { studentType: 'transfer_in', enrollmentStatus: 'active' };
  }
  if (val.includes('ផ្ទេរចេញ') || val === 'transfer_out') {
    return { studentType: 'transfer_out', enrollmentStatus: 'active' };
  }
  if (val.includes('ឡើងវិញ') || val === 're_enrolled') {
    return { studentType: 're_enrolled', enrollmentStatus: 'active' };
  }
  if (val.includes('ត្រួតថ្នាក់') || val === 'repeating') {
    return { studentType: 'repeating', enrollmentStatus: 'active' };
  }
  if (val.includes('បោះបង់') || val === 'dropout') {
    return { studentType: 'dropout', enrollmentStatus: 'dropout' };
  }
  return { studentType: 'new', enrollmentStatus: 'active' };
}

function parseOrphanValue(raw: unknown): OrphanStatus {
  const val = String(raw || '').trim().toLowerCase();
  if (val.includes('ឪពុកម្ដាយ') || val.includes('ឪពុកម្តាយ') || val === 'both') return 'both';
  if (val.includes('ឪពុក') || val === 'father') return 'father';
  if (val.includes('ម្ដាយ') || val.includes('ម្តាយ') || val === 'mother') return 'mother';
  return 'none';
}

function parseMigrantValue(raw: unknown): MigrantStatus {
  const val = String(raw || '').trim().toLowerCase();
  if (val.includes('ឪពុកម្ដាយ') || val.includes('ឪពុកម្តាយ') || val === 'both') return 'both';
  if (val.includes('ឪពុក') || val === 'father') return 'father';
  if (val.includes('ម្ដាយ') || val.includes('ម្តាយ') || val === 'mother') return 'mother';
  return 'none';
}

function parseScholarshipValue(raw: unknown): {
  scholarships: ScholarshipType[];
  scholarshipOther: string;
} {
  const str = String(raw || '').trim();
  const low = str.toLowerCase();
  if (!str || low === 'មិនមាន' || low === 'none' || low === '-') {
    return { scholarships: [], scholarshipOther: '' };
  }
  const list: ScholarshipType[] = [];
  if (low.includes('pb')) list.push('pb');
  if (str.includes('មជជ')) list.push('mjj');
  let otherText = '';
  const match = str.match(/ផ្សេងៗ\s*\(([^)]+)\)/);
  if (match) {
    list.push('other');
    otherText = match[1].trim();
  } else if (str.includes('ផ្សេងៗ') || list.length === 0) {
    list.push('other');
    if (!str.includes('ផ្សេងៗ')) otherText = str;
  }
  return { scholarships: list, scholarshipOther: otherText };
}

function parseHealthValue(raw: unknown, noteRaw: unknown): HealthStatus {
  const val = String(raw || '').trim().toLowerCase();
  const note = String(noteRaw || '').trim();
  if (
    val.includes('មានបញ្ហា') ||
    val.includes('issue') ||
    val.includes('ឈឺ') ||
    val === 'yes' ||
    note.length > 0
  ) {
    if (val === 'ធម្មតា' && note.length === 0) return 'normal';
    return 'has_issue';
  }
  return 'normal';
}

function normalizeDateString(raw: unknown): string {
  if (!raw) return '2016-01-01';
  if (typeof raw === 'number') {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed) {
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${parsed.y}-${m}-${d}`;
    }
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(str)) {
    const [y, m, d] = str.split('-');
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  if (/^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(str)) {
    const [d, m, y] = str.split(/[/-]/);
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return '2016-01-01';
}

export async function parseStudentsExcel(file: File): Promise<Omit<Student, 'id'>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });

  const parsed: Omit<Student, 'id'>[] = [];
  rawRows.forEach((row, index) => {
    const getField = (keys: string[]) => {
      for (const k of keys) {
        if (row[k] !== undefined && row[k] !== '') return row[k];
      }
      const rowKeys = Object.keys(row);
      for (const rk of rowKeys) {
        const cleanRk = rk.trim().toLowerCase();
        for (const k of keys) {
          if (cleanRk === k.toLowerCase()) return row[rk];
        }
      }
      return '';
    };

    const fullName = String(
      getField([
        'គោត្តនាម និងនាម',
        'គោត្តនាម-នាម',
        'ឈ្មោះសិស្ស',
        'ឈ្មោះ',
        'fullName',
        'Full Name',
        'Name',
      ])
    ).trim();

    if (!fullName) return;

    const studentCode = String(
      getField(['អត្តលេខ', 'លេខកូដ', 'studentCode', 'Code', 'ID']) ||
        String(index + 1).padStart(3, '0')
    ).trim();

    const gender = parseGenderValue(getField(['ភេទ', 'gender', 'Gender', 'Sex']));
    const dob = normalizeDateString(
      getField(['ថ្ងៃខែឆ្នាំកំណើត', 'ថ្ងៃកំណើត', 'dob', 'DOB', 'Date of Birth'])
    );

    const birthPlace: LocationFields = {
      village: String(getField(['ភូមិកំណើត', 'birthVillage'])).trim(),
      commune: String(getField(['ឃុំកំណើត', 'birthCommune'])).trim(),
      district: String(getField(['ស្រុកកំណើត', 'birthDistrict'])).trim(),
      province: String(getField(['ខេត្តកំណើត', 'birthProvince'])).trim(),
    };

    const currentAddress: LocationFields = {
      village: String(getField(['ភូមិបច្ចុប្បន្ន', 'currentVillage'])).trim(),
      commune: String(getField(['ឃុំបច្ចុប្បន្ន', 'currentCommune'])).trim(),
      district: String(getField(['ស្រុកបច្ចុប្បន្ន', 'currentDistrict'])).trim(),
      province: String(getField(['ខេត្តបច្ចុប្បន្ន', 'currentProvince'])).trim(),
    };

    const fatherName = String(getField(['ឈ្មោះឪពុក', 'fatherName'])).trim();
    const fatherOccupation = String(getField(['មុខរបរឪពុក', 'fatherOccupation'])).trim();
    const fatherPhone = String(getField(['ទូរស័ព្ទឪពុក', 'fatherPhone'])).trim();

    const motherName = String(getField(['ឈ្មោះម្ដាយ', 'ឈ្មោះម្តាយ', 'motherName'])).trim();
    const motherOccupation = String(
      getField(['មុខរបរម្ដាយ', 'មុខរបរម្តាយ', 'motherOccupation'])
    ).trim();
    const motherPhone = String(
      getField(['ទូរស័ព្ទម្ដាយ', 'ទូរស័ព្ទម្តាយ', 'motherPhone'])
    ).trim();

    const heightNum = Number(getField(['កម្ពស់ (cm)', 'កំពស់', 'heightCm']));
    const weightNum = Number(getField(['ទម្ងន់ (kg)', 'ទំងន់', 'weightKg']));
    const heightCm = !Number.isNaN(heightNum) && heightNum > 0 ? heightNum : undefined;
    const weightKg = !Number.isNaN(weightNum) && weightNum > 0 ? weightNum : undefined;
    const bmi = calculateBMI(heightCm, weightKg);

    const chronicStr = String(getField(['ជំងឺប្រចាំកាយ', 'chronicIllness'])).trim();
    const disabilityStr = String(getField(['ពិការភាព', 'disabilities'])).trim();
    const disabilities: DisabilityType[] = [];
    if (disabilityStr && disabilityStr !== 'មិនមាន') {
      if (disabilityStr.includes('ភ្នែក')) disabilities.push('vision');
      if (disabilityStr.includes('ដៃ')) disabilities.push('arm');
      if (disabilityStr.includes('ជើង')) disabilities.push('leg');
      if (disabilityStr.includes('គរថ្លង់')) disabilities.push('deaf_mute');
      if (disabilityStr.includes('សរីរាង្គ')) disabilities.push('internal');
    }

    const diffStr = String(
      getField(['ពិបាក (មើល/ស្ដាប់/និយាយ/ចលនា)', 'ពិបាក'])
    ).trim();
    const difficultyVision: VisionDifficulty[] = [];
    if (diffStr.includes('ភ្នែកឆ្វេង')) difficultyVision.push('left_eye');
    if (diffStr.includes('ភ្នែកស្ដាំ') || diffStr.includes('ភ្នែកស្តាំ'))
      difficultyVision.push('right_eye');
    const difficultyHearing: HearingDifficulty[] = [];
    if (diffStr.includes('ត្រចៀកឆ្វេង')) difficultyHearing.push('left_ear');
    if (diffStr.includes('ត្រចៀកស្ដាំ') || diffStr.includes('ត្រចៀកស្តាំ'))
      difficultyHearing.push('right_ear');

    const mentalStr = String(getField(['ផ្នែកបញ្ញាស្មារតី', 'mentalIssues'])).trim();
    const mentalIssues: MentalIssueType[] = [];
    if (mentalStr.includes('ស្មារតី')) mentalIssues.push('mental');
    if (mentalStr.includes('សតិបញ្ញា')) mentalIssues.push('intellectual');
    if (mentalStr.includes('ផ្លូវចិត្ត')) mentalIssues.push('emotional');

    const healthDetails: StudentHealthDetails = {
      heightCm,
      weightKg,
      bmi,
      hasChronicIllness: chronicStr.length > 0 && chronicStr !== 'មិនមាន',
      chronicIllness:
        chronicStr.length > 0 && chronicStr !== 'មិនមាន' ? chronicStr : '',
      disabilities,
      difficultyVision,
      difficultyHearing,
      difficultySpeaking: diffStr.includes('និយាយ'),
      difficultyMobility: diffStr.includes('ចលនា'),
      mentalIssues,
    };

    const rawHealthNote = String(
      getField(['កំណត់ចំណាំសុខភាព', 'បញ្ហាសុខភាព', 'healthNote', 'Health Note'])
    ).trim();
    const builtHealth = buildHealthSummary(healthDetails, rawHealthNote);

    const healthStatus =
      builtHealth.hasIssue ||
      parseHealthValue(
        getField(['ស្ថានភាពសុខភាព', 'សុខភាព', 'healthStatus', 'Health Status']),
        builtHealth.summary
      ) === 'has_issue'
        ? 'has_issue'
        : 'normal';

    const povertyStatus = parsePovertyValue(
      getField([
        'ស្ថានភាពគ្រួសារ',
        'ស្ថានភាពគ្រួសារក្រីក្រ',
        'គ្រួសារក្រីក្រ',
        'ក្រីក្រ',
        'povertyStatus',
        'Poverty',
      ])
    );

    const orphanStatus = parseOrphanValue(getField(['កូនកំព្រា', 'orphanStatus']));
    const migrantStatus = parseMigrantValue(
      getField(['គ្រួសារចំណាកស្រុក', 'ចំណាកស្រុក', 'migrantStatus'])
    );
    const { scholarships, scholarshipOther } = parseScholarshipValue(
      getField(['អាហារូបករណ៍', 'scholarships'])
    );

    const guardianName =
      fatherName ||
      motherName ||
      String(getField(['ឈ្មោះអាណាព្យាបាល', 'អាណាព្យាបាល', 'guardianName', 'Guardian'])).trim();
    const guardianPhone =
      fatherPhone ||
      motherPhone ||
      String(getField(['លេខទូរស័ព្ទ', 'ទូរស័ព្ទ', 'guardianPhone', 'Phone'])).trim();
    const address =
      formatLocationFields(currentAddress) ||
      String(getField(['អាសយដ្ឋានសង្ខេប', 'អាសយដ្ឋាន', 'address', 'Address'])).trim();

    const { studentType, enrollmentStatus } = parseStudentTypeValue(
      getField(['ជាសិស្ស', 'ស្ថានភាពសិក្សា', 'studentType', 'enrollmentStatus', 'Status'])
    );
    const dropoutReason = String(
      getField(['មូលហេតុបោះបង់', 'dropoutReason'])
    ).trim();

    parsed.push({
      studentCode,
      fullName,
      gender,
      dob,
      birthPlace,
      currentAddress,
      father: { name: fatherName, occupation: fatherOccupation, phone: fatherPhone },
      mother: { name: motherName, occupation: motherOccupation, phone: motherPhone },
      studentType,
      enrollmentStatus,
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
      healthNote: builtHealth.summary || rawHealthNote,
      guardianName,
      guardianPhone,
      address,
      enrolledDate: new Date().toISOString().split('T')[0],
    });
  });

  return parsed;
}

export function downloadScoreTemplate(
  students: Student[],
  scoreBook: ScoreBook,
  period: ScorePeriod
): void {
  const periodLabel = SCORE_PERIODS.find((p) => p.key === period)?.label || period;
  const rows = students.map((s, idx) => {
    const existing = scoreBook[s.id]?.[period] || {};
    const row: Record<string, string | number> = {
      'ល.រ': idx + 1,
      'អត្តលេខ': s.studentCode,
      'គោត្តនាម និងនាម': s.fullName,
      'ភេទ': formatGender(s.gender),
    };
    for (const subj of SUBJECTS) {
      row[subj.label] = existing[subj.key] ?? '';
    }
    return row;
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 24 },
    { wch: 8 },
    ...SUBJECTS.map(() => ({ wch: 16 })),
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sanitizeFileName(periodLabel).slice(0, 30));
  XLSX.writeFile(wb, sanitizeFileName(`គំរូបញ្ចូលពិន្ទុ_${periodLabel}.xlsx`));
}

export async function parseScoresExcel(
  file: File,
  students: Student[]
): Promise<{ studentId: string; scores: SubjectScores }[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });

  const results: { studentId: string; scores: SubjectScores }[] = [];

  for (const row of rawRows) {
    const code = String(row['អត្តលេខ'] || row['studentCode'] || row['Code'] || '').trim();
    const name = String(
      row['គោត្តនាម និងនាម'] || row['ឈ្មោះសិស្ស'] || row['fullName'] || row['Name'] || ''
    ).trim();

    const matchedStudent = students.find(
      (s) => (code && s.studentCode === code) || (name && s.fullName === name)
    );
    if (!matchedStudent) continue;

    const scores: SubjectScores = {};
    for (const subj of SUBJECTS) {
      const valRaw = row[subj.label] ?? row[subj.shortLabel] ?? row[subj.key];
      if (valRaw !== undefined && valRaw !== '') {
        const num = Number(valRaw);
        if (!Number.isNaN(num) && num >= 0 && num <= 10) {
          scores[subj.key] = Math.round(num * 100) / 100;
        }
      }
    }

    if (Object.keys(scores).length > 0) {
      results.push({ studentId: matchedStudent.id, scores });
    }
  }

  return results;
}

export function exportAveragesToExcel(
  students: Student[],
  scoreBook: ScoreBook,
  period: ResultPeriod,
  config: ClassConfig
): void {
  const periodLabel = getPeriodLabel(period);
  const results = computePeriodResults(students, scoreBook, period);

  const rows = results.map((r, idx) => {
    const row: Record<string, string | number> = {
      'ល.រ': idx + 1,
      'អត្តលេខ': r.student.studentCode,
      'គោត្តនាម និងនាម': r.student.fullName,
      'ភេទ': formatGender(r.student.gender),
    };
    for (const subj of SUBJECTS) {
      row[subj.label] = r.subjectScores[subj.key] ?? '-';
    }
    if (period === 'annual') {
      row['មធ្យមភាគឆមាសទី ១'] = r.sem1Average ?? 0;
      row['មធ្យមភាគឆមាសទី ២'] = r.sem2Average ?? 0;
    }
    row['ពិន្ទុសរុប'] = r.totalScore;
    row['មធ្យមភាគ'] = r.average;
    row['ចំណាត់ថ្នាក់'] = r.rank > 0 ? r.rank : '-';
    row['និទ្ទេស (A-F)'] = r.letterGrade;
    row['ចំណាត់ថ្នាក់គុណភាព'] = r.mention;
    row['លទ្ធផល'] = r.subjectCount === 0 ? '-' : r.passed ? 'ជាប់' : 'ធ្លាក់';
    return row;
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 24 },
    { wch: 8 },
    ...SUBJECTS.map(() => ({ wch: 14 })),
    ...(period === 'annual' ? [{ wch: 16 }, { wch: 16 }] : []),
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 10 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'តារាងមធ្យមភាគ');
  XLSX.writeFile(
    wb,
    sanitizeFileName(`តារាងមធ្យមភាគ_${periodLabel}_${config.gradeLevel}.xlsx`)
  );
}

export function exportHonorRollToExcel(
  students: Student[],
  scoreBook: ScoreBook,
  period: ResultPeriod,
  topCount: number,
  config: ClassConfig
): void {
  const periodLabel = getPeriodLabel(period);
  const results = computePeriodResults(students, scoreBook, period)
    .filter((r) => r.rank > 0)
    .slice(0, topCount);

  const rows = results.map((r) => ({
    'ចំណាត់ថ្នាក់': `ទី ${r.rank}`,
    'អត្តលេខ': r.student.studentCode,
    'គោត្តនាម និងនាម': r.student.fullName,
    'ភេទ': formatGender(r.student.gender),
    'ពិន្ទុសរុប': r.totalScore,
    'មធ្យមភាគ': r.average,
    'និទ្ទេស (A-F)': r.letterGrade,
    'ចំណាត់ថ្នាក់គុណភាព': r.mention,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 26 },
    { wch: 8 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 18 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'តារាងកិត្តិយស');
  XLSX.writeFile(
    wb,
    sanitizeFileName(`តារាងកិត្តិយស_${periodLabel}_${config.gradeLevel}.xlsx`)
  );
}

export function exportAttendanceToExcel(
  students: Student[],
  attendanceBook: AttendanceBook,
  monthKey: string | undefined,
  monthLabel: string,
  config: ClassConfig
): void {
  const summary = computeAttendanceSummary(students, attendanceBook, monthKey);
  const rows = summary.map((row, idx) => ({
    'ល.រ': idx + 1,
    'អត្តលេខ': row.student.studentCode,
    'គោត្តនាម និងនាម': row.student.fullName,
    'ភេទ': formatGender(row.student.gender),
    'មានវត្តមាន (ដង)': row.present,
    'មានច្បាប់ (ដង)': row.excused,
    'អត់ច្បាប់ (ដង)': row.unexcused,
    'មកយឺត (ដង)': row.late,
    'សរុបថ្ងៃសិក្សា': row.totalRecorded,
    'អត្រាវត្តមាន (%)': `${row.rate}%`,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 24 },
    { wch: 8 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'សរុបវត្តមាន');
  XLSX.writeFile(
    wb,
    sanitizeFileName(`តារាងវត្តមាន_${monthLabel}_${config.gradeLevel}.xlsx`)
  );
}

export function exportFullReportToExcel(
  students: Student[],
  scores: ScoreBook,
  config: ClassConfig,
  examPeriod: ResultPeriod = 'annual'
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const total = students.length;
  const female = students.filter((s) => s.gender === 'female').length;
  const poorAll = students.filter((s) => s.povertyStatus !== 'none');
  const poorFemale = poorAll.filter((s) => s.gender === 'female').length;
  const healthAll = students.filter((s) => s.healthStatus === 'has_issue');
  const healthFemale = healthAll.filter((s) => s.gender === 'female').length;
  const examReport = computeExamResultReport(students, scores, examPeriod);

  const summaryRows = [
    { 'បរិយាយ': 'សាលារៀន', 'តម្លៃ / ចំនួនសរុប': config.schoolName, 'ស្រី': '' },
    { 'បរិយាយ': 'ភូមិ', 'តម្លៃ / ចំនួនសរុប': config.village || '-', 'ស្រី': '' },
    { 'បរិយាយ': 'ឃុំ / សង្កាត់', 'តម្លៃ / ចំនួនសរុប': config.commune || '-', 'ស្រី': '' },
    { 'បរិយាយ': 'ស្រុក / ក្រុង / ខណ្ឌ', 'តម្លៃ / ចំនួនសរុប': config.district || '-', 'ស្រី': '' },
    { 'បរិយាយ': 'រាជធានី / ខេត្ត', 'តម្លៃ / ចំនួនសរុប': config.province || '-', 'ស្រី': '' },
    { 'បរិយាយ': 'ថ្នាក់រៀន', 'តម្លៃ / ចំនួនសរុប': config.gradeLevel, 'ស្រី': '' },
    { 'បរិយាយ': 'ឆ្នាំសិក្សា', 'តម្លៃ / ចំនួនសរុប': config.academicYear, 'ស្រី': '' },
    { 'បរិយាយ': 'គ្រូបន្ទុកថ្នាក់', 'តម្លៃ / ចំនួនសរុប': config.teacherName, 'ស្រី': '' },
    { 'បរិយាយ': 'ចំនួនសិស្សក្នុងបញ្ជីសរុប', 'តម្លៃ / ចំនួនសរុប': total, 'ស្រី': female },
    { 'បរិយាយ': 'ចំនួនសិស្សនៅគង់វង្ស (កំពុងសិក្សា)', 'តម្លៃ / ចំនួនសរុប': examReport.activeCount, 'ស្រី': examReport.activeFemale },
    { 'បរិយាយ': 'ចំនួនសិស្សបោះបង់ការសិក្សា', 'តម្លៃ / ចំនួនសរុប': examReport.dropoutCount, 'ស្រី': examReport.dropoutFemale },
    { 'បរិយាយ': 'ចំនួនសិស្សក្រីក្រ និងងាយរងគ្រោះ', 'តម្លៃ / ចំនួនសរុប': poorAll.length, 'ស្រី': poorFemale },
    { 'បរិយាយ': 'ចំនួនសិស្សមានបញ្ហាសុខភាព', 'តម្លៃ / ចំនួនសរុប': healthAll.length, 'ស្រី': healthFemale },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 28 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'របាយការណ៍សង្ខេប');

  // Sheet 2: Exam Results Report (Dropout + Letter Grades A-F + Quality Mentions)
  const examRows: Record<string, string | number>[] = [
    {
      'ប្រភេទរបាយការណ៍': `លទ្ធផលប្រឡង៖ ${examReport.periodLabel}`,
      'កម្រិតពិន្ទុ / បរិយាយ': '',
      'សរុប': '',
      'ប្រុស': '',
      'ស្រី': '',
      'ភាគរយ (%)': '',
    },
    {
      'ប្រភេទរបាយការណ៍': 'សិស្សក្នុងបញ្ជីសរុប',
      'កម្រិតពិន្ទុ / បរិយាយ': 'ទាំងអស់',
      'សរុប': examReport.totalEnrolled,
      'ប្រុស': examReport.totalEnrolled - examReport.totalEnrolledFemale,
      'ស្រី': examReport.totalEnrolledFemale,
      'ភាគរយ (%)': '100%',
    },
    {
      'ប្រភេទរបាយការណ៍': 'សិស្សបោះបង់ការសិក្សា',
      'កម្រិតពិន្ទុ / បរិយាយ': 'បោះបង់',
      'សរុប': examReport.dropoutCount,
      'ប្រុស': examReport.dropoutCount - examReport.dropoutFemale,
      'ស្រី': examReport.dropoutFemale,
      'ភាគរយ (%)':
        examReport.totalEnrolled > 0
          ? `${Math.round((examReport.dropoutCount / examReport.totalEnrolled) * 100)}%`
          : '0%',
    },
    {
      'ប្រភេទរបាយការណ៍': 'សិស្សបានចូលរួមប្រឡង / មានពិន្ទុ',
      'កម្រិតពិន្ទុ / បរិយាយ': 'កំពុងសិក្សា',
      'សរុប': examReport.examinedCount,
      'ប្រុស': examReport.examinedCount - examReport.examinedFemale,
      'ស្រី': examReport.examinedFemale,
      'ភាគរយ (%)': '100%',
    },
    {
      'ប្រភេទរបាយការណ៍': 'សិស្សប្រឡងជាប់មធ្យមភាគ',
      'កម្រិតពិន្ទុ / បរិយាយ': '>= ៥.០០',
      'សរុប': examReport.passedCount,
      'ប្រុស': examReport.passedCount - examReport.passedFemale,
      'ស្រី': examReport.passedFemale,
      'ភាគរយ (%)': `${examReport.passRate}%`,
    },
    {
      'ប្រភេទរបាយការណ៍': 'សិស្សប្រឡងធ្លាក់មធ្យមភាគ',
      'កម្រិតពិន្ទុ / បរិយាយ': '< ៥.០០',
      'សរុប': examReport.failedCount,
      'ប្រុស': examReport.failedCount - examReport.failedFemale,
      'ស្រី': examReport.failedFemale,
      'ភាគរយ (%)': `${examReport.examinedCount > 0 ? 100 - examReport.passRate : 0}%`,
    },
    {
      'ប្រភេទរបាយការណ៍': '--- ចំនួនសិស្សតាមនិទ្ទេស A-F ---',
      'កម្រិតពិន្ទុ / បរិយាយ': '',
      'សរុប': '',
      'ប្រុស': '',
      'ស្រី': '',
      'ភាគរយ (%)': '',
    },
    ...examReport.letterGrades.map((g) => ({
      'ប្រភេទរបាយការណ៍': `និទ្ទេស ${g.grade} (${g.label})`,
      'កម្រិតពិន្ទុ / បរិយាយ': g.rangeLabel,
      'សរុប': g.total,
      'ប្រុស': g.male,
      'ស្រី': g.female,
      'ភាគរយ (%)': `${g.percent}%`,
    })),
    {
      'ប្រភេទរបាយការណ៍': '--- ចំនួនសិស្សតាមកម្រិតគុណភាព ---',
      'កម្រិតពិន្ទុ / បរិយាយ': '',
      'សរុប': '',
      'ប្រុស': '',
      'ស្រី': '',
      'ភាគរយ (%)': '',
    },
    ...examReport.qualityMentions.map((m) => ({
      'ប្រភេទរបាយការណ៍': m.mention,
      'កម្រិតពិន្ទុ / បរិយាយ': m.rangeLabel,
      'សរុប': m.total,
      'ប្រុស': m.male,
      'ស្រី': m.female,
      'ភាគរយ (%)': `${m.percent}%`,
    })),
  ];

  const wsExam = XLSX.utils.json_to_sheet(examRows);
  wsExam['!cols'] = [
    { wch: 32 },
    { wch: 20 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsExam, 'លទ្ធផលប្រឡង_និទ្ទេស');

  // Sheet 3: Dropout students list
  const dropoutRows = examReport.dropoutStudents.map((s, idx) => ({
    'ល.រ': idx + 1,
    'អត្តលេខ': s.studentCode,
    'គោត្តនាម និងនាម': s.fullName,
    'ភេទ': formatGender(s.gender),
    'អាយុ': calculateAge(s.dob, config.referenceYearForAge),
    'ថ្ងៃបោះបង់': s.dropoutDate || '-',
    'មូលហេតុបោះបង់': s.dropoutReason || '-',
    'អាណាព្យាបាល': s.guardianName,
    'ទូរស័ព្ទ': s.guardianPhone,
  }));
  const wsDropout = XLSX.utils.json_to_sheet(dropoutRows);
  wsDropout['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 24 },
    { wch: 8 },
    { wch: 8 },
    { wch: 14 },
    { wch: 30 },
    { wch: 20 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDropout, 'បញ្ជីសិស្សបោះបង់');

  // Sheet 4: Age breakdown
  const ageRows = computeAgeReport(students, config.referenceYearForAge).map((r) => ({
    'អាយុ (ឆ្នាំ)': r.age,
    'សិស្សសរុប': r.total,
    'ប្រុស': r.male,
    'ស្រី': r.female,
  }));
  const wsAge = XLSX.utils.json_to_sheet(ageRows);
  wsAge['!cols'] = [{ wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, wsAge, 'ចំនួនសិស្សតាមអាយុ');

  // Sheet 5: Poverty breakdown + list
  const povertyStats = computePovertyReport(students).map((p) => ({
    'ប្រភេទស្ថានភាព': p.label,
    'សរុប': p.total,
    'ប្រុស': p.male,
    'ស្រី': p.female,
  }));
  const wsPoverty = XLSX.utils.json_to_sheet(povertyStats);
  wsPoverty['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 10 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, wsPoverty, 'សិស្សក្រីក្រ_សង្ខេប');

  const poorListRows = poorAll.map((s, idx) => ({
    'ល.រ': idx + 1,
    'អត្តលេខ': s.studentCode,
    'គោត្តនាម និងនាម': s.fullName,
    'ភេទ': formatGender(s.gender),
    'អាយុ': calculateAge(s.dob, config.referenceYearForAge),
    'កម្រិតក្រីក្រ': formatPovertyStatus(s.povertyStatus),
    'អាណាព្យាបាល': s.guardianName,
    'ទូរស័ព្ទ': s.guardianPhone,
  }));
  const wsPoorList = XLSX.utils.json_to_sheet(poorListRows);
  wsPoorList['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 24 },
    { wch: 8 },
    { wch: 8 },
    { wch: 18 },
    { wch: 20 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsPoorList, 'បញ្ជីឈ្មោះសិស្សក្រីក្រ');

  // Sheet 6: Health Issues list
  const healthListRows = healthAll.map((s, idx) => ({
    'ល.រ': idx + 1,
    'អត្តលេខ': s.studentCode,
    'គោត្តនាម និងនាម': s.fullName,
    'ភេទ': formatGender(s.gender),
    'អាយុ': calculateAge(s.dob, config.referenceYearForAge),
    'បញ្ហាសុខភាព / កំណត់ចំណាំ': s.healthNote || 'មានបញ្ហាសុខភាព',
    'អាណាព្យាបាល': s.guardianName,
    'ទូរស័ព្ទ': s.guardianPhone,
  }));
  const wsHealth = XLSX.utils.json_to_sheet(healthListRows);
  wsHealth['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 24 },
    { wch: 8 },
    { wch: 8 },
    { wch: 32 },
    { wch: 20 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsHealth, 'សិស្សមានបញ្ហាសុខភាព');

  XLSX.writeFile(wb, sanitizeFileName(`របាយការណ៍ស្ថិតិសិស្ស_${config.gradeLevel}.xlsx`));
}
