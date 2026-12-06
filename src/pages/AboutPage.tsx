import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Eye, Layers } from 'lucide-react';
import { BlurReveal } from '../components/motion/BlurReveal';
import { TiltCard } from '../components/motion/TiltCard';
import { AboutNetworkVisual } from '../components/visuals/AboutNetworkVisual';
import { InteractiveHotspotMap } from '../components/visuals/InteractiveHotspotMap';
import { PhilosophyMapVisual } from '../components/visuals/PhilosophyMapVisual';
import { FinalCtaSection } from '../components/FinalCtaSection';
import { usePageMeta } from '../hooks/usePageMeta';

const principles = [
  {
    icon: Compass,
    title: 'Visual Structure First',
    description:
      'Complex questions rarely fit into a single linear list. Representing concepts as connected nodes helps reveal how threads relate at a glance.',
  },
  {
    icon: Layers,
    title: 'Transparent Multi-Source Access',
    description:
      'Research spans disciplines and repositories. AxiomMap links directly to verified official scholarly portals so source attribution remains clear.',
  },
  {
    icon: Eye,
    title: 'Calm, Focused Craft',
    description:
      'A restrained obsidian interface and purposeful motion keep attention on ideas, patterns, and literature rather than interface noise.',
  },
];

export default function AboutPage() {
  usePageMeta(
    'About — AxiomMap',
    'Learn about the purpose, vision, and information architecture behind AxiomMap.'
  );

  return (
    <div className="bg-black text-white pt-28 sm:pt-32">
      {/* Hero */}
      <section className="relative px-6 pb-20 md:pb-28 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.16)_0%,_transparent_68%)] pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto">
          <BlurReveal>
            <p className="text-white/40 text-xs sm:text-sm tracking-widest uppercase mb-5">
              About AxiomMap
            </p>
            <h1
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white tracking-tight leading-[1.02] max-w-5xl mb-8"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Clarity for a{' '}
              <em className="italic text-white/60">connected</em> world of
              ideas.
            </h1>
            <p className="text-white/65 text-base sm:text-lg md:text-xl leading-relaxed max-w-3xl">
              AxiomMap was created around a straightforward conviction: people
              do not lack information — they lack clear ways to see how
              information connects.
            </p>
          </BlurReveal>

          <BlurReveal delay={0.14} className="mt-14">
            <AboutNetworkVisual />
          </BlurReveal>
        </div>
      </section>

      {/* The Problem & Vision */}
      <section className="px-6 py-20 md:py-28 border-t border-white/10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
          <BlurReveal>
            <div className="liquid-glass rounded-3xl p-8 md:p-10 h-full bg-white/[0.015]">
              <p className="text-white/40 text-xs tracking-widest uppercase mb-4">
                The Problem
              </p>
              <h2 className="text-2xl sm:text-3xl text-white tracking-tight mb-4">
                Fragmented knowledge slows genuine understanding.
              </h2>
              <p className="text-white/60 text-sm sm:text-base leading-relaxed">
                Important insights are scattered across engineering libraries,
                preprint archives, biomedical indexes, search engines, and
                personal notes. Switching between disconnected tools makes it
                easy to collect links yet hard to see the underlying structure
                of a topic.
              </p>
            </div>
          </BlurReveal>

          <BlurReveal delay={0.12}>
            <div className="liquid-glass rounded-3xl p-8 md:p-10 h-full bg-white/[0.02]">
              <p className="text-sky-300/80 text-xs tracking-widest uppercase mb-4">
                The Vision
              </p>
              <h2 className="text-2xl sm:text-3xl text-white tracking-tight mb-4">
                A unified canvas where discovery meets structure.
              </h2>
              <p className="text-white/65 text-sm sm:text-base leading-relaxed">
                AxiomMap pairs direct access to trusted global research sources
                with visual mapping concepts — helping readers explore
                relationships, compare perspectives across disciplines, and
                build a clearer mental model of complex subjects.
              </p>
            </div>
          </BlurReveal>
        </div>
      </section>

      {/* Interactive Approach Diagram */}
      <section className="px-6 py-20 md:py-28 border-t border-white/10">
        <div className="max-w-6xl mx-auto space-y-12">
          <BlurReveal className="max-w-3xl">
            <p className="text-white/40 text-xs sm:text-sm tracking-widest uppercase mb-4">
              Our Approach
            </p>
            <h2 className="text-3xl sm:text-5xl text-white tracking-tight leading-[1.1] mb-4">
              Organizing information by{' '}
              <em
                className="italic text-white/65"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                relationship,
              </em>{' '}
              not just sequence.
            </h2>
            <p className="text-white/60 text-base leading-relaxed">
              Explore the interactive hotspots below to see the core structural
              layers behind AxiomMap’s visual approach.
            </p>
          </BlurReveal>

          <BlurReveal delay={0.1}>
            <InteractiveHotspotMap />
          </BlurReveal>
        </div>
      </section>

      {/* Spatial Topology & Principles */}
      <section className="px-6 py-20 md:py-28 border-t border-white/10">
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <BlurReveal className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden aspect-[4/3] border border-white/10">
                <PhilosophyMapVisual />
              </div>
            </BlurReveal>

            <BlurReveal delay={0.1} className="lg:col-span-6 space-y-6">
              <p className="text-white/40 text-xs tracking-widest uppercase">
                Design Philosophy
              </p>
              <h2 className="text-3xl sm:text-5xl text-white tracking-tight leading-[1.1]">
                Think deeper.{' '}
                <em
                  className="italic text-white/60"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  See further.
                </em>
              </h2>
              <p className="text-white/65 text-base leading-relaxed">
                Every interface decision in AxiomMap is built to preserve focus:
                high-contrast typography, subtle spatial cues, and transparent
                links directly to original scholarly publications.
              </p>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 bg-white text-black rounded-full px-7 py-3 text-sm font-medium hover:bg-white/90 transition-colors"
              >
                <span>Explore Research Hub</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </BlurReveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {principles.map((item, idx) => {
              const Icon = item.icon;
              return (
                <BlurReveal key={item.title} delay={idx * 0.1}>
                  <TiltCard maxTilt={5} className="group">
                    <div className="liquid-glass rounded-3xl p-7 h-full flex flex-col justify-between bg-white/[0.015]">
                      <div className="liquid-glass rounded-2xl p-3 w-fit text-sky-300 mb-6">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xl text-white font-medium mb-2.5">
                          {item.title}
                        </h3>
                        <p className="text-white/55 text-sm leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </TiltCard>
                </BlurReveal>
              );
            })}
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </div>
  );
}
