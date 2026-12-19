import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookMarked, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiClient } from '../api/client';

const EMPTY_FORM = {
  title: '',
  topicName: '',
  facultyName: '',
  description: '',
  tags: '',
  departmentId: '',
  semesterId: '',
  subjectId: '',
};

export default function AdminNotesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: notes = [] } = useQuery({
    queryKey: ['admin-study-notes'],
    queryFn: async () => (await apiClient.get('/notes')).data,
  });

  const availableSubjects = useMemo(() => {
    if (!catalog?.subjects) return [];
    return catalog.subjects.filter((s) => {
      if (form.departmentId && String(s.departmentId) !== String(form.departmentId)) return false;
      if (form.semesterId && String(s.semesterId) !== String(form.semesterId)) return false;
      return true;
    });
  }, [catalog, form.departmentId, form.semesterId]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-study-notes'] });
    queryClient.invalidateQueries({ queryKey: ['study-notes'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      const metadata = {
        title: form.title.trim(),
        topicName: form.topicName.trim(),
        facultyName: form.facultyName.trim() || null,
        description: form.description.trim() || null,
        tags: form.tags.trim() || null,
        departmentId: Number(form.departmentId),
        semesterId: Number(form.semesterId),
        subjectId: Number(form.subjectId),
      };
      fd.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      if (file) {
        fd.append('file', file);
      }
      if (editing) {
        return (await apiClient.put(`/admin/notes/${editing.id}`, fd)).data;
      }
      return (await apiClient.post('/admin/notes', fd)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editing ? 'Study note updated.' : 'Study note uploaded.' });
      setForm(EMPTY_FORM);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setEditing(null);
      invalidate();
    },
    onError: (err) => {
      const data = err.response?.data;
      const details = data?.fieldErrors
        ? Object.entries(data.fieldErrors)
            .map(([f, m]) => `${f}: ${m}`)
            .join(' | ')
        : '';
      setFeedback({
        type: 'error',
        message: details ? `${data?.message || 'Validation failed'} (${details})` : data?.message || 'Could not save study note.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/notes/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Study note deleted.' });
      invalidate();
    },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <p className="font-mono-tech text-[11px] font-semibold text-sky-600 uppercase dark:text-sky-300">
          ADMIN // NOTES REPOSITORY MANAGER
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold">Study Notes Library Manager</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Upload and organize subject PDF notes for students and power the AI Study Assistant.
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
            if (!editing && !file) {
              setFeedback({ type: 'error', message: 'Please select a PDF file (.pdf) before uploading.' });
              return;
            }
            setFeedback({ type: '', message: '' });
            saveMutation.mutate();
          }}
          className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Plus className="h-4 w-4 text-sky-500" />
              <span>{editing ? 'Edit Study Note' : 'Upload PDF Notes'}</span>
            </h2>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm(EMPTY_FORM);
                  setFile(null);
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
            placeholder="Title (e.g., Unit 2 — Process Synchronization)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Topic Name"
              value={form.topicName}
              onChange={(e) => setForm({ ...form, topicName: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Faculty Name"
              value={form.facultyName}
              onChange={(e) => setForm({ ...form, facultyName: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <select
              required
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value, subjectId: '' })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">Department</option>
              {(catalog?.departments || []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code}
                </option>
              ))}
            </select>
            <select
              required
              value={form.semesterId}
              onChange={(e) => setForm({ ...form, semesterId: e.target.value, subjectId: '' })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">Semester</option>
              {(catalog?.semesters || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <select
              required
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">Subject</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            placeholder="Tags (comma-separated, e.g. semaphores, mutex)"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <textarea
            rows={2}
            placeholder="Description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-sky-500/40 bg-sky-500/5 px-4 py-3 text-xs font-semibold text-sky-600 transition hover:bg-sky-500/10 dark:text-sky-300">
            <Upload className="h-4 w-4 shrink-0" />
            <span className="truncate">{file ? file.name : editing ? 'Replace PDF (optional)' : 'Select PDF File (.pdf)'}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setFeedback({ type: '', message: '' });
              }}
              className="hidden"
            />
          </label>
          {(form.departmentId || form.semesterId) && availableSubjects.length === 0 && (
            <p className="text-[11px] text-amber-600 dark:text-amber-300">
              No subjects found for this department &amp; semester. Add one in Academic Setup first.
            </p>
          )}

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full rounded-2xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500"
          >
            {saveMutation.isPending ? 'Saving...' : editing ? 'Update Notes' : 'Upload Study Notes'}
          </button>
        </form>

        <section className="space-y-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <BookMarked className="h-4 w-4 text-sky-500" />
            <span>Uploaded Notes ({notes.length})</span>
          </h2>

          {notes.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
              No study notes uploaded yet.
            </p>
          ) : (
            notes.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{n.title}</p>
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {n.departmentCode} • Sem {n.semesterNumber} • {n.subjectCode} • {n.topicName}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(n);
                      setForm({
                        title: n.title,
                        topicName: n.topicName,
                        facultyName: n.facultyName || '',
                        description: n.description || '',
                        tags: n.tags || '',
                        departmentId: String(n.departmentId),
                        semesterId: String(n.semesterId),
                        subjectId: String(n.subjectId),
                      });
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(n.id)}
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
