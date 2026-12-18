import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, CalendarDays, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { apiClient } from '../api/client';

export const EVENT_TYPE_META = {
  EXAM: { label: 'Examination', badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-300' },
  ASSIGNMENT: { label: 'Assignment', badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-300' },
  HOLIDAY: { label: 'Holiday', badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' },
  WORKSHOP: { label: 'Workshop / Event', badge: 'bg-sky-500/15 text-sky-600 dark:text-sky-300' },
  PLACEMENT: { label: 'Placement Drive', badge: 'bg-purple-500/15 text-purple-600 dark:text-purple-300' },
  MOCK_TEST: { label: 'Mock Test', badge: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300' },
  ACADEMIC_DEADLINE: { label: 'Academic Deadline', badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' },
};

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CalendarPage() {
  const [viewMode, setViewMode] = useState('monthly'); // 'monthly' | 'weekly'
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [eventType, setEventType] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { rangeStart, rangeEnd, gridDays, headerTitle } = useMemo(() => {
    if (viewMode === 'weekly') {
      const start = new Date(cursorDate);
      const day = start.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      start.setDate(start.getDate() + diffToMonday);
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
      });
      const end = days[6];
      const title = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
      return { rangeStart: toIsoDate(start), rangeEnd: toIsoDate(end), gridDays: days, headerTitle: title };
    }

    const firstOfMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
    const lastOfMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 0);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday-first
    const gridStart = new Date(firstOfMonth);
    gridStart.setDate(firstOfMonth.getDate() - startOffset);

    const totalCells = Math.ceil((startOffset + lastOfMonth.getDate()) / 7) * 7;
    const days = Array.from({ length: totalCells }, (_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      return d;
    });
    const title = firstOfMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    return {
      rangeStart: toIsoDate(days[0]),
      rangeEnd: toIsoDate(days[days.length - 1]),
      gridDays: days,
      headerTitle: title,
    };
  }, [cursorDate, viewMode]);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['calendar-events', rangeStart, rangeEnd, eventType, departmentId],
    queryFn: async () =>
      (
        await apiClient.get('/calendar/events', {
          params: {
            from: rangeStart,
            to: rangeEnd,
            eventType: eventType || undefined,
            departmentId: departmentId || undefined,
          },
        })
      ).data,
  });

  const { data: reminders = [] } = useQuery({
    queryKey: ['calendar-reminders'],
    queryFn: async () => (await apiClient.get('/calendar/reminders', { params: { days: 14 } })).data,
  });

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!map[ev.eventDate]) map[ev.eventDate] = [];
      map[ev.eventDate].push(ev);
    }
    return map;
  }, [events]);

  const shiftPeriod = (dir) => {
    const next = new Date(cursorDate);
    if (viewMode === 'weekly') {
      next.setDate(next.getDate() + dir * 7);
    } else {
      next.setMonth(next.getMonth() + dir);
    }
    setCursorDate(next);
  };

  const todayIso = toIsoDate(new Date());

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-violet-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-violet-600 dark:text-violet-300">
              MODULE 02
            </span>
            <span className="text-xs text-[var(--text-secondary)]">Academic Calendar</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
            Exams, Deadlines, Holidays &amp; Drives
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-[var(--bg-elevated)] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`rounded-lg px-3 py-1.5 transition ${
                viewMode === 'monthly' ? 'bg-indigo-600 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`rounded-lg px-3 py-1.5 transition ${
                viewMode === 'weekly' ? 'bg-indigo-600 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Weekly
            </button>
          </div>

          <select
            aria-label="Filter by Event Type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none"
          >
            <option value="">All Event Types</option>
            {Object.entries(EVENT_TYPE_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Department"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none"
          >
            <option value="">All Departments</option>
            {catalog?.departments?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Calendar Grid */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <CalendarDays className="h-5 w-5 text-indigo-500" />
              <span>{headerTitle}</span>
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                aria-label="Previous period"
                className="rounded-xl border border-[var(--border-subtle)] p-2 hover:border-indigo-500"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(new Date())}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold hover:border-indigo-500"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next period"
                className="rounded-xl border border-[var(--border-subtle)] p-2 hover:border-indigo-500"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center font-mono-tech text-[11px] font-semibold text-[var(--text-secondary)]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {gridDays.map((day) => {
              const iso = toIsoDate(day);
              const dayEvents = eventsByDate[iso] || [];
              const isToday = iso === todayIso;
              const inMonth = viewMode === 'weekly' || day.getMonth() === cursorDate.getMonth();

              return (
                <div
                  key={iso}
                  className={`min-h-24 rounded-2xl border p-2 transition ${
                    isToday
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50'
                  } ${!inMonth ? 'opacity-45' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono-tech text-xs font-semibold ${
                        isToday ? 'text-indigo-600 dark:text-indigo-300' : ''
                      }`}
                    >
                      {day.getDate()}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                    )}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const meta = EVENT_TYPE_META[ev.eventType] || EVENT_TYPE_META.ACADEMIC_DEADLINE;
                      return (
                        <div
                          key={ev.id}
                          title={`${ev.title}${ev.location ? ` (${ev.location})` : ''}`}
                          className={`truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                        >
                          {ev.title}
                        </div>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <p className="text-[10px] text-[var(--text-secondary)]">+{dayEvents.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {!isLoading && events.length === 0 && (
            <p className="mt-4 text-center text-xs text-[var(--text-secondary)]">
              No events scheduled in this period yet. Admins can publish events from Admin Schedule Manager.
            </p>
          )}
        </div>

        {/* Reminders & Detailed List */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Bell className="h-4 w-4 text-amber-500" />
              <span>Upcoming Reminders (14 Days)</span>
            </h2>
            <div className="mt-3 space-y-2.5">
              {reminders.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-5 text-center text-xs text-[var(--text-secondary)]">
                  No upcoming events in the next 14 days.
                </p>
              ) : (
                reminders.map((ev) => {
                  const meta = EVENT_TYPE_META[ev.eventType] || EVENT_TYPE_META.ACADEMIC_DEADLINE;
                  return (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}>
                          {meta.label}
                        </span>
                        <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                          {ev.eventDate}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold">{ev.title}</p>
                      {ev.description && (
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">{ev.description}</p>
                      )}
                      {(ev.startTime || ev.location) && (
                        <p className="mt-1.5 flex items-center gap-2 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                          {ev.startTime && <span>{ev.startTime.slice(0, 5)}</span>}
                          {ev.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {ev.location}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
