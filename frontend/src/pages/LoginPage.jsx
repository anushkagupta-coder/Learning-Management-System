import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { GraduationCap, Lock, Mail, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const CAMPUS_QUOTES = [
  'Less scrolling, more scoring. Welcome to your college hub!',
  "Assignments won't do themselves. But hey, we've got your back!",
  'Your campus life, minus the chaos.',
  'Big dreams, small deadlines, one College Connect.',
  'Login now. Procrastinate productively later. 😉',
  'Where attendance meets ambition and coffee meets deadlines.',
  'One login. A whole lot of college magic.',
];

export default function LoginPage() {
  const { loginStudent, registerStudent, loginFaculty, loginAdmin } = useAuth();
  const [mode, setMode] = useState('student-login');
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % CAMPUS_QUOTES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: catalog } = useQuery({
    queryKey: ['public-academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
    enabled: mode === 'student-register',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'student-login') {
        await loginStudent({ email, password });
      } else if (mode === 'faculty-login') {
        await loginFaculty({ email, password });
      } else if (mode === 'admin-login') {
        await loginAdmin({ email, password });
      } else {
        await registerStudent({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          rollNumber: rollNumber.trim(),
          departmentId: departmentId ? Number(departmentId) : null,
          semesterId: semesterId ? Number(semesterId) : null,
        });
      }
    } catch (err) {
      const data = err.response?.data;
      if (!err.response || (err.response.status >= 500 && !data?.message)) {
        setError('Cannot reach the backend server on port 8080. Please make sure the Spring Boot backend is running.');
      } else if (data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
        const details = Object.entries(data.fieldErrors)
          .map(([field, msg]) => `${field}: ${msg}`)
          .join(' | ');
        setError(`${data.message || 'Validation failed'} (${details})`);
      } else {
        setError(data?.message || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[var(--bg-canvas)] px-4 py-6 sm:px-8">
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-purple-500/15 blur-3xl" />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-extrabold tracking-tight">College Connect</span>
            <p className="font-mono-tech text-[10px] tracking-wide text-[var(--text-secondary)]">
              YOUR CAMPUS. YOUR COMMUNITY. YOUR NEXT BIG THING.
            </p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main className="relative z-10 mx-auto my-8 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <span>🎓 Your degree is loading… your future is waiting. Let&apos;s get you in!</span>
          </div>

          <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            Your centralized college hub for papers, schedules, AI notes &amp; placements.
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
            Role-isolated Student, Faculty, and Admin portals backed by Spring Security JWT and an
            admin-managed academic catalog with zero placeholder data.
          </p>

          <button
            type="button"
            onClick={() => setQuoteIdx((prev) => (prev + 1) % CAMPUS_QUOTES.length)}
            title="Click for next campus vibe"
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-2.5 text-left transition hover:border-indigo-500/40"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-500" />
              <AnimatePresence mode="wait">
                <motion.span
                  key={quoteIdx}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs font-medium italic text-[var(--text-primary)]"
                >
                  &ldquo;{CAMPUS_QUOTES[quoteIdx]}&rdquo;
                </motion.span>
              </AnimatePresence>
            </div>
            <span className="shrink-0 font-mono-tech text-[10px] text-[var(--text-secondary)]">
              {quoteIdx + 1}/{CAMPUS_QUOTES.length}
            </span>
          </button>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
            <p className="font-mono-tech text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
              Getting Started
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
              <li>1. Administrators sign in via the Admin Portal using credentials configured in <code className="font-mono-tech">.env</code>.</li>
              <li>2. Admin sets up Departments, Semesters, Subjects, Exam Papers, Calendar Events, and Timetables.</li>
              <li>3. Students register with their college email and roll number to access their personalized workspace.</li>
            </ul>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl backdrop-blur-xl sm:p-8"
        >
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--bg-elevated)] p-1.5 sm:grid-cols-4">
            {[
              { id: 'student-login', label: 'Student' },
              { id: 'student-register', label: 'Register' },
              { id: 'faculty-login', label: 'Faculty' },
              { id: 'admin-login', label: 'Admin' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                }}
                className={`rounded-xl px-2.5 py-2 text-xs font-semibold transition ${mode === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'student-register' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Roll Number
                  </label>
                  <input
                    type="text"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="Enter roll number (e.g. 1–500)"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm uppercase outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      Department (optional)
                    </label>
                    <select
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs outline-none focus:border-indigo-500"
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
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      Semester (optional)
                    </label>
                    <select
                      value={semesterId}
                      onChange={(e) => setSemesterId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs outline-none focus:border-indigo-500"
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
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {mode === 'admin-login' ? 'Administrator Email' : 'College Email'}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-secondary)]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'admin-login' ? 'admin@college.edu' : 'you@college.edu'}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-secondary)]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-60"
            >
              {mode === 'student-register' ? (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>{submitting ? 'Creating Account...' : 'Create Student Account'}</span>
                </>
              ) : mode === 'faculty-login' ? (
                <>
                  <GraduationCap className="h-4 w-4" />
                  <span>{submitting ? 'Verifying Faculty...' : 'Sign In to Faculty Portal'}</span>
                </>
              ) : mode === 'admin-login' ? (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>{submitting ? 'Verifying Admin...' : 'Sign In to Admin Portal'}</span>
                </>
              ) : (
                <>
                  <GraduationCap className="h-4 w-4" />
                  <span>{submitting ? 'Signing In...' : 'Sign In as Student'}</span>
                </>
              )}
            </button>
          </form>
        </motion.div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-5xl text-center font-mono-tech text-[11px] text-[var(--text-secondary)]">
        SPRING BOOT + REACT + POSTGRESQL // ENV-CONFIGURED RBAC
      </footer>
    </div>
  );
}
