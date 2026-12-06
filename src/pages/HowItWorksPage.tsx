import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BrainCircuit,
  GitBranch,
  Network,
} from 'lucide-react';
import { BlurReveal } from '../components/motion/BlurReveal';
import { AboutNetworkVisual } from '../components/visuals/AboutNetworkVisual';
import { InteractiveHotspotMap } from '../components/visuals/InteractiveHotspotMap';
import { PhilosophyMapVisual } from '../components/visuals/PhilosophyMapVisual';
import { FinalCtaSection } from '../components/FinalCtaSection';
import { usePageMeta } from '../hooks/usePageMeta';

const workflowSteps = [
  {
    id: 'connect',
    number: '01',
    title: 'Connect',
    subtitle: 'Bring your topic, questions, and sources together.',
    description:
      'Start with a research question, domain, or keyword in AxiomMap. Instead of juggling scattered bookmarks, frame your inquiry inside a unified workspace connected to seven major scholarly and web discovery portals.',
    highlights: [
      'Unified search input with proper URL encoding',
      'Curated topic domains across STEM & interdisciplinary research',
      'Quick access from any page via Ctrl/Cmd + K',
    ],
    icon: Network,
  },
  {
    id: 'discover',
    number: '02',
    title: 'Discover',
    subtitle: 'Explore relationships, patterns, and verified literature.',
    description:
      'Launch targeted searches directly on IEEE Xplore, Google Scholar, arXiv, Semantic Scholar, PubMed, Crossref, and Google Search — or run a live Crossref Open API lookup to inspect DOI-backed publication records.',
    highlights: [
      'Filter platforms by discipline, source, and research type',
      'Direct official external links — zero scraped or fabricated data',
      'Live bibliographic metadata from Crossref’s open DOI registry',
    ],
    icon: GitBranch,
  },
  {
    id: 'understand',
    number: '03',
    title: 'Understand',
    subtitle: 'Turn complex information into clearer visual insights.',
    description:
      'Use AxiomMap’s visual network diagrams and structured overview layouts to see how concepts cluster, where ideas bridge across fields, and which pathways matter most to your next step.',
    highlights: [
      'Interactive node inspection & neighbor highlighting',
      'Spatial topology linking core concepts and supporting context',
      'Distraction-free obsidian interface built for sustained focus',
    ],
    icon: BrainCircuit,
  },
];

