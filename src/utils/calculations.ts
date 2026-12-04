import {
  AttendanceBook,
  AttendanceStatus,
  ClassConfig,
  DisabilityType,
  EnrollmentStatus,
  Gender,
  HearingDifficulty,
  LetterGrade,
  LocationFields,
  MentalIssueType,
  MigrantStatus,
  MonthKey,
  OrphanStatus,
  PovertyStatus,
  ResultPeriod,
  ScholarshipType,
  ScoreBook,
  ScorePeriod,
  Student,
  StudentHealthDetails,
  StudentPeriodResult,
  StudentType,
  SubjectKey,
  VisionDifficulty,
} from '../types/classroom';

export interface SubjectDefinition {
  key: SubjectKey;
  label: string;
  shortLabel: string;
  maxScore: number;
}

export const SUBJECTS: SubjectDefinition[] = [
  { key: 'khmer', label: 'ភាសាខ្មែរ', shortLabel: 'ខ្មែរ', maxScore: 10 },
  { key: 'math', label: 'គណិតវិទ្យា', shortLabel: 'គណិត', maxScore: 10 },
  { key: 'science', label: 'វិទ្យាសាស្ត្រ', shortLabel: 'វិទ្យា', maxScore: 10 },
  { key: 'social', label: 'សិក្សាសង្គម', shortLabel: 'សង្គម', maxScore: 10 },
  { key: 'morality', label: 'សីលធម៌-ពលរដ្ឋ', shortLabel: 'សីលធម៌', maxScore: 10 },
  { key: 'pe_arts', label: 'អប់រំកាយ-សិល្បៈ', shortLabel: 'កាយ/សិល្បៈ', maxScore: 10 },
];

export interface PeriodOption {
  key: ScorePeriod;
  label: string;
  semester: 1 | 2;
  isExam?: boolean;
}

export const SCORE_PERIODS: PeriodOption[] = [
  { key: 'nov', label: 'ខែវិច្ឆិកា', semester: 1 },
  { key: 'dec', label: 'ខែធ្នូ', semester: 1 },
  { key: 'jan', label: 'ខែមករា', semester: 1 },
  { key: 'feb', label: 'ខែកុម្ភៈ', semester: 1 },
  { key: 'sem1_exam', label: 'ប្រឡងឆមាសទី ១', semester: 1, isExam: true },
  { key: 'mar', label: 'ខែមីនា', semester: 2 },
  { key: 'apr', label: 'ខែមេសា', semester: 2 },
  { key: 'may', label: 'ខែឧសភា', semester: 2 },
  { key: 'jun', label: 'ខែមិថុនា', semester: 2 },
  { key: 'jul', label: 'ខែកក្កដា', semester: 2 },
  { key: 'sem2_exam', label: 'ប្រឡងឆមាសទី ២', semester: 2, isExam: true },
];

export const SEM1_MONTHS: MonthKey[] = ['nov', 'dec', 'jan', 'feb'];
export const SEM2_MONTHS: MonthKey[] = ['mar', 'apr', 'may', 'jun', 'jul'];

export const RESULT_PERIODS: { key: ResultPeriod; label: string; group: 'month' | 'semester' | 'annual' }[] = [
  { key: 'nov', label: 'ខែវិច្ឆិកា', group: 'month' },
  { key: 'dec', label: 'ខែធ្នូ', group: 'month' },
  { key: 'jan', label: 'ខែមករា', group: 'month' },
  { key: 'feb', label: 'ខែកុម្ភៈ', group: 'month' },
  { key: 'semester1', label: 'ប្រចាំឆមាសទី ១', group: 'semester' },
  { key: 'mar', label: 'ខែមីនា', group: 'month' },
  { key: 'apr', label: 'ខែមេសា', group: 'month' },
  { key: 'may', label: 'ខែឧសភា', group: 'month' },
  { key: 'jun', label: 'ខែមិថុនា', group: 'month' },
  { key: 'jul', label: 'ខែកក្កដា', group: 'month' },
  { key: 'semester2', label: 'ប្រចាំឆមាសទី ២', group: 'semester' },
  { key: 'annual', label: 'ប្រចាំឆ្នាំ (ដំណាច់ឆ្នាំ)', group: 'annual' },
];

