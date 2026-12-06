import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Layers, Search, X } from 'lucide-react';
import { RESEARCH_SOURCES } from '../../data/researchSources';
import type { SearchScope } from '../../services/researchSearchService';
import { ResearchSourceIcon } from './ResearchSourceIcon';

interface GlobalResearchSearchProps {
  query?: string;
  onQueryChange?: (value: string) => void;
  selectedScope?: SearchScope;
  onScopeChange?: (scope: SearchScope) => void;
  onSearchSubmit?: (query: string, scope: SearchScope) => void;
  onNavigateToExplore?: () => void;
  compact?: boolean;
}

const QUICK_SUGGESTIONS = [
  'Knowledge graphs',
  'Quantum computing',
  'Transformer architectures',
  'Distributed consensus',
  'CRISPR gene editing',
];

export function GlobalResearchSearch({
  query: controlledQuery,
  onQueryChange,
  selectedScope: controlledScope,
  onScopeChange,
  onSearchSubmit,
  onNavigateToExplore,
  compact = false,
}: GlobalResearchSearchProps) {
  const navigate = useNavigate();
  const [internalQuery, setInternalQuery] = useState('');
  const [internalScope, setInternalScope] = useState<SearchScope>('all');
  const [validationMessage, setValidationMessage] = useState<string | null>(
    null
  );

  const query = controlledQuery !== undefined ? controlledQuery : internalQuery;
  const selectedScope =
    controlledScope !== undefined ? controlledScope : internalScope;

  const setQuery = (next: string) => {
    setValidationMessage(null);
    if (onQueryChange) {
      onQueryChange(next);
    } else {
      setInternalQuery(next);
    }
  };

  const setScope = (next: SearchScope) => {
    if (onScopeChange) {
      onScopeChange(next);
    } else {
      setInternalScope(next);
    }
  };

  const trimmedQuery = query.trim();

  const triggerSearch = (searchText: string, scope: SearchScope) => {
    const clean = searchText.trim();
    if (!clean) {
      setValidationMessage('Enter a research topic, keyword, or paper title.');
      return;
    }

    setValidationMessage(null);

    if (onSearchSubmit) {
      onSearchSubmit(clean, scope);
      return;
    }

    const params = new URLSearchParams({ q: clean, source: scope });
    onNavigateToExplore?.();
    navigate(`/explore?${params.toString()}`);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    triggerSearch(query, selectedScope);
  };

  const handleOpenInExplore = () => {
    const params = new URLSearchParams();
    if (trimmedQuery) params.set('q', trimmedQuery);
    params.set('source', selectedScope);
    onNavigateToExplore?.();
    navigate(`/explore?${params.toString()}`);
  };

  const activeScopeLabel =
    selectedScope === 'all'
      ? 'All Sources'
      : (RESEARCH_SOURCES.find((s) => s.id === selectedScope)?.shortName ??
        'All Sources');

  return (
    <div className="w-full space-y-4">
      {/* Main In-App Search Input Bar */}
      <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
        <div className="liquid-glass rounded-2xl sm:rounded-full p-2 sm:pl-5 sm:pr-2 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex items-center gap-3 flex-1 min-w-0 px-2 sm:px-0 py-1.5 sm:py-0">
            <Search className="w-5 h-5 text-sky-300/80 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search anything inside AxiomMap (${activeScopeLabel})...`}
              aria-label="In-app research search query"
              className="w-full bg-transparent text-white placeholder:text-white/40 text-sm sm:text-base focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="text-white/45 hover:text-white p-1 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="bg-white text-black rounded-full px-6 py-2.5 text-xs sm:text-sm font-medium hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search AxiomMap</span>
          </button>
        </div>

        {validationMessage && (
          <p role="alert" className="text-xs text-sky-300 px-3">
            {validationMessage}
          </p>
        )}
      </form>

      {/* Source Scope Selector Pills (All Stay Inside AxiomMap) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 px-1">
          <span className="text-[11px] uppercase tracking-widest text-white/40">
            Search Scope (Live Inside AxiomMap)
          </span>
          {compact && (
            <button
              type="button"
              onClick={handleOpenInExplore}
              className="text-xs text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 transition-colors"
            >
              <span>Full Research Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label="Research source scope"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={selectedScope === 'all'}
            onClick={() => {
              setScope('all');
              if (trimmedQuery && onSearchSubmit) {
                triggerSearch(trimmedQuery, 'all');
              }
            }}
            className={`rounded-full px-3.5 py-2 text-xs font-medium inline-flex items-center gap-2 transition-all ${
              selectedScope === 'all'
                ? 'bg-sky-500/20 text-white border border-sky-400/50 shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                : 'liquid-glass text-white/70 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers
              className={`w-3.5 h-3.5 ${
                selectedScope === 'all' ? 'text-sky-300' : 'text-white/55'
              }`}
            />
            <span>All Sources</span>
          </button>

          {RESEARCH_SOURCES.map((source) => {
            const isSelected = source.id === selectedScope;
            return (
              <button
                key={source.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setScope(source.id);
                  if (trimmedQuery && onSearchSubmit) {
                    triggerSearch(trimmedQuery, source.id);
                  }
                }}
                className={`rounded-full px-3.5 py-2 text-xs font-medium inline-flex items-center gap-2 transition-all ${
                  isSelected
                    ? 'bg-sky-500/20 text-white border border-sky-400/50 shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                    : 'liquid-glass text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <ResearchSourceIcon
                  sourceId={source.id}
                  className={`w-3.5 h-3.5 ${
                    isSelected ? 'text-sky-300' : 'text-white/55'
                  }`}
                />
                <span>
                  {source.id === 'google' ? 'Web Knowledge' : source.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Instant In-App Topic Chips */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-[11px] text-white/40 uppercase tracking-widest mr-1">
          Try searching:
        </span>
        {QUICK_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => {
              setQuery(suggestion);
              triggerSearch(suggestion, selectedScope);
            }}
            className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-sky-500/20 border border-white/10 hover:border-sky-400/40 text-xs text-white/70 hover:text-white transition-colors"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <p className="text-[11px] text-white/40 leading-relaxed px-1">
        All search results, interactive knowledge maps, abstracts, and citations
        load live directly inside AxiomMap via open scholarly &amp; knowledge
        APIs (OpenAlex, Crossref / IEEE Index, arXiv Index, PubMed NCBI, and
        Wikipedia).
      </p>
    </div>
  );
}
