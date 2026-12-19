import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookMarked, CalendarPlus, GraduationCap, Newspaper, Trophy, Upload } from 'lucide-react';
import { apiClient } from '../api/client';

export default function FacultyWorkspacePage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('notes');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Notes form
  const [noteForm, setNoteForm] = useState({
    title: '',
    topicName: '',
    description: '',
    tags: '',
    departmentId: '',
    semesterId: '',
    subjectId: '',
  });
  const [noteFile, setNoteFile] = useState(null);

  // Announcement form
  const [newsForm, setNewsForm] = useState({
    title: '',
    category: 'ACADEMIC_UPDATE',
    summary: '',
    content: '',
    departmentId: '',
  });

  // Assignment deadline form
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    departmentId: '',
    semesterId: '',
  });

  // Quiz form
  const [quizForm, setQuizForm] = useState({
    title: '',
    description: '',
    subjectId: '',
    durationMinutes: '20',
    passingPercentage: '50',
  });
  const [createdTestId, setCreatedTestId] = useState(null);
  const [qForm, setQForm] = useState({
    questionText: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctOption: 'A',
    marks: '1',
    explanation: '',
  });

  const { data: facultyCtx } = useQuery({
    queryKey: ['faculty-me'],
    queryFn: async () => (await apiClient.get('/faculty/me')).data,
  });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const allowedSubjects = useMemo(() => {
    if (!catalog?.subjects) return [];
    const assigned = facultyCtx?.assignedSubjects || [];
    if (assigned.length === 0) return catalog.subjects;
    const ids = new Set(assigned.map((s) => s.id));
    return catalog.subjects.filter((s) => ids.has(s.id));
  }, [catalog, facultyCtx]);

  const uploadNoteMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      const meta = {
        ...noteForm,
        facultyName: facultyCtx?.fullName || null,
        departmentId: Number(noteForm.departmentId),
        semesterId: Number(noteForm.semesterId),
        subjectId: Number(noteForm.subjectId),
      };
      fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
      fd.append('file', noteFile);
      return (await apiClient.post('/faculty/notes', fd)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Study notes uploaded for students.' });
      setNoteForm({ title: '', topicName: '', description: '', tags: '', departmentId: '', semesterId: '', subjectId: '' });
      setNoteFile(null);
      queryClient.invalidateQueries({ queryKey: ['study-notes'] });
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Upload failed.' }),
  });

  const publishAnnouncementMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      const meta = {
        title: newsForm.title.trim(),
        category: newsForm.category,
        summary: newsForm.summary.trim(),
        content: newsForm.content.trim(),
        departmentId: newsForm.departmentId ? Number(newsForm.departmentId) : null,
      };
      fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
      return (await apiClient.post('/faculty/announcements', fd)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Academic announcement published.' });
      setNewsForm({ title: '', category: 'ACADEMIC_UPDATE', summary: '', content: '', departmentId: '' });
      queryClient.invalidateQueries({ queryKey: ['news-feed'] });
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Publish failed.' }),
  });

  const publishAssignmentMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/faculty/assignments', {
          ...assignForm,
          departmentId: assignForm.departmentId ? Number(assignForm.departmentId) : null,
          semesterId: assignForm.semesterId ? Number(assignForm.semesterId) : null,
        })
      ).data,
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Assignment deadline added to Academic Calendar.' });
      setAssignForm({ title: '', description: '', dueDate: '', departmentId: '', semesterId: '' });
      queryClient.invalidateQueries({ queryKey: ['calendar-events'] });
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to schedule.' }),
  });

  const createQuizMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/faculty/mock-tests', {
          title: quizForm.title.trim(),
          description: quizForm.description.trim() || null,
          category: 'SUBJECT_QUIZ',
          subjectId: quizForm.subjectId ? Number(quizForm.subjectId) : null,
          durationMinutes: Number(quizForm.durationMinutes),
          passingPercentage: Number(quizForm.passingPercentage),
          published: true,
        })
      ).data,
    onSuccess: (created) => {
      setCreatedTestId(created.id);
      setFeedback({ type: 'success', message: `Quiz "${created.title}" created. Now add questions below!` });
      queryClient.invalidateQueries({ queryKey: ['mock-tests-list'] });
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to create quiz.' }),
  });

  const addQuestionMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post(`/faculty/mock-tests/${createdTestId}/questions`, {
          ...qForm,
          marks: Number(qForm.marks || 1),
        })
      ).data,
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Question added to quiz.' });
      setQForm({
        questionText: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctOption: 'A',
        marks: '1',
        explanation: '',
      });
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to add question.' }),
  });

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-teal-500/12 via-indigo-500/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-teal-600 dark:text-teal-300">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>FACULTY WORKSPACE // {facultyCtx?.employeeCode || 'FACULTY'}</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold">
              Faculty Content &amp; Subject Manager
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Assigned subjects:{' '}
              {facultyCtx?.assignedSubjects?.length
                ? facultyCtx.assignedSubjects.map((s) => `${s.code} (${s.name})`).join(', ')
                : 'All subjects (unrestricted)'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'notes', label: 'Upload Notes', icon: BookMarked },
              { id: 'announcements', label: 'Announcements', icon: Newspaper },
              { id: 'assignments', label: 'Assignments', icon: CalendarPlus },
              { id: 'quizzes', label: 'Create Quiz', icon: Trophy },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold ${
                    tab === t.id
                      ? 'bg-teal-600 text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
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

      {tab === 'notes' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!noteFile) {
              setFeedback({ type: 'error', message: 'Please select a PDF file (.pdf) before uploading.' });
              return;
            }
            setFeedback({ type: '', message: '' });
            uploadNoteMutation.mutate();
          }}
          className="max-w-2xl space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <h2 className="font-display text-base font-bold">Upload Subject Notes (PDF)</h2>
          <input
            type="text"
            required
            placeholder="Title"
            value={noteForm.title}
            onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Topic Name"
            value={noteForm.topicName}
            onChange={(e) => setNoteForm({ ...noteForm, topicName: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <div className="grid gap-2.5 sm:grid-cols-3">
            <select
              required
              value={noteForm.departmentId}
              onChange={(e) => setNoteForm({ ...noteForm, departmentId: e.target.value })}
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
              value={noteForm.semesterId}
              onChange={(e) => setNoteForm({ ...noteForm, semesterId: e.target.value })}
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
              value={noteForm.subjectId}
              onChange={(e) => setNoteForm({ ...noteForm, subjectId: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">Assigned Subject</option>
              {allowedSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Description"
            value={noteForm.description}
            onChange={(e) => setNoteForm({ ...noteForm, description: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-teal-500/40 bg-teal-500/5 px-4 py-3 text-xs font-semibold">
            <Upload className="h-4 w-4" />
            <span>{noteFile ? noteFile.name : 'Choose PDF Note'}</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setNoteFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
          <button
            type="submit"
            disabled={uploadNoteMutation.isPending}
            className="rounded-2xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-500"
          >
            {uploadNoteMutation.isPending ? 'Uploading...' : 'Upload Notes'}
          </button>
        </form>
      )}

      {tab === 'announcements' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            publishAnnouncementMutation.mutate();
          }}
          className="max-w-2xl space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <h2 className="font-display text-base font-bold">Publish Academic Announcement</h2>
          <input
            type="text"
            required
            placeholder="Headline"
            value={newsForm.title}
            onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <select
              value={newsForm.category}
              onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="ACADEMIC_UPDATE">Academic Update</option>
              <option value="EXAM_NOTICE">Exam Notice</option>
              <option value="WORKSHOP">Workshop</option>
              <option value="COLLEGE_ANNOUNCEMENT">College Announcement</option>
            </select>
            <select
              value={newsForm.departmentId}
              onChange={(e) => setNewsForm({ ...newsForm, departmentId: e.target.value })}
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
            placeholder="Short summary"
            value={newsForm.summary}
            onChange={(e) => setNewsForm({ ...newsForm, summary: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            required
            placeholder="Full details..."
            value={newsForm.content}
            onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-2xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-500"
          >
            Publish Academic Notice
          </button>
        </form>
      )}

      {tab === 'assignments' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            publishAssignmentMutation.mutate();
          }}
          className="max-w-2xl space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <h2 className="font-display text-base font-bold">Schedule Assignment Deadline</h2>
          <input
            type="text"
            required
            placeholder="Assignment Title (e.g., OS Lab 4 — Bankers Algorithm)"
            value={assignForm.title}
            onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <div className="grid gap-2.5 sm:grid-cols-3">
            <input
              type="date"
              required
              value={assignForm.dueDate}
              onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
            <select
              value={assignForm.departmentId}
              onChange={(e) => setAssignForm({ ...assignForm, departmentId: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">All Departments</option>
              {(catalog?.departments || []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code}
                </option>
              ))}
            </select>
            <select
              value={assignForm.semesterId}
              onChange={(e) => setAssignForm({ ...assignForm, semesterId: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">All Semesters</option>
              {(catalog?.semesters || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={3}
            placeholder="Submission instructions..."
            value={assignForm.description}
            onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-2xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-500"
          >
            Add Assignment to Calendar
          </button>
        </form>
      )}

      {tab === 'quizzes' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createQuizMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
          >
            <h2 className="font-display text-base font-bold">1. Create Subject Quiz</h2>
            <input
              type="text"
              required
              placeholder="Quiz Title"
              value={quizForm.title}
              onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <select
              required={allowedSubjects.length > 0}
              value={quizForm.subjectId}
              onChange={(e) => setQuizForm({ ...quizForm, subjectId: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              <option value="">Select Subject</option>
              {allowedSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="number"
                min={1}
                value={quizForm.durationMinutes}
                onChange={(e) => setQuizForm({ ...quizForm, durationMinutes: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                placeholder="Duration (mins)"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={quizForm.passingPercentage}
                onChange={(e) => setQuizForm({ ...quizForm, passingPercentage: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                placeholder="Pass %"
              />
            </div>
            <button
              type="submit"
              className="rounded-2xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white"
            >
              Create Quiz
            </button>
          </form>

          {createdTestId && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addQuestionMutation.mutate();
              }}
              className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
            >
              <h2 className="font-display text-base font-bold">2. Add Question to Quiz #{createdTestId}</h2>
              <input
                type="text"
                required
                placeholder="Question"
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
              <select
                value={qForm.correctOption}
                onChange={(e) => setQForm({ ...qForm, correctOption: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="A">Correct: A</option>
                <option value="B">Correct: B</option>
                <option value="C">Correct: C</option>
                <option value="D">Correct: D</option>
              </select>
              <button
                type="submit"
                className="rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white"
              >
                Add Question
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
