import { motion } from 'framer-motion';

const nodes = [
  { id: 'c1', x: 110, y: 80, r: 4.5, hub: false },
  { id: 'c2', x: 240, y: 50, r: 6.5, hub: true },
  { id: 'c3', x: 375, y: 95, r: 4.5, hub: false },
  { id: 'c4', x: 165, y: 175, r: 5.5, hub: true },
  { id: 'c5', x: 300, y: 155, r: 7.5, hub: true },
  { id: 'c6', x: 430, y: 185, r: 5, hub: false },
  { id: 'c7', x: 95, y: 255, r: 4, hub: false },
  { id: 'c8', x: 235, y: 250, r: 5, hub: false },
  { id: 'c9', x: 365, y: 245, r: 6, hub: true },
];

const edges: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [0, 3],
  [1, 3],
  [1, 4],
  [2, 4],
  [2, 5],
  [3, 4],
  [4, 5],
  [3, 6],
  [3, 7],
  [4, 7],
  [4, 8],
  [5, 8],
  [6, 7],
  [7, 8],
];

export function AboutNetworkVisual() {
  return (
    <div className="relative w-full h-full min-h-[240px] md:min-h-[280px] rounded-3xl liquid-glass overflow-hidden bg-black/80">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(37,99,235,0.16)_0%,_rgba(14,165,233,0.05)_45%,_transparent_75%)]" />
      <svg
        viewBox="0 0 520 310"
        className="relative z-10 w-full h-full"
        fill="none"
        role="img"
        aria-label="Abstract network visualization of connected ideas"
      >
        <defs>
          <radialGradient id="aboutHubGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.55)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
          </radialGradient>
          <linearGradient id="aboutEdgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(96, 165, 250, 0.35)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.14)" />
          </linearGradient>
        </defs>

        {/* Subtle mapping coordinate arcs */}
        <circle
          cx="300"
          cy="155"
          r="92"
          stroke="rgba(255,255,255,0.06)"
          strokeDasharray="3 6"
        />
        <circle
          cx="300"
          cy="155"
          r="148"
          stroke="rgba(96,165,250,0.07)"
          strokeDasharray="2 8"
        />

        {/* Edges */}
        {edges.map(([aIdx, bIdx], idx) => {
          const a = nodes[aIdx];
          const b = nodes[bIdx];
          return (
            <motion.line
              key={`${a.id}-${b.id}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="url(#aboutEdgeGrad)"
              strokeWidth={a.hub && b.hub ? 1.3 : 0.85}
              initial={{ pathLength: 0, opacity: 0 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.9, delay: 0.08 + idx * 0.03 }}
            />
          );
        })}

        {/* Animated traveling pulse */}
        <motion.circle
          r="3"
          fill="#7dd3fc"
          initial={{ cx: nodes[1].x, cy: nodes[1].y, opacity: 0 }}
          animate={{
            cx: [nodes[1].x, nodes[4].x, nodes[8].x, nodes[5].x],
            cy: [nodes[1].y, nodes[4].y, nodes[8].y, nodes[5].y],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Nodes */}
        {nodes.map((node, idx) => (
          <g key={node.id}>
            {node.hub && (
              <motion.circle
                cx={node.x}
                cy={node.y}
                r={node.r * 3.8}
                fill="url(#aboutHubGlow)"
                animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.65, 1, 0.65] }}
                transition={{
                  duration: 4 + idx * 0.35,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            )}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.r}
              fill={node.hub ? '#e0f2fe' : '#93c5fd'}
              fillOpacity={node.hub ? 0.95 : 0.65}
            />
            {node.hub && (
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r + 5}
                stroke="rgba(147, 197, 253, 0.3)"
                strokeWidth="1"
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
