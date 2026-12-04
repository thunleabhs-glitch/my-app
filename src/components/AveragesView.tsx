import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Search,
} from 'lucide-react';
import {
  ClassConfig,
  ResultPeriod,
  ScoreBook,
  Student,
} from '../types/classroom';
import {
  computePeriodResults,
  formatGender,
  getPeriodLabel,
  RESULT_PERIODS,
  SUBJECTS,
} from '../utils/calculations';
import { exportAveragesToExcel } from '../utils/excel';

interface AveragesViewProps {
  students: Student[];
  scores: ScoreBook;
  config: ClassConfig;
}

export const AveragesView: React.FC<AveragesViewProps> = ({
  students,
  scores,
  config,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<ResultPeriod>('annual');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'rank' | 'code'>('rank');

  const results = useMemo(
    () => computePeriodResults(students, scores, selectedPeriod),
    [students, scores, selectedPeriod]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = results.filter(
      (r) =>
        !q ||
        r.student.fullName.toLowerCase().includes(q) ||
        r.student.studentCode.toLowerCase().includes(q)
    );
    if (sortBy === 'code') {
      return [...list].sort((a, b) =>
        a.student.studentCode.localeCompare(b.student.studentCode)
      );
    }
    return list;
  }, [results, search, sortBy]);

  const withScores = results.filter((r) => r.subjectCount > 0);
  const passedCount = withScores.filter((r) => r.passed).length;
  const passedFemale = withScores.filter(
    (r) => r.passed && r.student.gender === 'female'
  ).length;
  const classAvg =
    withScores.length > 0
      ? (
          withScores.reduce((sum, r) => sum + r.average, 0) / withScores.length
        ).toFixed(2)
      : '0.00';

  const periodLabel = getPeriodLabel(selectedPeriod);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            តារាងមធ្យមភាគ និងចំណាត់ថ្នាក់សិស្ស
          </h1>
          <div className="text-xs text-slate-500 mt-1 font-mono-num">
            {periodLabel} · មធ្យមភាគថ្នាក់ {classAvg} · ជាប់មធ្យមភាគ {passedCount}/{withScores.length} នាក់ (ស្រី {passedFemale} នាក់)
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>បោះពុម្ព</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportAveragesToExcel(students, scores, selectedPeriod, config)
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ទាញចេញ Excel</span>
          </button>
        </div>
      </div>

      {/* Period & Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          {RESULT_PERIODS.map((p) => {
            const active = selectedPeriod === p.key;
            const isSpecial = p.group !== 'month';
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setSelectedPeriod(p.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  active
                    ? p.group === 'annual'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : p.group === 'semester'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-blue-700 text-white border-blue-700'
                    : isSpecial
                    ? 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកឈ្មោះ ឬអត្តលេខ..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setSortBy('rank')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                sortBy === 'rank'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              តម្រៀបតាមចំណាត់ថ្នាក់
            </button>
            <button
              type="button"
              onClick={() => setSortBy('code')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                sortBy === 'code'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              តម្រៀបតាមអត្តលេខ
            </button>
          </div>
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print-only text-center mb-4">
        <div className="text-sm font-bold">{config.schoolName}</div>
        <div className="text-base font-bold mt-1">
          តារាងស្រង់មធ្យមភាគ និងចំណាត់ថ្នាក់សិស្ស ({periodLabel})
        </div>
        <div className="text-xs mt-0.5">
          {config.gradeLevel} · ឆ្នាំសិក្សា {config.academicYear}
        </div>
      </div>

      {/* Averages Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print-full-width">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3 w-12">ល.រ</th>
                <th className="py-3 px-3 w-20">អត្តលេខ</th>
                <th className="py-3 px-3 min-w-[155px]">គោត្តនាម និងនាម</th>
                <th className="py-3 px-3 w-14">ភេទ</th>
                {SUBJECTS.map((s) => (
                  <th key={s.key} className="py-3 px-2 text-right">
                    {s.shortLabel}
                  </th>
                ))}
                {selectedPeriod === 'annual' && (
                  <>
                    <th className="py-3 px-2 text-right">ឆមាស១</th>
                    <th className="py-3 px-2 text-right">ឆមាស២</th>
                  </>
                )}
                <th className="py-3 px-3 text-right">សរុប</th>
                <th className="py-3 px-3 text-right">មធ្យមភាគ</th>
                <th className="py-3 px-3 text-center">ចំណាត់ថ្នាក់</th>
                <th className="py-3 px-3 text-center">និទ្ទេស</th>
                <th className="py-3 px-3">គុណភាព</th>
                <th className="py-3 px-3">លទ្ធផល</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={selectedPeriod === 'annual' ? 18 : 16}
                    className="py-10 text-center text-slate-500"
                  >
                    មិនមានទិន្នន័យសិស្សទេ
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((row, idx) => (
                  <tr key={row.student.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono-num text-slate-500 text-xs">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-600 text-xs">
                      {row.student.studentCode}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {row.student.fullName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-xs">
                      {formatGender(row.student.gender)}
                    </td>
                    {SUBJECTS.map((s) => {
                      const val = row.subjectScores[s.key];
                      return (
                        <td
                          key={s.key}
                          className="py-2.5 px-2 text-right font-mono-num text-xs text-slate-700"
                        >
                          {val !== null ? val.toFixed(2) : '-'}
                        </td>
                      );
                    })}
                    {selectedPeriod === 'annual' && (
                      <>
                        <td className="py-2.5 px-2 text-right font-mono-num text-xs text-slate-600">
                          {(row.sem1Average ?? 0).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num text-xs text-slate-600">
                          {(row.sem2Average ?? 0).toFixed(2)}
                        </td>
                      </>
                    )}
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-700">
                      {row.subjectCount > 0 ? row.totalScore.toFixed(2) : '-'}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-num font-bold ${
                        row.subjectCount === 0
                          ? 'text-slate-400'
                          : row.average >= 5
                          ? 'text-blue-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {row.subjectCount > 0 ? row.average.toFixed(2) : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num font-bold text-slate-900">
                      {row.rank > 0 ? `ទី ${row.rank}` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num font-bold text-blue-800">
                      {row.letterGrade}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-slate-700">
                      {row.mention}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-semibold">
                      {row.subjectCount === 0 ? (
                        <span className="text-slate-400">-</span>
                      ) : row.passed ? (
                        <span className="text-emerald-700">ជាប់</span>
                      ) : (
                        <span className="text-rose-700">ធ្លាក់</span>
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
