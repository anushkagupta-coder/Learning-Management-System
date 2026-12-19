import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowBigUp,
  Bookmark,
  CheckCircle2,
  EyeOff,
  Flag,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CommunityPage() {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [q, setQ] = useState('');
  const [subjectTag, setSubjectTag] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [solvedFilter, setSolvedFilter] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [composerOpen, setComposerOpen] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    subjectTag: '',
    departmentId: '',
    content: '',
    anonymous: false,
  });

  const [selectedPostId, setSelectedPostId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyAnonymous, setReplyAnonymous] = useState(false);

  const [reportTarget, setReportTarget] = useState(null);
  const [reportForm, setReportForm] = useState({ reason: 'Inappropriate content', details: '' });
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['community-posts', q, subjectTag, departmentId, solvedFilter, bookmarkedOnly],
    queryFn: async () =>
      (
        await apiClient.get('/community/posts', {
          params: {
            q: q.trim() || undefined,
            subjectTag: subjectTag.trim() || undefined,
            departmentId: departmentId || undefined,
            solved: solvedFilter === '' ? undefined : solvedFilter === 'true',
            bookmarkedOnly,
          },
        })
      ).data,
  });

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['community-post-detail', selectedPostId],
    queryFn: async () => (await apiClient.get(`/community/posts/${selectedPostId}`)).data,
    enabled: Boolean(selectedPostId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    if (selectedPostId) {
      queryClient.invalidateQueries({ queryKey: ['community-post-detail', selectedPostId] });
    }
  };

  const createPostMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/community/posts', {
          title: postForm.title.trim(),
          subjectTag: postForm.subjectTag.trim(),
          departmentId: postForm.departmentId ? Number(postForm.departmentId) : null,
          content: postForm.content.trim(),
          anonymous: postForm.anonymous,
        })
      ).data,
    onSuccess: (created) => {
      setPostForm({ title: '', subjectTag: '', departmentId: '', content: '', anonymous: false });
      setComposerOpen(false);
      setSelectedPostId(created.id);
      setFeedback({ type: 'success', message: 'Discussion published.' });
      invalidate();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not publish post.' });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/community/posts/${id}`),
    onSuccess: () => {
      setSelectedPostId(null);
      setFeedback({ type: 'success', message: 'Discussion deleted.' });
      invalidate();
    },
  });

  const upvotePostMutation = useMutation({
    mutationFn: async (id) => (await apiClient.post(`/community/posts/${id}/upvote`)).data,
    onSuccess: invalidate,
  });

  const bookmarkMutation = useMutation({
    mutationFn: async ({ id, bookmarkedByMe }) => {
      if (bookmarkedByMe) {
        await apiClient.delete(`/community/posts/${id}/bookmark`);
      } else {
        await apiClient.post(`/community/posts/${id}/bookmark`);
      }
    },
    onSuccess: invalidate,
  });

  const pinMutation = useMutation({
    mutationFn: async (id) => (await apiClient.post(`/admin/community/posts/${id}/pin`)).data,
    onSuccess: invalidate,
  });

  const addReplyMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post(`/community/posts/${selectedPostId}/replies`, {
          content: replyText.trim(),
          anonymous: replyAnonymous,
        })
      ).data,
    onSuccess: () => {
      setReplyText('');
      setReplyAnonymous(false);
      invalidate();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not post reply.' });
    },
  });

  const upvoteReplyMutation = useMutation({
    mutationFn: async (replyId) => (await apiClient.post(`/community/replies/${replyId}/upvote`)).data,
    onSuccess: invalidate,
  });

  const solveMutation = useMutation({
    mutationFn: async ({ postId, acceptedReplyId }) =>
      (await apiClient.post(`/community/posts/${postId}/solve`, { acceptedReplyId: acceptedReplyId || null })).data,
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Question marked as solved!' });
      invalidate();
    },
  });

  const reportMutation = useMutation({
    mutationFn: async () =>
      apiClient.post('/community/reports', {
        postId: reportTarget.postId || null,
        replyId: reportTarget.replyId || null,
        reason: reportForm.reason.trim(),
        details: reportForm.details.trim() || null,
      }),
    onSuccess: () => {
      setReportTarget(null);
      setReportForm({ reason: 'Inappropriate content', details: '' });
      setFeedback({ type: 'success', message: 'Report submitted for moderator review.' });
    },
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-pink-500/12 via-rose-500/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-pink-500/30 bg-pink-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-pink-600 dark:text-pink-300">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>MOD_05 // COMMUNITY &amp; DOUBT-SOLVING FORUM</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Peer Discussions &amp; Academic Doubts
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Ask doubts openly or anonymously, upvote helpful answers, and mark solved solutions. Private student
              details are never shared.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="inline-flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-pink-600 to-rose-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-pink-500/20 transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            <span>{composerOpen ? 'Close Composer' : 'Ask a Doubt'}</span>
          </button>
        </div>

        {composerOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createPostMutation.mutate();
            }}
            className="mt-5 space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                minLength={4}
                placeholder="Question or topic title..."
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                type="text"
                required
                minLength={2}
                placeholder="Subject Tag (e.g., DSA, OS, DBMS)"
                value={postForm.subjectTag}
                onChange={(e) => setPostForm({ ...postForm, subjectTag: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>

            <textarea
              rows={3}
              required
              minLength={10}
              placeholder="Describe your doubt, what you tried, or discussion context..."
              value={postForm.content}
              onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={postForm.departmentId}
                  onChange={(e) => setPostForm({ ...postForm, departmentId: e.target.value })}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <option value="">All Departments</option>
                  {(catalog?.departments || []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>

                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={postForm.anonymous}
                    onChange={(e) => setPostForm({ ...postForm, anonymous: e.target.checked })}
                  />
                  <EyeOff className="h-3.5 w-3.5 text-pink-500" />
                  <span>Post anonymously</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={createPostMutation.isPending}
                className="rounded-xl bg-pink-600 px-5 py-2 text-xs font-bold text-white hover:bg-pink-500"
              >
                {createPostMutation.isPending ? 'Posting...' : 'Publish Post'}
              </button>
            </div>
          </form>
        )}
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

      {/* Search & Filters */}
      <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-5">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search doubts, tags, or topics..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm"
          />
        </div>
        <input
          type="text"
          placeholder="Filter tag (e.g. DSA)"
          value={subjectTag}
          onChange={(e) => setSubjectTag(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
        />
        <select
          value={solvedFilter}
          onChange={(e) => setSolvedFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
        >
          <option value="">All Status</option>
          <option value="false">Open Doubts</option>
          <option value="true">Solved</option>
        </select>
        <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={bookmarkedOnly}
            onChange={(e) => setBookmarkedOnly(e.target.checked)}
          />
          <span>Saved Only</span>
        </label>
      </div>

      {/* Main Split View: Feed + Thread Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          {isLoading ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
              Loading discussions...
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              No discussions yet. Click <strong>Ask a Doubt</strong> to start the conversation!
            </div>
          ) : (
            posts.map((post) => {
              const selected = selectedPostId === post.id;
              return (
                <article
                  key={post.id}
                  onClick={() => setSelectedPostId(post.id)}
                  className={`cursor-pointer rounded-3xl border p-4 transition ${
                    selected
                      ? 'border-pink-500 bg-pink-500/8 shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-pink-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {post.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                          <Pin className="h-2.5 w-2.5" /> PINNED
                        </span>
                      )}
                      <span className="rounded-full bg-pink-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-pink-600 dark:text-pink-300">
                        #{post.subjectTag}
                      </span>
                      {post.solved && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> SOLVED
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        bookmarkMutation.mutate(post);
                      }}
                      className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-amber-500"
                    >
                      <Bookmark className={`h-4 w-4 ${post.bookmarkedByMe ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>

                  <h3 className="mt-2 font-display text-base font-bold">{post.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">{post.content}</p>

                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="font-mono-tech text-[11px]">
                      {post.authorDisplayName} {post.departmentName ? `• ${post.departmentName}` : ''}
                    </span>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => upvotePostMutation.mutate(post.id)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 font-mono-tech text-[11px] font-bold ${
                          post.upvotedByMe
                            ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <ArrowBigUp className="h-3.5 w-3.5" />
                        {post.upvoteCount}
                      </button>
                      <span className="inline-flex items-center gap-1 font-mono-tech text-[11px]">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {post.replyCount}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Thread Detail Inspector */}
        <div className="lg:col-span-6">
          {!selectedPostId ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              Select a discussion thread on the left to read replies, upvote solutions, or post your answer.
            </div>
          ) : detailLoading || !detail ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
              Loading thread...
            </div>
          ) : (
            <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-pink-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-pink-600 dark:text-pink-300">
                      #{detail.post.subjectTag}
                    </span>
                    {detail.post.solved && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> SOLVED
                      </span>
                    )}
                    <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      Asked by {detail.post.authorDisplayName}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-extrabold">{detail.post.title}</h2>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => pinMutation.mutate(detail.post.id)}
                      className="rounded-xl border border-[var(--border-subtle)] p-2 text-xs hover:border-indigo-500"
                      title={detail.post.pinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReportTarget({ postId: detail.post.id })}
                    className="rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:text-amber-500"
                    title="Report post"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                  {detail.post.canDelete && (
                    <button
                      type="button"
                      onClick={() => deletePostMutation.mutate(detail.post.id)}
                      className="rounded-xl border border-rose-500/25 p-2 text-rose-500 hover:bg-rose-500/10"
                      title="Delete post"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="whitespace-pre-line text-sm text-[var(--text-primary)]">{detail.post.content}</p>

              {detail.post.canSolve && !detail.post.solved && (
                <button
                  type="button"
                  onClick={() => solveMutation.mutate({ postId: detail.post.id })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Question Solved
                </button>
              )}

              {/* Replies */}
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="font-mono-tech text-xs font-bold text-[var(--text-secondary)] uppercase">
                  Replies ({detail.replies.length})
                </h3>

                {detail.replies.map((rep) => (
                  <div
                    key={rep.id}
                    className={`rounded-2xl border p-3.5 ${
                      rep.accepted
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech text-[11px] font-semibold">
                          {rep.authorDisplayName}
                        </span>
                        {rep.accepted && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> ACCEPTED ANSWER
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => upvoteReplyMutation.mutate(rep.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono-tech text-[11px] ${
                            rep.upvotedByMe
                              ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                              : 'border-[var(--border-subtle)]'
                          }`}
                        >
                          <ArrowBigUp className="h-3.5 w-3.5" />
                          {rep.upvoteCount}
                        </button>
                        {detail.post.canSolve && !rep.accepted && (
                          <button
                            type="button"
                            onClick={() => solveMutation.mutate({ postId: detail.post.id, acceptedReplyId: rep.id })}
                            className="rounded-lg border border-emerald-500/35 px-2 py-0.5 text-[10px] font-bold text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-300"
                          >
                            Accept
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReportTarget({ replyId: rep.id })}
                          className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-amber-500"
                          title="Report reply"
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 whitespace-pre-line text-xs text-[var(--text-primary)]">{rep.content}</p>
                  </div>
                ))}

                {/* Add Reply Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addReplyMutation.mutate();
                  }}
                  className="space-y-2.5 pt-2"
                >
                  <textarea
                    rows={2}
                    required
                    minLength={2}
                    placeholder="Write a helpful answer or follow-up..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={replyAnonymous}
                        onChange={(e) => setReplyAnonymous(e.target.checked)}
                      />
                      <span>Reply anonymously</span>
                    </label>
                    <button
                      type="submit"
                      disabled={addReplyMutation.isPending}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-pink-600 px-4 py-2 text-xs font-bold text-white hover:bg-pink-500"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{addReplyMutation.isPending ? 'Sending...' : 'Post Reply'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reportMutation.mutate();
            }}
            className="w-full max-w-md space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                <span>Report Content</span>
              </h3>
              <button type="button" onClick={() => setReportTarget(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <select
              value={reportForm.reason}
              onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              <option value="Inappropriate content">Inappropriate content</option>
              <option value="Spam or advertising">Spam or advertising</option>
              <option value="Harassment or abuse">Harassment or abuse</option>
              <option value="Misleading academic info">Misleading academic info</option>
            </select>

            <textarea
              rows={3}
              placeholder="Additional details for moderators (optional)..."
              value={reportForm.details}
              onChange={(e) => setReportForm({ ...reportForm, details: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportMutation.isPending}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
