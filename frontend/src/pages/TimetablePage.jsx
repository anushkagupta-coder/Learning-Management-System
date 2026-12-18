import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock, MapPin, UserCheck } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const STATUS_BADGE = {
  SCHEDULED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  CANCELLED: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  RESCHEDULED: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
};

export default function TimetablePage() {
  const { user } = useAuth();
  const [departmentId, setDepartmentId] = useState('');
  const [semesterId, setSemesterId] = useState('');

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: todayClasses = [] } = useQuery({
    queryKey: ['timetable-my-today'],
    queryFn: async () => (await apiClient.get('/timetable/my-today')).data,
  });

  const { data: weeklyEntries = [], isLoading } = useQuery({
    queryKey: ['timetable-weekly', departmentId, semesterId],
    queryFn: async () =>
      (
        await apiClient.get('/timetable', {
          params: {
            departmentId: departmentId || undefined,
            semesterId: semesterId || undefined,
            useStudentDefaults: !departmentId && !semesterId,
          },
        })
      ).data,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-teal-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-teal-600 dark:text-teal-300">
              MODULE 02
            </span>
            <span className="text-xs text-[var(--text-secondary)]">Class Schedule</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
            Daily &amp; Weekly Timetable
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {user?.departmentName
              ? `Showing schedule for ${user.departmentName} • Semester ${user.semesterNumber} by default.`
              : 'Filter by department and semester to view weekly class timings.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter timetable by department"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none"
          >
            <option value="">My / All Departments</option>
            {catalog?.departments?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} — {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter timetable by semester"
            value={semesterId}
            onChange={(e) => setSemesterId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none"
          >
            <option value="">My / All Semesters</option>
            {catalog?.semesters?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Today's Schedule */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Clock className="h-4 w-4 text-indigo-500" />
          <span>Today&apos;s Classes</span>
        </h2>

        {todayClasses.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-[var(--border-subtle)] p-5 text-center text-xs text-[var(--text-secondary)]">
            No classes scheduled for your profile today.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {todayClasses.map((slot) => (
              <div
                key={slot.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                    {slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[slot.status]}`}>
                    {slot.status}
                  </span>
                </div>
                <p className="mt-2 font-display text-sm font-bold">
                  {slot.subjectCode} — {slot.subjectName}
                </p>
                <div className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
                  <p className="flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5" /> {slot.facultyName}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {slot.classroom}
                  </p>
                </div>
                {slot.statusNote && (
                  <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{slot.statusNote}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Weekly Timetable Grid */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DAYS.map((day) => {
          const daySlots = weeklyEntries.filter((e) => e.dayOfWeek === day);
          return (
            <div
              key={day}
              className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <h3 className="font-mono-tech text-xs font-bold tracking-wider uppercase">{day}</h3>
                <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                  {daySlots.length} {daySlots.length === 1 ? 'class' : 'classes'}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {isLoading ? (
                  <div className="h-20 animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
                ) : daySlots.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--text-secondary)]">No classes</p>
                ) : (
                  daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                          {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}
                        </span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[slot.status]}`}
                        >
                          {slot.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold">
                        {slot.subjectCode} • {slot.subjectName}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        {slot.facultyName} • {slot.classroom}
                      </p>
                      {slot.statusNote && (
                        <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-300">
                          Note: {slot.statusNote}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
