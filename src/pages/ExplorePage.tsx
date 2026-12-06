import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search } from 'lucide-react';
import {
  RESEARCH_CATEGORIES,
  RESEARCH_SOURCES,
  RESEARCH_TOPICS,
  RESEARCH_TYPES,
  type ResearchCategory,
  type ResearchSourceId,
  type ResearchType,
} from '../data/researchSources';
import {
  searchAxiomMapInApp,
  type SearchScope,
  type UnifiedSearchResponse,
} from '../services/researchSearchService';
import { GlobalResearchSearch } from '../components/research/GlobalResearchSearch';
import { InAppSearchResults } from '../components/research/InAppSearchResults';
import { ResearchResourceDirectory } from '../components/research/ResearchResourceDirectory';
import { BlurReveal } from '../components/motion/BlurReveal';
import { TiltCard } from '../components/motion/TiltCard';
import { usePageMeta } from '../hooks/usePageMeta';

const VALID_SCOPES = new Set<SearchScope>([
  'all',
  ...RESEARCH_SOURCES.map((s) => s.id),
]);

export default function ExplorePage() {
  usePageMeta(
    'Explore Research — AxiomMap',
    'Search across scholarly literature, IEEE publications, arXiv preprints, PubMed biomedical studies, Crossref DOIs, and open web knowledge directly inside AxiomMap.'
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const urlScopeParam = searchParams.get('source') as SearchScope | null;
  const urlScope: SearchScope =
    urlScopeParam && VALID_SCOPES.has(urlScopeParam) ? urlScopeParam : 'all';

  const [query, setQuery] = useState(urlQuery);
  const [selectedScope, setSelectedScope] = useState<SearchScope>(urlScope);
  const [categoryFilter, setCategoryFilter] =
    useState<ResearchCategory>('All');
  const [sourceFilter, setSourceFilter] = useState<'all' | ResearchSourceId>(
    'all'
  );
  const [typeFilter, setTypeFilter] = useState<ResearchType>('All');

  const [searchResponse, setSearchResponse] =
    useState<UnifiedSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const resultsAnchorRef = useRef<HTMLElement | null>(null);

  const runSearch = useCallback(
    async (searchText: string, scope: SearchScope, updateUrl = true) => {
      const clean = searchText.trim();
      if (!clean) return;

      setQuery(clean);
      setSelectedScope(scope);

      if (updateUrl) {
        const nextParams = new URLSearchParams();
        nextParams.set('q', clean);
        nextParams.set('source', scope);
        setSearchParams(nextParams, { replace: true });
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const data = await searchAxiomMapInApp(clean, scope, controller.signal);
        if (!controller.signal.aborted) {
          setSearchResponse(data);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [setSearchParams]
  );

  // Sync whenever user arrives via URL query params (e.g. from Navbar or Home)
  useEffect(() => {
    if (urlQuery.trim()) {
      void runSearch(urlQuery, urlScope, false);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [urlQuery, urlScope, runSearch]);

  const filteredSources = useMemo(() => {
    return RESEARCH_SOURCES.filter((source) => {
      const matchesCategory =
        categoryFilter === 'All' || source.categories.includes(categoryFilter);
      const matchesSource =
        sourceFilter === 'all' || source.id === sourceFilter;
      const matchesType =
        typeFilter === 'All' || source.researchTypes.includes(typeFilter);
      return matchesCategory && matchesSource && matchesType;
    });
  }, [categoryFilter, sourceFilter, typeFilter]);

  const filteredTopics = useMemo(() => {
    return RESEARCH_TOPICS.filter((topic) => {
      const matchesCategory =
        categoryFilter === 'All' || topic.category === categoryFilter;
      const matchesSource =
        sourceFilter === 'all' ||
        topic.recommendedSources.includes(sourceFilter);
      return matchesCategory && matchesSource;
    });
  }, [categoryFilter, sourceFilter]);

  const hasActiveFilters =
    categoryFilter !== 'All' || sourceFilter !== 'all' || typeFilter !== 'All';

  const resetFilters = () => {
    setCategoryFilter('All');
    setSourceFilter('all');
    setTypeFilter('All');
  };

  const scrollToResults = () => {
    resultsAnchorRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24">
      {/* Hero & Unified In-App Search Bar */}
      <section className="relative px-6 pb-14 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.18)_0%,_rgba(14,165,233,0.05)_42%,_transparent_72%)] pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto">
          <BlurReveal>
            <p className="text-sky-300/80 text-xs sm:text-sm tracking-widest uppercase mb-4">
              Explore &amp; Research Hub
            </p>
            <h1
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white tracking-tight leading-[1.02] mb-6"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Search Everything{' '}
              <em className="italic text-white/65">Inside AxiomMap.</em>
            </h1>
            <p className="text-white/65 text-base md:text-lg leading-relaxed max-w-2xl mb-10">
              Search any topic to view live scholarly papers, IEEE publications,
              arXiv preprints, PubMed studies, web knowledge, and an interactive
              visual map — all directly inside AxiomMap.
            </p>
          </BlurReveal>

          <BlurReveal delay={0.1}>
            <div className="liquid-glass rounded-3xl p-5 sm:p-8 bg-white/[0.02] border border-white/10">
              <GlobalResearchSearch
                query={query}
                onQueryChange={setQuery}
                selectedScope={selectedScope}
                onScopeChange={setSelectedScope}
                onSearchSubmit={(q, scope) => {
                  void runSearch(q, scope);
                }}
              />
            </div>
          </BlurReveal>
        </div>
      </section>

      {/* Live In-App Search Results + Interactive Knowledge Map */}
      <section ref={resultsAnchorRef} className="px-6 pb-20 scroll-mt-28">
        <div className="max-w-6xl mx-auto">
          <InAppSearchResults
            query={query}
            scope={selectedScope}
            response={searchResponse}
            loading={loading}
            onSelectTopic={(topic) => {
              void runSearch(topic, 'all');
              scrollToResults();
            }}
          />
        </div>
      </section>

      {/* Filters Section */}
      <section className="px-6 pb-16">
        <div className="max-w-6xl mx-auto">
          <div className="liquid-glass rounded-3xl p-5 sm:p-7 bg-white/[0.015] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/55">
                <Filter className="w-4 h-4 text-sky-300" />
                <span>Filter Topics, Sources &amp; Research Types</span>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-xs text-sky-300 hover:text-sky-200 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="block space-y-2">
                <span className="text-[11px] uppercase tracking-widest text-white/40">
                  Research Discipline
                </span>
                <select
                  value={categoryFilter}
                  onChange={(event) =>
                    setCategoryFilter(event.target.value as ResearchCategory)
                  }
                  className="w-full rounded-2xl bg-black/80 border border-white/15 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400/60"
                >
                  {RESEARCH_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2">
                <span className="text-[11px] uppercase tracking-widest text-white/40">
                  Publication Source
                </span>
                <select
                  value={sourceFilter}
                  onChange={(event) =>
                    setSourceFilter(
                      event.target.value as 'all' | ResearchSourceId
                    )
                  }
                  className="w-full rounded-2xl bg-black/80 border border-white/15 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400/60"
                >
                  <option value="all">All Sources (7)</option>
                  {RESEARCH_SOURCES.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2">
                <span className="text-[11px] uppercase tracking-widest text-white/40">
                  Research Type
                </span>
                <select
                  value={typeFilter}
                  onChange={(event) =>
                    setTypeFilter(event.target.value as ResearchType)
                  }
                  className="w-full rounded-2xl bg-black/80 border border-white/15 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400/60"
                >
                  {RESEARCH_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Topic Exploration Grid (Click to Search Inside AxiomMap) */}
      <section className="px-6 pb-24">
        <div className="max-w-6xl mx-auto space-y-8">
          <BlurReveal>
            <p className="text-white/40 text-xs sm:text-sm tracking-widest uppercase mb-3">
              Topic Exploration
            </p>
            <h2 className="text-3xl sm:text-4xl md:text-5xl text-white tracking-tight">
              Explore Research{' '}
              <em
                className="italic text-white/65"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Domains
              </em>
            </h2>
          </BlurReveal>

          {filteredTopics.length === 0 ? (
            <div className="liquid-glass rounded-3xl p-8 text-center">
              <p className="text-white/70 text-sm">
                No topic presets match the selected discipline and source
                filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTopics.map((topic, index) => (
                <BlurReveal key={topic.id} delay={index * 0.06}>
                  <TiltCard maxTilt={5} className="group">
                    <div className="liquid-glass rounded-3xl p-6 md:p-7 h-full flex flex-col justify-between bg-white/[0.015] hover:bg-white/[0.035] transition-colors">
                      <div>
                        <span className="inline-block text-[11px] uppercase tracking-widest text-sky-300/80 mb-3">
                          {topic.category}
                        </span>
                        <h3 className="text-xl text-white font-medium tracking-tight mb-2">
                          {topic.title}
                        </h3>
                        <p className="text-white/55 text-sm leading-relaxed mb-5">
                          {topic.summary}
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            void runSearch(topic.query, 'all');
                            scrollToResults();
                          }}
                          className="w-full bg-white text-black rounded-full px-4 py-2 text-xs font-medium hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-1.5"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>Explore Inside AxiomMap</span>
                        </button>

                        <div className="flex flex-wrap gap-1.5">
                          {topic.recommendedSources.map((srcId) => {
                            const src = RESEARCH_SOURCES.find(
                              (s) => s.id === srcId
                            )!;
                            return (
                              <button
                                key={srcId}
                                type="button"
                                onClick={() => {
                                  void runSearch(topic.query, srcId);
                                  scrollToResults();
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-sky-500/20 border border-white/10 hover:border-sky-400/40 text-[11px] text-white/70 hover:text-white transition-colors"
                              >
                                <span>{src.shortName}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </TiltCard>
                </BlurReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Research Across the Web Directory (All Stay Inside AxiomMap) */}
      <section className="px-6">
        <div className="max-w-6xl mx-auto">
          <ResearchResourceDirectory
            sources={filteredSources}
            activeQuery={query}
            onSearchSourceInApp={(srcId) => {
              const effectiveQuery = query.trim() || 'knowledge graphs';
              void runSearch(effectiveQuery, srcId);
              scrollToResults();
            }}
          />
        </div>
      </section>
    </div>
  );
}
