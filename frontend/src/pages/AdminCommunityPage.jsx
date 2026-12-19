import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle2, ShieldAlert, Trash2, Unlock } from 'lucide-react';
import { apiClient } from '../api/client';

export default function AdminCommunityPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('OPEN');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: reports = [] } = useQuery({
    queryKey: ['admin-community-reports', statusFilter],
    queryFn: async () =>
      (
        await apiClient.get('/admin/community/reports', {
          params: { status: statusFilter || undefined },
        })
      ).data,
  });

  const { data: restrictions = [] } = useQuery({
    queryKey: ['admin-community-restrictions'],
    queryFn: async () => (await apiClient.get('/admin/community/restrictions')).data,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-community-reports'] });
    queryClient.invalidateQueries({ queryKey: ['admin-community-restrictions'] });
    queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, removeTarget }) =>
      apiClient.patch(`/admin/community/reports/${id}`, {
        status,
        removeTarget,
        reviewNote: removeTarget ? 'Removed by moderator' : 'Reviewed by moderator',
      }),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Report updated.' });
      invalidate();
    },
  });

  const restrictMutation = useMutation({
    mutationFn: async ({ userId, reason }) =>
      apiClient.post('/admin/community/restrictions', { userId, reason }),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'User posting privileges restricted.' });
      invalidate();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not restrict user.' });
    },
  });

  const unrestrictMutation = useMutation({
    mutationFn: async (userId) => apiClient.delete(`/admin/community/restrictions/${userId}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Restriction lifted.' });
      invalidate();
    },
  });

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="font-mono-tech text-[11px] font-semibold text-pink-600 uppercase dark:text-pink-300">
            ADMIN // COMMUNITY MODERATION
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold">Reports &amp; Account Restrictions</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Review flagged doubts and replies, remove inappropriate content, and restrict abusive accounts.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
        >
          <option value="OPEN">Open Reports</option>
          <option value="RESOLVED">Resolved</option>
          <option value="DISMISSED">Dismissed</option>
          <option value="">All Reports</option>
        </select>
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

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            <span>Reported Queue ({reports.length})</span>
          </h2>

          {reports.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
              No reports in this view.
            </p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-amber-600 dark:text-amber-300">
                    {rep.reason} • {rep.status}
                  </span>
                  <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    Reported by {rep.reporterName}
                  </span>
                </div>

                {rep.postTitle && <p className="text-sm font-bold">Post: {rep.postTitle}</p>}
                <p className="rounded-xl bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-secondary)]">
                  {rep.targetSnippet}
                </p>
                {rep.details && <p className="text-xs text-[var(--text-secondary)]">Note: {rep.details}</p>}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                    Author: {rep.targetAuthorName || 'Unknown'}
                  </span>

                  <div className="flex flex-wrap gap-1.5">
                    {rep.status === 'OPEN' && (
                      <>
                        <button
                          type="button"
                          onClick={() => reviewMutation.mutate({ id: rep.id, status: 'RESOLVED', removeTarget: true })}
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500"
                        >
                          <Trash2 className="h-3 w-3" /> Remove &amp; Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewMutation.mutate({ id: rep.id, status: 'DISMISSED', removeTarget: false })}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-semibold"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Dismiss
                        </button>
                      </>
                    )}
                    {rep.targetAuthorId && (
                      <button
                        type="button"
                        onClick={() =>
                          restrictMutation.mutate({
                            userId: rep.targetAuthorId,
                            reason: `Moderation action from report #${rep.id}: ${rep.reason}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300"
                      >
                        <Ban className="h-3 w-3" /> Restrict Author
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Ban className="h-4 w-4 text-rose-500" />
            <span>Restricted Accounts ({restrictions.length})</span>
          </h2>

          {restrictions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
              No accounts currently restricted.
            </p>
          ) : (
            restrictions.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/5 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{r.userName}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{r.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => unrestrictMutation.mutate(r.userId)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-emerald-500/35 px-2.5 py-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300"
                >
                  <Unlock className="h-3 w-3" /> Lift
                </button>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
