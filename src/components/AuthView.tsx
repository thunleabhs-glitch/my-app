import React, { useState } from 'react';
import { Building2, KeyRound, Lock, School, ShieldCheck, User } from 'lucide-react';
import { AuthUser } from '../types/classroom';
import { apiRequest } from '../utils/api';

interface AuthViewProps {
  needsSetup: boolean;
  envAdminConfigured: boolean;
  onAuthSuccess: (token: string, user: AuthUser) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  needsSetup,
  envAdminConfigured,
  onAuthSuccess,
}) => {
  const [username, setUsername] = useState(needsSetup ? 'admin' : '');
  const [displayName, setDisplayName] = useState('អ្នកគ្រប់គ្រងប្រព័ន្ធ');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ');
      return;
    }
    if (password !== confirmPassword) {
      setError('ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/setup-admin',
        {
          method: 'POST',
          body: { username, displayName, password },
        }
      );
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'បរាជ័យក្នុងការរៀបចំគណនី');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: { username, password },
        }
      );
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ចូលប្រើប្រាស់មិនបានសម្រេច');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-700 text-white mx-auto">
            <School className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            ប្រព័ន្ធគ្រប់គ្រងសាលា និងថ្នាក់រៀនបឋមសិក្សា
          </h1>
          <p className="text-sm text-slate-600">
            {needsSetup
              ? 'រៀបចំគណនីអ្នកគ្រប់គ្រងប្រព័ន្ធដំបូង ដើម្បីចាប់ផ្តើមបង្កើតសាលារៀន និងថ្នាក់រៀន'
              : 'ចូលប្រើប្រាស់តាមគណនីអ្នកគ្រប់គ្រង គណនីសាលារៀន ឬគណនីថ្នាក់រៀន'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-sm">
          {needsSetup ? (
            <form onSubmit={handleSetupAdmin} className="space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-sm font-bold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>បង្កើតគណនីអ្នកគ្រប់គ្រងប្រព័ន្ធដំបូង (Super Admin)</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឈ្មោះគណនីសម្រាប់ចូលប្រព័ន្ធ (Username)
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full px-3 py-2.5 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឈ្មោះបង្ហាញ
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  កំណត់ពាក្យសម្ងាត់ (យ៉ាងតិច ៦ តួអក្សរ)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  បញ្ជាក់ពាក្យសម្ងាត់ម្តងទៀត
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
              >
                {loading ? 'កំពុងរៀបចំ...' : 'បង្កើតគណនី និងចូលប្រព័ន្ធ'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-sm font-bold text-slate-900">
                <KeyRound className="w-4 h-4 text-blue-700" />
                <span>ចូលប្រើប្រាស់គណនីរបស់អ្នក</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ឈ្មោះគណនី (Username)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="បញ្ចូលឈ្មោះគណនី..."
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ពាក្យសម្ងាត់ (Password)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
              >
                {loading ? 'កំពុងផ្ទៀងផ្ទាត់...' : 'ចូលប្រើប្រាស់'}
              </button>

              {envAdminConfigured && (
                <div className="text-xs text-slate-500 pt-1">
                  អ្នកគ្រប់គ្រងប្រព័ន្ធអាចចូលដោយប្រើឈ្មោះគណនី <span className="font-mono-num font-semibold">admin</span> ជាមួយពាក្យសម្ងាត់ដែលបានកំណត់ក្នុងប្រព័ន្ធ។
                </div>
              )}
            </form>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
            <Building2 className="w-3.5 h-3.5 text-blue-700" />
            <span>កម្រិតគណនីក្នុងប្រព័ន្ធ</span>
          </div>
          <div>១. អ្នកគ្រប់គ្រងប្រព័ន្ធ៖ បង្កើតសាលារៀន ថ្នាក់រៀន និងគណនីសាលា/ថ្នាក់រៀន។</div>
          <div>២. គណនីសាលារៀន៖ គ្រប់គ្រងថ្នាក់រៀន និងបង្កើតគណនីគ្រូតាមថ្នាក់ក្នុងសាលា។</div>
          <div>៣. គណនីថ្នាក់រៀន៖ ចូលបំពេញការងារចុះឈ្មោះសិស្ស វត្តមាន ពិន្ទុ និងរបាយការណ៍។</div>
        </div>
      </div>
    </div>
  );
};
