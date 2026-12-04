import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AttendanceBook,
  AttendanceStatus,
  ClassConfig,
  Student,
} from '../types/classroom';
import {
  computeAttendanceSummary,
  formatGender,
  isStudentActive,
  MONTHS_FOR_ATTENDANCE,
} from '../utils/calculations';
import { exportAttendanceToExcel } from '../utils/excel';

interface AttendanceViewProps {
  students: Student[];
  attendance: AttendanceBook;
  config: ClassConfig;
  onSetAttendance: (
    date: string,
    studentId: string,
    status: AttendanceStatus,
    note?: string
  ) => void;
  onMarkAllPresent: (date: string) => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  students,
  attendance,
  config,
  onSetAttendance,
  onMarkAllPresent,
}) => {
  const [mode, setMode] = useState<'daily' | 'summary'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const existingDates = Object.keys(attendance).sort();
    return existingDates[existingDates.length - 1] || new Date().toISOString().split('T')[0];
  });
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  const activeStudents = useMemo(
    () => students.filter((s) => isStudentActive(s)),
    [students]
  );

  const dayRecord = attendance[selectedDate] || {};

  const dailyStats = useMemo(() => {
    let present = 0;
    let excused = 0;
    let unexcused = 0;
    let late = 0;
    let unmarked = 0;

    for (const s of activeStudents) {
      const st = dayRecord[s.id]?.status;
      if (st === 'present') present += 1;
      else if (st === 'excused') excused += 1;
      else if (st === 'unexcused') unexcused += 1;
      else if (st === 'late') late += 1;
      else unmarked += 1;
    }

    return { present, excused, unexcused, late, unmarked };
  }, [activeStudents, dayRecord]);

  const monthFilterPrefix = selectedMonth === 'all' ? undefined : selectedMonth;
  const monthLabel =
    selectedMonth === 'all'
      ? 'ទាំងអស់'
      : MONTHS_FOR_ATTENDANCE.find((m) => m.key === selectedMonth)?.label ||
        selectedMonth;

  const summaryRows = useMemo(
    () => computeAttendanceSummary(activeStudents, attendance, monthFilterPrefix),
    [activeStudents, attendance, monthFilterPrefix]
  );

  const recordedDates = useMemo(
    () => Object.keys(attendance).sort().reverse(),
    [attendance]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">ចុះវត្តមានសិស្សប្រចាំថ្ងៃ</h1>
          <div className="text-xs text-slate-500 mt-1">
            កត់ត្រាវត្តមាន មានច្បាប់ អត់ច្បាប់ និងមកយឺត រួមទាំងសង្ខេបប្រចាំខែ
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('daily')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'daily'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ចុះវត្តមានប្រចាំថ្ងៃ
            </button>
            <button
              type="button"
              onClick={() => setMode('summary')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'summary'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              តារាងសរុបវត្តមាន
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              exportAttendanceToExcel(
                students,
                attendance,
                monthFilterPrefix,
                monthLabel,
                config
              )
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>ទាញចេញ Excel</span>
          </button>
        </div>
      </div>

      {mode === 'daily' ? (
        <>
          {/* Daily controls */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  កាលបរិច្ឆេទសិក្សា
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              {recordedDates.length > 0 && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    ថ្ងៃដែលបានកត់ត្រារួច
                  </label>
                  <select
                    value={recordedDates.includes(selectedDate) ? selectedDate : ''}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    className="px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- ជ្រើសរើសថ្ងៃ --</option>
                    {recordedDates.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="text-xs text-slate-600 font-mono-num">
                មានវត្តមាន <strong className="text-emerald-700">{dailyStats.present}</strong> · ច្បាប់{' '}
                <strong className="text-amber-700">{dailyStats.excused}</strong> · អត់ច្បាប់{' '}
                <strong className="text-rose-700">{dailyStats.unexcused}</strong> · មកយឺត{' '}
                <strong className="text-blue-700">{dailyStats.late}</strong>
              </div>

              <button
                type="button"
                onClick={() => onMarkAllPresent(selectedDate)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <CheckCheck className="w-4 h-4" />
                <span>ដាក់មានវត្តមានទាំងអស់</span>
              </button>
            </div>
          </div>

          {/* Daily Roll Call Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 w-12">ល.រ</th>
                    <th className="py-3 px-4 w-20">អត្តលេខ</th>
                    <th className="py-3 px-4 min-w-[160px]">គោត្តនាម និងនាម</th>
                    <th className="py-3 px-4 w-16">ភេទ</th>
                    <th className="py-3 px-4 min-w-[340px]">ស្ថានភាពវត្តមាន</th>
                    <th className="py-3 px-4 min-w-[200px]">មូលហេតុ / កំណត់ចំណាំ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeStudents.map((student, idx) => {
                    const entry = dayRecord[student.id];
                    const status = entry?.status;
                    const note = entry?.note || '';

                    const statuses: {
                      key: AttendanceStatus;
                      label: string;
                      activeClass: string;
                    }[] = [
                      {
                        key: 'present',
                        label: 'មានវត្តមាន',
                        activeClass: 'bg-emerald-600 text-white border-emerald-600',
                      },
                      {
                        key: 'excused',
                        label: 'ច្បាប់',
                        activeClass: 'bg-amber-600 text-white border-amber-600',
                      },
                      {
                        key: 'unexcused',
                        label: 'អត់ច្បាប់',
                        activeClass: 'bg-rose-600 text-white border-rose-600',
                      },
                      {
                        key: 'late',
                        label: 'មកយឺត',
                        activeClass: 'bg-blue-600 text-white border-blue-600',
                      },
                    ];

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono-num text-slate-500 text-xs">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-mono-num text-slate-600 text-xs">
                          {student.studentCode}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {student.fullName}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {formatGender(student.gender)}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-1.5">
                            {statuses.map((opt) => {
                              const active = status === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() =>
                                    onSetAttendance(selectedDate, student.id, opt.key, note)
                                  }
                                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                    active
                                      ? opt.activeClass
                                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            placeholder="កំណត់ចំណាំ..."
                            value={note}
                            onChange={(e) =>
                              onSetAttendance(
                                selectedDate,
                                student.id,
                                status || 'present',
                                e.target.value
                              )
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Summary filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-700">
                ជ្រើសរើសខែសម្រាប់សរុប៖
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="all">គ្រប់ខែទាំងអស់ (ប្រចាំឆ្នាំ)</option>
                {MONTHS_FOR_ATTENDANCE.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-xs text-slate-500 font-mono-num">
              ចំនួនថ្ងៃបានកត់ត្រាសរុប៖{' '}
              {
                Object.keys(attendance).filter((d) =>
                  monthFilterPrefix ? d.startsWith(monthFilterPrefix) : true
                ).length
              }{' '}
              ថ្ងៃ
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 w-12">ល.រ</th>
                    <th className="py-3 px-4 w-20">អត្តលេខ</th>
                    <th className="py-3 px-4">គោត្តនាម និងនាម</th>
                    <th className="py-3 px-4 w-16">ភេទ</th>
                    <th className="py-3 px-4 text-right">មានវត្តមាន</th>
                    <th className="py-3 px-4 text-right">ច្បាប់</th>
                    <th className="py-3 px-4 text-right">អត់ច្បាប់</th>
                    <th className="py-3 px-4 text-right">មកយឺត</th>
                    <th className="py-3 px-4 text-right">សរុបថ្ងៃ</th>
                    <th className="py-3 px-4 text-right">អត្រាវត្តមាន</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {summaryRows.map((row, idx) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-num text-slate-500 text-xs">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-slate-600 text-xs">
                        {row.student.studentCode}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {row.student.fullName}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {formatGender(row.student.gender)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-emerald-700 font-medium">
                        {row.present}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-amber-700">
                        {row.excused}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-rose-700 font-medium">
                        {row.unexcused}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-blue-700">
                        {row.late}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-slate-700">
                        {row.totalRecorded}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num font-bold text-slate-900">
                        {row.rate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
