import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Pencil, Plus, Trash2, Trophy, X } from 'lucide-react';
import { apiClient } from '../api/client';

const EMPTY_TEST = {
  title: '',
  description: '',
  category: 'TECHNICAL',
  departmentId: '',
  semesterId: '',
  subjectId: '',
  durationMinutes: '30',
  passingPercentage: '50',
  published: true,
};

const EMPTY_Q = {
  questionText: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOption: 'A',
  marks: '1',
  explanation: '',
};

export default function AdminMockTestsPage() {
  const queryClient = useQueryClient();
  const [testForm, setTestForm] = useState(EMPTY_TEST);
  const [editingTest, setEditingTest] = useState(null);
  const [selectedTestId, setSelectedTestId] = useState(null);
  const [qForm, setQForm] = useState(EMPTY_Q);
  const [editingQ, setEditingQ] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: tests = [] } = useQuery({
    queryKey: ['admin-mock-tests'],
    queryFn: async () => (await apiClient.get('/admin/mock-tests')).data,
  });

  const activeId = selectedTestId || tests[0]?.id || null;

  const { data: detail } = useQuery({
    queryKey: ['admin-mock-test-detail', activeId],
    queryFn: async () => (await apiClient.get(`/admin/mock-tests/${activeId}`)).data,
    enabled: Boolean(activeId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-mock-tests'] });
    queryClient.invalidateQueries({ queryKey: ['admin-mock-test-detail'] });
    queryClient.invalidateQueries({ queryKey: ['mock-tests-list'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const saveTestMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: testForm.title.trim(),
        description: testForm.description.trim() || null,
        category: testForm.category,
        departmentId: testForm.departmentId ? Number(testForm.departmentId) : null,
        semesterId: testForm.semesterId ? Number(testForm.semesterId) : null,
        subjectId: testForm.subjectId ? Number(testForm.subjectId) : null,
        durationMinutes: Number(testForm.durationMinutes),
        passingPercentage: Number(testForm.passingPercentage),
        published: Boolean(testForm.published),
      };
      if (editingTest) {
        return (await apiClient.put(`/admin/mock-tests/${editingTest.id}`, payload)).data;
      }
      return (await apiClient.post('/admin/mock-tests', payload)).data;
    },
    onSuccess: (saved) => {
      setFeedback({ type: 'success', message: editingTest ? 'Mock test updated.' : 'Mock test created.' });
      setTestForm(EMPTY_TEST);
      setEditingTest(null);
      setSelectedTestId(saved.id);
      invalidate();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not save test.' }),
  });

  const deleteTestMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/mock-tests/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Mock test deleted.' });
      setSelectedTestId(null);
      invalidate();
    },
  });

  const saveQuestionMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...qForm,
        marks: Number(qForm.marks || 1),
      };
      if (editingQ) {
        return (await apiClient.put(`/admin/mock-tests/questions/${editingQ.id}`, payload)).data;
      }
      return (await apiClient.post(`/admin/mock-tests/${activeId}/questions`, payload)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingQ ? 'Question updated.' : 'Question added.' });
      setQForm(EMPTY_Q);
      setEditingQ(null);
      invalidate();
    },
    onError: (err) =>
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not save question.' }),
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (id) => (await apiClient.delete(`/admin/mock-tests/questions/${id}`)).data,
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Question deleted.' });
      invalidate();
    },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <p className="font-mono-tech text-[11px] font-semibold text-fuchsia-600 uppercase dark:text-fuchsia-300">
          ADMIN // MOCK TEST STUDIO
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold">Mock Tests &amp; Question Bank Manager</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Create timed assessments, add MCQ questions with explanations, and inspect aggregate pass analytics.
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Test Form + List */}
        <div className="space-y-4 lg:col-span-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTestMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold">
                <Plus className="h-4 w-4 text-fuchsia-500" />
                <span>{editingTest ? 'Edit Mock Test' : 'Create Mock Test'}</span>
              </h2>
              {editingTest && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTest(null);
                    setTestForm(EMPTY_TEST);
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
              placeholder="Test Title (e.g., DSA & Java Placement Sprint)"
              value={testForm.title}
              onChange={(e) => setTestForm({ ...testForm, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Test instructions or syllabus..."
              value={testForm.description}
              onChange={(e) => setTestForm({ ...testForm, description: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <div className="grid gap-2.5 sm:grid-cols-3">
              <select
                value={testForm.category}
                onChange={(e) => setTestForm({ ...testForm, category: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="TECHNICAL">Technical</option>
                <option value="APTITUDE">Aptitude</option>
                <option value="PLACEMENT">Placement</option>
                <option value="SUBJECT_QUIZ">Subject Quiz</option>
              </select>
              <input
                type="number"
                min={1}
                max={240}
                required
                placeholder="Mins"
                value={testForm.durationMinutes}
                onChange={(e) => setTestForm({ ...testForm, durationMinutes: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={1}
                max={100}
                required
                placeholder="Pass %"
                value={testForm.passingPercentage}
                onChange={(e) => setTestForm({ ...testForm, passingPercentage: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={testForm.departmentId}
                onChange={(e) => setTestForm({ ...testForm, departmentId: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="">All Departments</option>
                {(catalog?.departments || []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={testForm.subjectId}
                onChange={(e) => setTestForm({ ...testForm, subjectId: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="">General / All Subjects</option>
                {(catalog?.subjects || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={testForm.published}
                onChange={(e) => setTestForm({ ...testForm, published: e.target.checked })}
              />
              <span>Published to students</span>
            </label>

            <button
              type="submit"
              disabled={saveTestMutation.isPending}
              className="w-full rounded-2xl bg-fuchsia-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-fuchsia-500"
            >
              {editingTest ? 'Update Test' : 'Create Test'}
            </button>
          </form>

          <div className="space-y-2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
            <p className="font-mono-tech text-[11px] font-bold text-[var(--text-secondary)] uppercase">
              Mock Tests ({tests.length})
            </p>
            {tests.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedTestId(t.id)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3 ${
                  activeId === t.id
                    ? 'border-fuchsia-500 bg-fuchsia-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{t.title}</p>
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {t.questionCount} Qs • {t.durationMinutes}m • {t.published ? 'PUBLISHED' : 'DRAFT'}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTest(t);
                      setTestForm({
                        title: t.title,
                        description: t.description || '',
                        category: t.category,
                        departmentId: t.departmentId ? String(t.departmentId) : '',
                        semesterId: t.semesterId ? String(t.semesterId) : '',
                        subjectId: t.subjectId ? String(t.subjectId) : '',
                        durationMinutes: String(t.durationMinutes),
                        passingPercentage: String(t.passingPercentage),
                        published: t.published,
                      });
                    }}
                    className="rounded-lg p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTestMutation.mutate(t.id)}
                    className="rounded-lg p-1.5 text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Analytics + Question Bank */}
        <div className="space-y-4 lg:col-span-7">
          {!detail ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              Create or select a mock test on the left to add questions and view analytics.
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)] uppercase">Attempts</p>
                  <p className="mt-1 font-display text-2xl font-extrabold">{detail.submittedAttemptsCount}</p>
                </div>
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)] uppercase">Average Score</p>
                  <p className="mt-1 font-display text-2xl font-extrabold">{detail.averagePercentage}%</p>
                </div>
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)] uppercase">Pass Rate</p>
                  <p className="mt-1 font-display text-2xl font-extrabold">{detail.passRatePercentage}%</p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveQuestionMutation.mutate();
                }}
                className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold">
                    <BarChart3 className="h-4 w-4 text-fuchsia-500" />
                    <span>{editingQ ? 'Edit Question' : `Add Question to "${detail.test.title}"`}</span>
                  </h3>
                  {editingQ && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQ(null);
                        setQForm(EMPTY_Q);
                      }}
                      className="text-xs text-[var(--text-secondary)]"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  required
                  placeholder="Question text..."
                  value={qForm.questionText}
                  onChange={(e) => setQForm({ ...qForm, questionText: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Option A"
                    value={qForm.optionA}
                    onChange={(e) => setQForm({ ...qForm, optionA: e.target.value })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Option B"
                    value={qForm.optionB}
                    onChange={(e) => setQForm({ ...qForm, optionB: e.target.value })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Option C"
                    value={qForm.optionC}
                    onChange={(e) => setQForm({ ...qForm, optionC: e.target.value })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Option D"
                    value={qForm.optionD}
                    onChange={(e) => setQForm({ ...qForm, optionD: e.target.value })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <select
                    value={qForm.correctOption}
                    onChange={(e) => setQForm({ ...qForm, correctOption: e.target.value })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="A">Correct: Option A</option>
                    <option value="B">Correct: Option B</option>
                    <option value="C">Correct: Option C</option>
                    <option value="D">Correct: Option D</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={qForm.marks}
                    onChange={(e) => setQForm({ ...qForm, marks: e.target.value })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                    placeholder="Marks"
                  />
                  <input
                    type="text"
                    placeholder="Explanation (optional)"
                    value={qForm.explanation}
                    onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saveQuestionMutation.isPending}
                  className="rounded-2xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  {editingQ ? 'Update Question' : 'Add Question'}
                </button>
              </form>

              <div className="space-y-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
                <h3 className="flex items-center gap-2 font-display text-base font-bold">
                  <Trophy className="h-4 w-4 text-fuchsia-500" />
                  <span>Questions ({detail.questions.length})</span>
                </h3>
                {detail.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold">
                        Q{idx + 1}. {q.questionText}
                      </p>
                      <p className="mt-1 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                        Answer: {q.correctOption} • {q.marks} mark(s)
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQ(q);
                          setQForm({
                            questionText: q.questionText,
                            optionA: q.optionA,
                            optionB: q.optionB,
                            optionC: q.optionC,
                            optionD: q.optionD,
                            correctOption: q.correctOption,
                            marks: String(q.marks),
                            explanation: q.explanation || '',
                          });
                        }}
                        className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteQuestionMutation.mutate(q.id)}
                        className="rounded-lg border border-rose-500/25 p-1.5 text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