export default function HowItWorksPage() {
  usePageMeta(
    'How It Works — AxiomMap',
    'Step-by-step visual walkthrough of how AxiomMap transforms complex topics into connected clarity.'
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const currentStep = workflowSteps[activeIndex];

  return (
    <div className="bg-black text-white pt-28 sm:pt-32">
      {/* Page Hero */}
      <section className="relative px-6 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.16)_0%,_transparent_68%)] pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto">
          <BlurReveal>
            <p className="text-sky-300/80 text-xs sm:text-sm tracking-widest uppercase mb-5">
              How It Works
            </p>
            <h1
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white tracking-tight leading-[1.02] max-w-5xl mb-6"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              From Complexity to{' '}
              <em className="italic text-white/65">Clarity.</em>
            </h1>
            <p className="text-white/65 text-base sm:text-lg leading-relaxed max-w-2xl">
              Follow the three-stage visual workflow that connects research
              questions, verified global literature, and clear spatial
              understanding.
            </p>
          </BlurReveal>
        </div>
      </section>

      {/* Interactive Animated Step Diagram */}
      <section className="px-6 pb-24">
        <div className="max-w-6xl mx-auto">
          <div className="liquid-glass rounded-3xl p-6 sm:p-10 bg-[#050811]/90 border border-white/10">
            {/* Step Selector Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
              {workflowSteps.map((step, index) => {
                const Icon = step.icon;
                const isActive = index === activeIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    className={`rounded-2xl p-4 text-left transition-all flex items-center gap-4 ${
                      isActive
                        ? 'bg-sky-500/15 border border-sky-400/45 text-white'
                        : 'bg-white/[0.02] border border-white/10 text-white/65 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <div
                      className={`rounded-xl p-2.5 ${
                        isActive
                          ? 'bg-sky-400/20 text-sky-300'
                          : 'bg-white/5 text-white/55'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-widest text-white/45">
                        Step {step.number}
                      </p>
                      <p className="text-base font-medium">{step.title}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Animated Connected Node Progress Bar SVG */}
            <div className="mb-10 px-2">
              <svg
                viewBox="0 0 900 90"
                className="w-full h-16 sm:h-20"
                fill="none"
                role="img"
                aria-label="Connected three-step progression diagram"
              >
                {/* Base line */}
                <line
                  x1="120"
                  y1="45"
                  x2="780"
                  y2="45"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="2"
                />
                {/* Active animated pathway */}
                <motion.line
                  x1="120"
                  y1="45"
                  y2="45"
                  animate={{ x2: 120 + activeIndex * 330 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  stroke="rgba(56,189,248,0.85)"
                  strokeWidth="2.5"
                />

                {[0, 1, 2].map((idx) => {
                  const cx = 120 + idx * 330;
                  const reached = idx <= activeIndex;
                  const current = idx === activeIndex;
                  return (
                    <g
                      key={idx}
                      onClick={() => setActiveIndex(idx)}
                      className="cursor-pointer"
                    >
                      {current && (
                        <motion.circle
                          cx={cx}
                          cy={45}
                          r={26}
                          fill="rgba(56,189,248,0.18)"
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={45}
                        r={14}
                        fill={reached ? '#0c192c' : '#050811'}
                        stroke={
                          current
                            ? '#7dd3fc'
                            : reached
                              ? '#38bdf8'
                              : 'rgba(255,255,255,0.22)'
                        }
                        strokeWidth={current ? 2 : 1.4}
                      />
                      <text
                        x={cx}
                        y={49}
                        textAnchor="middle"
                        fill={reached ? '#ffffff' : 'rgba(255,255,255,0.45)'}
                        fontSize="11"
                        fontWeight="600"
                        style={{ fontFamily: 'system-ui, sans-serif' }}
                      >
                        0{idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Active Step Detail Panel */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-6 space-y-5">
                  <p className="text-xs uppercase tracking-widest text-sky-300/85">
                    {currentStep.number} — {currentStep.title}
                  </p>
                  <h2 className="text-3xl sm:text-4xl text-white tracking-tight">
                    {currentStep.subtitle}
                  </h2>
                  <p className="text-white/65 text-sm sm:text-base leading-relaxed">
                    {currentStep.description}
                  </p>
                  <ul className="space-y-2.5 pt-2">
                    {currentStep.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-white/75"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-3">
                    <Link
                      to="/explore"
                      className="inline-flex items-center gap-2 bg-white text-black rounded-full px-6 py-2.5 text-sm font-medium hover:bg-white/90 transition-colors"
                    >
                      <span>Try it in Explore Hub</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  {activeIndex === 0 && <AboutNetworkVisual />}
                  {activeIndex === 1 && <InteractiveHotspotMap />}
                  {activeIndex === 2 && (
                    <div className="rounded-3xl overflow-hidden aspect-[4/3] border border-white/10">
                      <PhilosophyMapVisual />
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Scroll-Triggered Visual Breakdown */}
      <section className="px-6 py-20 md:py-28 border-t border-white/10">
        <div className="max-w-6xl mx-auto space-y-20">
          {workflowSteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <BlurReveal key={step.id} delay={0.05}>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                  <div className="md:col-span-4 flex items-center gap-4">
                    <div className="liquid-glass rounded-2xl p-3.5 text-sky-300">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-widest text-white/40">
                        Stage {step.number}
                      </p>
                      <h3
                        className="text-3xl text-white"
                        style={{ fontFamily: "'Instrument Serif', serif" }}
                      >
                        {step.title}
                      </h3>
                    </div>
                  </div>
                  <div className="md:col-span-8 liquid-glass rounded-3xl p-7 sm:p-8 bg-white/[0.015]">
                    <p className="text-white text-lg font-medium mb-3">
                      {step.subtitle}
                    </p>
                    <p className="text-white/60 text-sm sm:text-base leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
                {idx < workflowSteps.length - 1 && (
                  <div className="w-full h-px bg-white/10 mt-16" />
                )}
              </BlurReveal>
            );
          })}
        </div>
      </section>

      <FinalCtaSection />
    </div>
  );
}
