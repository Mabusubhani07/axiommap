import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AboutNetworkVisual } from './visuals/AboutNetworkVisual';
import { BlurReveal } from './motion/BlurReveal';

export function AboutSection() {
  return (
    <section
      id="about"
      className="relative bg-black pt-28 md:pt-40 pb-12 md:pb-16 px-6 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.03)_0%,_transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <BlurReveal>
          <p className="text-white/40 text-sm tracking-widest uppercase mb-6">
            About AxiomMap
          </p>
        </BlurReveal>

        <BlurReveal delay={0.08} y={36}>
          <h2 className="text-4xl md:text-6xl lg:text-7xl text-white leading-[1.1] tracking-tight">
            Making{' '}
            <em
              className="italic text-white/60"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              complexity
            </em>{' '}
            simple,
            <br className="hidden md:block" /> and ideas{' '}
            <em
              className="italic text-white/60"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              more connected.
            </em>
          </h2>
        </BlurReveal>

        <div className="mt-12 md:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-center">
          <BlurReveal delay={0.16} className="lg:col-span-5 space-y-6">
            <p className="text-white/65 text-base md:text-lg leading-relaxed">
              AxiomMap is designed to bring information, ideas, and meaningful
              connections together, helping people explore complexity and
              discover a clearer perspective.
            </p>
            <Link
              to="/about"
              className="liquid-glass rounded-full px-6 py-2.5 text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-white/5 transition-colors"
            >
              <span>Read Our Story</span>
              <ArrowRight className="w-4 h-4 text-sky-300" />
            </Link>
          </BlurReveal>

          <BlurReveal delay={0.22} y={36} className="lg:col-span-7">
            <AboutNetworkVisual />
          </BlurReveal>
        </div>
      </div>
    </section>
  );
}
