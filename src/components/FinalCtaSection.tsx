import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { BlurReveal } from './motion/BlurReveal';

export function FinalCtaSection() {
  const ref = useRef<HTMLElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  });

  const cardScale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
  const glowOpacity = useTransform(scrollYProgress, [0, 1], [0.35, 1]);

  return (
    <section
      id="get-started"
      ref={ref}
      className="relative bg-black py-24 md:py-36 px-6 overflow-hidden"
    >
      <motion.div
        style={shouldReduceMotion ? undefined : { opacity: glowOpacity }}
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(37,99,235,0.18)_0%,_transparent_62%)] pointer-events-none"
      />

      <motion.div
        style={shouldReduceMotion ? undefined : { scale: cardScale }}
        className="relative z-10 max-w-5xl mx-auto liquid-glass rounded-3xl px-6 py-16 sm:px-12 md:py-24 text-center will-change-transform"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.14)_0%,_transparent_65%)] pointer-events-none" />

        <BlurReveal className="relative z-10 max-w-2xl mx-auto">
          <h2 className="text-4xl sm:text-5xl md:text-7xl text-white tracking-tight leading-[1.08] mb-6">
            Ready to see things{' '}
            <em
              className="italic text-white/75"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              differently?
            </em>
          </h2>
          <p className="text-white/65 text-base md:text-lg leading-relaxed mb-10">
            Discover a clearer, more connected way of thinking and researching
            with AxiomMap.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2.5 bg-white text-black rounded-full px-8 py-3.5 text-sm font-medium hover:bg-white/90 transition-colors"
              >
                <span>Explore Research</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 liquid-glass rounded-full px-8 py-3.5 text-sm font-medium text-white hover:bg-white/5 transition-colors"
              >
                <span>Contact AxiomMap</span>
              </Link>
            </motion.div>
          </div>
        </BlurReveal>
      </motion.div>
    </section>
  );
}
