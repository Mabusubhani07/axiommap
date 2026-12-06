import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  filesApi,
  formatBytes,
  type WorkspaceFile,
} from '../../services/platformApi';
import { pdfjsLib } from '../../services/pdfTextExtractor';

interface DocumentViewerModalProps {
  file: WorkspaceFile | null;
  onClose: () => void;
}

interface PdfSearchHit {
  page: number;
  snippet: string;
}

export function DocumentViewerModal({
  file,
  onClose,
}: DocumentViewerModalProps) {
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PDF state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [pageTexts, setPageTexts] = useState<string[]>([]);

  // Text / CSV state
  const [textContent, setTextContent] = useState<string | null>(null);

  // In-document search state
  const [searchQuery, setSearchQuery] = useState('');

  const ext = file?.extension.toLowerCase() ?? '';
  const isPdf = ext === 'pdf';
  const isImage = ['png', 'jpg', 'jpeg'].includes(ext);
  const isText = ['txt', 'csv'].includes(ext);

  // Reset state whenever file changes
  useEffect(() => {
    setZoom(1);
    setPageNumber(1);
    setNumPages(0);
    setPageTexts([]);
    setTextContent(null);
    setSearchQuery('');
    setError(null);

    if (!file) return;

    let cancelled = false;
    let activePdf: PDFDocumentProxy | null = null;

    const load = async () => {
      const inlineUrl = filesApi.getInlineUrl(file.id);

      if (file.extension.toLowerCase() === 'pdf') {
        setLoading(true);
        try {
          const task = pdfjsLib.getDocument({
            url: inlineUrl,
            withCredentials: true,
          });
          const doc = await task.promise;
          if (cancelled) {
            await doc.cleanup();
            return;
          }
          activePdf = doc;
          setPdfDoc(doc);
          setNumPages(doc.numPages);

          // Extract text across pages for instant in-document search
          const texts: string[] = [];
          const cap = Math.min(doc.numPages, 60);
          for (let i = 1; i <= cap; i++) {
            const p = await doc.getPage(i);
            const tc = await p.getTextContent();
            const joined = tc.items
              .map((it) => ('str' in it ? it.str : ''))
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            texts.push(joined);
          }
          if (!cancelled) setPageTexts(texts);
        } catch (err) {
          if (!cancelled) {
            setError(
              err instanceof Error
                ? `Could not render PDF: ${err.message}`
                : 'Unable to open PDF document.'
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      } else if (['txt', 'csv'].includes(file.extension.toLowerCase())) {
        setLoading(true);
        try {
          const res = await fetch(inlineUrl, { credentials: 'include' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          if (!cancelled) setTextContent(text);
        } catch (err) {
          if (!cancelled) {
            setError(
              err instanceof Error ? err.message : 'Unable to load text file.'
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      setPdfDoc(null);
      if (activePdf) {
        void activePdf.cleanup();
      }
    };
  }, [file]);

  // Render active PDF page to canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale: zoom * 1.25 });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        await page.render({ canvas, canvasContext: context, viewport }).promise;
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Error rendering PDF page.'
          );
        }
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, zoom]);

  // Close on Escape
  useEffect(() => {
    if (!file) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [file, onClose]);

  const pdfSearchHits = useMemo<PdfSearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!isPdf || !q) return [];
    const hits: PdfSearchHit[] = [];
    pageTexts.forEach((text, idx) => {
      const pos = text.toLowerCase().indexOf(q);
      if (pos !== -1) {
        const start = Math.max(0, pos - 40);
        const end = Math.min(text.length, pos + q.length + 70);
        hits.push({
          page: idx + 1,
          snippet:
            (start > 0 ? '…' : '') +
            text.slice(start, end) +
            (end < text.length ? '…' : ''),
        });
      }
    });
    return hits;
  }, [isPdf, pageTexts, searchQuery]);

  const csvRows = useMemo(() => {
    if (ext !== 'csv' || !textContent) return [];
    return textContent
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .slice(0, 200)
      .map((line) => line.split(',').map((cell) => cell.replace(/^"|"$/g, '')));
  }, [ext, textContent]);

  const textMatchesCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!isText || !q || !textContent) return 0;
    return textContent.toLowerCase().split(q).length - 1;
  }, [isText, searchQuery, textContent]);

  return (
    <AnimatePresence>
      {file && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Document Viewer: ${file.name}`}
            className="w-full max-w-6xl h-[90vh] flex flex-col liquid-glass rounded-3xl bg-[#050811]/95 border border-white/15 overflow-hidden"
          >
            {/* Top Toolbar */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="liquid-glass rounded-xl p-2 text-sky-300 shrink-0">
                  {isImage ? (
                    <ImageIcon className="w-4 h-4" />
                  ) : ext === 'csv' || ext === 'xls' || ext === 'xlsx' ? (
                    <FileSpreadsheet className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base text-white font-medium truncate">
                    {file.name}
                  </h2>
                  <p className="text-[11px] text-white/45">
                    {file.extension.toUpperCase()} · {formatBytes(file.sizeBytes)} ·
                    Uploaded {new Date(file.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Viewer Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {(isPdf || isText) && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search in document..."
                      className="rounded-full bg-white/[0.05] border border-white/15 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60 w-44 sm:w-52"
                    />
                  </div>
                )}

                {isPdf && numPages > 0 && (
                  <div className="flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 px-2 py-1 text-xs">
                    <button
                      type="button"
                      disabled={pageNumber <= 1}
                      onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                      aria-label="Previous page"
                      className="p-1 text-white/75 hover:text-white disabled:opacity-30"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-1.5 text-white/80 tabular-nums">
                      {pageNumber} / {numPages}
                    </span>
                    <button
                      type="button"
                      disabled={pageNumber >= numPages}
                      onClick={() =>
                        setPageNumber((p) => Math.min(numPages, p + 1))
                      }
                      aria-label="Next page"
                      className="p-1 text-white/75 hover:text-white disabled:opacity-30"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {(isPdf || isImage) && (
                  <div className="flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 px-2 py-1 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))
                      }
                      aria-label="Zoom out"
                      className="p-1 text-white/75 hover:text-white"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-1 text-white/75 tabular-nums">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))
                      }
                      aria-label="Zoom in"
                      className="p-1 text-white/75 hover:text-white"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      aria-label="Reset zoom"
                      className="p-1 text-white/55 hover:text-white"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <a
                  href={filesApi.getDownloadUrl(file.id)}
                  download={file.name}
                  className="bg-white text-black rounded-full px-4 py-1.5 text-xs font-medium hover:bg-white/90 transition-colors inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close document viewer"
                  className="liquid-glass rounded-full p-2 text-white/75 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* PDF Search Matches Strip */}
            {isPdf && searchQuery.trim() && (
              <div className="px-5 py-2.5 border-b border-white/10 bg-sky-500/10 flex items-center gap-3 overflow-x-auto text-xs">
                <span className="text-sky-300 shrink-0 font-medium">
                  {pdfSearchHits.length} matching page
                  {pdfSearchHits.length === 1 ? '' : 's'}:
                </span>
                {pdfSearchHits.length === 0 ? (
                  <span className="text-white/55">
                    No matches found in extracted text.
                  </span>
                ) : (
                  pdfSearchHits.slice(0, 12).map((hit) => (
                    <button
                      key={hit.page}
                      type="button"
                      onClick={() => setPageNumber(hit.page)}
                      className={`shrink-0 px-3 py-1 rounded-full border transition-colors ${
                        hit.page === pageNumber
                          ? 'bg-sky-400/25 border-sky-300 text-white'
                          : 'bg-black/40 border-white/15 text-white/75 hover:text-white'
                      }`}
                    >
                      Page {hit.page}
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Main Document Surface */}
            <div className="flex-1 overflow-auto p-4 sm:p-6 bg-[#03050a] flex flex-col items-center">
              {loading ? (
                <div className="my-auto flex flex-col items-center gap-3 text-white/65">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-300" />
                  <p className="text-xs">Loading document...</p>
                </div>
              ) : error ? (
                <div className="my-auto max-w-md text-center space-y-4">
                  <p className="text-sm text-sky-300">{error}</p>
                  <a
                    href={filesApi.getDownloadUrl(file.id)}
                    download={file.name}
                    className="inline-flex items-center gap-2 bg-white text-black rounded-full px-5 py-2.5 text-xs font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Original File</span>
                  </a>
                </div>
              ) : isPdf ? (
                <canvas
                  ref={canvasRef}
                  className="rounded-xl shadow-2xl border border-white/10 bg-white"
                />
              ) : isImage ? (
                <div className="my-auto overflow-auto max-w-full">
                  <img
                    src={filesApi.getInlineUrl(file.id)}
                    alt={file.name}
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
                    className="max-w-full rounded-2xl border border-white/10 transition-transform"
                  />
                </div>
              ) : ext === 'csv' && csvRows.length > 0 ? (
                <div className="w-full space-y-3">
                  {searchQuery.trim() && (
                    <p className="text-xs text-sky-300">
                      {textMatchesCount} match{textMatchesCount === 1 ? '' : 'es'} for “{searchQuery}”
                    </p>
                  )}
                  <div className="overflow-x-auto rounded-2xl border border-white/10">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-white/[0.06] border-b border-white/10">
                          {csvRows[0].map((header, idx) => (
                            <th
                              key={idx}
                              className="px-3.5 py-2.5 text-white/85 font-medium whitespace-nowrap"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {csvRows
                          .slice(1)
                          .filter(
                            (row) =>
                              !searchQuery.trim() ||
                              row
                                .join(' ')
                                .toLowerCase()
                                .includes(searchQuery.trim().toLowerCase())
                          )
                          .map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="border-b border-white/5 hover:bg-white/[0.03]"
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-3.5 py-2 text-white/70 whitespace-nowrap"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : isText && textContent !== null ? (
                <div className="w-full max-w-4xl space-y-3">
                  {searchQuery.trim() && (
                    <p className="text-xs text-sky-300">
                      {textMatchesCount} match{textMatchesCount === 1 ? '' : 'es'} for “{searchQuery}”
                    </p>
                  )}
                  <pre className="w-full rounded-2xl border border-white/10 bg-black/70 p-5 text-xs sm:text-sm text-white/80 whitespace-pre-wrap font-mono leading-relaxed">
                    {textContent}
                  </pre>
                </div>
              ) : (
                /* Honest non-browser-previewable binary Office formats (DOC/DOCX/PPT/PPTX/XLS/XLSX) */
                <div className="my-auto max-w-lg text-center liquid-glass rounded-3xl p-8 bg-white/[0.02] space-y-5">
                  <div className="w-14 h-14 rounded-2xl liquid-glass text-sky-300 flex items-center justify-center mx-auto">
                    <FileText className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl text-white font-medium">
                      {file.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
                      Direct in-browser preview is not natively supported for{' '}
                      <strong className="text-white">
                        .{file.extension.toUpperCase()}
                      </strong>{' '}
                      Office documents. Your original file is stored intact and
                      ready to download in its exact original format.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-left text-xs pt-2">
                    <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                      <span className="text-white/40 block">File Size</span>
                      <span className="text-white/90 font-medium">
                        {formatBytes(file.sizeBytes)}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                      <span className="text-white/40 block">Format</span>
                      <span className="text-white/90 font-medium">
                        .{file.extension.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <a
                    href={filesApi.getDownloadUrl(file.id)}
                    download={file.name}
                    className="inline-flex items-center justify-center gap-2 bg-white text-black rounded-full px-6 py-2.5 text-xs sm:text-sm font-medium hover:bg-white/90 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Original {file.extension.toUpperCase()}</span>
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
