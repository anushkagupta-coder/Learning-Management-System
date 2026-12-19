import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { KeyRound, Save, ShieldCheck, Sparkles, UserCircle2 } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, isStudent, isFaculty, isAdmin, refreshUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [departmentId, setDepartmentId] = useState(user?.departmentId ? String(user.departmentId) : '');
  const [semesterId, setSemesterId] = useState(user?.semesterId ? String(user.semesterId) : '');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    setFullName(user?.fullName || '');
    setDepartmentId(user?.departmentId ? String(user.departmentId) : '');
    setSemesterId(user?.semesterId ? String(user.semesterId) : '');
  }, [user]);

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.put('/auth/me', {
          fullName: fullName.trim(),
          departmentId: departmentId ? Number(departmentId) : null,
          semesterId: semesterId ? Number(semesterId) : null,
        })
      ).data,
    onSuccess: async () => {
      await refreshUser();
      setFeedback({ type: 'success', message: 'Profile updated successfully.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not update profile.' });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      if (pwForm.newPassword !== pwForm.confirmPassword) {
        throw new Error('New password and confirmation do not match.');
      }
      await apiClient.post('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
    },
    onSuccess: () => {
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFeedback({ type: 'success', message: 'Password updated successfully.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Could not change password.',
      });
    },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-indigo-500/12 via-purple-500/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md">
              <UserCircle2 className="h-8 w-8" />
            </div>
            <div>
              <p className="font-mono-tech text-[11px] font-semibold text-indigo-600 uppercase dark:text-indigo-300">
                PRIVATE ACCOUNT // {isAdmin ? 'ADMIN' : isFaculty ? 'FACULTY' : 'STUDENT'}
              </p>
              <h1 className="font-display text-2xl font-extrabold">{user?.fullName}</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {user?.email}
                {user?.rollNumber ? ` • Roll: ${user.rollNumber}` : ''}
                {user?.employeeCode ? ` • Emp: ${user.employeeCode}` : ''}
              </p>
            </div>
          </div>

          {user?.xpPoints != null && (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/15 px-4 py-2.5 font-mono-tech text-xs font-bold text-amber-700 dark:text-amber-200">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>
                {user.xpPoints} XP • LEVEL {user.currentLevel}
              </span>
            </div>
          )}
        </div>
      </section>

      {feedback.message && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfileMutation.mutate();
          }}
          className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <ShieldCheck className="h-4 w-4 text-indigo-500" />
            <span>Personal &amp; Academic Details</span>
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
          </div>

          {isStudent && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Department</label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {(catalog?.departments || []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Semester</label>
                <select
                  value={semesterId}
                  onChange={(e) => setSemesterId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {(catalog?.semesters || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={updateProfileMutation.isPending}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{updateProfileMutation.isPending ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            changePasswordMutation.mutate();
          }}
          className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <KeyRound className="h-4 w-4 text-amber-500" />
            <span>Change Password</span>
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Confirm Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={changePasswordMutation.isPending}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-2.5 text-xs font-bold hover:border-amber-500/50"
          >
            {changePasswordMutation.isPending ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
