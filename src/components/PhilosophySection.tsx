import { useRef } from 'react';
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { PhilosophyMapVisual } from './visuals/PhilosophyMapVisual';
import { BlurReveal } from './motion/BlurReveal';

export function PhilosophySection() {
  const ref = useRef<HTMLElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const visualParallaxY = useTransform(scrollYProgress, [0, 1], [24, -24]);

  return (
    <section
      ref={ref}
      className="relative bg-black py-24 md:py-36 px-6 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto">
        <BlurReveal>
          <h2 className="text-5xl md:text-7xl lg:text-8xl text-white tracking-tight mb-16 md:mb-24">
            Think{' '}
            <em
              className="italic text-white/40"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Deeper.
            </em>{' '}
            See{' '}
            <em
              className="italic text-white/40"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Further.
            </em>
          </h2>
        </BlurReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          <motion.div
            style={shouldReduceMotion ? undefined : { y: visualParallaxY }}
            initial={{ opacity: 0, x: -36 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -36 }}
            transition={{ duration: 0.85, delay: 0.1 }}
            className="rounded-3xl overflow-hidden aspect-[4/3] border border-white/10 will-change-transform"
          >
            <PhilosophyMapVisual />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 36 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 36 }}
            transition={{ duration: 0.85, delay: 0.15 }}
            className="flex flex-col justify-center"
          >
            <div>
              <p className="text-white/40 text-xs tracking-widest uppercase mb-4">
                Connected Thinking
              </p>
              <p className="text-white/70 text-base md:text-lg leading-relaxed">
                Bring information and ideas together to discover relationships,
                patterns, and meaningful connections.
              </p>
            </div>

            <div className="w-full h-px bg-white/10 my-10" />

            <div>
              <p className="text-white/40 text-xs tracking-widest uppercase mb-4">
                Clarity Through Connection
              </p>
              <p className="text-white/70 text-base md:text-lg leading-relaxed">
                Transform complex information into clear visual structures that
                make understanding and exploration easier.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
