import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, ImagePlus, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';
import BadgeAvatar, { BADGE_ICON_OPTIONS } from '../components/BadgeAvatar';

const CRITERIA_TYPES = [
  { value: 'TOTAL_ACTIVITIES', label: 'Total Activities Completed' },
  { value: 'STREAK_DAYS', label: 'Consecutive Streak Days' },
  { value: 'TOTAL_ACTIVE_DAYS', label: 'Total Active Learning Days' },
  { value: 'QUIZ_COUNT', label: 'Quizzes Completed' },
  { value: 'TOTAL_XP', label: 'Total XP Earned' },
];

const RECOMMENDED_STARTERS = [
  {
    code: 'FIRST_DAY',
    title: 'First Day',
    description: 'Complete your first meaningful learning activity.',
    criteriaType: 'TOTAL_ACTIVITIES',
    thresholdValue: 1,
    xpReward: 25,
    badgeIcon: 'sparkles',
    active: true,
  },
  {
    code: 'SEVEN_DAY_WARRIOR',
    title: 'Seven-Day Warrior',
    description: 'Maintain a seven-day consecutive learning streak.',
    criteriaType: 'STREAK_DAYS',
    thresholdValue: 7,
    xpReward: 100,
    badgeIcon: 'flame',
    active: true,
  },
  {
    code: 'QUIZ_MASTER',
    title: 'Quiz Master',
    description: 'Complete ten quizzes to sharpen your concepts.',
    criteriaType: 'QUIZ_COUNT',
    thresholdValue: 10,
    xpReward: 150,
    badgeIcon: 'trophy',
    active: true,
  },
  {
    code: 'CONSISTENT_LEARNER',
    title: 'Consistent Learner',
    description: 'Complete 30 days of meaningful learning activities.',
    criteriaType: 'TOTAL_ACTIVE_DAYS',
    thresholdValue: 30,
    xpReward: 300,
    badgeIcon: 'award',
    active: true,
  },
];

const EMPTY_FORM = {
  code: '',
  title: '',
  description: '',
  criteriaType: 'STREAK_DAYS',
  thresholdValue: '7',
  xpReward: '75',
  badgeIcon: 'award',
  active: true,
};