export const MONTHS_FOR_ATTENDANCE: { key: string; label: string; monthNumber: number }[] = [
  { key: '2025-11', label: 'វិច្ឆិកា ២០២៥', monthNumber: 11 },
  { key: '2025-12', label: 'ធ្នូ ២០២៥', monthNumber: 12 },
  { key: '2026-01', label: 'មករា ២០២៦', monthNumber: 1 },
  { key: '2026-02', label: 'កុម្ភៈ ២០២៦', monthNumber: 2 },
  { key: '2026-03', label: 'មីនា ២០២៦', monthNumber: 3 },
  { key: '2026-04', label: 'មេសា ២០២៦', monthNumber: 4 },
  { key: '2026-05', label: 'ឧសភា ២០២៦', monthNumber: 5 },
  { key: '2026-06', label: 'មិថុនា ២០២៦', monthNumber: 6 },
  { key: '2026-07', label: 'កក្កដា ២០២៦', monthNumber: 7 },
];

export function formatGender(gender: Gender): string {
  return gender === 'female' ? 'ស្រី' : 'ប្រុស';
}

export function formatPovertyStatus(status: PovertyStatus): string {
  switch (status) {
    case 'poor1':
      return 'ក្រីក្រកម្រិត១';
    case 'poor2':
      return 'ក្រីក្រកម្រិត២';
    case 'vulnerable':
      return 'គ្រួសារងាយរងហានិភ័យ';
    case 'actual_poor':
      return 'ក្រីក្រជាក់ស្ដែង';
    default:
      return 'ធម្មតា';
  }
}

export const STUDENT_TYPE_OPTIONS: { value: StudentType; label: string }[] = [
  { value: 'new', label: 'ចូលថ្មី' },
  { value: 'promoted', label: 'ឡើងថ្នាក់' },
  { value: 'transfer_in', label: 'ផ្ទេរចូល' },
  { value: 'transfer_out', label: 'ផ្ទេរចេញ' },
  { value: 're_enrolled', label: 'ចូលរៀនឡើងវិញ' },
  { value: 'repeating', label: 'ត្រួតថ្នាក់' },
  { value: 'dropout', label: 'បោះបង់' },
];

export function formatStudentType(
  studentType?: StudentType,
  enrollmentStatus?: EnrollmentStatus
): string {
  if (studentType) {
    return STUDENT_TYPE_OPTIONS.find((o) => o.value === studentType)?.label || studentType;
  }
  return enrollmentStatus === 'dropout' ? 'បោះបង់' : 'កំពុងសិក្សា';
}

export const DISABILITY_OPTIONS: { value: DisabilityType; label: string }[] = [
  { value: 'vision', label: 'ភ្នែក' },
  { value: 'arm', label: 'ដៃ' },
  { value: 'leg', label: 'ជើង' },
  { value: 'deaf_mute', label: 'គរថ្លង់' },
  { value: 'internal', label: 'សរីរាង្គខាងក្នុង' },
];

export const VISION_DIFFICULTY_OPTIONS: { value: VisionDifficulty; label: string }[] = [
  { value: 'left_eye', label: 'ភ្នែកឆ្វេង' },
  { value: 'right_eye', label: 'ភ្នែកស្ដាំ' },
];

export const HEARING_DIFFICULTY_OPTIONS: { value: HearingDifficulty; label: string }[] = [
  { value: 'left_ear', label: 'ត្រចៀកឆ្វេង' },
  { value: 'right_ear', label: 'ត្រចៀកស្ដាំ' },
];

