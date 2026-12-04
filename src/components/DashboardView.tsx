import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarCheck2,
  FileSpreadsheet,
  HeartPulse,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AttendanceBook,
  ClassConfig,
  ScoreBook,
  Student,
  TabId,
} from '../types/classroom';
import {
  computeAgeReport,
  computeAttendanceSummary,
  computePeriodResults,
  formatFullLocation,
  formatGender,
  formatPovertyStatus,
  isStudentActive,
} from '../utils/calculations';
import { exportFullReportToExcel } from '../utils/excel';

interface DashboardViewProps {
  students: Student[];
  scores: ScoreBook;
  attendance: AttendanceBook;
  config: ClassConfig;
  onNavigate: (tab: TabId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  students,
  scores,
  attendance,
  config,
  onNavigate,
}) => {
  const activeStudents = students.filter((s) => isStudentActive(s));
  const dropoutCount = students.length - activeStudents.length;
  const totalStudents = activeStudents.length;
  const femaleCount = activeStudents.filter((s) => s.gender === 'female').length;
  const maleCount = totalStudents - femaleCount;

  const poorStudents = activeStudents.filter((s) => s.povertyStatus !== 'none');
  const poorFemale = poorStudents.filter((s) => s.gender === 'female').length;

  const healthStudents = activeStudents.filter((s) => s.healthStatus === 'has_issue');
  const healthFemale = healthStudents.filter((s) => s.gender === 'female').length;

  const annualResults = computePeriodResults(students, scores, 'annual');
  const rankedWithScores = annualResults.filter((r) => r.subjectCount > 0);
  const classAvg =
    rankedWithScores.length > 0
      ? (
          rankedWithScores.reduce((sum, r) => sum + r.average, 0) /
          rankedWithScores.length
        ).toFixed(2)
      : '0.00';

  const passCount = rankedWithScores.filter((r) => r.passed).length;

  const attendanceSummary = computeAttendanceSummary(activeStudents, attendance);
  const avgAttendanceRate =
    attendanceSummary.length > 0
      ? Math.round(
          attendanceSummary.reduce((sum, a) => sum + a.rate, 0) /
            attendanceSummary.length
        )
      : 100;

  const ageReport = computeAgeReport(activeStudents, config.referenceYearForAge);
  const top5 = rankedWithScores.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            {config.schoolName} · {formatFullLocation(config)}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            សង្ខេបស្ថានភាពថ្នាក់រៀន {config.gradeLevel}
          </h1>
          <div className="text-sm text-slate-600 mt-1">
            ឆ្នាំសិក្សា {config.academicYear} · គ្រូបន្ទុកថ្នាក់៖ {config.teacherName}
            {dropoutCount > 0 ? ` · សិស្សបោះបង់ ${dropoutCount} នាក់` : ''}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('students')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-slate-600" />
            <span>ចុះឈ្មោះសិស្ស</span>
          </button>
          <button
            type="button"
            onClick={() => exportFullReportToExcel(students, scores, config)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ទាញចេញរបាយការណ៍ Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">សិស្សសរុបក្នុងថ្នាក់</span>
            <Users className="w-4 h-4 text-blue-700" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-num">
              {totalStudents}
            </span>
            <span className="text-sm text-slate-500">នាក់</span>
          </div>
          <div className="mt-2 text-xs text-slate-600 font-mono-num">
            ស្រី {femaleCount} នាក់ · ប្រុស {maleCount} នាក់
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">មធ្យមភាគរួមប្រចាំឆ្នាំ</span>
            <BookOpenCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-num">
              {classAvg}
            </span>
            <span className="text-sm text-slate-500">/ 10</span>
          </div>
          <div className="mt-2 text-xs text-slate-600 font-mono-num">
            ជាប់មធ្យមភាគ៖ {passCount} / {rankedWithScores.length} នាក់
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">សិស្សក្រីក្រ និងងាយរងគ្រោះ</span>
            <CalendarCheck2 className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-num">
              {poorStudents.length}
            </span>
            <span className="text-sm text-slate-500">នាក់</span>
          </div>
          <div className="mt-2 text-xs text-slate-600 font-mono-num">
            ស្រី {poorFemale} នាក់ · អត្រាវត្តមាន {avgAttendanceRate}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">សិស្សមានបញ្ហាសុខភាព</span>
            <HeartPulse className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-num">
              {healthStudents.length}
            </span>
            <span className="text-sm text-slate-500">នាក់</span>
          </div>
          <div className="mt-2 text-xs text-slate-600 font-mono-num">
            ស្រី {healthFemale} នាក់ · ត្រូវតាមដានយកចិត្តទុកដាក់
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Top 5 Honor Roll Preview */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">
                តារាងកិត្តិយសសង្ខេប (ប្រចាំឆ្នាំ)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('honor_roll')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>មើលតារាងកិត្តិយសពេញ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-20">ចំណាត់ថ្នាក់</th>
                  <th className="py-3 px-4">អត្តលេខ</th>
                  <th className="py-3 px-4">គោត្តនាម និងនាម</th>
                  <th className="py-3 px-4">ភេទ</th>
                  <th className="py-3 px-4 text-right">ឆមាសទី១</th>
                  <th className="py-3 px-4 text-right">ឆមាសទី២</th>
                  <th className="py-3 px-4 text-right">មធ្យមភាគឆ្នាំ</th>
                  <th className="py-3 px-4">និទ្ទេស</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {top5.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      មិនទាន់មានទិន្នន័យពិន្ទុនៅឡើយទេ
                    </td>
                  </tr>
                ) : (
                  top5.map((row) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold font-mono-num text-amber-700">
                        ទី {row.rank}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-slate-500 text-xs">
                        {row.student.studentCode}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {row.student.fullName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {formatGender(row.student.gender)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                        {(row.sem1Average ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                        {(row.sem2Average ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold font-mono-num text-blue-700">
                        {row.average.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-emerald-700">
                        {row.mention}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Age & Health / Poverty quick summary */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              ចំនួនសិស្សតាមអាយុ (ឆ្នាំ {config.referenceYearForAge})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>របាយការណ៍លម្អិត</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-5 flex-1 space-y-3">
            {ageReport.length === 0 ? (
              <div className="text-sm text-slate-500 text-center py-6">
                មិនមានទិន្នន័យសិស្ស
              </div>
            ) : (
              ageReport.map((row) => {
                const pct =
                  totalStudents > 0
                    ? Math.round((row.total / totalStudents) * 100)
                    : 0;
                return (
                  <div key={row.age} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        អាយុ {row.age} ឆ្នាំ
                      </span>
                      <span className="font-mono-num text-slate-600">
                        សរុប {row.total} នាក់ (ស្រី {row.female})
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/70 space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              សិស្សត្រូវយកចិត្តទុកដាក់ពិសេស
            </div>
            {healthStudents.slice(0, 3).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between text-xs text-slate-600"
              >
                <span className="truncate font-medium text-slate-800">
                  {s.fullName}
                </span>
                <span className="text-rose-700 truncate max-w-[160px]">
                  {s.healthNote || 'មានបញ្ហាសុខភាព'}
                </span>
              </div>
            ))}
            {poorStudents.length > 0 && (
              <div className="text-xs text-slate-500 pt-1">
                សិស្សក្រីក្រ៖ {poorStudents.map((s) => `${s.fullName} (${formatPovertyStatus(s.povertyStatus)})`).slice(0, 2).join(', ')}
                {poorStudents.length > 2 ? ` និង ${poorStudents.length - 2} នាក់ទៀត` : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick module shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-blue-300 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-sm font-bold text-slate-900">ចុះវត្តមានប្រចាំថ្ងៃ</div>
            <div className="text-xs text-slate-500 mt-0.5">
              កត់ត្រាវត្តមាន ច្បាប់ អត់ច្បាប់ និងមកយឺត
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('scores')}
          className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-blue-300 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-sm font-bold text-slate-900">បញ្ចូលពិន្ទុប្រចាំខែ / ឆមាស</div>
            <div className="text-xs text-slate-500 mt-0.5">
              បញ្ចូលពិន្ទុផ្ទាល់ ឬនាំចូលពីឯកសារ Excel
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('averages')}
          className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-blue-300 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-sm font-bold text-slate-900">តារាងមធ្យមភាគ និងចំណាត់ថ្នាក់</div>
            <div className="text-xs text-slate-500 mt-0.5">
              គណនាខែ ឆមាស និងប្រចាំឆ្នាំដោយស្វ័យប្រវត្តិ
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </div>
    </div>
  );
};
