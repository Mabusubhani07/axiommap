import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PinnedHero } from '../components/PinnedHero';
import { AboutSection } from '../components/AboutSection';
import { FeaturedVideoSection } from '../components/FeaturedVideoSection';
import { PhilosophySection } from '../components/PhilosophySection';
import { HowItWorksSection } from '../components/HowItWorksSection';
import { ServicesSection } from '../components/ServicesSection';
import { FinalCtaSection } from '../components/FinalCtaSection';
import { GlobalResearchSearch } from '../components/research/GlobalResearchSearch';
import { InAppSearchResults } from '../components/research/InAppSearchResults';
import { ResearchResourceDirectory } from '../components/research/ResearchResourceDirectory';
import {
  searchAxiomMapInApp,
  type SearchScope,
  type UnifiedSearchResponse,
} from '../services/researchSearchService';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

export default function HomePage() {
  usePageMeta(
    'AxiomMap — Turn complexity into clarity',
    'A visual technology and research discovery platform to connect ideas, search across scholarly sources inside AxiomMap, and bring clarity to complex information.'
  );

  const [homeQuery, setHomeQuery] = useState('');
  const [homeScope, setHomeScope] = useState<SearchScope>('all');
  const [homeResponse, setHomeResponse] =
    useState<UnifiedSearchResponse | null>(null);
  const [homeLoading, setHomeLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const runHomeSearch = useCallback(async (q: string, scope: SearchScope) => {
    const clean = q.trim();
    if (!clean) return;

    setHomeQuery(clean);
    setHomeScope(scope);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setHomeLoading(true);
    try {
      const data = await searchAxiomMapInApp(clean, scope, controller.signal);
      if (!controller.signal.aborted) {
        setHomeResponse(data);
      }
    } finally {
      if (!controller.signal.aborted) {
        setHomeLoading(false);
      }
    }
  }, []);

  return (
    <div className="bg-black text-white">
      {/* Pinned Cinematic Hero with Scroll-Controlled Transformations */}
      <PinnedHero />

      {/* About AxiomMap */}
      <AboutSection />

      {/* Product Showcase with Interactive Dashboard Preview */}
      <FeaturedVideoSection />

      {/* Philosophy */}
      <PhilosophySection />

      {/* How It Works */}
      <HowItWorksSection />

      {/* Core Features */}
      <ServicesSection />

      {/* Research & Discovery Section (100% In-App Live Search) */}
      <section
        id="research-discovery"
        className="relative bg-black py-24 md:py-36 px-6 overflow-hidden border-t border-white/10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.12)_0%,_transparent_62%)] pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto space-y-16">
          {/* Global Research Search Block */}
          <div className="space-y-8">
            <BlurReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <p className="text-white/40 text-xs sm:text-sm tracking-widest uppercase mb-4">
                  Research &amp; Discovery
                </p>
                <h2 className="text-4xl md:text-6xl text-white tracking-tight leading-[1.08]">
                  Global Research{' '}
                  <em
                    className="italic text-white/65"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    Search
                  </em>
                </h2>
              </div>

              <Link
                to={
                  homeQuery.trim()
                    ? `/explore?q=${encodeURIComponent(homeQuery.trim())}&source=${homeScope}`
                    : '/explore'
                }
                className="liquid-glass rounded-full px-6 py-2.5 text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-white/5 transition-colors w-fit"
              >
                <span>Open Full Research Hub</span>
                <ArrowRight className="w-4 h-4 text-sky-300" />
              </Link>
            </BlurReveal>

            <BlurReveal delay={0.1}>
              <div className="liquid-glass rounded-3xl p-5 sm:p-8 bg-white/[0.015]">
                <GlobalResearchSearch
                  query={homeQuery}
                  onQueryChange={setHomeQuery}
                  selectedScope={homeScope}
                  onScopeChange={setHomeScope}
                  onSearchSubmit={(q, scope) => void runHomeSearch(q, scope)}
                  compact
                />
              </div>
            </BlurReveal>

            {(homeLoading || homeResponse) && (
              <div className="space-y-4">
                <InAppSearchResults
                  query={homeQuery}
                  scope={homeScope}
                  response={homeResponse}
                  loading={homeLoading}
                  onSelectTopic={(topic) => void runHomeSearch(topic, 'all')}
                />
              </div>
            )}
          </div>

          {/* Research Across the Web Directory (Routes into AxiomMap Explore) */}
          <ResearchResourceDirectory
            activeQuery={homeQuery}
            onSearchSourceInApp={(sourceId) => {
              const q = homeQuery.trim() || 'knowledge graphs';
              void runHomeSearch(q, sourceId);
            }}
          />
        </div>
      </section>

      {/* Cinematic Final CTA */}
      <FinalCtaSection />
    </div>
  );
}
