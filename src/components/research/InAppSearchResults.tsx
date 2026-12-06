import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  LayoutGrid,
  Loader2,
  Network,
  Sparkles,
} from 'lucide-react';
import {
  RESEARCH_SOURCES,
  type ResearchSourceId,
} from '../../data/researchSources';
import type {
  SearchScope,
  UnifiedResearchResult,
  UnifiedSearchResponse,
} from '../../services/researchSearchService';
import { ResearchSourceIcon } from './ResearchSourceIcon';
import { SearchKnowledgeMap } from './SearchKnowledgeMap';
import { ResultDetailModal } from './ResultDetailModal';

interface InAppSearchResultsProps {
  query: string;
  scope: SearchScope;
  response: UnifiedSearchResponse | null;
  loading: boolean;
  onSelectTopic: (topic: string) => void;
  compact?: boolean;
}

type SortMode = 'relevance' | 'citations' | 'newest';

export function InAppSearchResults({
  query,
  scope,
  response,
  loading,
  onSelectTopic,
  compact = false,
}: InAppSearchResultsProps) {
  const [activeTab, setActiveTab] = useState<'all' | ResearchSourceId>('all');
  const [sortBy, setSortBy] = useState<SortMode>('relevance');
  const [showMap, setShowMap] = useState(!compact);
  const [selectedResult, setSelectedResult] =
    useState<UnifiedResearchResult | null>(null);

  const rawResults = response?.results ?? [];

  const visibleResults = useMemo(() => {
    const filtered =
      activeTab === 'all'
        ? rawResults
        : rawResults.filter((item) => item.sourceId === activeTab);

    if (sortBy === 'citations') {
      return [...filtered].sort(
        (a, b) => (b.citedByCount ?? -1) - (a.citedByCount ?? -1)
      );
    }
    if (sortBy === 'newest') {
      return [...filtered].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    }
    return filtered;
  }, [rawResults, activeTab, sortBy]);

  const availableSources = useMemo(() => {
    const counts = response?.countsBySource ?? {};
    return RESEARCH_SOURCES.filter((src) => (counts[src.id] ?? 0) > 0);
  }, [response]);

  if (loading) {
    return (
      <div className="liquid-glass rounded-3xl p-10 sm:p-14 bg-[#050811]/90 border border-white/10 flex flex-col items-center justify-center gap-4 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-sky-300" />
        <div>
          <p className="text-white text-base font-medium">
            Searching live research sources inside AxiomMap...
          </p>
          <p className="text-white/50 text-xs sm:text-sm mt-1">
            Querying OpenAlex, IEEE (Crossref), arXiv, PubMed, Crossref DOIs,
            and Web Knowledge for “{query}”
          </p>
        </div>
      </div>
    );
  }

  if (!response || !response.query) {
    return (
      <div className="liquid-glass rounded-3xl p-10 text-center bg-[#050811]/70 border border-white/10 space-y-3">
        <BookOpen className="w-7 h-7 text-white/30 mx-auto" />
        <p className="text-white/80 text-sm sm:text-base">
          Search any topic above to explore live results and an interactive
          knowledge map directly inside AxiomMap.
        </p>
        <p className="text-white/45 text-xs">
          All search results, abstracts, citations, and connected concepts stay
          right here — you never have to leave AxiomMap.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Header + Controls */}
      <div className="liquid-glass rounded-3xl p-5 sm:p-7 bg-[#050811]/90 border border-white/10 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest text-sky-300/85 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                In-App Live Search ·{' '}
                {scope === 'all' ? 'All Sources' : scope.toUpperCase()}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl text-white tracking-tight">
              Results for “{response.query}”
            </h2>
            <p className="text-xs text-white/50 mt-1">
              {rawResults.length} verified records loaded inside AxiomMap ·
              Click any card or node to read full details
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!compact && rawResults.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMap((prev) => !prev)}
                className={`rounded-full px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  showMap
                    ? 'bg-sky-500/20 text-white border border-sky-400/40'
                    : 'liquid-glass text-white/70 hover:text-white'
                }`}
              >
                {showMap ? (
                  <Network className="w-3.5 h-3.5 text-sky-300" />
                ) : (
                  <LayoutGrid className="w-3.5 h-3.5" />
                )}
                <span>{showMap ? 'Hide Map' : 'Show Map'}</span>
              </button>
            )}

            <select
              aria-label="Sort search results"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortMode)}
              className="rounded-full bg-black/80 border border-white/15 px-4 py-2 text-xs text-white focus:outline-none focus:border-sky-400/60"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="citations">Sort: Most Cited</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>
        </div>

        {/* Source Filter Tabs Inside Results */}
        {availableSources.length > 1 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'all'
                  ? 'bg-white text-black'
                  : 'bg-white/[0.04] text-white/70 hover:text-white border border-white/10'
              }`}
            >
              All ({rawResults.length})
            </button>
            {availableSources.map((src) => {
              const count = response.countsBySource[src.id] ?? 0;
              const isActive = activeTab === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setActiveTab(src.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    isActive
                      ? 'bg-sky-500/25 text-white border border-sky-400/50'
                      : 'bg-white/[0.04] text-white/70 hover:text-white border border-white/10'
                  }`}
                >
                  <ResearchSourceIcon
                    sourceId={src.id}
                    className="w-3 h-3 text-sky-300"
                  />
                  <span>
                    {src.id === 'google' ? 'Web Knowledge' : src.shortName} (
                    {count})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {response.errors.length > 0 && rawResults.length === 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
            <div className="text-xs text-white/70 space-y-1">
              <p className="text-white font-medium">
                Some live data sources were temporarily unreachable
              </p>
              <p>{response.errors.join(' · ')}</p>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Live Search Knowledge Map */}
      {showMap && visibleResults.length > 0 && (
        <SearchKnowledgeMap
          query={response.query}
          results={visibleResults}
          onSelectResult={(item) => setSelectedResult(item)}
        />
      )}

      {/* Results Cards Grid */}
      {visibleResults.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-10 text-center bg-[#050811]/70">
          <p className="text-white/75 text-sm">
            No live records matched “{response.query}” in the selected view. Try
            switching to “All” or broadening your search terms.
          </p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${
            compact ? 'md:grid-cols-2' : 'md:grid-cols-2'
          } gap-4`}
        >
          {(compact ? visibleResults.slice(0, 6) : visibleResults).map(
            (item) => (
              <article
                key={item.id}
                onClick={() => setSelectedResult(item)}
                className="cursor-pointer rounded-3xl liquid-glass p-5 sm:p-6 bg-white/[0.015] hover:bg-white/[0.04] transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/25 text-[11px] text-sky-300">
                      <ResearchSourceIcon
                        sourceId={item.sourceId}
                        className="w-3 h-3"
                      />
                      <span>{item.sourceLabel}</span>
                    </span>
                    <div className="flex items-center gap-2 text-[11px] text-white/45">
                      <span>{item.type}</span>
                      {item.year && <span>· {item.year}</span>}
                      {item.citedByCount !== null && (
                        <span className="text-sky-300/80">
                          · {item.citedByCount.toLocaleString()} cites
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base sm:text-lg text-white font-medium leading-snug mb-2 group-hover:text-sky-100 transition-colors">
                    {item.title}
                  </h3>

                  {item.authors.length > 0 && (
                    <p className="text-xs text-white/55 mb-2 line-clamp-1">
                      {item.authors.join(', ')}
                    </p>
                  )}

                  {item.abstract && (
                    <p className="text-xs sm:text-sm text-white/60 leading-relaxed line-clamp-3 mb-3">
                      {item.abstract}
                    </p>
                  )}

                  {item.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {item.topics.slice(0, 3).map((topic) => (
                        <span
                          key={topic}
                          className="px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-[10.5px] text-white/55"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3.5 border-t border-white/10 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-white/40 truncate">
                    {item.venue ?? item.providerNote}
                  </span>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedResult(item);
                    }}
                    className="shrink-0 bg-white/10 group-hover:bg-white text-white group-hover:text-black rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                  >
                    Read Inside
                  </button>
                </div>
              </article>
            )
          )}
        </div>
      )}

      {/* In-App Reader Modal */}
      <ResultDetailModal
        result={selectedResult}
        onClose={() => setSelectedResult(null)}
        onSearchTopic={onSelectTopic}
      />
    </div>
  );
}
