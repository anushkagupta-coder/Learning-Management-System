import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FileUp,
  History,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';

const EMPTY_FORM = {
  title: '',
  description: '',
  departmentId: '',
  semesterId: '',
  subjectId: '',
  academicYearId: '',
  categoryId: '',
  examSession: '',
};

export default function AdminPapersPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [editingPaper, setEditingPaper] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['paper-categories'],
    queryFn: async () => (await apiClient.get('/papers/categories')).data,
  });

  const { data: papersPage } = useQuery({
    queryKey: ['admin-papers-list'],
    queryFn: async () => (await apiClient.get('/papers', { params: { size: 50, sort: 'newest' } })).data,
  });

  const { data: auditPage } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => (await apiClient.get('/admin/audit-logs', { params: { size: 10 } })).data,
  });

  const availableSubjects = useMemo(() => {
    if (!catalog?.subjects) return [];
    return catalog.subjects.filter((s) => {
      if (form.departmentId && String(s.departmentId) !== String(form.departmentId)) return false;
      if (form.semesterId && String(s.semesterId) !== String(form.semesterId)) return false;
      return true;
    });
  }, [catalog, form.departmentId, form.semesterId]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const metadata = {
        title: form.title,
        description: form.description,
        departmentId: Number(form.departmentId),
        semesterId: Number(form.semesterId),
        subjectId: Number(form.subjectId),
        academicYearId: Number(form.academicYearId),
        categoryId: Number(form.categoryId),
        examSession: form.examSession,
      };
      const formData = new FormData();
      formData.append(
        'metadata',
        new Blob([JSON.stringify(metadata)], { type: 'application/json' })
      );
      if (file) {
        formData.append('file', file);
      }

      if (editingPaper) {
        return (await apiClient.put(`/admin/papers/${editingPaper.id}`, formData)).data;
      }
      return (await apiClient.post('/admin/papers', formData)).data;
    },
    onSuccess: () => {
      setFeedback({
        type: 'success',
        message: editingPaper ? 'Question paper updated successfully.' : 'Question paper uploaded successfully.',
      });
      setForm(EMPTY_FORM);
      setFile(null);
      setEditingPaper(null);
      queryClient.invalidateQueries({ queryKey: ['admin-papers-list'] });
      queryClient.invalidateQueries({ queryKey: ['question-papers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save question paper.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/admin/papers/${id}`);
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Question paper removed and audit log recorded.' });
      queryClient.invalidateQueries({ queryKey: ['admin-papers-list'] });
      queryClient.invalidateQueries({ queryKey: ['question-papers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete question paper.',
      });
    },
  });

  const startEdit = (paper) => {
    setEditingPaper(paper);
    setForm({
      title: paper.title,
      description: paper.description || '',
      departmentId: String(paper.departmentId),
      semesterId: String(paper.semesterId),
      subjectId: String(paper.subjectId),
      academicYearId: String(paper.academicYearId),
      categoryId: String(paper.categoryId),
      examSession: paper.examSession || '',
    });
    setFile(null);
    setFeedback({ type: '', message: '' });
  };

  const cancelEdit = () => {
    setEditingPaper(null);
    setForm(EMPTY_FORM);
    setFile(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!editingPaper && !file) {
      setFeedback({ type: 'error', message: 'Please attach a PDF file before uploading.' });
      return;
    }
    saveMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-purple-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-purple-600 dark:text-purple-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>ADMIN // MODULE 01</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
            Question Paper Repository Manager
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Upload, edit metadata, replace PDFs, or remove entries. Every change is recorded in the audit log.
          </p>
        </div>
      </div>

      {feedback.message && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              {editingPaper ? <Pencil className="h-4 w-4 text-indigo-500" /> : <Plus className="h-4 w-4 text-indigo-500" />}
              <span>{editingPaper ? 'Edit Question Paper' : 'Upload Question Paper'}</span>
            </h2>
            {editingPaper && (
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Operating Systems End-Sem 2025"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Department</label>
              <select
                required
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value, subjectId: '' })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500"
              >
                <option value="">Select Dept</option>
                {catalog?.departments?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Semester</label>
              <select
                required
                value={form.semesterId}
                onChange={(e) => setForm({ ...form, semesterId: e.target.value, subjectId: '' })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500"
              >
                <option value="">Select Sem</option>
                {catalog?.semesters?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Subject</label>
            <select
              required
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500"
            >
              <option value="">Select Subject</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Academic Year</label>
              <select
                required
                value={form.academicYearId}
                onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500"
              >
                <option value="">Select Year</option>
                {catalog?.academicYears?.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.yearLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Exam Category</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Exam Session</label>
            <input
              type="text"
              value={form.examSession}
              onChange={(e) => setForm({ ...form, examSession: e.target.value })}
              placeholder="e.g., May 2025"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Key syllabus topics covered in this exam..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {editingPaper ? 'Replace PDF (optional)' : 'Question Paper PDF (required)'}
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-indigo-500/40 bg-indigo-500/5 px-4 py-4 text-xs font-medium text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-300">
              <FileUp className="h-4 w-4" />
              <span className="truncate">{file ? file.name : 'Choose a .pdf file (max 20MB)'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-60"
          >
            {saveMutation.isPending
              ? 'Saving...'
              : editingPaper
                ? 'Save Paper Changes'
                : 'Upload Question Paper'}
          </button>
        </form>

        {/* Uploaded Papers & Audit Log */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <h2 className="font-display text-base font-bold">
              Uploaded Papers ({papersPage?.totalElements ?? 0})
            </h2>

            <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto pr-1">
              {(papersPage?.content || []).map((paper) => (
                <div
                  key={paper.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{paper.title}</p>
                    <p className="mt-0.5 truncate font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {paper.departmentCode} • Sem {paper.semesterNumber} • {paper.subjectCode} •{' '}
                      {paper.academicYearLabel} • {paper.downloadCount} DL
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(paper)}
                      aria-label={`Edit ${paper.title}`}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-indigo-600 transition hover:border-indigo-500 dark:text-indigo-300"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${paper.title}"?`)) {
                          deleteMutation.mutate(paper.id);
                        }
                      }}
                      aria-label={`Delete ${paper.title}`}
                      className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-2 text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <History className="h-4 w-4 text-purple-500" />
              <span>Admin Audit Trail</span>
            </h2>
            <div className="mt-3 space-y-2">
              {(auditPage?.content || []).length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No administrative mutations logged yet.
                </p>
              ) : (
                auditPage.content.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono-tech font-semibold text-indigo-600 dark:text-indigo-300">
                        {log.action}
                      </span>
                      <p className="mt-0.5 text-[var(--text-primary)]">{log.details}</p>
                    </div>
                    <span className="shrink-0 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      {log.actorEmail}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
