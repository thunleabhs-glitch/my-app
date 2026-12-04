import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  GraduationCap,
  HeartPulse,
  Printer,
  UserMinus,
  Users,
} from 'lucide-react';
import {
  ClassConfig,
  ResultPeriod,
  ScoreBook,
  Student,
} from '../types/classroom';
import {
  calculateAge,
  computeAgeReport,
  computeExamResultReport,
  computePovertyReport,
  formatFullLocation,
  formatGender,
  formatMigrantStatus,
  formatOrphanStatus,
  formatPovertyStatus,
  formatScholarships,
  RESULT_PERIODS,
} from '../utils/calculations';
import { exportFullReportToExcel } from '../utils/excel';

interface ReportsViewProps {
  students: Student[];
  scores: ScoreBook;
  config: ClassConfig;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  students,
  scores,
  config,
}) => {
  const [examPeriod, setExamPeriod] = useState<ResultPeriod>('annual');

  const totalStudents = students.length;
  const totalFemale = students.filter((s) => s.gender === 'female').length;
  const totalMale = totalStudents - totalFemale;

  const examReport = useMemo(
    () => computeExamResultReport(students, scores, examPeriod),
    [students, scores, examPeriod]
  );

  const ageRows = useMemo(
    () => computeAgeReport(students, config.referenceYearForAge),
    [students, config.referenceYearForAge]
  );

  const povertySummary = useMemo(
    () => computePovertyReport(students),
    [students]
  );

  const poorStudents = useMemo(
    () => students.filter((s) => s.povertyStatus !== 'none'),
    [students]
  );

  const healthStudents = useMemo(
    () => students.filter((s) => s.healthStatus === 'has_issue'),
    [students]
  );

  const poorFemale = poorStudents.filter((s) => s.gender === 'female').length;
  const healthFemale = healthStudents.filter((s) => s.gender === 'female').length;
  const orphanCount = students.filter(
    (s) => s.orphanStatus && s.orphanStatus !== 'none'
  ).length;
  const migrantCount = students.filter(
    (s) => s.migrantStatus && s.migrantStatus !== 'none'
  ).length;
  const scholarshipCount = students.filter(
    (s) => s.scholarships && s.scholarships.length > 0
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            របាយការណ៍ស្ថិតិសិស្ស និងលទ្ធផលប្រឡង
          </h1>
          <div className="text-xs text-slate-500 mt-1">
            {config.schoolName} · {formatFullLocation(config)} · {config.gradeLevel} · ឆ្នាំសិក្សា {config.academicYear}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={examPeriod}
            onChange={(e) => setExamPeriod(e.target.value as ResultPeriod)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="ជ្រើសរើសកាលបរិច្ឆេទលទ្ធផលប្រឡង"
          >
            {RESULT_PERIODS.map((p) => (
              <option key={p.key} value={p.key}>
                លទ្ធផល៖ {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>បោះពុម្ពរបាយការណ៍</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportFullReportToExcel(students, scores, config, examPeriod)
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ទាញចេញ Excel (គ្រប់សន្លឹក)</span>
          </button>
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print-only text-center mb-4">
        <div className="text-sm font-bold">{config.schoolName}</div>
        <div className="text-xs text-slate-700">{formatFullLocation(config)}</div>
        <div className="text-base font-bold mt-1">
          របាយការណ៍ស្ថិតិសិស្ស និងលទ្ធផលប្រឡង ({examReport.periodLabel})
        </div>
        <div className="text-xs mt-0.5">
          {config.gradeLevel} · ឆ្នាំសិក្សា {config.academicYear} · គ្រូបន្ទុកថ្នាក់៖ {config.teacherName}
        </div>
      </div>

      {/* Top Statistical Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              សិស្សក្នុងបញ្ជី / គង់វង្ស
            </span>
            <Users className="w-4 h-4 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
            {totalStudents} / {examReport.activeCount} នាក់
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono-num">
            ស្រី {totalFemale} នាក់ · គង់វង្សស្រី {examReport.activeFemale} នាក់
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              សិស្សបោះបង់ការសិក្សា
            </span>
            <UserMinus className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-rose-700">
            {examReport.dropoutCount} នាក់
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono-num">
            ស្រី {examReport.dropoutFemale} នាក់ · ប្រុស{' '}
            {examReport.dropoutCount - examReport.dropoutFemale} នាក់
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              លទ្ធផលជាប់ ({examReport.periodLabel})
            </span>
            <GraduationCap className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-emerald-700">
            {examReport.passedCount} / {examReport.examinedCount} នាក់
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono-num">
            ជាប់ស្រី {examReport.passedFemale} នាក់ · អត្រាជាប់ {examReport.passRate}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              ក្រីក្រ និងបញ្ហាសុខភាព
            </span>
            <HeartPulse className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
            {poorStudents.length} / {healthStudents.length} នាក់
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono-num">
            ក្រីក្រស្រី {poorFemale} · សុខភាពស្រី {healthFemale}
          </div>
        </div>
      </div>

      {/* SECTION 1: Exam Results Report (Dropout + Letter Grades A-F + Quality Levels) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              ១. របាយការណ៍លទ្ធផលប្រឡង និងការបោះបង់ការសិក្សា ({examReport.periodLabel})
            </h2>
            <div className="text-xs text-slate-500 mt-0.5">
              ស្ថិតិសិស្សតាមនិទ្ទេស A, B, C, D, E, F · កម្រិតគុណភាព ល្អ ល្អបង្គួរ មធ្យម ខ្សោយ · និងសិស្សបោះបង់
            </div>
          </div>
          <div className="text-xs font-mono-num text-slate-600">
            បានប្រឡង {examReport.examinedCount} នាក់ · ជាប់ {examReport.passedCount} · ធ្លាក់ {examReport.failedCount}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Letter Grades A - F */}
          <div className="p-5">
            <div className="text-xs font-bold text-slate-800 mb-3">
              ក. ចំនួនសិស្សតាមនិទ្ទេស (A, B, C, D, E, F)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">និទ្ទេស</th>
                    <th className="py-2.5 px-3">កម្រិតពិន្ទុ</th>
                    <th className="py-2.5 px-3 text-right">សរុប</th>
                    <th className="py-2.5 px-3 text-right">ប្រុស</th>
                    <th className="py-2.5 px-3 text-right">ស្រី</th>
                    <th className="py-2.5 px-3 text-right">ភាគរយ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {examReport.letterGrades.map((row) => (
                    <tr key={row.grade} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        <span className="font-mono-num font-bold text-blue-800 mr-1.5">
                          {row.grade}
                        </span>
                        <span className="text-xs font-normal text-slate-600">
                          ({row.label})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-xs text-slate-600">
                        {row.rangeLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-slate-900">
                        {row.total}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                        {row.male}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                        {row.female}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs text-slate-700">
                        {row.percent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50 font-bold text-xs text-slate-900">
                    <td className="py-2.5 px-3" colSpan={2}>
                      សរុបសិស្សបានប្រឡង
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {examReport.examinedCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {examReport.examinedCount - examReport.examinedFemale}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {examReport.examinedFemale}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Quality Mentions (ល្អ, ល្អបង្គួរ, មធ្យម, ខ្សោយ) */}
          <div className="p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-slate-800 mb-3">
                ខ. ចំនួនសិស្សតាមចំណាត់ថ្នាក់គុណភាព (ល្អ · ល្អបង្គួរ · មធ្យម · ខ្សោយ)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">កម្រិតគុណភាព</th>
                      <th className="py-2.5 px-3">កម្រិតពិន្ទុ</th>
                      <th className="py-2.5 px-3 text-right">សរុប</th>
                      <th className="py-2.5 px-3 text-right">ប្រុស</th>
                      <th className="py-2.5 px-3 text-right">ស្រី</th>
                      <th className="py-2.5 px-3 text-right">ភាគរយ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {examReport.qualityMentions.map((row) => (
                      <tr key={row.mention} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {row.mention}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num text-xs text-slate-600">
                          {row.rangeLabel}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-bold text-slate-900">
                          {row.total}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                          {row.male}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                          {row.female}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-xs text-slate-700">
                          {row.percent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Visual Summary Bars for Quality */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="text-xs font-semibold text-slate-700">
                សមាមាត្រលទ្ធផលតាមកម្រិតគុណភាព
              </div>
              {examReport.qualityMentions.map((row) => (
                <div key={row.mention} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.mention}</span>
                    <span className="font-mono-num text-slate-600">
                      {row.total} នាក់ ({row.percent}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        row.mention === 'ល្អ'
                          ? 'bg-emerald-600'
                          : row.mention === 'ល្អបង្គួរ'
                          ? 'bg-blue-700'
                          : row.mention === 'មធ្យម'
                          ? 'bg-amber-600'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Dropout Students Sub-table */}
        <div className="border-t border-slate-200">
          <div className="px-6 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              គ. បញ្ជីឈ្មោះសិស្សបោះបង់ការសិក្សា (សរុប {examReport.dropoutCount} នាក់ · ស្រី {examReport.dropoutFemale} នាក់)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-12">ល.រ</th>
                  <th className="py-2.5 px-4 w-20">អត្តលេខ</th>
                  <th className="py-2.5 px-4">គោត្តនាម និងនាម</th>
                  <th className="py-2.5 px-4 w-16">ភេទ</th>
                  <th className="py-2.5 px-4 text-right w-16">អាយុ</th>
                  <th className="py-2.5 px-4 w-28">ថ្ងៃបោះបង់</th>
                  <th className="py-2.5 px-4">មូលហេតុបោះបង់ការសិក្សា</th>
                  <th className="py-2.5 px-4">អាណាព្យាបាល / ទូរស័ព្ទ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {examReport.dropoutStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500 text-xs">
                      មិនមានសិស្សបោះបង់ការសិក្សាទេ
                    </td>
                  </tr>
                ) : (
                  examReport.dropoutStudents.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-num text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-xs text-slate-600">
                        {s.studentCode}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {s.fullName}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {formatGender(s.gender)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-slate-700">
                        {calculateAge(s.dob, config.referenceYearForAge)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-xs text-slate-600">
                        {s.dropoutDate || '-'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-rose-700 font-medium">
                        {s.dropoutReason || 'មិនបានបញ្ជាក់'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {s.guardianName || '-'}{' '}
                        {s.guardianPhone ? (
                          <span className="font-mono-num">({s.guardianPhone})</span>
                        ) : (
                          ''
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 2: Students by Age Report */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              ២. របាយការណ៍ចំនួនសិស្សតាមអាយុ (គិតត្រឹមឆ្នាំ {config.referenceYearForAge})
            </h2>
            <div className="text-xs text-slate-500 mt-0.5">
              បំបែកតាមអាយុ ភេទប្រុស និងភេទស្រី (រួមទាំងបញ្ជីសរុប)
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">អាយុ (ឆ្នាំ)</th>
                <th className="py-3 px-4 text-right">ចំនួនសិស្សប្រុស</th>
                <th className="py-3 px-4 text-right">ចំនួនសិស្សស្រី</th>
                <th className="py-3 px-4 text-right">សិស្សសរុប</th>
                <th className="py-3 px-4 w-56">សមាមាត្រ (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {ageRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    មិនមានទិន្នន័យសិស្សទេ
                  </td>
                </tr>
              ) : (
                ageRows.map((row) => {
                  const pct =
                    totalStudents > 0
                      ? Math.round((row.total / totalStudents) * 100)
                      : 0;
                  return (
                    <tr key={row.age} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900 font-mono-num">
                        {row.age} ឆ្នាំ
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                        {row.male}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                        {row.female}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900">
                        {row.total}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-700 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-xs text-slate-600 w-10 text-right">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 font-bold text-sm text-slate-900">
                <td className="py-3 px-4">សរុបរួម</td>
                <td className="py-3 px-4 text-right font-mono-num">{totalMale}</td>
                <td className="py-3 px-4 text-right font-mono-num">{totalFemale}</td>
                <td className="py-3 px-4 text-right font-mono-num">{totalStudents}</td>
                <td className="py-3 px-4 text-right font-mono-num text-xs">100%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* SECTION 3: Poverty Report */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">
            ៣. របាយការណ៍ចំនួនសិស្សក្រីក្រ និងគ្រួសារងាយរងគ្រោះ
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-4">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2 px-2">ប្រភេទស្ថានភាព</th>
                  <th className="py-2 px-2 text-right">សរុប</th>
                  <th className="py-2 px-2 text-right">ស្រី</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {povertySummary.map((p) => (
                  <tr key={p.status}>
                    <td className="py-2.5 px-2 font-medium text-slate-800">
                      {p.label}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-slate-900">
                      {p.total}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-slate-600">
                      {p.female}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-2 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-12">ល.រ</th>
                  <th className="py-2.5 px-4">គោត្តនាម និងនាម</th>
                  <th className="py-2.5 px-4">ភេទ</th>
                  <th className="py-2.5 px-4 text-right">អាយុ</th>
                  <th className="py-2.5 px-4">ស្ថានភាពគ្រួសារ / អាហារូបករណ៍</th>
                  <th className="py-2.5 px-4">អាណាព្យាបាល / ទូរស័ព្ទ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {poorStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      មិនមានសិស្សស្ថិតក្នុងស្ថានភាពក្រីក្រទេ
                    </td>
                  </tr>
                ) : (
                  poorStudents.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-num text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {s.fullName}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {formatGender(s.gender)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-slate-700">
                        {calculateAge(s.dob, config.referenceYearForAge)}
                      </td>
                      <td className="py-2.5 px-4 text-xs">
                        <div className="font-semibold text-amber-700">
                          {formatPovertyStatus(s.povertyStatus)}
                        </div>
                        {s.scholarships && s.scholarships.length > 0 && (
                          <div className="text-slate-600 mt-0.5">
                            អាហារូបករណ៍៖ {formatScholarships(s.scholarships, s.scholarshipOther)}
                          </div>
                        )}
                        {s.orphanStatus && s.orphanStatus !== 'none' && (
                          <div className="text-slate-500">{formatOrphanStatus(s.orphanStatus)}</div>
                        )}
                        {s.migrantStatus && s.migrantStatus !== 'none' && (
                          <div className="text-slate-500">{formatMigrantStatus(s.migrantStatus)}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {s.guardianName || '-'}{' '}
                        {s.guardianPhone ? `(${s.guardianPhone})` : ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-3 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center gap-6 text-xs text-slate-700 font-mono-num">
          <span>សិស្សកំព្រា៖ <strong>{orphanCount} នាក់</strong></span>
          <span>គ្រួសារចំណាកស្រុក៖ <strong>{migrantCount} នាក់</strong></span>
          <span>ទទួលអាហារូបករណ៍៖ <strong>{scholarshipCount} នាក់</strong></span>
        </div>
      </div>

      {/* SECTION 4: Health Issues Report */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              ៤. របាយការណ៍ចំនួនសិស្សមានបញ្ហាសុខភាព
            </h2>
            <div className="text-xs text-slate-500 mt-0.5 font-mono-num">
              សរុប {healthStudents.length} នាក់ · ស្រី {healthFemale} នាក់
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">ល.រ</th>
                <th className="py-3 px-4 w-20">អត្តលេខ</th>
                <th className="py-3 px-4">គោត្តនាម និងនាម</th>
                <th className="py-3 px-4 w-16">ភេទ</th>
                <th className="py-3 px-4 text-right w-20">អាយុ</th>
                <th className="py-3 px-4">ប្រភេទបញ្ហាសុខភាព / កំណត់ចំណាំ</th>
                <th className="py-3 px-4">អាណាព្យាបាល / លេខទំនាក់ទំនង</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {healthStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    មិនមានសិស្សមានបញ្ហាសុខភាពទេ
                  </td>
                </tr>
              ) : (
                healthStudents.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-num text-xs text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-slate-600">
                      {s.studentCode}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {s.fullName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {formatGender(s.gender)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                      {calculateAge(s.dob, config.referenceYearForAge)}
                    </td>
                    <td className="py-3 px-4 text-rose-700 font-medium text-xs">
                      {s.healthNote || 'មានបញ្ហាសុខភាព'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {s.guardianName || '-'}{' '}
                      {s.guardianPhone ? (
                        <span className="font-mono-num">({s.guardianPhone})</span>
                      ) : (
                        ''
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
