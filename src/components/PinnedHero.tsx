import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  FileText,
  FolderKanban,
  Network,
  Sparkles,
} from 'lucide-react';
import { HeroNetworkCanvas } from './visuals/HeroNetworkCanvas';

export function PinnedHero() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.14]);
  const bgOpacity = useTransform(scrollYProgress, [0, 0.85, 1], [1, 0.72, 0.35]);

  const contentY = useTransform(scrollYProgress, [0, 1], [0, -85]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.65, 1], [1, 0.9, 0.12]);
  const contentScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);

  const nodeTopLeftY = useTransform(scrollYProgress, [0, 1], [0, -95]);
  const nodeTopLeftX = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const nodeTopRightY = useTransform(scrollYProgress, [0, 1], [0, -75]);
  const nodeTopRightX = useTransform(scrollYProgress, [0, 1], [0, 40]);
  const nodeBottomLeftY = useTransform(scrollYProgress, [0, 1], [0, 65]);
  const nodeBottomRightY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.28], [1, 0]);

  return (
    <section
      ref={containerRef}
      id="home"
      className={`relative bg-black ${shouldReduceMotion ? 'min-h-screen' : 'min-h-screen lg:h-[155vh]'}`}
    >
      <div className="sticky top-0 min-h-screen overflow-hidden flex flex-col justify-between">
        {/* Scroll-Scaled Futuristic Network Background */}
        <motion.div
          style={
            shouldReduceMotion
              ? undefined
              : { scale: bgScale, opacity: bgOpacity }
          }
          className="absolute inset-0 will-change-transform"
        >
          <HeroNetworkCanvas />
        </motion.div>

        {/* Floating Document Previews & Connected Knowledge Nodes (Zero Overlap Corners) */}
        <div
          aria-hidden="true"
          className="hidden xl:block pointer-events-none absolute inset-0 z-10 max-w-[1440px] mx-auto"
        >
          {/* Top-Left: Floating Research Paper Preview */}
          <motion.div
            style={
              shouldReduceMotion
                ? undefined
                : { y: nodeTopLeftY, x: nodeTopLeftX }
            }
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.35 }}
            className="absolute top-[13%] left-6 2xl:left-10 liquid-glass rounded-2xl px-4 py-3 bg-black/50 w-56"
          >
            <div className="flex items-center gap-2 text-sky-300 text-[10px] uppercase tracking-widest">
              <FileText className="w-3.5 h-3.5" />
              <span>Document Preview · PDF</span>
            </div>
            <p className="text-xs text-white/90 font-medium mt-1.5 truncate">
              Graph_Reasoning_Survey.pdf
            </p>
            <div className="mt-2 space-y-1">
              <div className="h-1 w-full rounded-full bg-white/15" />
              <div className="h-1 w-3/4 rounded-full bg-sky-400/35" />
            </div>
          </motion.div>

          {/* Top-Right: Multi-Source Research Node */}
          <motion.div
            style={
              shouldReduceMotion
                ? undefined
                : { y: nodeTopRightY, x: nodeTopRightX }
            }
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.45 }}
            className="absolute top-[13%] right-6 2xl:right-10 liquid-glass rounded-2xl px-4 py-3 bg-black/50 w-60"
          >
            <div className="flex items-center gap-2 text-sky-300 text-[10px] uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Connected Literature</span>
            </div>
            <p className="text-xs text-white/90 mt-1.5">
              IEEE · Scholar · arXiv · PubMed
            </p>
            <p className="text-[11px] text-white/45 mt-0.5">
              Live in-app discovery &amp; DOI mapping
            </p>
          </motion.div>

          {/* Bottom-Left: Research Workspace Preview */}
          <motion.div
            style={shouldReduceMotion ? undefined : { y: nodeBottomLeftY }}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.55 }}
            className="absolute bottom-[12%] left-6 2xl:left-10 liquid-glass rounded-2xl px-4 py-3 bg-black/50 w-56"
          >
            <div className="flex items-center gap-2 text-blue-300 text-[10px] uppercase tracking-widest">
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Research Projects</span>
            </div>
            <p className="text-xs text-white/85 mt-1">
              Files, rich notes &amp; saved links
            </p>
          </motion.div>

          {/* Bottom-Right: Connected Data Nodes */}
          <motion.div
            style={shouldReduceMotion ? undefined : { y: nodeBottomRightY }}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.65 }}
            className="absolute bottom-[12%] right-6 2xl:right-10 liquid-glass rounded-2xl px-4 py-3 bg-black/50 w-56"
          >
            <div className="flex items-center gap-2 text-cyan-300 text-[10px] uppercase tracking-widest">
              <Network className="w-3.5 h-3.5" />
              <span>Knowledge Network</span>
            </div>
            <p className="text-xs text-white/85 mt-1">
              Turn scattered research into clarity
            </p>
          </motion.div>
        </div>

        {/* Spacer for Fixed Navbar */}
        <div className="h-24 shrink-0" />

        {/* Central Hero Stage */}
        <motion.div
          style={
            shouldReduceMotion
              ? undefined
              : {
                  y: contentY,
                  opacity: contentOpacity,
                  scale: contentScale,
                }
          }
          className="relative z-20 flex-1 flex flex-col items-center justify-center px-6 py-8 text-center will-change-transform"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.7 }}
            className="liquid-glass rounded-full px-4 py-1.5 mb-6 inline-flex items-center gap-2 text-xs text-white/80"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            <span>AI-Powered Research &amp; Knowledge Management Platform</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl sm:text-6xl md:text-7xl xl:text-[5.25rem] 2xl:text-[6rem] text-white tracking-tight leading-[1.03] max-w-4xl"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            The universe is full of answers. We are here to discover the{' '}
            <em className="italic text-white/85">connections</em>.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.85, delay: 0.14 }}
            className="text-white/80 text-sm sm:text-base md:text-lg leading-relaxed px-4 max-w-2xl mt-6"
          >
            One intelligent workspace to discover research, organize knowledge,
            connect ideas, and transform information into meaningful insights.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/dashboard"
                className="bg-white text-black rounded-full px-8 py-3.5 text-sm font-medium hover:bg-white/90 transition-colors inline-flex items-center gap-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/explore"
                className="liquid-glass rounded-full px-8 py-3.5 text-white text-sm font-medium hover:bg-white/5 transition-colors inline-flex items-center gap-2"
              >
                <span>Explore Research</span>
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Bottom Scroll Cue */}
        <div className="relative z-20 flex flex-col items-center pb-9">
          <motion.div
            style={shouldReduceMotion ? undefined : { opacity: cueOpacity }}
            className="hidden sm:flex items-center gap-2 text-[11px] uppercase tracking-widest text-white/40"
          >
            <span>Scroll to explore</span>
            <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
