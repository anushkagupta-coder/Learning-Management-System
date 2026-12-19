import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, ExternalLink, Newspaper, Pin, Search } from 'lucide-react';
import { apiClient } from '../api/client';

export const NEWS_CATEGORIES = [
  { value: 'COLLEGE_ANNOUNCEMENT', label: 'College Announcements' },
  { value: 'PLACEMENT_NEWS', label: 'Placement News' },
  { value: 'INTERNSHIP', label: 'Internship Opportunities' },
  { value: 'HACKATHON', label: 'Hackathons' },
  { value: 'TECHNICAL_EVENT', label: 'Technical Events' },
  { value: 'WORKSHOP', label: 'Workshops' },
  { value: 'ACADEMIC_UPDATE', label: 'Academic Updates' },
  { value: 'EXAM_NOTICE', label: 'Examination Notices' },
  { value: 'HOLIDAY', label: 'Holidays' },
];

const CATEGORY_MAP = Object.fromEntries(NEWS_CATEGORIES.map((c) => [c.value, c.label]));

function AuthorizedNewsImage({ articleId, alt }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let active = true;
    let url = null;
    apiClient
      .get(`/news/${articleId}/image`, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        url = URL.createObjectURL(res.data);
        setSrc(url);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [articleId]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      className="mt-3 h-44 w-full rounded-2xl border border-[var(--border-subtle)] object-cover"
    />
  );
}

export default function NewsPage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [q, setQ] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ['news-feed', category, departmentId, q, bookmarkedOnly],
    queryFn: async () =>
      (
        await apiClient.get('/news', {
          params: {
            category: category || undefined,
            departmentId: departmentId || undefined,
            q: q.trim() || undefined,
            bookmarkedOnly,
          },
        })
      ).data,
  });

  const bookmarkMutation = useMutation({
    mutationFn: async ({ id, bookmarked }) => {
      if (bookmarked) {
        await apiClient.delete(`/news/${id}/bookmark`);
      } else {
        await apiClient.post(`/news/${id}/bookmark`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['news-feed'] });
    },
  });

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-cyan-500/12 via-blue-500/10 to-transparent p-6 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-cyan-600 dark:text-cyan-300">
          <Newspaper className="h-3.5 w-3.5" />
          <span>MOD_07 // NEWS &amp; CAMPUS UPDATES</span>
        </div>
        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          Centralized News &amp; Announcements Feed
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Stay updated on college announcements, hackathons, workshops, exam notices, internships, and holidays.
        </p>

        {/* Category Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              category === ''
                ? 'bg-cyan-600 text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-cyan-500/40'
            }`}
          >
            All Categories
          </button>
          {NEWS_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                category === c.value
                  ? 'bg-cyan-600 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-cyan-500/40'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Search & Secondary Filters */}
      <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search news, hackathons, exam notices..."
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
          <input
            type="checkbox"
            checked={bookmarkedOnly}
            onChange={(e) => setBookmarkedOnly(e.target.checked)}
          />
          <span>Bookmarked Only</span>
        </label>
      </div>

      {/* Articles Feed */}
      {isLoading ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
          Loading campus updates...
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
          No news updates published for these filters yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {articles.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-3xl border p-5 shadow-sm transition ${
                  item.pinned
                    ? 'border-cyan-500/45 bg-cyan-500/5'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-cyan-600 dark:text-cyan-300">
                        {CATEGORY_MAP[item.category] || item.category}
                      </span>
                      {item.departmentName && (
                        <span className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                          {item.departmentName}
                        </span>
                      )}
                      {item.pinned && <Pin className="h-3.5 w-3.5 text-cyan-500" />}
                    </div>

                    <button
                      type="button"
                      onClick={() => bookmarkMutation.mutate(item)}
                      className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-amber-500"
                    >
                      <Bookmark className={`h-4 w-4 ${item.bookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold">{item.title}</h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.summary}</p>

                  {item.hasImage && <AuthorizedNewsImage articleId={item.id} alt={item.title} />}

                  {expanded && (
                    <p className="mt-3 whitespace-pre-line border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-primary)]">
                      {item.content}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : item.id)}
                    className="text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
                  >
                    {expanded ? 'Show less' : 'Read full announcement'}
                  </button>

                  {item.externalUrl && (
                    <a
                      href={item.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500"
                    >
                      <span>Open Link</span>
                      <ExternalLink className="h-3 w-3" />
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