export const MENTAL_ISSUE_OPTIONS: { value: MentalIssueType; label: string }[] = [
  { value: 'mental', label: 'បញ្ហាស្មារតី' },
  { value: 'intellectual', label: 'សតិបញ្ញា' },
  { value: 'emotional', label: 'បញ្ហាផ្លូវចិត្ត' },
];

export const ORPHAN_OPTIONS: { value: OrphanStatus; label: string }[] = [
  { value: 'none', label: 'មិនមាន' },
  { value: 'father', label: 'កំព្រាឪពុក' },
  { value: 'mother', label: 'កំព្រាម្ដាយ' },
  { value: 'both', label: 'កំព្រាឪពុកម្ដាយ' },
];

export const MIGRANT_OPTIONS: { value: MigrantStatus; label: string }[] = [
  { value: 'none', label: 'មិនមាន' },
  { value: 'father', label: 'ឪពុកចំណាកស្រុក' },
  { value: 'mother', label: 'ម្ដាយចំណាកស្រុក' },
  { value: 'both', label: 'ឪពុកម្ដាយចំណាកស្រុក' },
];

export function formatOrphanStatus(status?: OrphanStatus): string {
  return ORPHAN_OPTIONS.find((o) => o.value === status)?.label || 'មិនមាន';
}

export function formatMigrantStatus(status?: MigrantStatus): string {
  return MIGRANT_OPTIONS.find((o) => o.value === status)?.label || 'មិនមាន';
}

export function formatScholarships(
  scholarships?: ScholarshipType[],
  scholarshipOther?: string
): string {
  if (!scholarships || scholarships.length === 0) return 'មិនមាន';
  return scholarships
    .map((s) => {
      if (s === 'pb') return 'PB';
      if (s === 'mjj') return 'មជជ';
      return scholarshipOther && scholarshipOther.trim()
        ? `ផ្សេងៗ (${scholarshipOther.trim()})`
        : 'ផ្សេងៗ';
    })
    .join(', ');
}

export function calculateBMI(heightCm?: number, weightKg?: number): number | undefined {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return undefined;
  const hMeters = heightCm / 100;
  return round2(weightKg / (hMeters * hMeters));
}

export function getBMICategoryLabel(bmi?: number): string {
  if (bmi === undefined || bmi <= 0) return '';
  if (bmi < 14) return 'ស្គមខ្លាំង';
  if (bmi < 18.5) return 'ស្គម';
  if (bmi < 25) return 'ធម្មតា';
  if (bmi < 30) return 'លើសទម្ងន់';
  return 'ធាត់ជ្រុល';
}

export function formatLocationFields(loc?: LocationFields): string {
  if (!loc) return '';
  const parts: string[] = [];
  if (loc.village?.trim()) {
    const v = loc.village.trim();
    parts.push(v.startsWith('ភូមិ') ? v : `ភូមិ${v}`);
  }
  if (loc.commune?.trim()) {
    const c = loc.commune.trim();
    parts.push(c.startsWith('ឃុំ') || c.startsWith('សង្កាត់') ? c : `ឃុំ/សង្កាត់${c}`);
  }
  if (loc.district?.trim()) {
    const d = loc.district.trim();
    parts.push(
      d.startsWith('ស្រុក') || d.startsWith('ក្រុង') || d.startsWith('ខណ្ឌ')
        ? d
        : `ស្រុក${d}`
    );
  }
  if (loc.province?.trim()) {
    const p = loc.province.trim();
    parts.push(p.startsWith('ខេត្ត') || p.startsWith('រាជធានី') ? p : `ខេត្ត${p}`);
  }
  return parts.join(' ');
}

