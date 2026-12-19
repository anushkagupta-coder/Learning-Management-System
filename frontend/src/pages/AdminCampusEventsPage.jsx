import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PartyPopper, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { EVENT_CATEGORIES } from './CampusEventsPage';

const EMPTY_FORM = {
  title: '',
  category: 'TECHNICAL',
  organizer: '',
  description: '',
  venue: '',
  eventDate: '',
  startTime: '',
  endTime: '',
  registrationDeadline: '',
  maxSeats: '',
  externalRegistrationUrl: '',
  departmentId: '',
  featured: false,
  cancelled: false,
};

export default function AdminCampusEventsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [rosterEventId, setRosterEventId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['admin-campus-events'],
    queryFn: async () => (await apiClient.get('/events')).data,
  });

  const { data: attendees = [] } = useQuery({
    queryKey: ['admin-event-roster', rosterEventId],
    queryFn: async () => (await apiClient.get(`/admin/events/${rosterEventId}/registrations`)).data,
    enabled: Boolean(rosterEventId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-campus-events'] });
    queryClient.invalidateQueries({ queryKey: ['campus-events'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        organizer: form.organizer.trim(),
        description: form.description.trim(),
        venue: form.venue.trim(),
        eventDate: form.eventDate,
        startTime: form.startTime || null,
        endTime: form.endTime || null,
        registrationDeadline: form.registrationDeadline || null,
        maxSeats: form.maxSeats ? Number(form.maxSeats) : null,
        externalRegistrationUrl: form.externalRegistrationUrl.trim() || null,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        featured: Boolean(form.featured),
        cancelled: Boolean(form.cancelled),
      };
      if (editing) {
        return (await apiClient.put(`/admin/events/${editing.id}`, payload)).data;
      }
      return (await apiClient.post('/admin/events', payload)).data;
    },
    onSuccess: (saved) => {
      setFeedback({ type: 'success', message: editing ? 'Campus event updated.' : 'Campus event published.' });
      setForm(EMPTY_FORM);
      setEditing(null);
      setRosterEventId(saved.id);
      invalidate();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not save event.' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/events/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Campus event deleted.' });
      setRosterEventId(null);
      invalidate();
    },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <p className="font-mono-tech text-[11px] font-semibold text-orange-600 uppercase dark:text-orange-300">
          ADMIN // CAMPUS EVENTS MANAGER
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold">Campus Events &amp; Attendee Roster</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Schedule fests, workshops, and club events, manage seat limits, and review student registrations.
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Plus className="h-4 w-4 text-orange-500" />
              <span>{editing ? 'Edit Campus Event' : 'Create Campus Event'}</span>
            </h2>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm(EMPTY_FORM);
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
            placeholder="Event Title (e.g., Annual TechFest 2026)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Organizer / Club"
              value={form.organizer}
              onChange={(e) => setForm({ ...form, organizer: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Venue (e.g., Main Auditorium)"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
            <input
              type="date"
              required
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
            <input
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={1}
              max={5000}
              placeholder="Max Seats"
              value={form.maxSeats}
              onChange={(e) => setForm({ ...form, maxSeats: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="date"
              title="Registration Deadline"
              value={form.registrationDeadline}
              onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
            />
            <select
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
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

          <textarea
            rows={3}
            required
            placeholder="Event description & agenda..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />

          <input
            type="text"
            placeholder="External RSVP URL (optional)"
            value={form.externalRegistrationUrl}
            onChange={(e) => setForm({ ...form, externalRegistrationUrl: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
          />

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              <span>Featured event</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-rose-500">
              <input
                type="checkbox"
                checked={form.cancelled}
                onChange={(e) => setForm({ ...form, cancelled: e.target.checked })}
              />
              <span>Cancelled</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full rounded-2xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-500"
          >
            {saveMutation.isPending ? 'Saving...' : editing ? 'Update Event' : 'Publish Event'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <section className="space-y-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <PartyPopper className="h-4 w-4 text-orange-500" />
              <span>Published Events ({events.length})</span>
            </h2>

            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{ev.title}</p>
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {ev.eventDate} • {ev.venue} • {ev.registeredCount} RSVP(s)
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setRosterEventId(ev.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-semibold hover:border-orange-500/40"
                  >
                    <Users className="h-3 w-3" /> Roster
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(ev);
                      setForm({
                        title: ev.title,
                        category: ev.category,
                        organizer: ev.organizer,
                        description: ev.description,
                        venue: ev.venue,
                        eventDate: ev.eventDate,
                        startTime: ev.startTime ? ev.startTime.slice(0, 5) : '',
                        endTime: ev.endTime ? ev.endTime.slice(0, 5) : '',
                        registrationDeadline: ev.registrationDeadline || '',
                        maxSeats: ev.maxSeats ? String(ev.maxSeats) : '',
                        externalRegistrationUrl: ev.externalRegistrationUrl || '',
                        departmentId: ev.departmentId ? String(ev.departmentId) : '',
                        featured: ev.featured,
                        cancelled: ev.cancelled,
                      });
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(ev.id)}
                    className="rounded-lg border border-rose-500/25 p-1.5 text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </section>

          {rosterEventId && (
            <section className="space-y-2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold">
                <Users className="h-4 w-4 text-orange-500" />
                <span>Registered Attendees ({attendees.length})</span>
              </h3>
              {attendees.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No students registered for this event yet.</p>
              ) : (
                attendees.map((att) => (
                  <div
                    key={att.registrationId}
                    className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2 text-xs"
                  >
                    <span className="font-semibold">{att.studentName}</span>
                    <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">{att.studentEmail}</span>
                  </div>
                ))
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
