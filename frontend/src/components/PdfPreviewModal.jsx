import { useEffect, useState } from 'react';
import { Download, FileText, Loader2, X } from 'lucide-react';
import { apiClient } from '../api/client';

export default function PdfPreviewModal({ paper, previewPath, subtitle, onClose, onDownload }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!paper) return;
    let active = true;
    let objectUrl = null;

    setLoading(true);
    setError('');
    setBlobUrl(null);

    const endpoint = previewPath || `/papers/${paper.id}/preview`;
    apiClient
      .get(endpoint, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        const pdfBlob = new Blob([res.data], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setError('Unable to load PDF preview. Try downloading the file instead.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [paper]);

  if (!paper) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-sm font-bold">{paper.title}</h3>
              <p className="truncate font-mono-tech text-[11px] text-[var(--text-secondary)]">
                {subtitle ||
                  `${paper.departmentCode} → Sem ${paper.semesterNumber} → ${paper.subjectCode} → ${paper.academicYearLabel}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onDownload(paper)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-slate-900/5 dark:bg-black/30">
          {loading && (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
              <span>Streaming authorized PDF preview...</span>
            </div>
          )}
          {!loading && error && (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-rose-500">
              {error}
            </div>
          )}
          {!loading && blobUrl && (
            <iframe
              title={`Preview ${paper.title}`}
              src={blobUrl}
              className="h-full w-full border-0"
            />
          )}
        </div>
      </div>
    </div>
  );
}
