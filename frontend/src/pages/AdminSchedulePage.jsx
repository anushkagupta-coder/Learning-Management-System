import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Clock, Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { EVENT_TYPE_META } from './CalendarPage';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const EMPTY_EVENT = {
  title: '',
  description: '',
  eventType: 'ACADEMIC_DEADLINE',
  eventDate: '',
  startTime: '',
  endTime: '',
  location: '',
  departmentId: '',
  semesterId: '',
};

const EMPTY_SLOT = {
  departmentId: '',
  semesterId: '',
  subjectId: '',
  dayOfWeek: 'MONDAY',
  startTime: '09:00',
  endTime: '10:00',
  facultyName: '',
  classroom: '',
  status: 'SCHEDULED',
  statusNote: '',
};

export default function AdminSchedulePage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('calendar');
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [editingEvent, setEditingEvent] = useState(null);
  const [slotForm, setSlotForm] = useState(EMPTY_SLOT);
  const [editingSlot, setEditingSlot] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['admin-calendar-events'],
    queryFn: async () => (await apiClient.get('/calendar/events')).data,
  });

  const { data: slots = [] } = useQuery({
    queryKey: ['admin-timetable-entries'],
    queryFn: async () =>
      (await apiClient.get('/timetable', { params: { useStudentDefaults: false } })).data,
  });

  const availableSubjects = useMemo(() => {
    if (!catalog?.subjects) return [];
    return catalog.subjects.filter((s) => {
      if (slotForm.departmentId && String(s.departmentId) !== String(slotForm.departmentId)) return false;
      if (slotForm.semesterId && String(s.semesterId) !== String(slotForm.semesterId)) return false;
      return true;
    });
  }, [catalog, slotForm.departmentId, slotForm.semesterId]);

  const invalidateSchedule = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-calendar-events'] });
    queryClient.invalidateQueries({ queryKey: ['calendar-events'] });
    queryClient.invalidateQueries({ queryKey: ['calendar-reminders'] });
    queryClient.invalidateQueries({ queryKey: ['admin-timetable-entries'] });
    queryClient.invalidateQueries({ queryKey: ['timetable-weekly'] });
    queryClient.invalidateQueries({ queryKey: ['timetable-my-today'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const saveEventMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: eventForm.title,
        description: eventForm.description || null,
        eventType: eventForm.eventType,
        eventDate: eventForm.eventDate,
        startTime: eventForm.startTime || null,
        endTime: eventForm.endTime || null,
        location: eventForm.location || null,
        departmentId: eventForm.departmentId ? Number(eventForm.departmentId) : null,
        semesterId: eventForm.semesterId ? Number(eventForm.semesterId) : null,
      };
      if (editingEvent) {
        return (await apiClient.put(`/admin/calendar/events/${editingEvent.id}`, payload)).data;
      }
      return (await apiClient.post('/admin/calendar/events', payload)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingEvent ? 'Calendar event updated.' : 'Calendar event published.' });
      setEventForm(EMPTY_EVENT);
      setEditingEvent(null);
      invalidateSchedule();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save event.' });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/calendar/events/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Calendar event deleted.' });
      invalidateSchedule();
    },
  });

  const saveSlotMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        departmentId: Number(slotForm.departmentId),
        semesterId: Number(slotForm.semesterId),
        subjectId: Number(slotForm.subjectId),
        dayOfWeek: slotForm.dayOfWeek,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
        facultyName: slotForm.facultyName,
        classroom: slotForm.classroom,
        status: slotForm.status,
        statusNote: slotForm.statusNote || null,
      };
      if (editingSlot) {
        return (await apiClient.put(`/admin/timetable/${editingSlot.id}`, payload)).data;
      }
      return (await apiClient.post('/admin/timetable', payload)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingSlot ? 'Timetable slot updated.' : 'Timetable slot created.' });
      setSlotForm(EMPTY_SLOT);
      setEditingSlot(null);
      invalidateSchedule();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save timetable slot.' });
    },
  });

  const quickStatusMutation = useMutation({
    mutationFn: async ({ id, status, statusNote }) =>
      apiClient.patch(`/admin/timetable/${id}/status`, { status, statusNote }),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Class status updated.' });
      invalidateSchedule();
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/timetable/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Timetable slot deleted.' });
      invalidateSchedule();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-purple-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-purple-600 dark:text-purple-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>ADMIN // MODULE 02</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
            Calendar &amp; Timetable Manager
          </h1>
        </div>

        <div className="flex rounded-2xl bg-[var(--bg-elevated)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              tab === 'calendar' ? 'bg-indigo-600 text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Calendar Events</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('timetable')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              tab === 'timetable' ? 'bg-indigo-600 text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Timetable</span>
          </button>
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

      {tab === 'calendar' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveEventMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold">
                <Plus className="h-4 w-4 text-indigo-500" />
                <span>{editingEvent ? 'Edit Event' : 'Publish Calendar Event'}</span>
              </h2>
              {editingEvent && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(null);
                    setEventForm(EMPTY_EVENT);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>

            <input
              required
              placeholder="Event title (e.g., Mid-Sem Examinations Start)"
              value={eventForm.title}
              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm outline-none"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={eventForm.eventType}
                onChange={(e) => setEventForm({ ...eventForm, eventType: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none"
              >
                {Object.entries(EVENT_TYPE_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={eventForm.eventDate}
                onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="time"
                aria-label="Start time"
                value={eventForm.startTime}
                onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              />
              <input
                type="time"
                aria-label="End time"
                value={eventForm.endTime}
                onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              />
            </div>

            <input
              placeholder="Location / Venue (optional)"
              value={eventForm.location}
              onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={eventForm.departmentId}
                onChange={(e) => setEventForm({ ...eventForm, departmentId: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              >
                <option value="">All Departments</option>
                {catalog?.departments?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code}
                  </option>
                ))}
              </select>
              <select
                value={eventForm.semesterId}
                onChange={(e) => setEventForm({ ...eventForm, semesterId: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              >
                <option value="">All Semesters</option>
                {catalog?.semesters?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={2}
              placeholder="Description / instructions (optional)"
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            />

            <button
              type="submit"
              disabled={saveEventMutation.isPending}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              {editingEvent ? 'Update Event' : 'Publish Event'}
            </button>
          </form>

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-7">
            <h2 className="font-display text-base font-bold">Published Events ({events.length})</h2>
            <div className="mt-3 max-h-[30rem] space-y-2.5 overflow-y-auto">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{ev.title}</p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {ev.eventDate} • {ev.eventType} {ev.departmentCode ? `• ${ev.departmentCode}` : '• Campus-Wide'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEvent(ev);
                        setEventForm({
                          title: ev.title,
                          description: ev.description || '',
                          eventType: ev.eventType,
                          eventDate: ev.eventDate,
                          startTime: ev.startTime ? ev.startTime.slice(0, 5) : '',
                          endTime: ev.endTime ? ev.endTime.slice(0, 5) : '',
                          location: ev.location || '',
                          departmentId: ev.departmentId ? String(ev.departmentId) : '',
                          semesterId: ev.semesterId ? String(ev.semesterId) : '',
                        });
                      }}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-indigo-500"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEventMutation.mutate(ev.id)}
                      className="rounded-xl bg-rose-500/10 p-2 text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSlotMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold">
                <Plus className="h-4 w-4 text-indigo-500" />
                <span>{editingSlot ? 'Edit Timetable Slot' : 'Add Timetable Slot'}</span>
              </h2>
              {editingSlot && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSlot(null);
                    setSlotForm(EMPTY_SLOT);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                required
                value={slotForm.departmentId}
                onChange={(e) => setSlotForm({ ...slotForm, departmentId: e.target.value, subjectId: '' })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              >
                <option value="">Select Dept</option>
                {catalog?.departments?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code}
                  </option>
                ))}
              </select>
              <select
                required
                value={slotForm.semesterId}
                onChange={(e) => setSlotForm({ ...slotForm, semesterId: e.target.value, subjectId: '' })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              >
                <option value="">Select Sem</option>
                {catalog?.semesters?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <select
              required
              value={slotForm.subjectId}
              onChange={(e) => setSlotForm({ ...slotForm, subjectId: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            >
              <option value="">Select Subject</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={slotForm.dayOfWeek}
                onChange={(e) => setSlotForm({ ...slotForm, dayOfWeek: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs outline-none"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="time"
                required
                value={slotForm.startTime}
                onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs outline-none"
              />
              <input
                type="time"
                required
                value={slotForm.endTime}
                onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Faculty Name"
                value={slotForm.facultyName}
                onChange={(e) => setSlotForm({ ...slotForm, facultyName: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              />
              <input
                required
                placeholder="Classroom (e.g., LH-204)"
                value={slotForm.classroom}
                onChange={(e) => setSlotForm({ ...slotForm, classroom: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={slotForm.status}
                onChange={(e) => setSlotForm({ ...slotForm, status: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              >
                <option value="SCHEDULED">Scheduled</option>
                <option value="RESCHEDULED">Rescheduled</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <input
                placeholder="Status note (optional)"
                value={slotForm.statusNote}
                onChange={(e) => setSlotForm({ ...slotForm, statusNote: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saveSlotMutation.isPending}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              {editingSlot ? 'Update Timetable Slot' : 'Add Timetable Slot'}
            </button>
          </form>

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-7">
            <h2 className="font-display text-base font-bold">Timetable Slots ({slots.length})</h2>
            <div className="mt-3 max-h-[30rem] space-y-2.5 overflow-y-auto">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {slot.subjectCode} — {slot.subjectName}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {slot.departmentCode} S{slot.semesterNumber} • {slot.dayOfWeek}{' '}
                      {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)} • {slot.classroom} •{' '}
                      {slot.facultyName}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <select
                      aria-label={`Status for ${slot.subjectCode}`}
                      value={slot.status}
                      onChange={(e) =>
                        quickStatusMutation.mutate({
                          id: slot.id,
                          status: e.target.value,
                          statusNote: slot.statusNote,
                        })
                      }
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium"
                    >
                      <option value="SCHEDULED">SCHEDULED</option>
                      <option value="RESCHEDULED">RESCHEDULED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlot(slot);
                        setSlotForm({
                          departmentId: String(slot.departmentId),
                          semesterId: String(slot.semesterId),
                          subjectId: String(slot.subjectId),
                          dayOfWeek: slot.dayOfWeek,
                          startTime: slot.startTime.slice(0, 5),
                          endTime: slot.endTime.slice(0, 5),
                          facultyName: slot.facultyName,
                          classroom: slot.classroom,
                          status: slot.status,
                          statusNote: slot.statusNote || '',
                        });
                      }}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-indigo-500"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSlotMutation.mutate(slot.id)}
                      className="rounded-xl bg-rose-500/10 p-2 text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
