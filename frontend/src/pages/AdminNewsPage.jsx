import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, ImagePlus, Newspaper, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { NEWS_CATEGORIES } from './NewsPage';

const EMPTY_FORM = {
  title: '',
  category: 'COLLEGE_ANNOUNCEMENT',
  summary: '',
  content: '',
  externalUrl: '',
  departmentId: '',
  scheduledForLocal: '',
  pinned: false,
  removeImage: false,
};

function toLocalInputValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminNewsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [editing, setEditing] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: articles = [] } = useQuery({
    queryKey: ['admin-news-articles'],
    queryFn: async () => (await apiClient.get('/admin/news')).data,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-news-articles'] });
    queryClient.invalidateQueries({ queryKey: ['news-feed'] });
    queryClient.invalidateQueries({ queryKey: ['overview-news'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      const metadata = {
        title: form.title.trim(),
        category: form.category,
        summary: form.summary.trim(),
        content: form.content.trim(),
        externalUrl: form.externalUrl.trim() || null,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        scheduledFor: form.scheduledForLocal ? new Date(form.scheduledForLocal).toISOString() : null,
        pinned: Boolean(form.pinned),
        removeImage: Boolean(form.removeImage),
      };
      fd.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      if (imageFile) {
        fd.append('image', imageFile);
      }
      if (editing) {
        return (await apiClient.put(`/admin/news/${editing.id}`, fd)).data;
      }
      return (await apiClient.post('/admin/news', fd)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editing ? 'News update saved.' : 'News announcement saved.' });
      setForm(EMPTY_FORM);
      setImageFile(null);
      setEditing(null);
      invalidate();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not save news update.' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/news/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'News update deleted.' });
      invalidate();
    },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <p className="font-mono-tech text-[11px] font-semibold text-cyan-600 uppercase dark:text-cyan-300">
          ADMIN // NEWS &amp; ANNOUNCEMENTS PUBLISHER
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold">News &amp; Updates Manager</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Publish instant or scheduled announcements, attach banner images, and organize campus-wide updates.
        </p>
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
              <Plus className="h-4 w-4 text-cyan-500" />
              <span>{editing ? 'Edit Update' : 'Publish Update'}</span>
            </h2>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm(EMPTY_FORM);
                  setImageFile(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>

          <input
            type="text"
            required
            placeholder="Announcement Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              {NEWS_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">All Departments</option>
              {(catalog?.departments || []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            required
            placeholder="Short summary..."
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <textarea
            rows={3}
            required
            placeholder="Full announcement details..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <input
            type="text"
            placeholder="External link (optional)"
            value={form.externalUrl}
            onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
              <Clock className="h-3.5 w-3.5 text-cyan-500" />
              <span>Schedule Publish Time (leave blank for immediate)</span>
            </label>
            <input
              type="datetime-local"
              value={form.scheduledForLocal}
              onChange={(e) => setForm({ ...form, scheduledForLocal: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-cyan-500/40 bg-cyan-500/5 px-4 py-3 text-xs font-semibold text-cyan-600 dark:text-cyan-300">
            <ImagePlus className="h-4 w-4" />
            <span>{imageFile ? imageFile.name : 'Upload Banner Image (PNG/JPG/WEBP, optional)'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              />
              <span>Pin announcement</span>
            </label>
            {editing?.hasImage && (
              <label className="flex items-center gap-2 text-xs font-semibold text-rose-500">
                <input
                  type="checkbox"
                  checked={form.removeImage}
                  onChange={(e) => setForm({ ...form, removeImage: e.target.checked })}
                />
                <span>Remove existing image</span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full rounded-2xl bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-500"
          >
            {saveMutation.isPending ? 'Saving...' : editing ? 'Update Announcement' : 'Publish / Schedule'}
          </button>
        </form>

        <section className="space-y-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Newspaper className="h-4 w-4 text-cyan-500" />
            <span>All News &amp; Scheduled Items ({articles.length})</span>
          </h2>

          {articles.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
              No announcements created yet.
            </p>
          ) : (
            articles.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold">{a.title}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                        a.published
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {a.published ? 'LIVE' : 'SCHEDULED'}
                    </span>
                  </div>
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {a.category}
                    {a.scheduledFor ? ` • Scheduled: ${new Date(a.scheduledFor).toLocaleString()}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(a);
                      setImageFile(null);
                      setForm({
                        title: a.title,
                        category: a.category,
                        summary: a.summary,
                        content: a.content,
                        externalUrl: a.externalUrl || '',
                        departmentId: a.departmentId ? String(a.departmentId) : '',
                        scheduledForLocal: toLocalInputValue(a.scheduledFor),
                        pinned: a.pinned,
                        removeImage: false,
                      });
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(a.id)}
                    className="rounded-lg border border-rose-500/25 p-1.5 text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
