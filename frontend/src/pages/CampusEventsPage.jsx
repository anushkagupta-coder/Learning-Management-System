import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  PartyPopper,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiClient } from '../api/client';

export const EVENT_CATEGORIES = [
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'HACKATHON', label: 'Hackathon' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'CULTURAL', label: 'Cultural' },
  { value: 'SEMINAR', label: 'Seminar' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'CLUB_MEETUP', label: 'Club Meetup' },
  { value: 'CAREER_FAIR', label: 'Career Fair' },
];

export default function CampusEventsPage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [q, setQ] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [myRegisteredOnly, setMyRegisteredOnly] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['campus-events', category, departmentId, upcomingOnly, myRegisteredOnly, q],
    queryFn: async () =>
      (
        await apiClient.get('/events', {
          params: {
            category: category || undefined,
            departmentId: departmentId || undefined,
            upcomingOnly,
            myRegisteredOnly,
            q: q.trim() || undefined,
          },
        })
      ).data,
  });

  const rsvpMutation = useMutation({
    mutationFn: async ({ id, registeredByMe }) => {
      if (registeredByMe) {
        return (await apiClient.delete(`/events/${id}/register`)).data;
      }
      return (await apiClient.post(`/events/${id}/register`, {})).data;
    },
    onSuccess: (updated, vars) => {
      setFeedback({
        type: 'success',
        message: vars.registeredByMe
          ? `Cancelled RSVP for "${updated.title}".`
          : `Registered for "${updated.title}"!`,
      });
      queryClient.invalidateQueries({ queryKey: ['campus-events'] });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not update RSVP.' });
    },
  });

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-orange-500/12 via-red-500/10 to-transparent p-6 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-orange-600 dark:text-orange-300">
          <PartyPopper className="h-3.5 w-3.5" />
          <span>MOD_10 // CAMPUS EVENTS &amp; CLUBS</span>
        </div>
        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          Campus Events, Fests &amp; RSVP Hub
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Discover hackathons, technical workshops, cultural fests, and club meetups across campus and reserve your seat.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              category === ''
                ? 'bg-orange-600 text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            All Events
          </button>
          {EVENT_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                category === c.value
                  ? 'bg-orange-600 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              {c.label}
            </button>
          ))}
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

      <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search events or clubs..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm"
          />
        </div>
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
        <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold">
          <input type="checkbox" checked={upcomingOnly} onChange={(e) => setUpcomingOnly(e.target.checked)} />
          <span>Upcoming Only</span>
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={myRegisteredOnly}
            onChange={(e) => setMyRegisteredOnly(e.target.checked)}
          />
          <span>My Registered Events</span>
        </label>
      </div>

      {isLoading ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
          Loading campus events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
          No campus events match your filters yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => {
            const seatPct =
              ev.maxSeats != null && ev.maxSeats > 0
                ? Math.min(100, Math.round((ev.registeredCount / ev.maxSeats) * 100))
                : null;
            return (
              <article
                key={ev.id}
                className={`flex flex-col justify-between rounded-3xl border p-5 shadow-sm transition ${
                  ev.cancelled
                    ? 'border-rose-500/35 bg-rose-500/5 opacity-80'
                    : ev.featured
                      ? 'border-orange-500/45 bg-orange-500/5'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-orange-600 dark:text-orange-300">
                      {ev.category.replaceAll('_', ' ')}
                    </span>
                    {ev.cancelled ? (
                      <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-rose-600 dark:text-rose-300">
                        CANCELLED
                      </span>
                    ) : ev.featured ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-amber-600 dark:text-amber-300">
                        <Sparkles className="h-3 w-3" /> FEATURED
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold">{ev.title}</h2>
                  <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">By {ev.organizer}</p>
                  <p className="mt-2 line-clamp-3 text-xs text-[var(--text-secondary)]">{ev.description}</p>

                  <div className="mt-3 space-y-1 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-orange-500" />
                      <span>{ev.eventDate}</span>
                      {ev.startTime && (
                        <>
                          <Clock className="ml-2 h-3.5 w-3.5" />
                          <span>
                            {ev.startTime.slice(0, 5)}
                            {ev.endTime ? `–${ev.endTime.slice(0, 5)}` : ''}
                          </span>
                        </>
                      )}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-orange-500" />
                      <span>{ev.venue}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-orange-500" />
                      <span>
                        {ev.registeredCount} registered
                        {ev.maxSeats != null ? ` / ${ev.maxSeats} seats (${ev.seatsRemaining} left)` : ''}
                      </span>
                    </p>
                  </div>

                  {seatPct != null && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-red-500"
                        style={{ width: `${seatPct}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    disabled={rsvpMutation.isPending || (!ev.registeredByMe && !ev.registrationOpen)}
                    onClick={() => rsvpMutation.mutate(ev)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      ev.registeredByMe
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-orange-600 text-white hover:bg-orange-500'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {ev.registeredByMe
                        ? 'Registered (Cancel)'
                        : ev.cancelled
                          ? 'Cancelled'
                          : ev.registrationOpen
                            ? 'RSVP Now'
                            : 'Registration Closed'}
                    </span>
                  </button>

                  {ev.externalRegistrationUrl && (
                    <a
                      href={ev.externalRegistrationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-2xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold hover:border-orange-500/40"
                    >
                      Link <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