export function buildHealthSummary(
  details?: StudentHealthDetails,
  manualNote?: string
): { hasIssue: boolean; summary: string } {
  const parts: string[] = [];

  if (details?.hasChronicIllness) {
    parts.push(
      details.chronicIllness?.trim()
        ? `ជំងឺប្រចាំកាយ៖ ${details.chronicIllness.trim()}`
        : 'មានជំងឺប្រចាំកាយ'
    );
  }

  if (details?.disabilities && details.disabilities.length > 0) {
    const labels = details.disabilities.map(
      (d) => DISABILITY_OPTIONS.find((o) => o.value === d)?.label || d
    );
    parts.push(`ពិការ៖ ${labels.join(', ')}`);
  }

  const diffParts: string[] = [];
  if (details?.difficultyVision && details.difficultyVision.length > 0) {
    const vLabels = details.difficultyVision.map(
      (v) => VISION_DIFFICULTY_OPTIONS.find((o) => o.value === v)?.label || v
    );
    diffParts.push(`មើល (${vLabels.join(', ')})`);
  }
  if (details?.difficultyHearing && details.difficultyHearing.length > 0) {
    const hLabels = details.difficultyHearing.map(
      (h) => HEARING_DIFFICULTY_OPTIONS.find((o) => o.value === h)?.label || h
    );
    diffParts.push(`ស្ដាប់ (${hLabels.join(', ')})`);
  }
  if (details?.difficultySpeaking) diffParts.push('និយាយ');
  if (details?.difficultyMobility) diffParts.push('ធ្វើចលនា');
  if (diffParts.length > 0) {
    parts.push(`ពិបាក៖ ${diffParts.join(', ')}`);
  }

  if (details?.mentalIssues && details.mentalIssues.length > 0) {
    const mLabels = details.mentalIssues.map(
      (m) => MENTAL_ISSUE_OPTIONS.find((o) => o.value === m)?.label || m
    );
    parts.push(`បញ្ញាស្មារតី៖ ${mLabels.join(', ')}`);
  }

  if (manualNote && manualNote.trim()) {
    const clean = manualNote.trim();
    if (!parts.some((p) => p === clean)) {
      parts.push(clean);
    }
  }

  return {
    hasIssue: parts.length > 0,
    summary: parts.join(' · '),
  };
}

export function formatAttendanceStatus(status: AttendanceStatus): string {
  switch (status) {
    case 'present':
      return 'មានវត្តមាន';
    case 'excused':
      return 'ច្បាប់';
    case 'unexcused':
      return 'អត់ច្បាប់';
    case 'late':
      return 'មកយឺត';
  }
}

export function calculateAge(dob: string, referenceYear = 2026): number {
  if (!dob) return 0;
  const birthYear = parseInt(dob.split('-')[0], 10);
  if (Number.isNaN(birthYear)) return 0;
  const age = referenceYear - birthYear;
  return age > 0 ? age : 0;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function isStudentActive(student: Student): boolean {
  return (
    student.enrollmentStatus !== 'dropout' &&
    student.studentType !== 'dropout' &&
    student.studentType !== 'transfer_out'
  );
}

export function formatFullLocation(config: ClassConfig): string {
  return [config.village, config.commune, config.district, config.province]
    .filter((part) => part && part.trim().length > 0)
    .join(' · ');
}

export function getLetterGrade(avg: number, hasData: boolean): LetterGrade {
  if (!hasData) return '-';
  if (avg >= 9.0) return 'A';
  if (avg >= 8.0) return 'B';
  if (avg >= 7.0) return 'C';
  if (avg >= 6.0) return 'D';
  if (avg >= 5.0) return 'E';
  return 'F';
}

export function getMention(avg: number, hasData: boolean): StudentPeriodResult['mention'] {
  if (!hasData) return 'គ្មានពិន្ទុ';
  if (avg >= 9) return 'ល្អ';
  if (avg >= 7.5) return 'ល្អបង្គួរ';
  if (avg >= 5) return 'មធ្យម';
  return 'ខ្សោយ';
}

function getPeriodSubjectAverage(
  scoreBook: ScoreBook,
  studentId: string,
  period: ScorePeriod
): { scores: Record<SubjectKey, number | null>; avg: number; total: number; count: number } {
  const entry = scoreBook[studentId]?.[period] || {};
  const scores = {} as Record<SubjectKey, number | null>;
  let total = 0;
  let count = 0;
  for (const subj of SUBJECTS) {
    const val = entry[subj.key];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      scores[subj.key] = val;
      total += val;
      count += 1;
    } else {
      scores[subj.key] = null;
    }
  }
  const avg = count > 0 ? round2(total / SUBJECTS.length) : 0;
  return { scores, avg, total: round2(total), count };
}

