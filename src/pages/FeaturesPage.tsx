import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Database,
  Filter,
  Globe,
  LayoutGrid,
  Network,
  Sparkles,
} from 'lucide-react';
import { BlurReveal } from '../components/motion/BlurReveal';
import { TiltCard } from '../components/motion/TiltCard';
import { ProductShowcaseVisual } from '../components/visuals/ProductShowcaseVisual';
import { InteractiveNetworkCardVisual } from '../components/visuals/InteractiveNetworkCardVisual';
import { DashboardClarityCardVisual } from '../components/visuals/DashboardClarityCardVisual';
import { FinalCtaSection } from '../components/FinalCtaSection';
import { usePageMeta } from '../hooks/usePageMeta';

const implementedFeatures = [
  {
    icon: Globe,
    tag: 'Search Routing',
    title: 'Unified Multi-Source Research Search',
    description:
      'Enter one research query and open properly encoded official search results across Google Search, IEEE Xplore, Google Scholar, arXiv, Semantic Scholar, Crossref, and PubMed.',
    to: '/explore',
    cta: 'Try Global Search',
  },
  {
    icon: Database,
    tag: 'Open Metadata',
    title: 'Live Crossref DOI Lookup',
    description:
      'Query Crossref’s open public REST API directly from the Explore page to view real titles, authors, venues, citation counts, and verified DOI links.',
    to: '/explore',
    cta: 'Inspect Live DOIs',
  },
  {
    icon: Network,
    tag: 'Visual Intelligence',
    title: 'Interactive Node-Link Exploration',
    description:
      'Hover or click nodes in AxiomMap’s visual graph previews to highlight direct pathways, adjacent concepts, and cluster context.',
    to: '/how-it-works',
    cta: 'See How It Works',
  },
  {
    icon: Filter,
    tag: 'Discovery Controls',
    title: 'Discipline, Source & Format Filtering',
    description:
      'Filter official research portals and curated research domains by discipline, publication source, and literature type.',
    to: '/explore',
    cta: 'Open Filters',
  },
  {
    icon: LayoutGrid,
    tag: 'Visual Organization',
    title: 'Structured Clarity Views',
    description:
      'Present dense themes inside a calm dark workspace with liquid-glass depth, clear typographic hierarchy, and clean groupings.',
    to: '/about',
    cta: 'Read Our Approach',
  },
  {
    icon: Sparkles,
    tag: 'Craft & Accessibility',
    title: 'Keyboard Search & Reduced-Motion Support',
    description:
      'Launch Global Research Search from any page with Ctrl/Cmd + K, navigate cleanly on mobile or desktop, and respect OS reduced-motion preferences.',
    to: '/explore',
    cta: 'Explore Platform',
  },
];

export default function FeaturesPage() {
  usePageMeta(
    'Features — AxiomMap',
    'Explore AxiomMap capabilities including unified multi-source research search, live Crossref DOI lookups, and interactive visual topology.'
  );

  return (
    <div className="bg-black text-white pt-28 sm:pt-32">
      {/* Hero */}
      <section className="relative px-6 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.16)_0%,_transparent_68%)] pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto">
          <BlurReveal>
            <p className="text-sky-300/80 text-xs sm:text-sm tracking-widest uppercase mb-5">
              Core Features
            </p>
            <h1
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white tracking-tight leading-[1.02] max-w-5xl mb-6"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Designed for{' '}
              <em className="italic text-white/65">clearer thinking</em> and
              faster discovery.
            </h1>
            <p className="text-white/65 text-base sm:text-lg leading-relaxed max-w-2xl">
              Every capability below is live in AxiomMap today — focused on
              visual orientation, direct access to official research portals,
              and uncluttered exploration.
            </p>
          </BlurReveal>
        </div>
      </section>

      {/* Feature Grid with 3D Tilt Cards */}
      <section className="px-6 pb-24">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {implementedFeatures.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <BlurReveal key={feature.title} delay={index * 0.06}>
                <TiltCard maxTilt={6} className="group">
                  <div className="liquid-glass rounded-3xl p-7 h-full flex flex-col justify-between bg-white/[0.015] hover:bg-white/[0.035] transition-colors">
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <div className="liquid-glass rounded-2xl p-3 text-sky-300">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] uppercase tracking-widest text-white/40">
                          {feature.tag}
                        </span>
                      </div>
                      <h2 className="text-xl text-white font-medium tracking-tight mb-3">
                        {feature.title}
                      </h2>
                      <p className="text-white/55 text-sm leading-relaxed mb-6">
                        {feature.description}
                      </p>
                    </div>

                    <Link
                      to={feature.to}
                      className="inline-flex items-center gap-2 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors pt-4 border-t border-white/10"
                    >
                      <span>{feature.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </TiltCard>
              </BlurReveal>
            );
          })}
        </div>
      </section>

      {/* Interactive Previews Section */}
      <section className="px-6 py-20 md:py-28 border-t border-white/10">
        <div className="max-w-6xl mx-auto space-y-12">
          <BlurReveal>
            <p className="text-white/40 text-xs sm:text-sm tracking-widest uppercase mb-3">
              Interactive Visual Interfaces
            </p>
            <h2 className="text-3xl sm:text-5xl text-white tracking-tight">
              Experience the visual{' '}
              <em
                className="italic text-white/65"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                workspace
              </em>
            </h2>
          </BlurReveal>

          <BlurReveal delay={0.08}>
            <div className="rounded-3xl overflow-hidden min-h-[420px] sm:min-h-0 sm:aspect-video border border-white/10">
              <ProductShowcaseVisual />
            </div>
          </BlurReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            <BlurReveal delay={0.1}>
              <div className="liquid-glass rounded-3xl overflow-hidden">
                <div className="aspect-video">
                  <InteractiveNetworkCardVisual />
                </div>
                <div className="p-6 md:p-7">
                  <p className="text-xs uppercase tracking-widest text-white/40 mb-2">
                    Visual Intelligence
                  </p>
                  <h3 className="text-xl text-white mb-2">
                    Connected Thinking
                  </h3>
                  <p className="text-sm text-white/55 leading-relaxed">
                    Hover or select nodes above to inspect direct connections
                    and adjacent concepts across the map.
                  </p>
                </div>
              </div>
            </BlurReveal>

            <BlurReveal delay={0.16}>
              <div className="liquid-glass rounded-3xl overflow-hidden">
                <div className="aspect-video">
                  <DashboardClarityCardVisual />
                </div>
                <div className="p-6 md:p-7">
                  <p className="text-xs uppercase tracking-widest text-white/40 mb-2">
                    Smart Organization
                  </p>
                  <h3 className="text-xl text-white mb-2">Visual Clarity</h3>
                  <p className="text-sm text-white/55 leading-relaxed">
                    Structured cluster summaries and hierarchy views make dense
                    information easier to scan and compare.
                  </p>
                </div>
              </div>
            </BlurReveal>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </div>
  );
}
