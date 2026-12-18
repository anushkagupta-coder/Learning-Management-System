import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import { apiClient } from '../api/client';
import PdfPreviewModal from '../components/PdfPreviewModal';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function QuestionPapersPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(0);
  const [previewPaper, setPreviewPaper] = useState(null);

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['paper-categories'],
    queryFn: async () => (await apiClient.get('/papers/categories')).data,
  });

  const filteredSubjects = useMemo(() => {
    if (!catalog?.subjects) return [];
    return catalog.subjects.filter((s) => {
      if (departmentId && String(s.departmentId) !== String(departmentId)) return false;
      if (semesterId && String(s.semesterId) !== String(semesterId)) return false;
      return true;
    });
  }, [catalog, departmentId, semesterId]);

  const queryParams = {
    q: search.trim() || undefined,
    departmentId: departmentId || undefined,
    semesterId: semesterId || undefined,
    subjectId: subjectId || undefined,
    academicYearId: academicYearId || undefined,
    categoryId: categoryId || undefined,
    bookmarkedOnly,
    page,
    size: 9,
    sort,
  };

  const { data: papersPage, isLoading } = useQuery({
    queryKey: ['question-papers', queryParams],
    queryFn: async () => (await apiClient.get('/papers', { params: queryParams })).data,
  });

  const bookmarkMutation = useMutation({
    mutationFn: async ({ id, bookmarked }) => {
      if (bookmarked) {
        await apiClient.delete(`/papers/${id}/bookmark`);
      } else {
        await apiClient.post(`/papers/${id}/bookmark`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['question-papers'] });
    },
  });

  const handleDownload = async (paper) => {
    const response = await apiClient.get(`/papers/${paper.id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = paper.originalFilename || `${paper.subjectCode}_${paper.academicYearLabel}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    queryClient.invalidateQueries({ queryKey: ['question-papers'] });
  };

  const resetFilters = () => {
    setSearch('');
    setDepartmentId('');
    setSemesterId('');
    setSubjectId('');
    setAcademicYearId('');
    setCategoryId('');
    setBookmarkedOnly(false);
    setSort('newest');
    setPage(0);
  };

  const selectedDept = catalog?.departments?.find((d) => String(d.id) === String(departmentId));
  const selectedSem = catalog?.semesters?.find((s) => String(s.id) === String(semesterId));
  const selectedSub = catalog?.subjects?.find((s) => String(s.id) === String(subjectId));
  const selectedYear = catalog?.academicYears?.find((y) => String(y.id) === String(academicYearId));

  const papers = papersPage?.content || [];

  return (
    <div className="space-y-5">
      {/* Header & Organization Trail */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
              MODULE 01
            </span>
            <span className="text-xs text-[var(--text-secondary)]">Academic Archive</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
            Previous Year Question Papers
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
              {selectedDept ? selectedDept.code : 'All Departments'}
            </span>
            <ChevronRight className="h-3 w-3" />
            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
              {selectedSem ? selectedSem.label : 'All Semesters'}
            </span>
            <ChevronRight className="h-3 w-3" />
            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
              {selectedSub ? selectedSub.code : 'All Subjects'}
            </span>
            <ChevronRight className="h-3 w-3" />
            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
              {selectedYear ? selectedYear.yearLabel : 'All Years'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setBookmarkedOnly((prev) => !prev);
            setPage(0);
          }}
          className={`inline-flex items-center gap-2 self-start rounded-2xl border px-4 py-2.5 text-xs font-semibold transition sm:self-center ${
            bookmarkedOnly
              ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-indigo-500/40'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${bookmarkedOnly ? 'fill-current' : ''}`} />
          <span>{bookmarkedOnly ? 'Showing Bookmarked' : 'Saved Bookmarks'}</span>
        </button>
      </div>

      {/* Search & Multi-Filter Bar */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search title, subject, or code (e.g. CS501)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <select
            aria-label="Filter by Department"
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setSubjectId('');
              setPage(0);
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs font-medium outline-none focus:border-indigo-500 md:col-span-2"
          >
            <option value="">All Departments</option>
            {catalog?.departments?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} — {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Semester"
            value={semesterId}
            onChange={(e) => {
              setSemesterId(e.target.value);
              setSubjectId('');
              setPage(0);
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs font-medium outline-none focus:border-indigo-500 md:col-span-2"
          >
            <option value="">All Semesters</option>
            {catalog?.semesters?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Subject"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setPage(0);
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs font-medium outline-none focus:border-indigo-500 md:col-span-2"
          >
            <option value="">All Subjects</option>
            {filteredSubjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Academic Year"
            value={academicYearId}
            onChange={(e) => {
              setAcademicYearId(e.target.value);
              setPage(0);
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs font-medium outline-none focus:border-indigo-500 md:col-span-2"
          >
            <option value="">All Academic Years</option>
            {catalog?.academicYears?.map((y) => (
              <option key={y.id} value={y.id}>
                AY {y.yearLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <Filter className="h-3.5 w-3.5" /> Exam Type:
            </span>
            <button
              type="button"
              onClick={() => {
                setCategoryId('');
                setPage(0);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                !categoryId
                  ? 'bg-indigo-600 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryId(String(cat.id));
                  setPage(0);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  String(categoryId) === String(cat.id)
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Sort papers"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="downloads">Most Downloaded</option>
              <option value="title">Title A–Z</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      ) : papers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 text-center">
          <FileText className="h-10 w-10 text-indigo-500/50" />
          <p className="mt-3 font-display text-base font-bold">No matching question papers</p>
          <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
            Try clearing one of your department, semester, or subject filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {papers.map((paper) => (
            <article
              key={paper.id}
              className="group flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                      {paper.subjectCode}
                    </span>
                    <span className="rounded-lg bg-purple-500/15 px-2 py-0.5 text-[11px] font-semibold text-purple-600 dark:text-purple-300">
                      {paper.categoryName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      bookmarkMutation.mutate({ id: paper.id, bookmarked: paper.bookmarked })
                    }
                    aria-label={paper.bookmarked ? 'Remove bookmark' : 'Bookmark question paper'}
                    className={`rounded-xl p-1.5 transition ${
                      paper.bookmarked
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-amber-500'
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${paper.bookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <h3 className="mt-3 font-display text-base font-bold leading-snug text-[var(--text-primary)]">
                  {paper.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
                  {paper.subjectName}
                </p>
                {paper.description && (
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {paper.description}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {paper.departmentCode} • Sem {paper.semesterNumber} • {paper.academicYearLabel}
                  </span>
                  <span>
                    {formatBytes(paper.fileSizeBytes)} • {paper.downloadCount} DL
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewPaper(paper)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-indigo-500/40"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(paper)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {papersPage && papersPage.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
          <span className="text-[var(--text-secondary)]">
            Page {papersPage.number + 1} of {papersPage.totalPages} ({papersPage.totalElements} papers)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={papersPage.first}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={papersPage.last}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 font-medium disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <PdfPreviewModal
        paper={previewPaper}
        onClose={() => setPreviewPaper(null)}
        onDownload={handleDownload}
      />
    </div>
  );
}
