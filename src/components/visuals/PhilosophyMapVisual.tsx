import { motion } from 'framer-motion';

const topologyNodes = [
  { id: 'n1', x: 115, y: 120, label: 'Ideas', r: 6 },
  { id: 'n2', x: 150, y: 245, label: 'Context', r: 5.5 },
  { id: 'n3', x: 265, y: 175, label: 'Connections', r: 9.5, primary: true },
  { id: 'n4', x: 255, y: 80, label: 'Signals', r: 5 },
  { id: 'n5', x: 385, y: 125, label: 'Patterns', r: 7 },
  { id: 'n6', x: 390, y: 250, label: 'Structure', r: 6.5 },
  { id: 'n7', x: 485, y: 185, label: 'Clarity', r: 8.5, primary: true },
];

const topologyLinks: Array<[number, number]> = [
  [0, 2],
  [0, 3],
  [1, 2],
  [3, 2],
  [3, 4],
  [2, 4],
  [2, 5],
  [1, 5],
  [4, 5],
  [4, 6],
  [5, 6],
];

export function PhilosophyMapVisual() {
  return (
    <div className="relative w-full h-full bg-[#04070e] overflow-hidden">
      {/* Subtle electric-blue radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_48%_50%,_rgba(37,99,235,0.22)_0%,_rgba(14,165,233,0.08)_38%,_rgba(0,0,0,0.92)_80%)]" />

      {/* Subtle architectural coordinate lines */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.2) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <svg
        viewBox="0 0 580 380"
        className="relative z-10 w-full h-full"
        fill="none"
        role="img"
        aria-label="AxiomMap visual topology diagram"
      >
        <defs>
          <radialGradient id="philGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.65)" />
            <stop offset="100%" stopColor="rgba(37, 99, 235, 0)" />
          </radialGradient>
          <linearGradient id="philEdge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(96, 165, 250, 0.28)" />
            <stop offset="50%" stopColor="rgba(125, 211, 252, 0.6)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.35)" />
          </linearGradient>
        </defs>

        {/* Concentric mapping rings */}
        <circle
          cx="265"
          cy="175"
          r="72"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeDasharray="3 6"
        />
        <circle
          cx="265"
          cy="175"
          r="138"
          stroke="rgba(96, 165, 250, 0.12)"
          strokeDasharray="2 7"
        />
        <circle
          cx="265"
          cy="175"
          r="204"
          stroke="rgba(255, 255, 255, 0.05)"
        />

        {/* Curved edges */}
        {topologyLinks.map(([aIdx, bIdx], idx) => {
          const a = topologyNodes[aIdx];
          const b = topologyNodes[bIdx];
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2 - (idx % 2 === 0 ? 12 : -12);
          return (
            <motion.path
              key={`${a.id}-${b.id}`}
              d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
              stroke="url(#philEdge)"
              strokeWidth={a.primary || b.primary ? 1.4 : 0.9}
              initial={{ pathLength: 0, opacity: 0 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.9, delay: 0.1 + idx * 0.05 }}
            />
          );
        })}

        {/* Animated pulses */}
        <motion.circle
          r="3.2"
          fill="#e0f2fe"
          animate={{
            cx: [115, 265, 385, 485],
            cy: [120, 175, 125, 185],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle
          r="2.6"
          fill="#7dd3fc"
          animate={{
            cx: [150, 265, 390, 485],
            cy: [245, 175, 250, 185],
            opacity: [0, 0.95, 0.95, 0],
          }}
          transition={{
            duration: 5.4,
            delay: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* Nodes */}
        {topologyNodes.map((node) => (
          <g key={node.id}>
            {node.primary && (
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r * 4}
                fill="url(#philGlow)"
              />
            )}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.r + 5}
              fill="rgba(4, 7, 14, 0.85)"
              stroke={
                node.primary
                  ? 'rgba(125, 211, 252, 0.65)'
                  : 'rgba(148, 163, 184, 0.28)'
              }
              strokeWidth="1.1"
            />
            <circle
              cx={node.x}
              cy={node.y}
              r={node.r * 0.6}
              fill={node.primary ? '#ffffff' : '#93c5fd'}
            />
            <text
              x={node.x}
              y={node.y + node.r + 22}
              textAnchor="middle"
              fill={node.primary ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.55)'}
              fontSize="11.5"
              letterSpacing="0.02em"
              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      {/* Subtle corner metadata tag */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] text-white/40 pointer-events-none">
        <span className="uppercase tracking-widest">Spatial Topology</span>
        <span className="text-sky-300/70">7 Core Nodes · 11 Pathways</span>
      </div>
    </div>
  );
}
