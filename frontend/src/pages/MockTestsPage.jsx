import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  History,
  Play,
  Search,
  Send,
  Trophy,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  { value: 'APTITUDE', label: 'Aptitude' },
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'PLACEMENT', label: 'Placement' },
  { value: 'SUBJECT_QUIZ', label: 'Subject Quiz' },
];

export default function MockTestsPage() {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('catalog');
  const [category, setCategory] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [q, setQ] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeResult, setActiveResult] = useState(null);

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: tests = [], isLoading } = useQuery({
    queryKey: ['mock-tests-list', category, departmentId, q],
    queryFn: async () =>
      (
        await apiClient.get('/mock-tests', {
          params: {
            category: category || undefined,
            departmentId: departmentId || undefined,
            q: q.trim() || undefined,
          },
        })
      ).data,
  });

  const { data: myAttempts = [] } = useQuery({
    queryKey: ['mock-tests-my-attempts'],
    queryFn: async () => (await apiClient.get('/mock-tests/my-attempts')).data,
  });

  const startMutation = useMutation({
    mutationFn: async (testId) => (await apiClient.post(`/mock-tests/${testId}/start`)).data,
    onSuccess: (data) => {
      setFeedback({ type: '', message: '' });
      setActiveResult(null);
      setAnswers({});
      setCurrentIdx(0);
      setSecondsLeft((data.test.durationMinutes || 30) * 60);
      setElapsedSeconds(0);
      setActiveAttempt(data);
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Unable to start mock test.' });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post(`/mock-tests/attempts/${activeAttempt.attemptId}/submit`, {
          answers,
          timeSpentSeconds: elapsedSeconds,
        })
      ).data,
    onSuccess: (res) => {
      setActiveAttempt(null);
      setActiveResult(res);
      setFeedback({
        type: 'success',
        message: `Test submitted! Score: ${res.score}/${res.totalMarks} (${res.percentage}%). +35 XP logged!`,
      });
      queryClient.invalidateQueries({ queryKey: ['mock-tests-my-attempts'] });
      queryClient.invalidateQueries({ queryKey: ['gamification-me'] });
      refreshUser();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to submit test.' });
    },
  });

  const loadAttemptDetailMutation = useMutation({
    mutationFn: async (attemptId) => (await apiClient.get(`/mock-tests/attempts/${attemptId}`)).data,
    onSuccess: (res) => {
      setActiveAttempt(null);
      setActiveResult(res);
    },
  });

  // Countdown timer when activeAttempt is open
  useEffect(() => {
    if (!activeAttempt) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAttempt]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // --- LIVE TEST RUNNER VIEW ---
  if (activeAttempt) {
    const qList = activeAttempt.questions || [];
    const currentQ = qList[currentIdx];
    const options = [
      { key: 'A', text: currentQ.optionA },
      { key: 'B', text: currentQ.optionB },
      { key: 'C', text: currentQ.optionC },
      { key: 'D', text: currentQ.optionD },
    ];

    return (
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-fuchsia-500/35 bg-fuchsia-500/10 p-5">
          <div>
            <p className="font-mono-tech text-[11px] font-bold text-fuchsia-600 uppercase dark:text-fuchsia-300">
              LIVE MOCK TEST // {activeAttempt.test.category}
            </p>
            <h1 className="mt-1 font-display text-xl font-extrabold">{activeAttempt.test.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 font-mono-tech text-sm font-bold">
              <Clock className="h-4 w-4 text-fuchsia-500" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
            <button
              type="button"
              disabled={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
              className="inline-flex items-center gap-2 rounded-2xl bg-fuchsia-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-fuchsia-500"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitMutation.isPending ? 'Submitting...' : 'Submit Test'}</span>
            </button>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm lg:col-span-8">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-xs font-bold text-[var(--text-secondary)]">
                QUESTION {currentIdx + 1} OF {qList.length}
              </span>
              <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono-tech text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                {currentQ.marks} Mark(s)
              </span>
            </div>

            <p className="font-display text-lg font-bold">{currentQ.questionText}</p>

            <div className="space-y-2.5">
              {options.map((opt) => {
                const selected = answers[currentQ.id] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAnswers({ ...answers, [currentQ.id]: opt.key })}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left text-sm transition ${
                      selected
                        ? 'border-fuchsia-500 bg-fuchsia-500/15 font-semibold'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 hover:border-fuchsia-500/40'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-tech text-xs font-bold ${
                        selected ? 'bg-fuchsia-600 text-white' : 'bg-[var(--bg-surface)]'
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => i - 1)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentIdx === qList.length - 1}
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                Next Question
              </button>
            </div>
          </div>

          <aside className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-4">
            <h2 className="font-mono-tech text-xs font-bold text-[var(--text-secondary)] uppercase">
              Question Palette ({Object.keys(answers).length}/{qList.length} answered)
            </h2>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {qList.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const answered = Boolean(answers[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`rounded-xl border py-2 font-mono-tech text-xs font-bold ${
                      isCurrent
                        ? 'border-fuchsia-500 bg-fuchsia-600 text-white'
                        : answered
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // --- RESULT & REVIEW VIEW ---
  if (activeResult) {
    return (
      <div className="space-y-6">
        <section
          className={`flex flex-col justify-between gap-4 rounded-3xl border p-6 sm:flex-row sm:items-center ${
            activeResult.passed
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-amber-500/40 bg-amber-500/10'
          }`}
        >
          <div>
            <span className="font-mono-tech text-xs font-bold uppercase">
              {activeResult.passed ? 'PASSED' : 'NEEDS PRACTICE'} • {activeResult.category}
            </span>
            <h1 className="mt-1 font-display text-2xl font-extrabold">{activeResult.testTitle}</h1>
            <p className="mt-1 text-sm">
              Score: <strong>{activeResult.score} / {activeResult.totalMarks}</strong> ({activeResult.percentage}%) •
              Time spent: {formatTimer(activeResult.timeSpentSeconds)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveResult(null)}
            className="self-start rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold"
          >
            Back to Mock Tests
          </button>
        </section>

        <div className="space-y-3">
          {activeResult.review.map((item, idx) => (
            <div
              key={item.questionId}
              className={`rounded-3xl border p-5 ${
                item.correct
                  ? 'border-emerald-500/35 bg-emerald-500/5'
                  : 'border-rose-500/35 bg-rose-500/5'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-sm font-bold">
                  Q{idx + 1}. {item.questionText}
                </p>
                {item.correct ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                )}
              </div>
              <p className="mt-2 font-mono-tech text-xs">
                Your answer: <strong>{item.selectedOption || 'Not answered'}</strong> • Correct answer:{' '}
                <strong className="text-emerald-600 dark:text-emerald-300">{item.correctOption}</strong>
              </p>
              {item.explanation && (
                <p className="mt-2 rounded-xl bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-secondary)]">
                  <strong>Explanation:</strong> {item.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-fuchsia-500/12 via-purple-600/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-fuchsia-600 dark:text-fuchsia-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>MOD_08 // MOCK TESTS &amp; ASSESSMENTS</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Timed Mock Tests &amp; Scorecards
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Attempt aptitude, technical, placement, and subject mock tests. Your test scores and answer reviews are
              strictly private.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('catalog')}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold ${
                tab === 'catalog'
                  ? 'bg-fuchsia-600 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <Play className="h-4 w-4" />
              <span>Available Tests</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold ${
                tab === 'history'
                  ? 'bg-fuchsia-600 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <History className="h-4 w-4" />
              <span>My Results ({myAttempts.length})</span>
            </button>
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

      {tab === 'catalog' && (
        <>
          <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="text"
                placeholder="Search mock tests..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              <option value="">All Departments</option>
              {(catalog?.departments || []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
              Loading mock tests...
            </div>
          ) : tests.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              No mock tests published yet. Admins can create tests in <strong>Mock Test Manager</strong>.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tests.map((test) => (
                <article
                  key={test.id}
                  className="flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-fuchsia-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-fuchsia-600 dark:text-fuchsia-300">
                        {test.category.replaceAll('_', ' ')}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                        {test.durationMinutes} mins
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-lg font-bold">{test.title}</h2>
                    {test.description && (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">{test.description}</p>
                    )}
                    <p className="mt-2 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {test.questionCount} questions • {test.totalMarks} marks • Pass {test.passingPercentage}%
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={startMutation.isPending || test.questionCount === 0}
                    onClick={() => startMutation.mutate(test.id)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-fuchsia-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-fuchsia-500 disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{test.questionCount === 0 ? 'No Questions Yet' : 'Start Mock Test'}</span>
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {myAttempts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              You haven&apos;t submitted any mock tests yet.
            </div>
          ) : (
            myAttempts.map((att) => (
              <div
                key={att.attemptId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-base font-bold">{att.testTitle}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                        att.passed
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {att.passed ? 'PASSED' : 'PRACTICE'} • {att.percentage}%
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                    Score {att.score}/{att.totalMarks} • {att.category}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => loadAttemptDetailMutation.mutate(att.attemptId)}
                  className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:border-fuchsia-500/50"
                >
                  Review Answers
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
