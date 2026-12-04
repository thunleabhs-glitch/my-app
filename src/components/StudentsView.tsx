import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ClassConfig,
  DisabilityType,
  EnrollmentStatus,
  Gender,
  HearingDifficulty,
  LocationFields,
  MentalIssueType,
  MigrantStatus,
  OrphanStatus,
  ParentInfo,
  PovertyStatus,
  ScholarshipType,
  Student,
  StudentHealthDetails,
  StudentType,
  VisionDifficulty,
} from '../types/classroom';
import {
  buildHealthSummary,
  calculateAge,
  calculateBMI,
  DISABILITY_OPTIONS,
  formatGender,
  formatLocationFields,
  formatMigrantStatus,
  formatOrphanStatus,
  formatPovertyStatus,
  formatScholarships,
  formatStudentType,
  getBMICategoryLabel,
  HEARING_DIFFICULTY_OPTIONS,
  isStudentActive,
  MENTAL_ISSUE_OPTIONS,
  MIGRANT_OPTIONS,
  ORPHAN_OPTIONS,
  STUDENT_TYPE_OPTIONS,
  VISION_DIFFICULTY_OPTIONS,
} from '../utils/calculations';
import {
  downloadStudentTemplate,
  exportStudentsToExcel,
  parseStudentsExcel,
} from '../utils/excel';

interface StudentsViewProps {
  students: Student[];
  config: ClassConfig;
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onImportStudents: (newStudents: Omit<Student, 'id'>[], replaceAll: boolean) => void;
}

const EMPTY_LOCATION: LocationFields = {
  village: '',
  commune: '',
  district: '',
  province: '',
};

const EMPTY_PARENT: ParentInfo = {
  name: '',
  occupation: '',
  phone: '',
};

const EMPTY_HEALTH_DETAILS: StudentHealthDetails = {
  heightCm: undefined,
  weightKg: undefined,
  bmi: undefined,
  hasChronicIllness: false,
  chronicIllness: '',
  disabilities: [],
  difficultyVision: [],
  difficultyHearing: [],
  difficultySpeaking: false,
  difficultyMobility: false,
  mentalIssues: [],
};

function createEmptyForm(): Omit<Student, 'id'> {
  return {
    studentCode: '',
    fullName: '',
    gender: 'male',
    dob: '2016-01-01',
    birthPlace: { ...EMPTY_LOCATION },
    studentType: 'new',
    enrollmentStatus: 'active',
    dropoutReason: '',
    dropoutDate: '',
    father: { ...EMPTY_PARENT },
    mother: { ...EMPTY_PARENT },
    currentAddress: { ...EMPTY_LOCATION },
    sameAsBirthPlace: false,
    healthDetails: { ...EMPTY_HEALTH_DETAILS },
    povertyStatus: 'none',
    orphanStatus: 'none',
    migrantStatus: 'none',
    scholarships: [],
    scholarshipOther: '',
    healthStatus: 'normal',
    healthNote: '',
    guardianName: '',
    guardianPhone: '',
    address: '',
    enrolledDate: new Date().toISOString().split('T')[0],
  };
}

