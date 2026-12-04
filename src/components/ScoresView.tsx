import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import {
  ClassConfig,
  ScoreBook,
  ScorePeriod,
  Student,
  SubjectKey,
  SubjectScores,
} from '../types/classroom';
import {
  computePeriodResults,
  formatGender,
  isStudentActive,
  round2,
  SCORE_PERIODS,
  SUBJECTS,
} from '../utils/calculations';
import {
  downloadScoreTemplate,
  exportAveragesToExcel,
  parseScoresExcel,
} from '../utils/excel';

interface ScoresViewProps {
  students: Student[];
  scores: ScoreBook;
  config: ClassConfig;
  onUpdateScore: (
    studentId: string,
    period: ScorePeriod,
    subject: SubjectKey,
    value: number | undefined
  ) => void;
  onBulkImportScores: (
    period: ScorePeriod,
    entries: { studentId: string; scores: SubjectScores }[]
  ) => void;
}

export const ScoresView: React.FC<ScoresViewProps> = ({
  students,
  scores,
  config,
  onUpdateScore,
  onBulkImportScores,
}) => {
  const [viewMode, setViewMode] = useState<'entry' | 'annual_summary'>('entry');
  const [selectedPeriod, setSelectedPeriod] = useState<ScorePeriod>('mar');
  const [importMessage, setImportMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => isStudentActive(s)),
    [students]
  );

  const periodObj = SCORE_PERIODS.find((p) => p.key === selectedPeriod);

  const handleScoreInput = (
    studentId: string,
    subject: SubjectKey,
    raw: string
  ) => {
    if (raw.trim() === '') {
      onUpdateScore(studentId, selectedPeriod, subject, undefined);
      return;
    }
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(0, Math.min(10, parsed));
    onUpdateScore(studentId, selectedPeriod, subject, round2(clamped));
  };

  const handleImportScoresFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setImportMessage('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const entries = await parseScoresExcel(file, students);
      if (entries.length === 0) {
        setImportMessage(
          'រកមិនឃើញទិន្នន័យពិន្ទុដែលត្រូវគ្នានឹងអត្តលេខ ឬឈ្មោះសិស្សទេ។'
        );
      } else {
        onBulkImportScores(selectedPeriod, entries);
        setImportMessage(
          `បាននាំចូលពិន្ទុសិស្សចំនួន ${entries.length} នាក់ សម្រាប់ ${periodObj?.label} ដោយជោគជ័យ។`
        );
      }
    } catch {
      setImportMessage('មិនអាចអានឯកសារ Excel បានទេ។');
    }
    e.target.value = '';
  };

  const annualResults = useMemo(
    () => computePeriodResults(students, scores, 'annual'),
    [students, scores]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            បញ្ចូលពិន្ទុប្រចាំខែ ឆមាស និងដំណាច់ឆ្នាំ
          </h1>
          <div className="text-xs text-slate-500 mt-1">
            មាត្រដ្ឋានពិន្ទុពី 0.00 ដល់ 10.00 ពិន្ទុ · រក្សាទុកដោយស្វ័យប្រវត្តិភ្លាមៗ
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('entry')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'entry'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              បញ្ចូលពិន្ទុ (ខែ / ឆមាស)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('annual_summary')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'annual_summary'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              សរុបពិន្ទុដំណាច់ឆ្នាំ
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'entry' ? (
        <>
          {/* Period selector & Excel Import/Export */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {SCORE_PERIODS.map((p) => {
                  const active = selectedPeriod === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        setSelectedPeriod(p.key);
                        setImportMessage('');
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        active
                          ? p.isExam
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-blue-700 text-white border-blue-700'
                          : p.isExam
                          ? 'bg-amber-50/70 text-amber-800 border-amber-200 hover:bg-amber-100'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadScoreTemplate(students, scores, selectedPeriod)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ទាញយកគំរូពិន្ទុ</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleImportScoresFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>នាំចូលពិន្ទុពី Excel</span>
                </button>
              </div>
            </div>

            {importMessage && (
              <div className="px-3.5 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800">
                {importMessage}
              </div>
            )}
          </div>

          {/* Inline Score Spreadsheet Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                តារាងបញ្ចូលពិន្ទុ៖ {periodObj?.label}
              </span>
              <span className="text-xs text-slate-500">
                {periodObj?.semester === 1 ? 'ឆមាសទី ១' : 'ឆមាសទី ២'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-3 w-12">ល.រ</th>
                    <th className="py-3 px-3 w-20">អត្តលេខ</th>
                    <th className="py-3 px-3 min-w-[160px]">គោត្តនាម និងនាម</th>
                    <th className="py-3 px-3 w-14">ភេទ</th>
                    {SUBJECTS.map((subj) => (
                      <th
                        key={subj.key}
                        className="py-3 px-2 text-center min-w-[96px]"
                      >
                        {subj.shortLabel}
                      </th>
                    ))}
                    <th className="py-3 px-3 text-right w-20">សរុប</th>
                    <th className="py-3 px-3 text-right w-24">មធ្យមភាគ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeStudents.map((student, idx) => {
                    const stScores = scores[student.id]?.[selectedPeriod] || {};
                    let total = 0;
                    let entered = 0;
                    for (const subj of SUBJECTS) {
                      const v = stScores[subj.key];
                      if (typeof v === 'number' && !Number.isNaN(v)) {
                        total += v;
                        entered += 1;
                      }
                    }
                    const avg = entered > 0 ? round2(total / SUBJECTS.length) : 0;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono-num text-slate-500 text-xs">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 font-mono-num text-slate-600 text-xs">
                          {student.studentCode}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-900">
                          {student.fullName}
                        </td>
                        <td className="py-2 px-3 text-slate-600 text-xs">
                          {formatGender(student.gender)}
                        </td>
                        {SUBJECTS.map((subj) => {
                          const val = stScores[subj.key];
                          return (
                            <td key={subj.key} className="py-1.5 px-2 text-center">
                              <input
                                type="number"
                                min={0}
                                max={10}
                                step="0.1"
                                value={val === undefined ? '' : val}
                                onChange={(e) =>
                                  handleScoreInput(
                                    student.id,
                                    subj.key,
                                    e.target.value
                                  )
                                }
                                placeholder="-"
                                className="w-20 px-2 py-1.5 text-center text-sm font-mono-num border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 bg-white"
                              />
                            </td>
                          );
                        })}
                        <td className="py-2 px-3 text-right font-mono-num text-slate-700">
                          {entered > 0 ? round2(total).toFixed(2) : '-'}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono-num font-bold ${
                            entered === 0
                              ? 'text-slate-400'
                              : avg >= 5
                              ? 'text-blue-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {entered > 0 ? avg.toFixed(2) : '-'}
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
        /* End-of-Year Annual Synthesis View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                លទ្ធផលពិន្ទុប្រចាំឆ្នាំ (រូបមន្ត៖ (ឆមាសទី ១ + ឆមាសទី ២) ÷ ២)
              </h2>
              <div className="text-xs text-slate-500 mt-0.5">
                គណនាដោយស្វ័យប្រវត្តិពីមធ្យមភាគប្រចាំខែ និងប្រឡងឆមាសទាំងពីរ
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                exportAveragesToExcel(students, scores, 'annual', config)
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>ទាញចេញ Excel ប្រចាំឆ្នាំ</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-12">ល.រ</th>
                  <th className="py-3 px-4 w-20">អត្តលេខ</th>
                  <th className="py-3 px-4 min-w-[160px]">គោត្តនាម និងនាម</th>
                  <th className="py-3 px-4 w-16">ភេទ</th>
                  <th className="py-3 px-4 text-right">មធ្យមភាគឆមាសទី ១</th>
                  <th className="py-3 px-4 text-right">មធ្យមភាគឆមាសទី ២</th>
                  <th className="py-3 px-4 text-right">មធ្យមភាគប្រចាំឆ្នាំ</th>
                  <th className="py-3 px-4 text-center">ចំណាត់ថ្នាក់</th>
                  <th className="py-3 px-4">និទ្ទេស</th>
                  <th className="py-3 px-4">លទ្ធផល</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {annualResults.map((row, idx) => (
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
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-700">
                      {(row.sem1Average ?? 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-700">
                      {(row.sem2Average ?? 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num font-bold text-blue-700">
                      {row.average.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono-num font-bold text-slate-900">
                      {row.rank > 0 ? `ទី ${row.rank}` : '-'}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-700">
                      {row.mention}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-semibold">
                      {row.subjectCount === 0 ? (
                        <span className="text-slate-400">-</span>
                      ) : row.passed ? (
                        <span className="text-emerald-700">ឡើងថ្នាក់</span>
                      ) : (
                        <span className="text-rose-700">ត្រួតថ្នាក់</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
