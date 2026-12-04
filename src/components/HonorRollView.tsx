import React, { useMemo, useState } from 'react';
import {
  Award,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import {
  ClassConfig,
  ResultPeriod,
  ScoreBook,
  Student,
} from '../types/classroom';
import {
  computePeriodResults,
  formatFullLocation,
  formatGender,
  getPeriodLabel,
  RESULT_PERIODS,
} from '../utils/calculations';
import { exportHonorRollToExcel } from '../utils/excel';

interface HonorRollViewProps {
  students: Student[];
  scores: ScoreBook;
  config: ClassConfig;
}

export const HonorRollView: React.FC<HonorRollViewProps> = ({
  students,
  scores,
  config,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<ResultPeriod>('annual');
  const [topCount, setTopCount] = useState<number>(5);

  const ranked = useMemo(
    () =>
      computePeriodResults(students, scores, selectedPeriod).filter(
        (r) => r.rank > 0
      ),
    [students, scores, selectedPeriod]
  );

  const honorees = ranked.slice(0, topCount);
  const periodLabel = getPeriodLabel(selectedPeriod);

  const getRankAccent = (rank: number) => {
    if (rank === 1) return 'border-amber-400 bg-amber-50/40';
    if (rank === 2) return 'border-slate-300 bg-slate-50/60';
    if (rank === 3) return 'border-orange-300 bg-orange-50/30';
    return 'border-slate-200 bg-white';
  };

  return (
    <div className="space-y-5">
      {/* Control bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            តារាងកិត្តិយសប្រចាំថ្នាក់
          </h1>
          <div className="text-xs text-slate-500 mt-1">
            បង្ហាញសិស្សពូកែជ័យលាភីតាមខែ ឆមាស និងដំណាច់ឆ្នាំ · អាចបោះពុម្ពបិទផ្សាយក្នុងថ្នាក់រៀន
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as ResultPeriod)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {RESULT_PERIODS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[3, 5, 10].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTopCount(n)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap font-mono-num ${
                  topCount === n
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                កំពូល {n} នាក់
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>បោះពុម្ពតារាង</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportHonorRollToExcel(
                students,
                scores,
                selectedPeriod,
                topCount,
                config
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ទាញចេញ Excel</span>
          </button>
        </div>
      </div>

      {/* Printable Official Honor Roll Board */}
      <div className="bg-white border border-slate-200 rounded-xl p-8 md:p-10 print-full-width">
        {/* Official Kingdom of Cambodia Header */}
        <div className="text-center space-y-1.5 border-b border-slate-200 pb-6">
          <div className="font-moul text-sm md:text-base text-slate-900">
            ព្រះរាជាណាចក្រកម្ពុជា
          </div>
          <div className="font-moul text-xs md:text-sm text-slate-800">
            ជាតិ សាសនា ព្រះមហាក្សត្រ
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-600 text-left gap-2">
            <div>
              <div className="font-semibold text-slate-800">
                {config.schoolName}
              </div>
              <div>{formatFullLocation(config)}</div>
            </div>
            <div className="sm:text-right">
              <div className="font-semibold text-slate-800">
                {config.gradeLevel}
              </div>
              <div>ឆ្នាំសិក្សា {config.academicYear}</div>
            </div>
          </div>

          <div className="pt-4">
            <h2 className="font-moul text-xl md:text-2xl text-blue-900">
              តារាងកិត្តិយស
            </h2>
            <div className="text-sm font-semibold text-amber-700 mt-1">
              ចំណាត់ថ្នាក់សិស្សពូកែប្រចាំ {periodLabel}
            </div>
          </div>
        </div>

        {/* Honoree Cards */}
        {honorees.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            មិនទាន់មានទិន្នន័យពិន្ទុសម្រាប់ {periodLabel} នៅឡើយទេ
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {/* Top 3 Showcase */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {honorees.slice(0, 3).map((item) => (
                <div
                  key={item.student.id}
                  className={`border rounded-xl p-5 text-center space-y-2 ${getRankAccent(
                    item.rank
                  )}`}
                >
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-slate-200 mx-auto">
                    <Award
                      className={`w-5 h-5 ${
                        item.rank === 1
                          ? 'text-amber-600'
                          : item.rank === 2
                          ? 'text-slate-600'
                          : 'text-orange-600'
                      }`}
                    />
                  </div>
                  <div className="text-xs font-bold font-mono-num text-amber-800">
                    ចំណាត់ថ្នាក់លេខ {item.rank}
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {item.student.fullName}
                  </div>
                  <div className="text-xs text-slate-600 font-mono-num">
                    អត្តលេខ {item.student.studentCode} · ភេទ{' '}
                    {formatGender(item.student.gender)}
                  </div>
                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-around text-xs">
                    <div>
                      <div className="text-slate-500">ពិន្ទុសរុប</div>
                      <div className="font-mono-num font-bold text-slate-900 text-sm">
                        {item.totalScore.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">មធ្យមភាគ</div>
                      <div className="font-mono-num font-bold text-blue-800 text-sm">
                        {item.average.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">និទ្ទេស</div>
                      <div className="font-semibold text-emerald-700 text-sm">
                        {item.mention}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Full Honor Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 w-28">ចំណាត់ថ្នាក់</th>
                    <th className="py-3 px-4 w-24">អត្តលេខ</th>
                    <th className="py-3 px-4">គោត្តនាម និងនាម</th>
                    <th className="py-3 px-4 w-20">ភេទ</th>
                    <th className="py-3 px-4 text-right">ពិន្ទុសរុប</th>
                    <th className="py-3 px-4 text-right">មធ្យមភាគ</th>
                    <th className="py-3 px-4 text-center">និទ្ទេស</th>
                    <th className="py-3 px-4">គុណភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {honorees.map((item) => (
                    <tr key={item.student.id}>
                      <td className="py-3 px-4 font-mono-num font-bold text-amber-700">
                        លេខ {item.rank}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-slate-500 text-xs">
                        {item.student.studentCode}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {item.student.fullName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {formatGender(item.student.gender)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                        {item.totalScore.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-blue-800">
                        {item.average.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center font-mono-num font-bold text-blue-800">
                        {item.letterGrade}
                      </td>
                      <td className="py-3 px-4 font-semibold text-emerald-700 text-xs">
                        {item.mention}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Signature footer for print */}
            <div className="pt-8 flex flex-col sm:flex-row justify-between gap-6 text-xs text-slate-700">
              <div className="text-center sm:text-left">
                <div>បានឃើញ និងឯកភាព</div>
                <div className="font-semibold mt-1">នាយកសាលា</div>
              </div>
              <div className="text-center sm:text-right">
                <div>
                  {config.district}, ថ្ងៃទី....... ខែ............. ឆ្នាំ ២០២៦
                </div>
                <div className="font-semibold mt-1">គ្រូបន្ទុកថ្នាក់</div>
                <div className="mt-8 font-bold text-slate-900">
                  {config.teacherName}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