function getMonthlyGroupAverage(
  scoreBook: ScoreBook,
  studentId: string,
  months: MonthKey[]
): { avg: number; hasData: boolean; subjectAverages: Record<SubjectKey, number | null> } {
  const activeMonths = months.filter((m) => {
    const entry = scoreBook[studentId]?.[m];
    return entry && Object.values(entry).some((v) => typeof v === 'number' && !Number.isNaN(v));
  });

  const subjectAverages = {} as Record<SubjectKey, number | null>;
  if (activeMonths.length === 0) {
    for (const s of SUBJECTS) subjectAverages[s.key] = null;
    return { avg: 0, hasData: false, subjectAverages };
  }

  let monthAvgSum = 0;
  for (const m of activeMonths) {
    monthAvgSum += getPeriodSubjectAverage(scoreBook, studentId, m).avg;
  }

  for (const subj of SUBJECTS) {
    let sum = 0;
    let cnt = 0;
    for (const m of activeMonths) {
      const val = scoreBook[studentId]?.[m]?.[subj.key];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        sum += val;
        cnt += 1;
      }
    }
    subjectAverages[subj.key] = cnt > 0 ? round2(sum / cnt) : null;
  }

  return {
    avg: round2(monthAvgSum / activeMonths.length),
    hasData: true,
    subjectAverages,
  };
}

export function computeSemesterAverage(
  scoreBook: ScoreBook,
  studentId: string,
  semester: 1 | 2
): {
  avg: number;
  hasData: boolean;
  subjectScores: Record<SubjectKey, number | null>;
  monthlyAvg: number;
  examAvg: number;
} {
  const months = semester === 1 ? SEM1_MONTHS : SEM2_MONTHS;
  const examPeriod: ScorePeriod = semester === 1 ? 'sem1_exam' : 'sem2_exam';
  const monthlyRes = getMonthlyGroupAverage(scoreBook, studentId, months);
  const examRes = getPeriodSubjectAverage(scoreBook, studentId, examPeriod);

  const hasExam = examRes.count > 0;
  const hasMonthly = monthlyRes.hasData;

  const subjectScores = {} as Record<SubjectKey, number | null>;
  for (const s of SUBJECTS) {
    const mVal = monthlyRes.subjectAverages[s.key];
    const eVal = examRes.scores[s.key];
    if (mVal !== null && eVal !== null) {
      subjectScores[s.key] = round2((mVal + eVal) / 2);
    } else if (eVal !== null) {
      subjectScores[s.key] = eVal;
    } else if (mVal !== null) {
      subjectScores[s.key] = mVal;
    } else {
      subjectScores[s.key] = null;
    }
  }

  if (hasMonthly && hasExam) {
    return {
      avg: round2((monthlyRes.avg + examRes.avg) / 2),
      hasData: true,
      subjectScores,
      monthlyAvg: monthlyRes.avg,
      examAvg: examRes.avg,
    };
  }
  if (hasExam) {
    return {
      avg: examRes.avg,
      hasData: true,
      subjectScores,
      monthlyAvg: 0,
      examAvg: examRes.avg,
    };
  }
  if (hasMonthly) {
    return {
      avg: monthlyRes.avg,
      hasData: true,
      subjectScores,
      monthlyAvg: monthlyRes.avg,
      examAvg: 0,
    };
  }

  return {
    avg: 0,
    hasData: false,
    subjectScores,
    monthlyAvg: 0,
    examAvg: 0,
  };
}

