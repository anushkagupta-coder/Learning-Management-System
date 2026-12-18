import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { apiClient } from '../api/client';

export default function AdminAcademicsPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [dept, setDept] = useState({ code: '', name: '', description: '' });
  const [sem, setSem] = useState({ number: '', label: '' });
  const [subject, setSubject] = useState({ code: '', name: '', departmentId: '', semesterId: '', credits: '4' });
  const [year, setYear] = useState({ yearLabel: '', startYear: '', endYear: '' });
  const [category, setCategory] = useState({ code: '', name: '', description: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['paper-categories'],
    queryFn: async () => (await apiClient.get('/papers/categories')).data,
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['academics-catalog'] });
    queryClient.invalidateQueries({ queryKey: ['paper-categories'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const runAction = useMutation({
    mutationFn: async ({ method, url, data }) => {
      if (method === 'delete') return apiClient.delete(url);
      return apiClient.post(url, data);
    },
    onSuccess: (_, vars) => {
      setFeedback({ type: 'success', message: vars.successMsg });
      refreshAll();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Operation failed.' });
    },
  });

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <div className="inline-flex items-center gap-1.5 rounded-md bg-purple-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-purple-600 dark:text-purple-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>ADMIN // ACADEMIC_SETUP</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
          Departments, Semesters, Subjects &amp; Exam Years
        </h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Define your real college structure here. Papers, timetables, and student profiles link directly to
          these records.
        </p>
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Departments */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Building2 className="h-4 w-4 text-indigo-500" />
            <span>Departments ({catalog?.departments?.length ?? 0})</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction.mutate(
                {
                  url: '/admin/academics/departments',
                  data: dept,
                  successMsg: `Department ${dept.code.toUpperCase()} added.`,
                },
                { onSuccess: () => setDept({ code: '', name: '', description: '' }) }
              );
            }}
            className="mt-3 grid gap-2 sm:grid-cols-3"
          >
            <input
              required
              placeholder="Code (e.g. CSE)"
              value={dept.code}
              onChange={(e) => setDept({ ...dept, code: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs uppercase outline-none focus:border-indigo-500"
            />
            <input
              required
              placeholder="Department Name"
              value={dept.name}
              onChange={(e) => setDept({ ...dept, name: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
            />
            <input
              placeholder="Description (optional)"
              value={dept.description}
              onChange={(e) => setDept({ ...dept, description: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="mt-4 max-h-48 space-y-2 overflow-y-auto">
            {(catalog?.departments || []).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs"
              >
                <span>
                  <strong className="font-mono-tech">{d.code}</strong> — {d.name}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    runAction.mutate({
                      method: 'delete',
                      url: `/admin/academics/departments/${d.id}`,
                      successMsg: `Deleted department ${d.code}.`,
                    })
                  }
                  aria-label={`Delete department ${d.code}`}
                  className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Semesters */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <h2 className="font-display text-base font-bold">
            Semesters ({catalog?.semesters?.length ?? 0})
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction.mutate(
                {
                  url: '/admin/academics/semesters',
                  data: { number: Number(sem.number), label: sem.label },
                  successMsg: `Added ${sem.label}.`,
                },
                { onSuccess: () => setSem({ number: '', label: '' }) }
              );
            }}
            className="mt-3 grid gap-2 sm:grid-cols-3"
          >
            <input
              type="number"
              min={1}
              max={12}
              required
              placeholder="No. (e.g. 5)"
              value={sem.number}
              onChange={(e) => setSem({ ...sem, number: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
            <input
              required
              placeholder="Label (e.g. Semester 5)"
              value={sem.label}
              onChange={(e) => setSem({ ...sem, label: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {(catalog?.semesters || []).map((s) => (
              <div
                key={s.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-1.5 text-xs"
              >
                <span>{s.label}</span>
                <button
                  type="button"
                  onClick={() =>
                    runAction.mutate({
                      method: 'delete',
                      url: `/admin/academics/semesters/${s.id}`,
                      successMsg: `Deleted ${s.label}.`,
                    })
                  }
                  aria-label={`Delete ${s.label}`}
                  className="text-rose-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Subjects */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2">
          <h2 className="font-display text-base font-bold">
            Subjects ({catalog?.subjects?.length ?? 0})
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction.mutate(
                {
                  url: '/admin/academics/subjects',
                  data: {
                    code: subject.code,
                    name: subject.name,
                    departmentId: Number(subject.departmentId),
                    semesterId: Number(subject.semesterId),
                    credits: Number(subject.credits || 4),
                  },
                  successMsg: `Added subject ${subject.code.toUpperCase()}.`,
                },
                {
                  onSuccess: () =>
                    setSubject({ code: '', name: '', departmentId: '', semesterId: '', credits: '4' }),
                }
              );
            }}
            className="mt-3 grid gap-2 sm:grid-cols-6"
          >
            <input
              required
              placeholder="Code (CS501)"
              value={subject.code}
              onChange={(e) => setSubject({ ...subject, code: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs uppercase outline-none focus:border-indigo-500"
            />
            <input
              required
              placeholder="Subject Name"
              value={subject.name}
              onChange={(e) => setSubject({ ...subject, name: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
            />
            <select
              required
              value={subject.departmentId}
              onChange={(e) => setSubject({ ...subject, departmentId: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            >
              <option value="">Dept</option>
              {catalog?.departments?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code}
                </option>
              ))}
            </select>
            <select
              required
              value={subject.semesterId}
              onChange={(e) => setSubject({ ...subject, semesterId: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            >
              <option value="">Sem</option>
              {catalog?.semesters?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" /> Add Subject
            </button>
          </form>

          <div className="mt-4 grid max-h-52 gap-2 overflow-y-auto sm:grid-cols-2">
            {(catalog?.subjects || []).map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs"
              >
                <span className="truncate">
                  <strong className="font-mono-tech">{sub.code}</strong> — {sub.name} ({sub.departmentCode} S
                  {sub.semesterNumber})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    runAction.mutate({
                      method: 'delete',
                      url: `/admin/academics/subjects/${sub.id}`,
                      successMsg: `Deleted subject ${sub.code}.`,
                    })
                  }
                  className="ml-2 shrink-0 text-rose-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Academic Years */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <h2 className="font-display text-base font-bold">
            Academic Years ({catalog?.academicYears?.length ?? 0})
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction.mutate(
                {
                  url: '/admin/academics/years',
                  data: {
                    yearLabel: year.yearLabel,
                    startYear: Number(year.startYear),
                    endYear: Number(year.endYear),
                  },
                  successMsg: `Added AY ${year.yearLabel}.`,
                },
                { onSuccess: () => setYear({ yearLabel: '', startYear: '', endYear: '' }) }
              );
            }}
            className="mt-3 grid gap-2 sm:grid-cols-4"
          >
            <input
              required
              placeholder="2025-26"
              value={year.yearLabel}
              onChange={(e) => setYear({ ...year, yearLabel: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            />
            <input
              type="number"
              required
              placeholder="Start (2025)"
              value={year.startYear}
              onChange={(e) => setYear({ ...year, startYear: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            />
            <input
              type="number"
              required
              placeholder="End (2026)"
              value={year.endYear}
              onChange={(e) => setYear({ ...year, endYear: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {(catalog?.academicYears || []).map((y) => (
              <div
                key={y.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-1.5 text-xs"
              >
                <span className="font-mono-tech">{y.yearLabel}</span>
                <button
                  type="button"
                  onClick={() =>
                    runAction.mutate({
                      method: 'delete',
                      url: `/admin/academics/years/${y.id}`,
                      successMsg: `Deleted AY ${y.yearLabel}.`,
                    })
                  }
                  className="text-rose-500"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Exam Paper Categories */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <h2 className="font-display text-base font-bold">
            Exam Paper Categories ({categories.length})
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction.mutate(
                {
                  url: '/admin/academics/paper-categories',
                  data: category,
                  successMsg: `Added category ${category.name}.`,
                },
                { onSuccess: () => setCategory({ code: '', name: '', description: '' }) }
              );
            }}
            className="mt-3 grid gap-2 sm:grid-cols-3"
          >
            <input
              required
              placeholder="Code (END_SEM)"
              value={category.code}
              onChange={(e) => setCategory({ ...category, code: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs uppercase outline-none"
            />
            <input
              required
              placeholder="Name (End Semester)"
              value={category.name}
              onChange={(e) => setCategory({ ...category, name: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-1.5 text-xs"
              >
                <span>{c.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    runAction.mutate({
                      method: 'delete',
                      url: `/admin/academics/paper-categories/${c.id}`,
                      successMsg: `Deleted category ${c.name}.`,
                    })
                  }
                  className="text-rose-500"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
