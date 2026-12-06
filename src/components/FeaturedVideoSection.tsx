import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ProductShowcaseVisual } from './visuals/ProductShowcaseVisual';
import { BlurReveal } from './motion/BlurReveal';

export function FeaturedVideoSection() {
  return (
    <section
      id="product-showcase"
      className="relative bg-black pt-14 md:pt-20 pb-20 md:pb-32 px-6 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto">
        <BlurReveal className="mb-10 md:mb-12">
          <p className="text-white/40 text-sm tracking-widest uppercase mb-4">
            Product Showcase
          </p>
          <h2 className="text-4xl md:text-6xl text-white tracking-tight leading-[1.08] mb-4">
            See the{' '}
            <em
              className="italic text-white/60"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              bigger picture.
            </em>
          </h2>
          <p className="text-white/60 text-base md:text-lg leading-relaxed max-w-2xl">
            Explore a smarter, more connected way to organize information,
            visualize relationships, and understand the bigger picture. Click or
            hover any node below to inspect its connections.
          </p>
        </BlurReveal>

        <BlurReveal delay={0.1} y={44}>
          <div className="relative rounded-3xl overflow-hidden min-h-[460px] sm:min-h-0 sm:aspect-video border border-white/10">
            <ProductShowcaseVisual />

            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

            {/* Bottom overlay content */}
            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 md:p-10 pointer-events-none">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6">
                <div className="liquid-glass rounded-2xl p-5 md:p-8 max-w-md pointer-events-auto">
                  <p className="text-white/50 text-xs tracking-widest uppercase mb-3">
                    The Platform
                  </p>
                  <p className="text-white text-sm md:text-base leading-relaxed">
                    Explore a smarter, more connected way to organize
                    information, visualize relationships, and understand the
                    bigger picture.
                  </p>
                </div>

                <motion.div
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="self-start md:self-auto pointer-events-auto"
                >
                  <Link
                    to="/explore"
                    className="liquid-glass rounded-full px-8 py-3 text-white text-sm font-medium inline-flex items-center justify-center hover:bg-white/5 transition-colors"
                  >
                    Explore AxiomMap
                  </Link>
                </motion.div>
              </div>
            </div>
          </div>
        </BlurReveal>
      </div>
    </section>
  );
}