export function computePeriodResults(
  students: Student[],
  scoreBook: ScoreBook,
  period: ResultPeriod,
  includeDropouts = false
): StudentPeriodResult[] {
  const targetStudents = includeDropouts
    ? students
    : students.filter((s) => isStudentActive(s));

  const raw = targetStudents.map((student) => {
    if (period === 'semester1' || period === 'semester2') {
      const semNum = period === 'semester1' ? 1 : 2;
      const semRes = computeSemesterAverage(scoreBook, student.id, semNum);
      let total = 0;
      let count = 0;
      for (const s of SUBJECTS) {
        const v = semRes.subjectScores[s.key];
        if (v !== null) {
          total += v;
          count += 1;
        }
      }
      return {
        student,
        subjectScores: semRes.subjectScores,
        totalScore: round2(total),
        subjectCount: count,
        average: semRes.avg,
        rank: 0,
        letterGrade: getLetterGrade(semRes.avg, semRes.hasData),
        mention: getMention(semRes.avg, semRes.hasData),
        passed: semRes.hasData && semRes.avg >= 5,
      } as StudentPeriodResult;
    }

    if (period === 'annual') {
      const s1 = computeSemesterAverage(scoreBook, student.id, 1);
      const s2 = computeSemesterAverage(scoreBook, student.id, 2);
      const hasData = s1.hasData || s2.hasData;
      const annualAvg =
        s1.hasData && s2.hasData
          ? round2((s1.avg + s2.avg) / 2)
          : s1.hasData
          ? s1.avg
          : s2.hasData
          ? s2.avg
          : 0;

      const subjectScores = {} as Record<SubjectKey, number | null>;
      let total = 0;
      let count = 0;
      for (const s of SUBJECTS) {
        const v1 = s1.subjectScores[s.key];
        const v2 = s2.subjectScores[s.key];
        if (v1 !== null && v2 !== null) {
          subjectScores[s.key] = round2((v1 + v2) / 2);
        } else if (v1 !== null) {
          subjectScores[s.key] = v1;
        } else if (v2 !== null) {
          subjectScores[s.key] = v2;
        } else {
          subjectScores[s.key] = null;
        }
        if (subjectScores[s.key] !== null) {
          total += subjectScores[s.key] as number;
          count += 1;
        }
      }

      return {
        student,
        subjectScores,
        totalScore: round2(total),
        subjectCount: count,
        average: annualAvg,
        rank: 0,
        letterGrade: getLetterGrade(annualAvg, hasData),
        mention: getMention(annualAvg, hasData),
        passed: hasData && annualAvg >= 5,
        sem1Average: s1.hasData ? s1.avg : 0,
        sem2Average: s2.hasData ? s2.avg : 0,
      } as StudentPeriodResult;
    }

    // Monthly period
    const res = getPeriodSubjectAverage(scoreBook, student.id, period);
    const hasData = res.count > 0;
    return {
      student,
      subjectScores: res.scores,
      totalScore: res.total,
      subjectCount: res.count,
      average: res.avg,
      rank: 0,
      letterGrade: getLetterGrade(res.avg, hasData),
      mention: getMention(res.avg, hasData),
      passed: hasData && res.avg >= 5,
    } as StudentPeriodResult;
  });

  // Sort descending by average to assign tie-aware ranks
  const sorted = [...raw].sort((a, b) => {
    if (b.average !== a.average) return b.average - a.average;
    return b.totalScore - a.totalScore;
  });

  let currentRank = 0;
  let prevAvg = -1;
  sorted.forEach((item, idx) => {
    if (item.subjectCount === 0 && item.average === 0) {
      item.rank = 0;
      return;
    }
    if (item.average !== prevAvg) {
      currentRank = idx + 1;
      prevAvg = item.average;
    }
    item.rank = currentRank;
  });

  return sorted;
}

export interface AgeReportRow {
  age: number;
  total: number;
  male: number;
  female: number;
}

