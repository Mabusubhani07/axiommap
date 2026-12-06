import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  ExternalLink,
  FileText,
  Loader2,
  Quote,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  fetchFullArticleSummary,
  type UnifiedResearchResult,
} from '../../services/researchSearchService';
import { ResearchSourceIcon } from './ResearchSourceIcon';

interface ResultDetailModalProps {
  result: UnifiedResearchResult | null;
  onClose: () => void;
  onSearchTopic: (topic: string) => void;
}

export function ResultDetailModal({
  result,
  onClose,
  onSearchTopic,
}: ResultDetailModalProps) {
  const [fullText, setFullText] = useState<string | null>(null);
  const [loadingFull, setLoadingFull] = useState(false);

  useEffect(() => {
    if (!result) {
      setFullText(null);
      return;
    }

    setFullText(result.abstract);

    const needsOnDemandFetch =
      (result.sourceId === 'google' && result.url.includes('wikipedia.org/wiki/')) ||
      (result.sourceId === 'pubmed' && !result.abstract);

    if (!needsOnDemandFetch) return;

    const controller = new AbortController();
    setLoadingFull(true);

    fetchFullArticleSummary(result, controller.signal)
      .then((text) => {
        if (text) setFullText(text);
      })
      .catch(() => {
        // Keep existing snippet if on-demand fetch fails
      })
      .finally(() => {
        setLoadingFull(false);
      });

    return () => controller.abort();
  }, [result]);

  useEffect(() => {
    if (!result) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [result, onClose]);

  return (
    <AnimatePresence>
      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <motion.article
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={result.title}
            className="w-full max-w-3xl max-h-[86vh] overflow-y-auto liquid-glass rounded-3xl p-6 sm:p-8 bg-[#050811]/95 border border-white/15 space-y-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-xs text-sky-300">
                  <ResearchSourceIcon
                    sourceId={result.sourceId}
                    className="w-3.5 h-3.5"
                  />
                  <span>{result.sourceLabel}</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] text-white/60">
                  {result.type}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close reader"
                className="liquid-glass rounded-full p-2.5 text-white/75 hover:text-white transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Title */}
            <div>
              <h2 className="text-2xl sm:text-3xl text-white font-medium leading-snug tracking-tight">
                {result.title}
              </h2>
              <p className="text-xs text-white/45 mt-2">{result.providerNote}</p>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {result.authors.length > 0 && (
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5">
                  <div className="flex items-center gap-1.5 text-white/45 uppercase tracking-widest text-[10px] mb-1">
                    <Users className="w-3 h-3" />
                    <span>Authors</span>
                  </div>
                  <p className="text-white/85 leading-relaxed">
                    {result.authors.join(', ')}
                  </p>
                </div>
              )}

              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5">
                <div className="flex items-center gap-1.5 text-white/45 uppercase tracking-widest text-[10px] mb-1">
                  <BookOpen className="w-3 h-3" />
                  <span>Publication Venue</span>
                </div>
                <p className="text-white/85 leading-relaxed">
                  {result.venue ?? 'Indexed Research Record'}
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-white/45 uppercase tracking-widest text-[10px]">
                  <Calendar className="w-3 h-3" />
                  <span>Year &amp; Impact</span>
                </div>
                <p className="text-white/85">
                  {result.year ?? 'Year N/A'}
                  {result.citedByCount !== null && (
                    <span className="text-sky-300">
                      {' '}
                      · {result.citedByCount.toLocaleString()} citations
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Abstract / Summary Content */}
            <div className="rounded-2xl bg-black/50 border border-white/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/50">
                  <Quote className="w-3.5 h-3.5 text-sky-300" />
                  <span>Abstract &amp; Summary</span>
                </div>
                {loadingFull && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-sky-300">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Loading full summary...
                  </span>
                )}
              </div>

              {fullText ? (
                <p className="text-sm sm:text-base text-white/80 leading-relaxed whitespace-pre-line">
                  {fullText}
                </p>
              ) : (
                <p className="text-sm text-white/50 leading-relaxed">
                  The publisher did not include a public abstract in the open
                  bibliographic metadata for this record. You can inspect its
                  citation metadata above or search related concepts below
                  inside AxiomMap.
                </p>
              )}
            </div>

            {/* Clickable Related Concept Chips (Stay Inside AxiomMap) */}
            {result.topics.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-[11px] uppercase tracking-widest text-white/45">
                  Explore Connected Concepts Inside AxiomMap
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.topics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSearchTopic(topic);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-sky-500/20 border border-white/10 hover:border-sky-400/40 text-xs text-white/80 hover:text-white transition-colors"
                    >
                      <Search className="w-3 h-3 text-sky-300" />
                      <span>{topic}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Footer Metadata & Optional Publisher Link */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-white/40 truncate max-w-md">
                {result.doi ? `DOI: ${result.doi}` : `Record ID: ${result.id}`}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {result.pdfUrl && (
                  <a
                    href={result.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass rounded-full px-4 py-2 text-xs text-sky-200 hover:text-white hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Open Access PDF</span>
                  </a>
                )}
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass rounded-full px-4 py-2 text-xs text-white/75 hover:text-white hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Original Record</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-white text-black rounded-full px-5 py-2 text-xs font-medium hover:bg-white/90 transition-colors"
                >
                  Back to Results
                </button>
              </div>
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
