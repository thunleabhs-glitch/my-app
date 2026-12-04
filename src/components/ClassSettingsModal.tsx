import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ClassConfig } from '../types/classroom';

interface ClassSettingsModalProps {
  config: ClassConfig;
  canEditSchool: boolean;
  onSave: (updated: ClassConfig) => Promise<void>;
  onClose: () => void;
}

export const ClassSettingsModal: React.FC<ClassSettingsModalProps> = ({
  config,
  canEditSchool,
  onSave,
  onClose,
}) => {
  const [form, setForm] = useState<ClassConfig>(config);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចរក្សាទុកការកំណត់បានទេ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            កំណត់ព័ត៌មានសាលា និងថ្នាក់រៀន
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!canEditSchool && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
              ព័ត៌មានសាលារៀន (ឈ្មោះសាលា និងទីតាំង) ត្រូវបានគ្រប់គ្រងដោយគណនីសាលារៀន ឬអ្នកគ្រប់គ្រងប្រព័ន្ធ។ លោកគ្រូ/អ្នកគ្រូអាចកែប្រែព័ត៌មានថ្នាក់រៀនខាងក្រោមបាន។
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ឈ្មោះសាលាបឋមសិក្សា
              </label>
              <input
                type="text"
                required
                disabled={!canEditSchool}
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ភូមិ
              </label>
              <input
                type="text"
                disabled={!canEditSchool}
                placeholder="ឧ. ភូមិវត្តបូព៌"
                value={form.village || ''}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ឃុំ / សង្កាត់
              </label>
              <input
                type="text"
                disabled={!canEditSchool}
                placeholder="ឧ. សង្កាត់សាលាកំរើក"
                value={form.commune || ''}
                onChange={(e) => setForm({ ...form, commune: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ស្រុក / ក្រុង / ខណ្ឌ
              </label>
              <input
                type="text"
                disabled={!canEditSchool}
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                រាជធានី / ខេត្ត
              </label>
              <input
                type="text"
                disabled={!canEditSchool}
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                កម្រិតថ្នាក់រៀន
              </label>
              <input
                type="text"
                required
                placeholder="ឧ. ថ្នាក់ទី ៤ «ក»"
                value={form.gradeLevel}
                onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ឆ្នាំសិក្សា
              </label>
              <input
                type="text"
                required
                placeholder="ឧ. ២០២៥ - ២០២៦"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                គ្រូបន្ទុកថ្នាក់
              </label>
              <input
                type="text"
                required
                value={form.teacherName}
                onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ឆ្នាំគោលសម្រាប់គណនាអាយុសិស្ស
              </label>
              <input
                type="number"
                required
                min={2020}
                max={2040}
                value={form.referenceYearForAge}
                onChange={(e) =>
                  setForm({
                    ...form,
                    referenceYearForAge: parseInt(e.target.value, 10) || 2026,
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកការកំណត់'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