function toggleArrayItem<T>(arr: T[] | undefined, item: T): T[] {
  const list = arr || [];
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  config,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onImportStudents,
}) => {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | Gender>('all');
  const [specialFilter, setSpecialFilter] = useState<
    'all' | 'poor' | 'health' | 'scholarship' | 'dropout'
  >('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<Omit<Student, 'id'>>(createEmptyForm);

  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Excel import modal state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<Omit<Student, 'id'>[] | null>(null);
  const [importError, setImportError] = useState<string>('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (genderFilter !== 'all' && s.gender !== genderFilter) return false;
      if (specialFilter === 'poor' && s.povertyStatus === 'none') return false;
      if (specialFilter === 'health' && s.healthStatus !== 'has_issue') return false;
      if (specialFilter === 'scholarship' && (!s.scholarships || s.scholarships.length === 0))
        return false;
      if (specialFilter === 'dropout' && isStudentActive(s)) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        (s.father?.name || '').toLowerCase().includes(q) ||
        (s.mother?.name || '').toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q)
      );
    });
  }, [students, search, genderFilter, specialFilter]);

  const openAddModal = () => {
    const nextCode = String(students.length + 1).padStart(3, '0');
    setEditingStudent(null);
    setForm({
      ...createEmptyForm(),
      studentCode: nextCode,
    });
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    const inferredStudentType: StudentType =
      student.studentType ||
      (student.enrollmentStatus === 'dropout' ? 'dropout' : 'new');

    setForm({
      studentCode: student.studentCode,
      fullName: student.fullName,
      gender: student.gender,
      dob: student.dob,
      birthPlace: {
        village: student.birthPlace?.village || '',
        commune: student.birthPlace?.commune || '',
        district: student.birthPlace?.district || '',
        province: student.birthPlace?.province || '',
      },
      studentType: inferredStudentType,
      enrollmentStatus: student.enrollmentStatus || 'active',
      dropoutReason: student.dropoutReason || '',
      dropoutDate: student.dropoutDate || '',
      father: {
        name: student.father?.name || student.guardianName || '',
        occupation: student.father?.occupation || '',
        phone: student.father?.phone || student.guardianPhone || '',
      },
      mother: {
        name: student.mother?.name || '',
        occupation: student.mother?.occupation || '',
        phone: student.mother?.phone || '',
      },
      currentAddress: {
        village: student.currentAddress?.village || '',
        commune: student.currentAddress?.commune || '',
        district: student.currentAddress?.district || '',
        province: student.currentAddress?.province || '',
      },
      sameAsBirthPlace: Boolean(student.sameAsBirthPlace),
      healthDetails: {
        heightCm: student.healthDetails?.heightCm,
        weightKg: student.healthDetails?.weightKg,
        bmi: student.healthDetails?.bmi,
        hasChronicIllness: Boolean(student.healthDetails?.hasChronicIllness),
        chronicIllness: student.healthDetails?.chronicIllness || '',
        disabilities: student.healthDetails?.disabilities || [],
        difficultyVision: student.healthDetails?.difficultyVision || [],
        difficultyHearing: student.healthDetails?.difficultyHearing || [],
        difficultySpeaking: Boolean(student.healthDetails?.difficultySpeaking),
        difficultyMobility: Boolean(student.healthDetails?.difficultyMobility),
        mentalIssues: student.healthDetails?.mentalIssues || [],
      },
      povertyStatus: student.povertyStatus,
      orphanStatus: student.orphanStatus || 'none',
      migrantStatus: student.migrantStatus || 'none',
      scholarships: student.scholarships || [],
      scholarshipOther: student.scholarshipOther || '',
      healthStatus: student.healthStatus,
      healthNote: student.healthNote || '',
      guardianName: student.guardianName || '',
      guardianPhone: student.guardianPhone || '',
      address: student.address || '',
      enrolledDate: student.enrolledDate,
    });
    setModalOpen(true);
  };

  const liveBMI = calculateBMI(
    form.healthDetails?.heightCm,
    form.healthDetails?.weightKg
  );
  const liveBMILabel = getBMICategoryLabel(liveBMI);

  const updateBirthPlace = (field: keyof LocationFields, value: string) => {
    setForm((prev) => {
      const nextBirthPlace: LocationFields = {
        ...(prev.birthPlace || EMPTY_LOCATION),
        [field]: value,
      };
      return {
        ...prev,
        birthPlace: nextBirthPlace,
        currentAddress: prev.sameAsBirthPlace
          ? { ...nextBirthPlace }
          : prev.currentAddress,
      };
    });
  };

  const updateCurrentAddress = (field: keyof LocationFields, value: string) => {
    setForm((prev) => ({
      ...prev,
      sameAsBirthPlace: false,
      currentAddress: {
        ...(prev.currentAddress || EMPTY_LOCATION),
        [field]: value,
      },
    }));
  };

  const handleToggleSameAsBirthPlace = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      sameAsBirthPlace: checked,
      currentAddress: checked
        ? { ...(prev.birthPlace || EMPTY_LOCATION) }
        : prev.currentAddress || { ...EMPTY_LOCATION },
    }));
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();

    const birthPlace = form.birthPlace || { ...EMPTY_LOCATION };
    const currentAddress = form.sameAsBirthPlace
      ? { ...birthPlace }
      : form.currentAddress || { ...EMPTY_LOCATION };

    const formattedCurrentAddress =
      formatLocationFields(currentAddress) || form.address.trim();

    const father = {
      name: (form.father?.name || '').trim(),
      occupation: (form.father?.occupation || '').trim(),
      phone: (form.father?.phone || '').trim(),
    };
    const mother = {
      name: (form.mother?.name || '').trim(),
      occupation: (form.mother?.occupation || '').trim(),
      phone: (form.mother?.phone || '').trim(),
    };

    const resolvedGuardianName =
      father.name || mother.name || form.guardianName.trim();
    const resolvedGuardianPhone =
      father.phone || mother.phone || form.guardianPhone.trim();

    const computedBmi = calculateBMI(
      form.healthDetails?.heightCm,
      form.healthDetails?.weightKg
    );

    const healthDetails: StudentHealthDetails = {
      heightCm: form.healthDetails?.heightCm,
      weightKg: form.healthDetails?.weightKg,
      bmi: computedBmi,
      hasChronicIllness: Boolean(form.healthDetails?.hasChronicIllness),
      chronicIllness: form.healthDetails?.hasChronicIllness
        ? (form.healthDetails?.chronicIllness || '').trim()
        : '',
      disabilities: form.healthDetails?.disabilities || [],
      difficultyVision: form.healthDetails?.difficultyVision || [],
      difficultyHearing: form.healthDetails?.difficultyHearing || [],
      difficultySpeaking: Boolean(form.healthDetails?.difficultySpeaking),
      difficultyMobility: Boolean(form.healthDetails?.difficultyMobility),
      mentalIssues: form.healthDetails?.mentalIssues || [],
    };

    const healthSummary = buildHealthSummary(healthDetails);
    const finalHealthNote =
      healthSummary.summary || (form.healthStatus === 'has_issue' ? form.healthNote.trim() : '');
    const finalHealthStatus =
      healthSummary.hasIssue || form.healthStatus === 'has_issue'
        ? 'has_issue'
        : 'normal';

    const studentType = form.studentType || 'new';
    const isInactive = studentType === 'dropout' || studentType === 'transfer_out';
    const enrollmentStatus: EnrollmentStatus =
      studentType === 'dropout' ? 'dropout' : 'active';

    const cleaned: Omit<Student, 'id'> = {
      ...form,
      studentCode: form.studentCode.trim(),
      fullName: form.fullName.trim(),
      birthPlace,
      currentAddress,
      address: formattedCurrentAddress,
      father,
      mother,
      guardianName: resolvedGuardianName,
      guardianPhone: resolvedGuardianPhone,
      studentType,
      enrollmentStatus,
      dropoutReason: isInactive ? (form.dropoutReason || '').trim() : '',
      dropoutDate: isInactive ? form.dropoutDate || '' : '',
      healthDetails,
      healthStatus: finalHealthStatus,
      healthNote: finalHealthNote,
      orphanStatus: form.orphanStatus || 'none',
      migrantStatus: form.migrantStatus || 'none',
      scholarships: form.scholarships || [],
      scholarshipOther: (form.scholarships || []).includes('other')
        ? (form.scholarshipOther || '').trim()
        : '',
    };

    if (editingStudent) {
      onUpdateStudent({ ...cleaned, id: editingStudent.id });
    } else {
      onAddStudent(cleaned);
    }
    setModalOpen(false);
  };

  const handleExcelFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseStudentsExcel(file);
      if (parsed.length === 0) {
        setImportError(
          'រកមិនឃើញទិន្នន័យសិស្សក្នុងឯកសារនេះទេ។ សូមពិនិត្យជួរឈរ "គោត្តនាម និងនាម" និងប្រើគំរូ Excel។'
        );
        setImportPreview(null);
      } else {
        setImportPreview(parsed);
      }
    } catch {
      setImportError('មិនអាចអានឯកសារ Excel បានទេ។ សូមប្រាកដថាជាឯកសារ .xlsx ឬ .xls ត្រឹមត្រូវ។');
      setImportPreview(null);
    }
    e.target.value = '';
  };

  const confirmImport = () => {
    if (!importPreview || importPreview.length === 0) return;
    onImportStudents(importPreview, replaceExisting);
    setImportPreview(null);
    setImportModalOpen(false);
  };

  const femaleCount = students.filter((s) => s.gender === 'female').length;
  const dropoutCount = students.filter((s) => !isStudentActive(s)).length;
  const poorCount = students.filter((s) => s.povertyStatus !== 'none').length;
  const healthIssueCount = students.filter((s) => s.healthStatus === 'has_issue').length;

  return (
    <div className="space-y-5">
      {/* Page header & actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">ចុះឈ្មោះ និងបញ្ជីឈ្មោះសិស្ស</h1>
          <div className="text-xs text-slate-500 mt-1 font-mono-num">
            សរុប {students.length} នាក់ · ស្រី {femaleCount} នាក់ · បោះបង់/ផ្ទេរចេញ {dropoutCount} នាក់ · ក្រីក្រ {poorCount} នាក់ · បញ្ហាសុខភាព {healthIssueCount} នាក់
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportPreview(null);
              setImportError('');
              setImportModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-slate-600" />
            <span>នាំចូល Excel</span>
          </button>

          <button
            type="button"
            onClick={() => exportStudentsToExcel(students, config)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>ទាញចេញ Excel</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>ចុះឈ្មោះសិស្សថ្មី</span>
          </button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកតាមឈ្មោះ អត្តលេខ ឪពុកម្តាយ ឬអាសយដ្ឋាន..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'all', label: 'ទាំងអស់' },
                { key: 'male', label: 'ប្រុស' },
                { key: 'female', label: 'ស្រី' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setGenderFilter(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  genderFilter === opt.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'all', label: 'គ្រប់ស្ថានភាព' },
                { key: 'poor', label: 'ក្រីក្រ' },
                { key: 'health', label: 'បញ្ហាសុខភាព' },
                { key: 'scholarship', label: 'អាហារូបករណ៍' },
                { key: 'dropout', label: 'បោះបង់ / ផ្ទេរចេញ' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSpecialFilter(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  specialFilter === opt.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">ល.រ</th>
                <th className="py-3 px-4 w-20">អត្តលេខ</th>
                <th className="py-3 px-4 min-w-[180px]">គោត្តនាម និងនាម</th>
                <th className="py-3 px-4 w-16">ភេទ</th>
                <th className="py-3 px-4 w-28">ថ្ងៃកំណើត / អាយុ</th>
                <th className="py-3 px-4 min-w-[150px]">ស្ថានភាពគ្រួសារ</th>
                <th className="py-3 px-4 min-w-[170px]">សុខភាព / BMI</th>
                <th className="py-3 px-4 min-w-[180px]">ឪពុកម្តាយ / ទូរស័ព្ទ</th>
                <th className="py-3 px-4 w-28 text-right">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    មិនមានឈ្មោះសិស្សត្រូវតាមលក្ខខណ្ឌស្វែងរកទេ
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, idx) => {
                  const age = calculateAge(student.dob, config.referenceYearForAge);
                  const bmiVal =
                    student.healthDetails?.bmi ??
                    calculateBMI(
                      student.healthDetails?.heightCm,
                      student.healthDetails?.weightKg
                    );
                  const scholarshipText = formatScholarships(
                    student.scholarships,
                    student.scholarshipOther
                  );
                  const parentSummary =
                    student.father?.name || student.mother?.name
                      ? [
                          student.father?.name ? `ឪពុក៖ ${student.father.name}` : '',
                          student.mother?.name ? `ម្តាយ៖ ${student.mother.name}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      : student.guardianName || '-';
                  const phoneSummary =
                    student.father?.phone ||
                    student.mother?.phone ||
                    student.guardianPhone ||
                    '';

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-num text-slate-500 text-xs">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-slate-700 text-xs font-medium">
                        {student.studentCode}
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => setViewingStudent(student)}
                          className="font-medium text-slate-900 hover:text-blue-700 text-left"
                        >
                          {student.fullName}
                        </button>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span
                            className={
                              !isStudentActive(student) ? 'text-rose-700 font-medium' : ''
                            }
                          >
                            {formatStudentType(student.studentType, student.enrollmentStatus)}
                          </span>
                          {scholarshipText !== 'មិនមាន' && (
                            <span> · អាហារូបករណ៍ {scholarshipText}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">
                        {formatGender(student.gender)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-xs text-slate-700">
                        <div>{student.dob}</div>
                        <div className="text-slate-500">{age} ឆ្នាំ</div>
                      </td>
                      <td className="py-2.5 px-4 text-xs space-y-0.5">
                        {student.povertyStatus === 'none' ? (
                          <span className="text-slate-600">ធម្មតា</span>
                        ) : (
                          <div className="font-semibold text-amber-700">
                            {formatPovertyStatus(student.povertyStatus)}
                          </div>
                        )}
                        {student.orphanStatus && student.orphanStatus !== 'none' && (
                          <div className="text-slate-600">
                            {formatOrphanStatus(student.orphanStatus)}
                          </div>
                        )}
                        {student.migrantStatus && student.migrantStatus !== 'none' && (
                          <div className="text-slate-600">
                            {formatMigrantStatus(student.migrantStatus)}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs">
                        {student.healthStatus === 'normal' ? (
                          <div className="text-slate-600">ធម្មតា</div>
                        ) : (
                          <div>
                            <div className="font-semibold text-rose-700">
                              មានបញ្ហាសុខភាព
                            </div>
                            {student.healthNote && (
                              <div className="text-slate-600 mt-0.5 line-clamp-2">
                                {student.healthNote}
                              </div>
                            )}
                          </div>
                        )}
                        {bmiVal !== undefined && (
                          <div className="font-mono-num text-slate-500 mt-0.5">
                            BMI {bmiVal} ({getBMICategoryLabel(bmiVal)})
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        <div className="text-slate-800">{parentSummary}</div>
                        {phoneSummary && (
                          <div className="font-mono-num text-slate-500">{phoneSummary}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {deleteId === student.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteStudent(student.id);
                                setDeleteId(null);
                              }}
                              className="px-2 py-1 text-xs font-medium bg-rose-600 text-white rounded hover:bg-rose-700"
                            >
                              លុប
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteId(null)}
                              className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
                            >
                              ទេ
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingStudent(student)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                              title="មើលព័ត៌មានលម្អិត"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                              title="កែប្រែព័ត៌មាន"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteId(student.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                              title="លុបឈ្មោះ"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl shadow-xl overflow-hidden max-h-[94vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-slate-900">
                {editingStudent ? 'កែប្រែព័ត៌មានសិស្ស' : 'ទម្រង់ចុះឈ្មោះសិស្សថ្មី'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-6 overflow-y-auto">
              {/* 1. Identity & Enrollment */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-800">
                  ១. ព័ត៌មានផ្ទាល់ខ្លួន និងប្រភេទសិស្ស
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      អត្តលេខ *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.studentCode}
                      onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      គោត្តនាម - នាម *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="ឧ. កែវ សុវណ្ណារ៉ា"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ភេទ *
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) =>
                        setForm({ ...form, gender: e.target.value as Gender })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    >
                      <option value="male">ប្រុស</option>
                      <option value="female">ស្រី</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ថ្ងៃខែឆ្នាំកំណើត *
                    </label>
                    <input
                      type="date"
                      required
                      value={form.dob}
                      onChange={(e) => setForm({ ...form, dob: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ជាសិស្ស *
                    </label>
                    <select
                      value={form.studentType || 'new'}
                      onChange={(e) => {
                        const stType = e.target.value as StudentType;
                        setForm({
                          ...form,
                          studentType: stType,
                          enrollmentStatus: stType === 'dropout' ? 'dropout' : 'active',
                        });
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    >
                      {STUDENT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ថ្ងៃខែឆ្នាំចុះឈ្មោះ
                    </label>
                    <input
                      type="date"
                      value={form.enrolledDate}
                      onChange={(e) => setForm({ ...form, enrolledDate: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  {(form.studentType === 'dropout' || form.studentType === 'transfer_out') && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          {form.studentType === 'dropout' ? 'ថ្ងៃបោះបង់' : 'ថ្ងៃផ្ទេរចេញ'}
                        </label>
                        <input
                          type="date"
                          value={form.dropoutDate || ''}
                          onChange={(e) => setForm({ ...form, dropoutDate: e.target.value })}
                          className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-4">
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          {form.studentType === 'dropout' ? 'មូលហេតុបោះបង់' : 'មូលហេតុ / សាលាផ្ទេរទៅ'}
                        </label>
                        <input
                          type="text"
                          placeholder="ឧ. ផ្លាស់ទីលំនៅ, ជួយការងារគ្រួសារ..."
                          value={form.dropoutReason || ''}
                          onChange={(e) => setForm({ ...form, dropoutReason: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 2. Birth Place & Current Address */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 mb-2.5">
                    ២. ទីកន្លែងកំណើត
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ភូមិ</label>
                      <input
                        type="text"
                        placeholder="ភូមិ..."
                        value={form.birthPlace?.village || ''}
                        onChange={(e) => updateBirthPlace('village', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ឃុំ / សង្កាត់</label>
                      <input
                        type="text"
                        placeholder="ឃុំ/សង្កាត់..."
                        value={form.birthPlace?.commune || ''}
                        onChange={(e) => updateBirthPlace('commune', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ស្រុក / ក្រុង / ខណ្ឌ</label>
                      <input
                        type="text"
                        placeholder="ស្រុក/ក្រុង..."
                        value={form.birthPlace?.district || ''}
                        onChange={(e) => updateBirthPlace('district', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ខេត្ត / រាជធានី</label>
                      <input
                        type="text"
                        placeholder="ខេត្ត/រាជធានី..."
                        value={form.birthPlace?.province || ''}
                        onChange={(e) => updateBirthPlace('province', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <h3 className="text-xs font-bold text-slate-800">
                      ៣. អាសយដ្ឋានបច្ចុប្បន្ន
                    </h3>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(form.sameAsBirthPlace)}
                        onChange={(e) => handleToggleSameAsBirthPlace(e.target.checked)}
                        className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span>ដូចទីកន្លែងកំណើត</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ភូមិ</label>
                      <input
                        type="text"
                        placeholder="ភូមិ..."
                        disabled={Boolean(form.sameAsBirthPlace)}
                        value={form.currentAddress?.village || ''}
                        onChange={(e) => updateCurrentAddress('village', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ឃុំ / សង្កាត់</label>
                      <input
                        type="text"
                        placeholder="ឃុំ/សង្កាត់..."
                        disabled={Boolean(form.sameAsBirthPlace)}
                        value={form.currentAddress?.commune || ''}
                        onChange={(e) => updateCurrentAddress('commune', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ស្រុក / ក្រុង / ខណ្ឌ</label>
                      <input
                        type="text"
                        placeholder="ស្រុក/ក្រុង..."
                        disabled={Boolean(form.sameAsBirthPlace)}
                        value={form.currentAddress?.district || ''}
                        onChange={(e) => updateCurrentAddress('district', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">ខេត្ត / រាជធានី</label>
                      <input
                        type="text"
                        placeholder="ខេត្ត/រាជធានី..."
                        disabled={Boolean(form.sameAsBirthPlace)}
                        value={form.currentAddress?.province || ''}
                        onChange={(e) => updateCurrentAddress('province', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Parents Info */}
              <div className="pt-5 border-t border-slate-200 space-y-3">
                <h3 className="text-xs font-bold text-slate-800">
                  ៤. ព័ត៌មានឪពុក និងម្ដាយ
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-slate-700">ព័ត៌មានឪពុក</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">ឈ្មោះឪពុក</label>
                        <input
                          type="text"
                          value={form.father?.name || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              father: { ...(form.father || EMPTY_PARENT), name: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">មុខរបរ</label>
                        <input
                          type="text"
                          placeholder="កសិករ, អាជីវករ..."
                          value={form.father?.occupation || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              father: {
                                ...(form.father || EMPTY_PARENT),
                                occupation: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">លេខទូរស័ព្ទ</label>
                        <input
                          type="text"
                          value={form.father?.phone || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              father: { ...(form.father || EMPTY_PARENT), phone: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 md:border-l md:border-slate-200 md:pl-6">
                    <div className="text-xs font-semibold text-slate-700">ព័ត៌មានម្ដាយ</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">ឈ្មោះម្ដាយ</label>
                        <input
                          type="text"
                          value={form.mother?.name || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              mother: { ...(form.mother || EMPTY_PARENT), name: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">មុខរបរ</label>
                        <input
                          type="text"
                          placeholder="មេផ្ទះ, អាជីវករ..."
                          value={form.mother?.occupation || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              mother: {
                                ...(form.mother || EMPTY_PARENT),
                                occupation: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">លេខទូរស័ព្ទ</label>
                        <input
                          type="text"
                          value={form.mother?.phone || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              mother: { ...(form.mother || EMPTY_PARENT), phone: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. Health, BMI, Disabilities, Difficulties, Mental Health */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <h3 className="text-xs font-bold text-slate-800">
                  ៥. ស្ថានភាពសុខភាព កាយសម្បទា និងបញ្ញាស្មារតី
                </h3>

                {/* Height, Weight, Auto BMI */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      កម្ពស់ (សង់ទីម៉ែត្រ / cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="40"
                      max="250"
                      placeholder="ឧ. 132"
                      value={form.healthDetails?.heightCm ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? undefined : Number(e.target.value);
                        setForm({
                          ...form,
                          healthDetails: {
                            ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                            heightCm: val,
                          },
                        });
                      }}
                      className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ទម្ងន់ (គីឡូក្រាម / kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="5"
                      max="200"
                      placeholder="ឧ. 28.5"
                      value={form.healthDetails?.weightKg ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? undefined : Number(e.target.value);
                        setForm({
                          ...form,
                          healthDetails: {
                            ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                            weightKg: val,
                          },
                        });
                      }}
                      className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      សន្ទស្សន៍ BMI (គណនាដោយស្វ័យប្រវត្តិ)
                    </label>
                    <div className="w-full px-3 py-2 text-sm font-mono-num bg-slate-50 border border-slate-200 rounded-lg text-slate-800">
                      {liveBMI !== undefined ? (
                        <span>
                          <strong>{liveBMI}</strong> · {liveBMILabel}
                        </span>
                      ) : (
                        <span className="text-slate-400">បញ្ចូលកម្ពស់ និងទម្ងន់</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Chronic illness */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer py-2">
                      <input
                        type="checkbox"
                        checked={Boolean(form.healthDetails?.hasChronicIllness)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            healthDetails: {
                              ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                              hasChronicIllness: e.target.checked,
                            },
                          })
                        }
                        className="rounded border-slate-300 text-blue-700"
                      />
                      <span>ជាសិស្សមានជំងឺប្រចាំកាយ</span>
                    </label>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-600 mb-1">
                      បញ្ជាក់ឈ្មោះជំងឺប្រចាំកាយ
                    </label>
                    <input
                      type="text"
                      disabled={!form.healthDetails?.hasChronicIllness}
                      placeholder="ឧ. ជំងឺហឺត, ជំងឺបេះដូង, ឈាមស..."
                      value={form.healthDetails?.chronicIllness || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          healthDetails: {
                            ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                            chronicIllness: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                </div>

                {/* Disabilities */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-700">ជាសិស្សពិការ</div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(form.healthDetails?.disabilities || []).length === 0}
                        onChange={() =>
                          setForm({
                            ...form,
                            healthDetails: {
                              ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                              disabilities: [],
                            },
                          })
                        }
                        className="rounded border-slate-300 text-blue-700"
                      />
                      <span>មិនមាន</span>
                    </label>
                    {DISABILITY_OPTIONS.map((opt) => (
                      <label
                        key={opt.value}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={(form.healthDetails?.disabilities || []).includes(opt.value)}
                          onChange={() =>
                            setForm({
                              ...form,
                              healthDetails: {
                                ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                                disabilities: toggleArrayItem<DisabilityType>(
                                  form.healthDetails?.disabilities,
                                  opt.value
                                ),
                              },
                            })
                          }
                          className="rounded border-slate-300 text-blue-700"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Functional Difficulties */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-700">ជាសិស្សពិបាក</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="space-y-1.5">
                      <div className="font-medium text-slate-600">មើល</div>
                      <div className="flex flex-wrap gap-3">
                        {VISION_DIFFICULTY_OPTIONS.map((opt) => (
                          <label
                            key={opt.value}
                            className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={(form.healthDetails?.difficultyVision || []).includes(
                                opt.value
                              )}
                              onChange={() =>
                                setForm({
                                  ...form,
                                  healthDetails: {
                                    ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                                    difficultyVision: toggleArrayItem<VisionDifficulty>(
                                      form.healthDetails?.difficultyVision,
                                      opt.value
                                    ),
                                  },
                                })
                              }
                              className="rounded border-slate-300 text-blue-700"
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-medium text-slate-600">ស្ដាប់</div>
                      <div className="flex flex-wrap gap-3">
                        {HEARING_DIFFICULTY_OPTIONS.map((opt) => (
                          <label
                            key={opt.value}
                            className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={(form.healthDetails?.difficultyHearing || []).includes(
                                opt.value
                              )}
                              onChange={() =>
                                setForm({
                                  ...form,
                                  healthDetails: {
                                    ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                                    difficultyHearing: toggleArrayItem<HearingDifficulty>(
                                      form.healthDetails?.difficultyHearing,
                                      opt.value
                                    ),
                                  },
                                })
                              }
                              className="rounded border-slate-300 text-blue-700"
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-medium text-slate-600">និយាយ</div>
                      <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.healthDetails?.difficultySpeaking)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              healthDetails: {
                                ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                                difficultySpeaking: e.target.checked,
                              },
                            })
                          }
                          className="rounded border-slate-300 text-blue-700"
                        />
                        <span>ពិបាកនិយាយ</span>
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-medium text-slate-600">ធ្វើចលនា</div>
                      <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(form.healthDetails?.difficultyMobility)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              healthDetails: {
                                ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                                difficultyMobility: e.target.checked,
                              },
                            })
                          }
                          className="rounded border-slate-300 text-blue-700"
                        />
                        <span>ពិបាកធ្វើចលនា</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Mental & Intellectual */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-700">ផ្នែកបញ្ញាស្មារតី</div>
                  <div className="flex flex-wrap items-center gap-4">
                    {MENTAL_ISSUE_OPTIONS.map((opt) => (
                      <label
                        key={opt.value}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={(form.healthDetails?.mentalIssues || []).includes(opt.value)}
                          onChange={() =>
                            setForm({
                              ...form,
                              healthDetails: {
                                ...(form.healthDetails || EMPTY_HEALTH_DETAILS),
                                mentalIssues: toggleArrayItem<MentalIssueType>(
                                  form.healthDetails?.mentalIssues,
                                  opt.value
                                ),
                              },
                            })
                          }
                          className="rounded border-slate-300 text-blue-700"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* 6. Family Status, Orphan, Migrant, Scholarship */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <h3 className="text-xs font-bold text-slate-800">
                  ៦. ស្ថានភាពគ្រួសារ និងអាហារូបករណ៍
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ស្ថានភាពគ្រួសារ
                    </label>
                    <select
                      value={form.povertyStatus}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          povertyStatus: e.target.value as PovertyStatus,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    >
                      <option value="none">ធម្មតា (មិនមាន)</option>
                      <option value="poor1">ក្រីក្រកម្រិត១</option>
                      <option value="poor2">ក្រីក្រកម្រិត២</option>
                      <option value="vulnerable">គ្រួសារងាយរងហានិភ័យ</option>
                      <option value="actual_poor">ក្រីក្រជាក់ស្ដែង</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ជាកូនកំព្រា
                    </label>
                    <select
                      value={form.orphanStatus || 'none'}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          orphanStatus: e.target.value as OrphanStatus,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    >
                      {ORPHAN_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      មកពីគ្រួសារចំណាកស្រុក
                    </label>
                    <select
                      value={form.migrantStatus || 'none'}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          migrantStatus: e.target.value as MigrantStatus,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    >
                      {MIGRANT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Scholarship */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div className="sm:col-span-2 space-y-2">
                    <div className="text-xs font-medium text-slate-700">
                      ជាសិស្សទទួលបានអាហារូបករណ៍
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={(form.scholarships || []).length === 0}
                          onChange={() =>
                            setForm({
                              ...form,
                              scholarships: [],
                              scholarshipOther: '',
                            })
                          }
                          className="rounded border-slate-300 text-blue-700"
                        />
                        <span>មិនមាន</span>
                      </label>
                      {(
                        [
                          { value: 'pb', label: 'PB' },
                          { value: 'mjj', label: 'មជជ' },
                          { value: 'other', label: 'ផ្សេងៗ' },
                        ] as { value: ScholarshipType; label: string }[]
                      ).map((opt) => (
                        <label
                          key={opt.value}
                          className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={(form.scholarships || []).includes(opt.value)}
                            onChange={() =>
                              setForm({
                                ...form,
                                scholarships: toggleArrayItem<ScholarshipType>(
                                  form.scholarships,
                                  opt.value
                                ),
                              })
                            }
                            className="rounded border-slate-300 text-blue-700"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      បញ្ជាក់អាហារូបករណ៍ផ្សេងៗ
                    </label>
                    <input
                      type="text"
                      disabled={!(form.scholarships || []).includes('other')}
                      placeholder="បញ្ជាក់ឈ្មោះអាហារូបករណ៍..."
                      value={form.scholarshipOther || ''}
                      onChange={(e) =>
                        setForm({ ...form, scholarshipOther: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  {editingStudent ? 'រក្សាទុកការកែប្រែ' : 'ចុះឈ្មោះសិស្ស'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Full Student Profile Modal */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  ប្រវត្តិរូបសិស្ស៖ {viewingStudent.fullName}
                </h2>
                <div className="text-xs text-slate-500 mt-0.5 font-mono-num">
                  អត្តលេខ {viewingStudent.studentCode} · {formatGender(viewingStudent.gender)} ·{' '}
                  {formatStudentType(
                    viewingStudent.studentType,
                    viewingStudent.enrollmentStatus
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-slate-500">ថ្ងៃខែឆ្នាំកំណើត</div>
                  <div className="font-mono-num font-medium text-slate-900 mt-0.5">
                    {viewingStudent.dob} ({calculateAge(viewingStudent.dob, config.referenceYearForAge)} ឆ្នាំ)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">ថ្ងៃចុះឈ្មោះ</div>
                  <div className="font-mono-num font-medium text-slate-900 mt-0.5">
                    {viewingStudent.enrolledDate || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">ប្រភេទ / ស្ថានភាពសិស្ស</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {formatStudentType(
                      viewingStudent.studentType,
                      viewingStudent.enrollmentStatus
                    )}
                    {viewingStudent.dropoutReason ? ` (${viewingStudent.dropoutReason})` : ''}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">ទីកន្លែងកំណើត</div>
                  <div className="text-slate-900 mt-0.5">
                    {formatLocationFields(viewingStudent.birthPlace) || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">អាសយដ្ឋានបច្ចុប្បន្ន</div>
                  <div className="text-slate-900 mt-0.5">
                    {formatLocationFields(viewingStudent.currentAddress) ||
                      viewingStudent.address ||
                      '-'}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">ព័ត៌មានឪពុក</div>
                  <div className="text-slate-900 mt-0.5 font-medium">
                    {viewingStudent.father?.name || viewingStudent.guardianName || '-'}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    មុខរបរ៖ {viewingStudent.father?.occupation || '-'} · ទូរស័ព្ទ៖{' '}
                    <span className="font-mono-num">
                      {viewingStudent.father?.phone || viewingStudent.guardianPhone || '-'}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">ព័ត៌មានម្ដាយ</div>
                  <div className="text-slate-900 mt-0.5 font-medium">
                    {viewingStudent.mother?.name || '-'}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    មុខរបរ៖ {viewingStudent.mother?.occupation || '-'} · ទូរស័ព្ទ៖{' '}
                    <span className="font-mono-num">
                      {viewingStudent.mother?.phone || '-'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-700">ស្ថានភាពសុខភាព</div>
                <div className="grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">កម្ពស់៖ </span>
                    <span className="font-mono-num font-medium">
                      {viewingStudent.healthDetails?.heightCm
                        ? `${viewingStudent.healthDetails.heightCm} cm`
                        : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">ទម្ងន់៖ </span>
                    <span className="font-mono-num font-medium">
                      {viewingStudent.healthDetails?.weightKg
                        ? `${viewingStudent.healthDetails.weightKg} kg`
                        : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">BMI៖ </span>
                    <span className="font-mono-num font-medium">
                      {(() => {
                        const b =
                          viewingStudent.healthDetails?.bmi ??
                          calculateBMI(
                            viewingStudent.healthDetails?.heightCm,
                            viewingStudent.healthDetails?.weightKg
                          );
                        return b !== undefined ? `${b} (${getBMICategoryLabel(b)})` : '-';
                      })()}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-slate-700">
                  {viewingStudent.healthStatus === 'has_issue'
                    ? viewingStudent.healthNote || 'មានបញ្ហាសុខភាព'
                    : 'សុខភាពទូទៅធម្មតា (គ្មានជំងឺប្រចាំកាយ ពិការភាព ឬការលំបាក)'}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div>
                  <div className="text-slate-500">ស្ថានភាពគ្រួសារ</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {formatPovertyStatus(viewingStudent.povertyStatus)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">កូនកំព្រា</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {formatOrphanStatus(viewingStudent.orphanStatus)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">គ្រួសារចំណាកស្រុក</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {formatMigrantStatus(viewingStudent.migrantStatus)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">អាហារូបករណ៍</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {formatScholarships(
                      viewingStudent.scholarships,
                      viewingStudent.scholarshipOther
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const s = viewingStudent;
                  setViewingStudent(null);
                  openEditModal(s);
                }}
                className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
              >
                កែប្រែព័ត៌មាន
              </button>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                បិទ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-slate-900">
                នាំចូលបញ្ជីឈ្មោះសិស្សពី Excel (.xlsx / .xls)
              </h2>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600 space-y-1">
                  <div className="font-semibold text-slate-800">
                    ជំហានទី ១៖ ទាញយកឯកសារគំរូ Excel (ប្រសិនបើមិនទាន់មាន)
                  </div>
                  <div>
                    ឯកសារគំរូមានជួរឈរពេញលេញសម្រាប់ព័ត៌មានសិស្ស ទីកន្លែងកំណើត ឪពុកម្តាយ សុខភាព និងស្ថានភាពគ្រួសារ។
                  </div>
                </div>
                <button
                  type="button"
                  onClick={downloadStudentTemplate}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>ទាញយកគំរូ Excel</span>
                </button>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-800 mb-2">
                  ជំហានទី ២៖ ជ្រើសរើសឯកសារ Excel ដើម្បីនាំចូល
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-8 px-4 border-2 border-dashed border-slate-300 rounded-xl hover:border-blue-500 hover:bg-blue-50/30 transition-colors flex flex-col items-center justify-center gap-2 text-slate-600"
                >
                  <Upload className="w-6 h-6 text-blue-700" />
                  <span className="text-sm font-medium text-slate-800">
                    ចុចទីនេះដើម្បីជ្រើសរើសឯកសារ (.xlsx, .xls, .csv)
                  </span>
                </button>
              </div>

              {importError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {importError}
                </div>
              )}

              {importPreview && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-emerald-700">
                      បានអានទិន្នន័យសិស្សចំនួន {importPreview.length} នាក់ដោយជោគជ័យ
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replaceExisting}
                        onChange={(e) => setReplaceExisting(e.target.checked)}
                        className="rounded border-slate-300 text-blue-700"
                      />
                      <span>ជំនួសបញ្ជីឈ្មោះសិស្សចាស់ទាំងអស់</span>
                    </label>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-60">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="py-2 px-3">អត្តលេខ</th>
                          <th className="py-2 px-3">គោត្តនាម និងនាម</th>
                          <th className="py-2 px-3">ភេទ</th>
                          <th className="py-2 px-3">ប្រភេទសិស្ស</th>
                          <th className="py-2 px-3">ស្ថានភាពគ្រួសារ</th>
                          <th className="py-2 px-3">សុខភាព</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importPreview.map((item, i) => (
                          <tr key={i}>
                            <td className="py-2 px-3 font-mono-num">{item.studentCode}</td>
                            <td className="py-2 px-3 font-medium">{item.fullName}</td>
                            <td className="py-2 px-3">{formatGender(item.gender)}</td>
                            <td className="py-2 px-3">
                              {formatStudentType(item.studentType, item.enrollmentStatus)}
                            </td>
                            <td className="py-2 px-3">
                              {formatPovertyStatus(item.povertyStatus)}
                            </td>
                            <td className="py-2 px-3">
                              {item.healthStatus === 'has_issue'
                                ? item.healthNote || 'មានបញ្ហា'
                                : 'ធម្មតា'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                បិទ
              </button>
              <button
                type="button"
                disabled={!importPreview || importPreview.length === 0}
                onClick={confirmImport}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                បញ្ជាក់ការនាំចូល ({importPreview?.length ?? 0} នាក់)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
