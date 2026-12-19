import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookMarked,
  Bookmark,
  Brain,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Folder,
  HelpCircle,
  Layers,
  Loader2,
  RotateCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PdfPreviewModal from '../components/PdfPreviewModal';

const AI_MODES = [
  { id: 'SUMMARY', label: 'AI Summarizer', icon: FileText },
  { id: 'QUIZ', label: 'Quiz Generator', icon: CheckCircle2 },
  { id: 'ASK_NOTES', label: 'Ask Your Notes', icon: HelpCircle },
  { id: 'FLASHCARDS', label: 'Flashcards', icon: Layers },
  { id: 'IMPORTANT_QUESTIONS', label: 'Important Questions', icon: Sparkles },
];

function parseResult(job) {
  if (!job?.resultJson) return null;
  try {
    return JSON.parse(job.resultJson);
  } catch {
    return null;
  }
}

export default function NotesLibraryPage() {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [folderFilter, setFolderFilter] = useState('');
  const [folderInput, setFolderInput] = useState('Exam Revision');

  const [previewNote, setPreviewNote] = useState(null);
  const [selectedNote, setSelectedNote] = useState(null);
  const [aiMode, setAiMode] = useState('SUMMARY');
  const [quizDifficulty, setQuizDifficulty] = useState('MEDIUM');
  const [askQuestion, setAskQuestion] = useState('');
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [feedback, setFeedback] = useState('');

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: folders = [] } = useQuery({
    queryKey: ['note-folders'],
    queryFn: async () => (await apiClient.get('/notes/folders')).data,
  });

  const filteredSubjects = useMemo(() => {
    if (!catalog?.subjects) return [];
    return catalog.subjects.filter((s) => {
      if (departmentId && String(s.departmentId) !== String(departmentId)) return false;
      if (semesterId && String(s.semesterId) !== String(semesterId)) return false;
      return true;
    });
  }, [catalog, departmentId, semesterId]);

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['study-notes', q, departmentId, semesterId, subjectId, bookmarkedOnly, folderFilter],
    queryFn: async () =>
      (
        await apiClient.get('/notes', {
          params: {
            q: q.trim() || undefined,
            departmentId: departmentId || undefined,
            semesterId: semesterId || undefined,
            subjectId: subjectId || undefined,
            bookmarkedOnly,
            folderName: folderFilter || undefined,
          },
        })
      ).data,
  });

  const { data: aiJobs = [] } = useQuery({
    queryKey: ['note-ai-jobs', selectedNote?.id],
    queryFn: async () => (await apiClient.get(`/notes/${selectedNote.id}/ai-jobs`)).data,
    enabled: Boolean(selectedNote?.id),
    refetchInterval: (query) => {
      const list = query.state.data || [];
      return list.some((j) => j.status === 'PENDING' || j.status === 'PROCESSING') ? 1000 : false;
    },
  });

  useEffect(() => {
    setCardIndex(0);
    setCardFlipped(false);
    setRevealedAnswers({});
  }, [selectedNote?.id, aiMode]);

  const bookmarkMutation = useMutation({
    mutationFn: async ({ note, remove }) => {
      if (remove) {
        await apiClient.delete(`/notes/${note.id}/bookmark`);
      } else {
        await apiClient.put(`/notes/${note.id}/bookmark`, {
          folderName: folderInput.trim() || 'Saved Notes',
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['study-notes'] });
      queryClient.invalidateQueries({ queryKey: ['note-folders'] });
    },
  });

  const runAiMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post(`/notes/${selectedNote.id}/ai-jobs`, {
          jobType: aiMode,
          promptOrQuestion: aiMode === 'ASK_NOTES' ? askQuestion.trim() : null,
          difficulty: aiMode === 'QUIZ' ? quizDifficulty : null,
        })
      ).data,
    onSuccess: () => {
      if (aiMode === 'ASK_NOTES') setAskQuestion('');
      queryClient.invalidateQueries({ queryKey: ['note-ai-jobs', selectedNote?.id] });
    },
  });

  const completeQuizMutation = useMutation({
    mutationFn: async (jobId) => apiClient.post(`/notes/ai-jobs/${jobId}/complete-quiz`),
    onSuccess: () => {
      setFeedback('Quiz completion logged (+35 XP toward your streak & Quiz Master badge)!');
      queryClient.invalidateQueries({ queryKey: ['gamification-me'] });
      refreshUser();
    },
  });

  const handleDownload = async (note) => {
    const res = await apiClient.get(`/notes/${note.id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = note.originalFilename || `${note.title}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const activeJob = aiJobs.find((j) => j.jobType === aiMode);
  const parsed = parseResult(activeJob);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-sky-500/12 via-indigo-500/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-sky-600 dark:text-sky-300">
              <BookMarked className="h-3.5 w-3.5" />
              <span>MOD_06 // NOTES LIBRARY &amp; AI STUDY ASSISTANT</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Notes Library &amp; Async AI Tutor
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Organize PDF lecture notes in folders and run background AI Summarizer, Quiz, Flashcards, Exam
              Questions, and Ask-Your-Notes with page references.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <Folder className="h-4 w-4 text-sky-500" />
            <span className="text-xs font-semibold">Save Folder:</span>
            <input
              type="text"
              value={folderInput}
              onChange={(e) => setFolderInput(e.target.value)}
              placeholder="Exam Revision"
              className="w-32 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs"
            />
          </div>
        </div>
      </section>

      {feedback && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search topic, title, or tags..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setSubjectId('');
          }}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
        >
          <option value="">All Departments</option>
          {(catalog?.departments || []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={semesterId}
          onChange={(e) => {
            setSemesterId(e.target.value);
            setSubjectId('');
          }}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
        >
          <option value="">All Semesters</option>
          {(catalog?.semesters || []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
        >
          <option value="">All Subjects</option>
          {filteredSubjects.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {sub.code} — {sub.name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs"
          >
            <option value="">All Folders</option>
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <label className="flex shrink-0 items-center gap-1.5 text-xs font-semibold">
            <input
              type="checkbox"
              checked={bookmarkedOnly}
              onChange={(e) => setBookmarkedOnly(e.target.checked)}
            />
            Saved
          </label>
        </div>
      </div>

      {/* Main Split: Notes Grid + AI Studio */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {isLoading ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
              Loading notes library...
            </div>
          ) : notes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              No study notes found. Admins can upload PDF notes in <strong>Notes Manager</strong>.
            </div>
          ) : (
            notes.map((note) => {
              const active = selectedNote?.id === note.id;
              return (
                <article
                  key={note.id}
                  className={`rounded-3xl border p-4 shadow-sm transition ${
                    active
                      ? 'border-sky-500 bg-sky-500/8'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-sky-600 dark:text-sky-300">
                        {note.subjectCode} • {note.topicName}
                      </span>
                      {note.bookmarked && note.bookmarkFolder && (
                        <span className="ml-1.5 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono-tech text-[10px] text-amber-600 dark:text-amber-300">
                          {note.bookmarkFolder}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => bookmarkMutation.mutate({ note, remove: note.bookmarked })}
                      className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-amber-500"
                      title={note.bookmarked ? 'Remove from saved' : `Save to "${folderInput}"`}
                    >
                      <Bookmark className={`h-4 w-4 ${note.bookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>

                  <h3 className="mt-2 font-display text-base font-bold">{note.title}</h3>
                  {note.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">{note.description}</p>
                  )}
                  <p className="mt-1.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {note.departmentCode} • Sem {note.semesterNumber}
                    {note.facultyName ? ` • Prof. ${note.facultyName}` : ''}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewNote(note)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-semibold hover:border-sky-500/40"
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(note)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-semibold hover:border-sky-500/40"
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedNote(note)}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-500"
                    >
                      <Brain className="h-3.5 w-3.5" /> AI Assistant
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* AI Assistant Workspace */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-7">
          {!selectedNote ? (
            <div className="flex h-full min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center">
              <Brain className="h-10 w-10 text-sky-500/60" />
              <p className="mt-3 font-display text-base font-bold">Select a Study Note for AI Tools</p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                Click <strong>AI Assistant</strong> on any PDF note to run background Summarization, Quiz Generation,
                Grounded Q&amp;A, Flashcards, or Important Exam Questions.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-[var(--border-subtle)] pb-3">
                <p className="font-mono-tech text-[10px] font-semibold text-sky-600 uppercase dark:text-sky-300">
                  AI STUDIO // {selectedNote.subjectCode} — {selectedNote.topicName}
                </p>
                <h2 className="mt-1 font-display text-lg font-extrabold">{selectedNote.title}</h2>
              </div>

              {/* AI Mode Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {AI_MODES.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAiMode(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        aiMode === m.id
                          ? 'bg-sky-600 text-white'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Controls per Mode */}
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
                {aiMode === 'QUIZ' && (
                  <select
                    value={quizDifficulty}
                    onChange={(e) => setQuizDifficulty(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="EASY">Easy Difficulty</option>
                    <option value="MEDIUM">Medium Difficulty</option>
                    <option value="HARD">Hard Difficulty</option>
                  </select>
                )}

                {aiMode === 'ASK_NOTES' && (
                  <input
                    type="text"
                    placeholder="Ask a question grounded in this PDF..."
                    value={askQuestion}
                    onChange={(e) => setAskQuestion(e.target.value)}
                    className="min-w-52 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                  />
                )}

                <button
                  type="button"
                  disabled={
                    runAiMutation.isPending ||
                    (aiMode === 'ASK_NOTES' && !askQuestion.trim()) ||
                    activeJob?.status === 'PENDING' ||
                    activeJob?.status === 'PROCESSING'
                  }
                  onClick={() => runAiMutation.mutate()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {aiMode === 'ASK_NOTES'
                      ? 'Ask Notes (Async)'
                      : activeJob
                        ? `Regenerate ${aiMode.replaceAll('_', ' ')}`
                        : `Generate ${aiMode.replaceAll('_', ' ')}`}
                  </span>
                </button>
              </div>

              {/* Job Status / Output */}
              {!activeJob && (
                <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                  No {aiMode.replaceAll('_', ' ').toLowerCase()} generated yet. Click the button above to queue an
                  async background job.
                </p>
              )}

              {(activeJob?.status === 'PENDING' || activeJob?.status === 'PROCESSING') && (
                <div className="flex items-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs font-semibold text-sky-700 dark:text-sky-300">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Background AI job is {activeJob.status.toLowerCase()} PDF content...</span>
                </div>
              )}

              {activeJob?.status === 'FAILED' && (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-600 dark:text-rose-300">
                  AI job failed: {activeJob.errorMessage}
                </div>
              )}

              {activeJob?.status === 'COMPLETED' && parsed && (
                <div className="space-y-4">
                  {/* 1. SUMMARY */}
                  {aiMode === 'SUMMARY' && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
                        <p className="font-mono-tech text-[10px] font-bold text-sky-600 uppercase dark:text-sky-300">
                          Concise Summary
                        </p>
                        <p className="mt-1.5 text-sm">{parsed.conciseSummary}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(parsed.keyConcepts || []).map((c, idx) => (
                          <span
                            key={idx}
                            className="rounded-full bg-indigo-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-indigo-600 dark:text-indigo-300"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                      <div className="space-y-2">
                        {(parsed.chapterSummaries || []).map((ch, idx) => (
                          <div
                            key={idx}
                            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3"
                          >
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{ch.chapterTitle}</span>
                              <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                                {ch.pageRange}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">{ch.summary}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. QUIZ */}
                  {aiMode === 'QUIZ' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-xs font-bold">
                          Difficulty: {parsed.difficulty}
                        </span>
                        <button
                          type="button"
                          onClick={() => completeQuizMutation.mutate(activeJob.id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Complete Quiz (+35 XP)
                        </button>
                      </div>

                      {(parsed.mcqs || []).map((q, idx) => {
                        const key = `mcq-${idx}`;
                        return (
                          <div
                            key={key}
                            className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3.5 text-xs"
                          >
                            <p className="font-bold">
                              Q{idx + 1}. {q.question}
                            </p>
                            <div className="grid gap-1.5 sm:grid-cols-2">
                              {(q.options || []).map((opt, oIdx) => (
                                <div
                                  key={oIdx}
                                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5"
                                >
                                  {opt}
                                </div>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedAnswers({ ...revealedAnswers, [key]: !revealedAnswers[key] })
                              }
                              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
                            >
                              {revealedAnswers[key] ? 'Hide Answer' : 'Show Answer & Explanation'}
                            </button>
                            {revealedAnswers[key] && (
                              <p className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-700 dark:text-emerald-300">
                                <strong>Answer:</strong> {q.correctAnswer} — {q.explanation} (Page {q.pageRef})
                              </p>
                            )}
                          </div>
                        );
                      })}

                      {(parsed.trueFalse || []).map((tf, idx) => (
                        <div
                          key={`tf-${idx}`}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3.5 text-xs"
                        >
                          <p className="font-bold">True / False: {tf.statement}</p>
                          <p className="mt-1 text-emerald-600 dark:text-emerald-300">
                            Answer: {String(tf.answer).toUpperCase()} — {tf.explanation}
                          </p>
                        </div>
                      ))}

                      {(parsed.shortAnswer || []).map((sa, idx) => (
                        <div
                          key={`sa-${idx}`}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3.5 text-xs"
                        >
                          <p className="font-bold">Short Answer: {sa.question}</p>
                          <p className="mt-1 text-[var(--text-secondary)]">Sample: {sa.sampleAnswer}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 3. ASK YOUR NOTES */}
                  {aiMode === 'ASK_NOTES' && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm">
                        <p className="font-mono-tech text-[10px] font-bold text-sky-600 uppercase dark:text-sky-300">
                          Question: {parsed.question}
                        </p>
                        <p className="mt-2">{parsed.answer}</p>
                      </div>
                      {(parsed.groundedCitations || []).map((cit, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3 text-xs"
                        >
                          <span className="font-mono-tech font-bold text-indigo-500">Page {cit.page}: </span>
                          <span className="text-[var(--text-secondary)]">&ldquo;{cit.excerpt}&rdquo;</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 4. FLASHCARDS */}
                  {aiMode === 'FLASHCARDS' && (parsed.flashcards || []).length > 0 && (
                    <div className="space-y-3">
                      {(() => {
                        const cards = parsed.flashcards;
                        const current = cards[cardIndex % cards.length];
                        return (
                          <>
                            <div
                              onClick={() => setCardFlipped((f) => !f)}
                              className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-3xl border border-indigo-500/35 bg-gradient-to-br from-indigo-500/10 to-sky-500/10 p-6 text-center transition hover:border-indigo-500"
                            >
                              <span className="font-mono-tech text-[10px] font-bold text-[var(--text-secondary)] uppercase">
                                {cardFlipped ? 'ANSWER (CLICK TO FLIP)' : 'PROMPT (CLICK TO FLIP)'} • Page{' '}
                                {current.pageRef}
                              </span>
                              <p className="mt-3 font-display text-lg font-bold">
                                {cardFlipped ? current.back : current.front}
                              </p>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setCardFlipped(false);
                                  setCardIndex((i) => (i - 1 + cards.length) % cards.length);
                                }}
                                className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 font-semibold"
                              >
                                Previous
                              </button>
                              <button
                                type="button"
                                onClick={() => setCardFlipped((f) => !f)}
                                className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-300"
                              >
                                <RotateCw className="h-3.5 w-3.5" />
                                Card {(cardIndex % cards.length) + 1} / {cards.length}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCardFlipped(false);
                                  setCardIndex((i) => (i + 1) % cards.length);
                                }}
                                className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 font-semibold"
                              >
                                Next
                              </button>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}

                  {/* 5. IMPORTANT QUESTIONS */}
                  {aiMode === 'IMPORTANT_QUESTIONS' && (
                    <div className="space-y-3">
                      {(parsed.topics || []).map((t, idx) => (
                        <div key={idx} className="space-y-2">
                          <h3 className="font-display text-sm font-bold">{t.topic}</h3>
                          {(t.questions || []).map((q, qIdx) => (
                            <div
                              key={qIdx}
                              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold">{q.question}</span>
                                <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-amber-600 dark:text-amber-300">
                                  {q.marksHint}
                                </span>
                              </div>
                              <p className="mt-1 text-[var(--text-secondary)]">
                                Key points: {q.keyPoints} (Page {q.pageRef})
                              </p>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {previewNote && (
        <PdfPreviewModal
          paper={previewNote}
          previewPath={`/notes/${previewNote.id}/preview`}
          subtitle={`${previewNote.departmentCode} → Sem ${previewNote.semesterNumber} → ${previewNote.subjectCode} → ${previewNote.topicName}`}
          onClose={() => setPreviewNote(null)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}
