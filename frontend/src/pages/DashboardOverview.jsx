import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bell, Bookmark, CalendarDays, Clock, FileText, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardOverview({ onOpenPapers, onOpenCalendar, onOpenTimetable, onOpenAdmin }) {
  const { user, isAdmin } = useAuth();

  const { data: recentPapers } = useQuery({
    queryKey: ['overview-recent-papers'],
    queryFn: async () => (await apiClient.get('/papers', { params: { size: 4, sort: 'newest' } })).data,
  });

  const { data: bookmarkedPapers } = useQuery({
    queryKey: ['overview-bookmarked-papers'],
    queryFn: async () =>
      (await apiClient.get('/papers', { params: { bookmarkedOnly: true, size: 4 } })).data,
  });

  const { data: todayClasses = [] } = useQuery({
    queryKey: ['overview-today-classes'],
    queryFn: async () => (await apiClient.get('/timetable/my-today')).data,
  });

  const { data: reminders = [] } = useQuery({
    queryKey: ['overview-reminders'],
    queryFn: async () => (await apiClient.get('/calendar/reminders', { params: { days: 7 } })).data,
  });

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-indigo-600/12 via-purple-600/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 font-mono-tech text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SYSTEM_READY // MODULES 01 &amp; 02 ACTIVE</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Previous Year Question Papers, Academic Calendar, and Daily/Weekly Timetable are live.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenPapers}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-500"
            >
              <FileText className="h-4 w-4" />
              <span>Question Papers</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenCalendar}
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold transition hover:border-indigo-500/40"
            >
              <CalendarDays className="h-4 w-4 text-violet-500" />
              <span>Calendar</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-2 rounded-2xl border border-purple-500/35 bg-purple-500/10 px-4 py-2.5 text-xs font-semibold text-purple-600 transition hover:bg-purple-500/20 dark:text-purple-300"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Setup</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">
            Available Papers
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold">
            {recentPapers?.totalElements ?? '—'}
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">
            Your Bookmarks
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold">
            {bookmarkedPapers?.totalElements ?? '—'}
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">
            Today&apos;s Classes
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold">{todayClasses.length}</p>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">
            7-Day Reminders
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold">{reminders.length}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Clock className="h-4 w-4 text-teal-500" />
              <span>Today&apos;s Schedule</span>
            </h2>
            <button
              type="button"
              onClick={onOpenTimetable}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              Full timetable
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {todayClasses.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No classes scheduled today for your profile.
              </p>
            ) : (
              todayClasses.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {slot.subjectCode} — {slot.subjectName}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)} • {slot.classroom} •{' '}
                      {slot.facultyName}
                    </p>
                  </div>
                  <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                    {slot.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Bell className="h-4 w-4 text-amber-500" />
              <span>Upcoming Calendar Reminders</span>
            </h2>
            <button
              type="button"
              onClick={onOpenCalendar}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              Open calendar
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {reminders.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No upcoming deadlines or events in the next 7 days.
              </p>
            ) : (
              reminders.slice(0, 4).map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{ev.title}</p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {ev.eventDate} • {ev.eventType}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Layers className="h-4 w-4 text-indigo-500" />
              <span>Recently Added Papers</span>
            </h2>
            <button
              type="button"
              onClick={onOpenPapers}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              View all
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {(recentPapers?.content || []).length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No papers uploaded yet.
              </p>
            ) : (
              recentPapers.content.map((paper) => (
                <div
                  key={paper.id}
                  onClick={onOpenPapers}
                  className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 transition hover:border-indigo-500/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{paper.title}</p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {paper.subjectCode} • Sem {paper.semesterNumber} • {paper.academicYearLabel}
                    </p>
                  </div>
                  <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                    {paper.categoryName}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Bookmark className="h-4 w-4 text-amber-500" />
              <span>Saved Bookmarks</span>
            </h2>
          </div>
          <div className="mt-4 space-y-2.5">
            {(bookmarkedPapers?.content || []).length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No bookmarked papers yet.
              </p>
            ) : (
              bookmarkedPapers.content.map((paper) => (
                <div
                  key={paper.id}
                  onClick={onOpenPapers}
                  className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 transition hover:border-amber-500/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{paper.title}</p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {paper.subjectCode} • {paper.academicYearLabel}
                    </p>
                  </div>
                  <Bookmark className="h-4 w-4 shrink-0 fill-amber-500 text-amber-500" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
