export type Gender = 'male' | 'female';

export type PovertyStatus =
  | 'none'
  | 'poor1'
  | 'poor2'
  | 'vulnerable'
  | 'actual_poor';

export type HealthStatus = 'normal' | 'has_issue';

export type AttendanceStatus = 'present' | 'excused' | 'unexcused' | 'late';

export type SubjectKey =
  | 'khmer'
  | 'math'
  | 'science'
  | 'social'
  | 'morality'
  | 'pe_arts';

export type MonthKey =
  | 'nov'
  | 'dec'
  | 'jan'
  | 'feb'
  | 'mar'
  | 'apr'
  | 'may'
  | 'jun'
  | 'jul';

export type ScorePeriod =
  | MonthKey
  | 'sem1_exam'
  | 'sem2_exam';

export type ResultPeriod =
  | MonthKey
  | 'semester1'
  | 'semester2'
  | 'annual';

export type TabId =
  | 'dashboard'
  | 'students'
  | 'attendance'
  | 'scores'
  | 'averages'
  | 'honor_roll'
  | 'reports';

export type EnrollmentStatus = 'active' | 'dropout';

export type StudentType =
  | 'new'
  | 'promoted'
  | 'transfer_in'
  | 'transfer_out'
  | 're_enrolled'
  | 'repeating'
  | 'dropout';

export interface LocationFields {
  village: string;
  commune: string;
  district: string;
  province: string;
}

export interface ParentInfo {
  name: string;
  occupation: string;
  phone: string;
}

export type DisabilityType =
  | 'vision'
  | 'arm'
  | 'leg'
  | 'deaf_mute'
  | 'internal';

export type VisionDifficulty = 'left_eye' | 'right_eye';
export type HearingDifficulty = 'left_ear' | 'right_ear';

export type MentalIssueType = 'mental' | 'intellectual' | 'emotional';

export interface StudentHealthDetails {
  heightCm?: number;
  weightKg?: number;
  bmi?: number;
  hasChronicIllness?: boolean;
  chronicIllness?: string;
  disabilities?: DisabilityType[];
  difficultyVision?: VisionDifficulty[];
  difficultyHearing?: HearingDifficulty[];
  difficultySpeaking?: boolean;
  difficultyMobility?: boolean;
  mentalIssues?: MentalIssueType[];
}

export type OrphanStatus = 'none' | 'father' | 'mother' | 'both';
export type MigrantStatus = 'none' | 'father' | 'mother' | 'both';
export type ScholarshipType = 'pb' | 'mjj' | 'other';

export type LetterGrade = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | '-';

export interface Student {
  id: string;
  studentCode: string;
  fullName: string;
  gender: Gender;
  dob: string; // YYYY-MM-DD
  birthPlace?: LocationFields;
  studentType?: StudentType;
  enrollmentStatus: EnrollmentStatus;
  dropoutReason?: string;
  dropoutDate?: string;
  father?: ParentInfo;
  mother?: ParentInfo;
  currentAddress?: LocationFields;
  sameAsBirthPlace?: boolean;
  healthDetails?: StudentHealthDetails;
  povertyStatus: PovertyStatus;
  orphanStatus?: OrphanStatus;
  migrantStatus?: MigrantStatus;
  scholarships?: ScholarshipType[];
  scholarshipOther?: string;
  healthStatus: HealthStatus;
  healthNote: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  enrolledDate: string;
}

export type SubjectScores = Partial<Record<SubjectKey, number>>;

// scores[studentId][period] -> SubjectScores
export type ScoreBook = Record<string, Partial<Record<ScorePeriod, SubjectScores>>>;

export interface AttendanceEntry {
  status: AttendanceStatus;
  note?: string;
}

// attendance[date YYYY-MM-DD][studentId] -> AttendanceEntry
export type AttendanceBook = Record<string, Record<string, AttendanceEntry>>;

export interface ClassConfig {
  schoolName: string;
  village: string;
  commune: string;
  district: string;
  province: string;
  gradeLevel: string; // e.g., "ថ្នាក់ទី ៤ «ក»"
  academicYear: string; // e.g., "២០២៥ - ២០២៦"
  referenceYearForAge: number; // e.g., 2026
  teacherName: string;
}

export interface StudentPeriodResult {
  student: Student;
  subjectScores: Record<SubjectKey, number | null>;
  totalScore: number;
  subjectCount: number;
  average: number;
  rank: number;
  letterGrade: LetterGrade;
  mention: 'ល្អ' | 'ល្អបង្គួរ' | 'មធ្យម' | 'ខ្សោយ' | 'គ្មានពិន្ទុ';
  passed: boolean;
  sem1Average?: number;
  sem2Average?: number;
}

export type UserRole = 'super_admin' | 'school_admin' | 'classroom_teacher';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  schoolId?: string;
  classroomId?: string;
  createdAt: string;
}

export interface SchoolRecord {
  id: string;
  schoolName: string;
  village: string;
  commune: string;
  district: string;
  province: string;
  masterSheetId?: string;
  masterSheetTitle?: string;
  createdAt: string;
}

export interface ClassroomRecord {
  id: string;
  schoolId: string;
  gradeLevel: string;
  academicYear: string;
  referenceYearForAge: number;
  teacherName: string;
  students: Student[];
  scores: ScoreBook;
  attendance: AttendanceBook;
  createdAt: string;
}
