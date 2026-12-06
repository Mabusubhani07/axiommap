import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  RESEARCH_SOURCES,
  type ResearchSource,
  type ResearchSourceId,
} from '../../data/researchSources';
import { ResearchSourceIcon } from './ResearchSourceIcon';
import { TiltCard } from '../motion/TiltCard';
import { BlurReveal } from '../motion/BlurReveal';

interface ResearchResourceDirectoryProps {
  sources?: ResearchSource[];
  activeQuery?: string;
  onSearchSourceInApp?: (sourceId: ResearchSourceId) => void;
  title?: string;
  eyebrow?: string;
  subtitle?: string;
}

export function ResearchResourceDirectory({
  sources = RESEARCH_SOURCES,
  activeQuery = '',
  onSearchSourceInApp,
  title = 'Research Across the Web',
  eyebrow = 'Connected Research Sources',
  subtitle = 'Explore scholarly libraries, preprint archives, DOI registries, and open web knowledge directly inside AxiomMap.',
}: ResearchResourceDirectoryProps) {
  const navigate = useNavigate();
  const trimmed = activeQuery.trim();

  const handleSelectSource = (source: ResearchSource) => {
    if (onSearchSourceInApp) {
      onSearchSourceInApp(source.id);
      return;
    }

    const params = new URLSearchParams({ source: source.id });
    if (trimmed) {
      params.set('q', trimmed);
    } else {
      params.set('q', 'knowledge graphs');
    }
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="space-y-10">
      <BlurReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-white/40 text-xs sm:text-sm tracking-widest uppercase mb-3">
            {eyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl text-white tracking-tight">
            {title.includes('Web') ? (
              <>
                Research Across the{' '}
                <em
                  className="italic text-white/65"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  Web
                </em>
              </>
            ) : (
              title
            )}
          </h2>
        </div>
        <p className="text-white/55 text-sm md:text-base max-w-md leading-relaxed">
          {subtitle}
        </p>
      </BlurReveal>

      {sources.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-10 text-center border border-white/10">
          <p className="text-white/80 text-base mb-1">
            No research platforms match the active filters.
          </p>
          <p className="text-white/45 text-sm">
            Try clearing one of the topic, source, or research type filters to
            view all 7 connected sources.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {sources.map((source, index) => (
            <BlurReveal key={source.id} delay={index * 0.06} y={28}>
              <TiltCard maxTilt={5} className="group">
                <div className="liquid-glass rounded-3xl p-6 md:p-7 h-full flex flex-col justify-between bg-white/[0.015] hover:bg-white/[0.035] transition-colors">
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-6">
                      <div className="liquid-glass rounded-2xl p-3 text-sky-300">
                        <ResearchSourceIcon
                          sourceId={source.id}
                          className="w-5 h-5"
                        />
                      </div>
                      <span className="text-[11px] uppercase tracking-widest text-white/45 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10">
                        {source.badge}
                      </span>
                    </div>

                    <h3 className="text-xl text-white font-medium tracking-tight mb-2">
                      {source.name}
                    </h3>
                    <p className="text-white/55 text-sm leading-relaxed mb-6">
                      {source.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleSelectSource(source)}
                      className="w-full liquid-glass rounded-full px-5 py-2.5 text-xs sm:text-sm text-white hover:bg-white hover:text-black transition-colors inline-flex items-center justify-center gap-2 font-medium"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>
                        {trimmed
                          ? `Search “${trimmed.slice(0, 18)}${trimmed.length > 18 ? '…' : ''}” Here`
                          : `Explore ${source.shortName} Inside AxiomMap`}
                      </span>
                    </button>
                  </div>
                </div>
              </TiltCard>
            </BlurReveal>
          ))}
        </div>
      )}
    </div>
  );
}
