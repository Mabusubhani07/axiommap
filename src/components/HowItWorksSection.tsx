import { Link } from 'react-router-dom';
import { ArrowRight, BrainCircuit, GitBranch, Network } from 'lucide-react';
import { BlurReveal } from './motion/BlurReveal';
import { TiltCard } from './motion/TiltCard';

const steps = [
  {
    number: '01',
    title: 'Connect',
    description: 'Bring your information and ideas together.',
    icon: Network,
  },
  {
    number: '02',
    title: 'Discover',
    description: 'Explore relationships, patterns, and hidden connections.',
    icon: GitBranch,
  },
  {
    number: '03',
    title: 'Understand',
    description: 'Turn complex information into clearer insights.',
    icon: BrainCircuit,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative bg-black py-24 md:py-36 px-6 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.08)_0%,_transparent_65%)] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <BlurReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16 md:mb-20">
          <div>
            <p className="text-white/40 text-sm tracking-widest uppercase mb-5">
              How It Works
            </p>
            <h2 className="text-4xl md:text-6xl lg:text-7xl text-white tracking-tight">
              From Complexity to{' '}
              <em
                className="italic text-white/60"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Clarity
              </em>
            </h2>
          </div>

          <Link
            to="/how-it-works"
            className="liquid-glass rounded-full px-6 py-2.5 text-white/85 hover:text-white hover:bg-white/5 text-sm font-medium inline-flex items-center gap-2 transition-colors w-fit"
          >
            <span>See Full Walkthrough</span>
            <ArrowRight className="w-4 h-4 text-sky-300" />
          </Link>
        </BlurReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <BlurReveal key={step.number} delay={0.08 + index * 0.12} y={36}>
                <TiltCard maxTilt={6} className="group">
                  <div className="liquid-glass rounded-3xl p-8 md:p-9 flex flex-col justify-between min-h-[260px] h-full hover:bg-white/[0.03] transition-colors">
                    <div className="flex items-center justify-between mb-10">
                      <span className="text-xs tracking-widest uppercase text-white/45 font-medium">
                        {step.number} — {step.title}
                      </span>
                      <div className="liquid-glass rounded-full p-3 text-sky-300/90 group-hover:text-white transition-colors">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-2xl md:text-3xl text-white tracking-tight mb-3">
                        {step.number}{' '}
                        <span className="text-white/30 font-light">—</span>{' '}
                        <span
                          className="italic"
                          style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                          {step.title}
                        </span>
                      </h3>
                      <p className="text-white/60 text-sm md:text-base leading-relaxed">
                        {step.description}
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
  );
}