export function computeAgeReport(students: Student[], referenceYear: number): AgeReportRow[] {
  const map = new Map<number, { total: number; male: number; female: number }>();
  for (const s of students) {
    const age = calculateAge(s.dob, referenceYear);
    const prev = map.get(age) || { total: 0, male: 0, female: 0 };
    prev.total += 1;
    if (s.gender === 'female') prev.female += 1;
    else prev.male += 1;
    map.set(age, prev);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([age, counts]) => ({ age, ...counts }));
}

export interface PovertyReportSummary {
  status: PovertyStatus;
  label: string;
  total: number;
  female: number;
  male: number;
}

export function computePovertyReport(students: Student[]): PovertyReportSummary[] {
  const statuses: PovertyStatus[] = [
    'poor1',
    'poor2',
    'vulnerable',
    'actual_poor',
    'none',
  ];
  return statuses.map((status) => {
    const filtered = students.filter((s) => s.povertyStatus === status);
    return {
      status,
      label: formatPovertyStatus(status),
      total: filtered.length,
      female: filtered.filter((s) => s.gender === 'female').length,
      male: filtered.filter((s) => s.gender === 'male').length,
    };
  });
}

export interface StudentAttendanceSummary {
  student: Student;
  present: number;
  excused: number;
  unexcused: number;
  late: number;
  totalRecorded: number;
  rate: number;
}

export function computeAttendanceSummary(
  students: Student[],
  attendanceBook: AttendanceBook,
  monthPrefix?: string // e.g. '2026-01' or undefined for all dates
): StudentAttendanceSummary[] {
  const dates = Object.keys(attendanceBook).filter((d) =>
    monthPrefix ? d.startsWith(monthPrefix) : true
  );

  return students.map((student) => {
    let present = 0;
    let excused = 0;
    let unexcused = 0;
    let late = 0;

    for (const date of dates) {
      const entry = attendanceBook[date]?.[student.id];
      if (!entry) continue;
      if (entry.status === 'present') present += 1;
      else if (entry.status === 'excused') excused += 1;
      else if (entry.status === 'unexcused') unexcused += 1;
      else if (entry.status === 'late') late += 1;
    }

    const totalRecorded = present + excused + unexcused + late;
    const attended = present + late;
    const rate = totalRecorded > 0 ? Math.round((attended / totalRecorded) * 100) : 100;

    return {
      student,
      present,
      excused,
      unexcused,
      late,
      totalRecorded,
      rate,
    };
  });
}

export function getPeriodLabel(period: ResultPeriod): string {
  return RESULT_PERIODS.find((p) => p.key === period)?.label || period;
}

export interface LetterGradeStatRow {
  grade: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  label: string;
  rangeLabel: string;
  total: number;
  male: number;
  female: number;
  percent: number;
}

export interface QualityMentionStatRow {
  mention: 'ល្អ' | 'ល្អបង្គួរ' | 'មធ្យម' | 'ខ្សោយ';
  rangeLabel: string;
  total: number;
  male: number;
  female: number;
  percent: number;
}

export interface ExamResultReport {
  period: ResultPeriod;
  periodLabel: string;
  totalEnrolled: number;
  totalEnrolledFemale: number;
  dropoutStudents: Student[];
  dropoutCount: number;
  dropoutFemale: number;
  activeCount: number;
  activeFemale: number;
  examinedCount: number;
  examinedFemale: number;
  passedCount: number;
  passedFemale: number;
  failedCount: number;
  failedFemale: number;
  passRate: number;
  letterGrades: LetterGradeStatRow[];
  qualityMentions: QualityMentionStatRow[];
}

