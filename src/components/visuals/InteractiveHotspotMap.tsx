import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Hotspot {
  id: string;
  xPercent: number;
  yPercent: number;
  label: string;
  tag: string;
  description: string;
}

const hotspots: Hotspot[] = [
  {
    id: 'anchor',
    xPercent: 26,
    yPercent: 34,
    label: 'Research Anchor',
    tag: '01 · Topic Core',
    description:
      'Define a central research question or concept to anchor related themes, references, and open inquiries.',
  },
  {
    id: 'bridge',
    xPercent: 52,
    yPercent: 48,
    label: 'Cross-Source Bridge',
    tag: '02 · Relationship Link',
    description:
      'Connect ideas across IEEE Xplore, arXiv, Google Scholar, Crossref, and PubMed without losing context.',
  },
  {
    id: 'cluster',
    xPercent: 74,
    yPercent: 30,
    label: 'Visual Cluster',
    tag: '03 · Spatial Grouping',
    description:
      'Group converging findings and related literature into clean visual domains for rapid orientation.',
  },
  {
    id: 'synthesis',
    xPercent: 66,
    yPercent: 70,
    label: 'Clarity Synthesis',
    tag: '04 · Clear Perspective',
    description:
      'Surface patterns and distill dense information into transparent, navigable understanding.',
  },
];

export function InteractiveHotspotMap() {
  const [activeId, setActiveId] = useState<string>('bridge');
  const activeHotspot =
    hotspots.find((item) => item.id === activeId) ?? hotspots[0];

  return (
    <div className="relative rounded-3xl liquid-glass border border-white/10 bg-[#04070e] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,_rgba(37,99,235,0.22)_0%,_rgba(14,165,233,0.06)_45%,_transparent_75%)] pointer-events-none" />

      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full">
        {/* Underlying SVG topology */}
        <svg
          viewBox="0 0 800 450"
          className="absolute inset-0 w-full h-full"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="416"
            cy="216"
            r="128"
            stroke="rgba(148,163,184,0.12)"
            strokeDasharray="3 7"
          />
          <circle
            cx="416"
            cy="216"
            r="225"
            stroke="rgba(96,165,250,0.09)"
            strokeDasharray="2 8"
          />
          <path
            d="M 208 153 Q 312 165 416 216"
            stroke="rgba(96,165,250,0.55)"
            strokeWidth="1.5"
          />
          <path
            d="M 416 216 Q 504 148 592 135"
            stroke="rgba(125,211,252,0.55)"
            strokeWidth="1.5"
          />
          <path
            d="M 416 216 Q 486 286 528 315"
            stroke="rgba(96,165,250,0.45)"
            strokeWidth="1.5"
          />
          <path
            d="M 592 135 Q 585 235 528 315"
            stroke="rgba(148,163,184,0.25)"
            strokeWidth="1.1"
            strokeDasharray="4 4"
          />
          <path
            d="M 208 153 Q 345 315 528 315"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="1"
          />

          {/* Ambient satellite nodes */}
          {[
            [125, 255],
            [308, 92],
            [682, 240],
            [340, 358],
            [650, 92],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="3.2"
              fill="rgba(147,197,253,0.45)"
            />
          ))}
        </svg>

        {/* Interactive Hotspot Buttons */}
        {hotspots.map((spot) => {
          const isActive = spot.id === activeId;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => setActiveId(spot.id)}
              onMouseEnter={() => setActiveId(spot.id)}
              style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
              aria-label={`Inspect ${spot.label}`}
              aria-pressed={isActive}
              className="absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none z-20"
            >
              <span
                className={`block w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isActive
                    ? 'bg-sky-400/25 ring-2 ring-sky-300/70 scale-110'
                    : 'bg-white/5 ring-1 ring-white/25 hover:bg-sky-400/15 hover:ring-sky-300/50'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    isActive ? 'bg-white' : 'bg-sky-300'
                  }`}
                />
              </span>
              <span
                className={`hidden sm:block mt-2 whitespace-nowrap text-[11px] font-medium px-2.5 py-0.5 rounded-full border transition-all ${
                  isActive
                    ? 'bg-black/80 text-white border-sky-400/40'
                    : 'bg-black/55 text-white/60 border-white/10 group-hover:text-white'
                }`}
              >
                {spot.label}
              </span>
            </button>
          );
        })}

        {/* Bottom-left detail card */}
        <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-auto sm:max-w-md z-20">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeHotspot.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="liquid-glass rounded-2xl p-4 sm:p-5 bg-black/70"
            >
              <p className="text-[11px] uppercase tracking-widest text-sky-300/85 mb-1.5">
                {activeHotspot.tag}
              </p>
              <h4 className="text-white text-base sm:text-lg font-medium mb-1">
                {activeHotspot.label}
              </h4>
              <p className="text-white/65 text-xs sm:text-sm leading-relaxed">
                {activeHotspot.description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Top-left hint */}
        <div className="absolute top-4 left-4 text-[11px] uppercase tracking-widest text-white/40 pointer-events-none">
          Interactive Topology · Select a node
        </div>
      </div>
    </div>
  );
}