export default function AdminGamificationPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [badgeImageFile, setBadgeImageFile] = useState(null);
  const [badgePreviewUrl, setBadgePreviewUrl] = useState(null);
  const [imageVersion, setImageVersion] = useState(0);
  const imgInputRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['admin-achievements'],
    queryFn: async () => (await apiClient.get('/admin/achievements')).data,
  });

  const invalidate = () => {
    setImageVersion((v) => v + 1);
    queryClient.invalidateQueries({ queryKey: ['admin-achievements'] });
    queryClient.invalidateQueries({ queryKey: ['gamification-me'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditing(null);
    setBadgeImageFile(null);
    if (badgePreviewUrl) URL.revokeObjectURL(badgePreviewUrl);
    setBadgePreviewUrl(null);
    if (imgInputRef.current) imgInputRef.current.value = '';
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        code: form.code.trim().toUpperCase(),
        title: form.title.trim(),
        description: form.description.trim(),
        criteriaType: form.criteriaType,
        thresholdValue: Number(form.thresholdValue),
        xpReward: Number(form.xpReward),
        badgeIcon: form.badgeIcon.trim() || 'award',
        active: Boolean(form.active),
      };
      const saved = editing
        ? (await apiClient.put(`/admin/achievements/${editing.id}`, payload)).data
        : (await apiClient.post('/admin/achievements', payload)).data;

      if (badgeImageFile) {
        const fd = new FormData();
        fd.append('image', badgeImageFile);
        return (await apiClient.post(`/admin/achievements/${saved.id}/image`, fd)).data;
      }
      return saved;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editing ? 'Badge updated.' : 'Badge created.' });
      resetForm();
      invalidate();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not save achievement badge.' });
    },
  });

  const removeImageMutation = useMutation({
    mutationFn: async (id) => (await apiClient.delete(`/admin/achievements/${id}/image`)).data,
    onSuccess: (updated) => {
      setFeedback({ type: 'success', message: 'Custom badge image removed.' });
      if (editing && editing.id === updated.id) {
        setEditing(updated);
      }
      invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/achievements/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Badge deleted.' });
      invalidate();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not delete badge.' });
    },
  });

  const seedStartersMutation = useMutation({
    mutationFn: async () => {
      const existingCodes = new Set(achievements.map((a) => a.code));
      const missing = RECOMMENDED_STARTERS.filter((s) => !existingCodes.has(s.code));
      for (const starter of missing) {
        await apiClient.post('/admin/achievements', starter);
      }
      return missing.length;
    },
    onSuccess: (count) => {
      setFeedback({
        type: 'success',
        message: count > 0 ? `Added ${count} recommended starter badge(s).` : 'All starter badges already exist.',
      });
      invalidate();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to add starter badges.' });
    },
  });

  const startEdit = (item) => {
    setEditing(item);
    setBadgeImageFile(null);
    if (badgePreviewUrl) URL.revokeObjectURL(badgePreviewUrl);
    setBadgePreviewUrl(null);
    setForm({
      code: item.code,
      title: item.title,
      description: item.description,
      criteriaType: item.criteriaType,
      thresholdValue: String(item.thresholdValue),
      xpReward: String(item.xpReward),
      badgeIcon: item.badgeIcon || 'award',
      active: item.active,
    });
  };

  const handleImagePick = (e) => {
    const picked = e.target.files?.[0] || null;
    if (badgePreviewUrl) URL.revokeObjectURL(badgePreviewUrl);
    setBadgeImageFile(picked);
    setBadgePreviewUrl(picked ? URL.createObjectURL(picked) : null);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="font-mono-tech text-[11px] font-semibold text-amber-600 uppercase dark:text-amber-300">
            ADMIN // GAMIFICATION BADGE MANAGER
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold">Achievement Badges &amp; Milestones</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configure XP milestones, choose icons, or upload custom badge images evaluated automatically for students.
          </p>
        </div>

        <button
          type="button"
          onClick={() => seedStartersMutation.mutate()}
          disabled={seedStartersMutation.isPending}
          className="inline-flex items-center gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-700 transition hover:bg-amber-500/25 disabled:opacity-60 dark:text-amber-200"
        >
          <Sparkles className="h-4 w-4" />
          <span>{seedStartersMutation.isPending ? 'Adding...' : 'Add Blueprint Starter Badges'}</span>
        </button>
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

      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Plus className="h-4 w-4 text-amber-500" />
              <span>{editing ? 'Edit Achievement' : 'Create Achievement'}</span>
            </h2>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Code</label>
              <input
                type="text"
                required
                placeholder="SEVEN_DAY_WARRIOR"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Title</label>
              <input
                type="text"
                required
                placeholder="Seven-Day Warrior"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Description</label>
            <textarea
              rows={2}
              required
              placeholder="Maintain a seven-day learning streak."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
          </div>

          {/* Badge Icon Selector & Custom Image Upload */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Badge Icon (used when no custom image)</label>
            <div className="grid grid-cols-4 gap-1.5">
              {BADGE_ICON_OPTIONS.map(({ id, label, Icon }) => {
                const selected = form.badgeIcon === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setForm({ ...form, badgeIcon: id })}
                    className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition ${
                      selected
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold">Custom Badge Image (PNG / JPG / WEBP, optional)</label>
            <div className="flex items-center gap-3">
              {badgePreviewUrl ? (
                <img
                  src={badgePreviewUrl}
                  alt="Badge preview"
                  className="h-12 w-12 shrink-0 rounded-2xl border border-amber-400/60 object-cover"
                />
              ) : editing ? (
                <BadgeAvatar badge={{ ...editing, badgeIcon: form.badgeIcon }} refreshKey={imageVersion} />
              ) : (
                <BadgeAvatar badge={{ badgeIcon: form.badgeIcon, hasBadgeImage: false }} />
              )}

              <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-500/40 bg-amber-500/5 px-3 py-2.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-500/10 dark:text-amber-300">
                <ImagePlus className="h-4 w-4 shrink-0" />
                <span className="truncate">{badgeImageFile ? badgeImageFile.name : 'Choose Badge Image'}</span>
                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>

              {editing?.hasBadgeImage && !badgeImageFile && (
                <button
                  type="button"
                  onClick={() => removeImageMutation.mutate(editing.id)}
                  className="rounded-xl border border-rose-500/30 px-2.5 py-2 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold">Unlock Criteria</label>
              <select
                value={form.criteriaType}
                onChange={(e) => setForm({ ...form, criteriaType: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              >
                {CRITERIA_TYPES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Threshold</label>
              <input
                type="number"
                min={1}
                required
                value={form.thresholdValue}
                onChange={(e) => setForm({ ...form, thresholdValue: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Bonus XP</label>
              <input
                type="number"
                min={0}
                required
                value={form.xpReward}
                onChange={(e) => setForm({ ...form, xpReward: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {saveMutation.isPending ? 'Saving...' : editing ? 'Update Badge' : 'Create Badge'}
          </button>
        </form>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Award className="h-4 w-4 text-amber-500" />
            <span>Configured Badges ({achievements.length})</span>
          </h2>

          <div className="mt-4 space-y-2.5">
            {isLoading ? (
              <p className="text-xs text-[var(--text-secondary)]">Loading badges...</p>
            ) : achievements.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No badges defined yet. Create one on the left or click &quot;Add Blueprint Starter Badges&quot;.
              </p>
            ) : (
              achievements.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <BadgeAvatar badge={item} refreshKey={imageVersion} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold">{item.title}</p>
                        <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 font-mono-tech text-[10px] text-indigo-600 dark:text-indigo-300">
                          {item.code}
                        </span>
                        {!item.active && (
                          <span className="rounded-md bg-slate-500/20 px-2 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                            INACTIVE
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{item.description}</p>
                      <p className="mt-1 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                        {item.criteriaType} &ge; {item.thresholdValue} • +{item.xpReward} XP
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:border-indigo-500/50 hover:text-indigo-500"
                      title="Edit badge"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(item.id)}
                      className="rounded-xl border border-rose-500/25 p-2 text-rose-500 hover:bg-rose-500/10"
                      title="Delete badge"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