export function computeExamResultReport(
  students: Student[],
  scoreBook: ScoreBook,
  period: ResultPeriod
): ExamResultReport {
  const totalEnrolled = students.length;
  const totalEnrolledFemale = students.filter((s) => s.gender === 'female').length;

  const dropoutStudents = students.filter(
    (s) => s.enrollmentStatus === 'dropout' || s.studentType === 'dropout'
  );
  const dropoutCount = dropoutStudents.length;
  const dropoutFemale = dropoutStudents.filter((s) => s.gender === 'female').length;

  const activeStudents = students.filter((s) => isStudentActive(s));
  const activeCount = activeStudents.length;
  const activeFemale = activeStudents.filter((s) => s.gender === 'female').length;

  const results = computePeriodResults(students, scoreBook, period, false);
  const examined = results.filter((r) => r.subjectCount > 0);
  const examinedCount = examined.length;
  const examinedFemale = examined.filter((r) => r.student.gender === 'female').length;

  const passed = examined.filter((r) => r.passed);
  const passedCount = passed.length;
  const passedFemale = passed.filter((r) => r.student.gender === 'female').length;

  const failed = examined.filter((r) => !r.passed);
  const failedCount = failed.length;
  const failedFemale = failed.filter((r) => r.student.gender === 'female').length;

  const passRate =
    examinedCount > 0 ? Math.round((passedCount / examinedCount) * 100) : 0;

  const gradeDefs: {
    grade: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
    label: string;
    rangeLabel: string;
  }[] = [
    { grade: 'A', label: 'ល្អប្រសើរ', rangeLabel: '៩.០០ - ១០.០០' },
    { grade: 'B', label: 'ល្អណាស់', rangeLabel: '៨.០០ - ៨.៩៩' },
    { grade: 'C', label: 'ល្អ', rangeLabel: '៧.០០ - ៧.៩៩' },
    { grade: 'D', label: 'ល្អបង្គួរ', rangeLabel: '៦.០០ - ៦.៩៩' },
    { grade: 'E', label: 'មធ្យម', rangeLabel: '៥.០០ - ៥.៩៩' },
    { grade: 'F', label: 'ខ្សោយ (ធ្លាក់)', rangeLabel: 'ក្រោម ៥.០០' },
  ];

  const letterGrades: LetterGradeStatRow[] = gradeDefs.map((def) => {
    const matched = examined.filter((r) => r.letterGrade === def.grade);
    const total = matched.length;
    const female = matched.filter((r) => r.student.gender === 'female').length;
    return {
      grade: def.grade,
      label: def.label,
      rangeLabel: def.rangeLabel,
      total,
      female,
      male: total - female,
      percent: examinedCount > 0 ? Math.round((total / examinedCount) * 100) : 0,
    };
  });

  const mentionDefs: {
    mention: 'ល្អ' | 'ល្អបង្គួរ' | 'មធ្យម' | 'ខ្សោយ';
    rangeLabel: string;
  }[] = [
    { mention: 'ល្អ', rangeLabel: '៩.០០ - ១០.០០' },
    { mention: 'ល្អបង្គួរ', rangeLabel: '៧.៥០ - ៨.៩៩' },
    { mention: 'មធ្យម', rangeLabel: '៥.០០ - ៧.៤៩' },
    { mention: 'ខ្សោយ', rangeLabel: 'ក្រោម ៥.០០' },
  ];

  const qualityMentions: QualityMentionStatRow[] = mentionDefs.map((def) => {
    const matched = examined.filter((r) => r.mention === def.mention);
    const total = matched.length;
    const female = matched.filter((r) => r.student.gender === 'female').length;
    return {
      mention: def.mention,
      rangeLabel: def.rangeLabel,
      total,
      female,
      male: total - female,
      percent: examinedCount > 0 ? Math.round((total / examinedCount) * 100) : 0,
    };
  });

  return {
    period,
    periodLabel: getPeriodLabel(period),
    totalEnrolled,
    totalEnrolledFemale,
    dropoutStudents,
    dropoutCount,
    dropoutFemale,
    activeCount,
    activeFemale,
    examinedCount,
    examinedFemale,
    passedCount,
    passedFemale,
    failedCount,
    failedFemale,
    passRate,
    letterGrades,
    qualityMentions,
  };
}
