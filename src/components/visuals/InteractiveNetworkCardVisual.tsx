import { useState } from 'react';
import { motion } from 'framer-motion';

const mapNodes = [
  { id: 'a', x: 85, y: 120, r: 6, label: 'Concept A' },
  { id: 'b', x: 185, y: 68, r: 7, label: 'Pattern' },
  { id: 'c', x: 250, y: 155, r: 9, label: 'Hub' },
  { id: 'd', x: 165, y: 215, r: 6.5, label: 'Evidence' },
  { id: 'e', x: 355, y: 92, r: 7.5, label: 'Synthesis' },
  { id: 'f', x: 385, y: 198, r: 6.5, label: 'Insight' },
  { id: 'g', x: 465, y: 138, r: 7, label: 'Clarity' },
];

const mapLinks: Array<[string, string]> = [
  ['a', 'b'],
  ['a', 'c'],
  ['a', 'd'],
  ['b', 'c'],
  ['b', 'e'],
  ['c', 'd'],
  ['c', 'e'],
  ['c', 'f'],
  ['d', 'f'],
  ['e', 'f'],
  ['e', 'g'],
  ['f', 'g'],
];

export function InteractiveNetworkCardVisual() {
  const [activeId, setActiveId] = useState<string>('c');

  const connected = new Set<string>([activeId]);
  mapLinks.forEach(([u, v]) => {
    if (u === activeId) connected.add(v);
    if (v === activeId) connected.add(u);
  });

  return (
    <div className="relative w-full h-full bg-[#050811] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(37,99,235,0.22)_0%,_rgba(14,165,233,0.06)_45%,_transparent_80%)]" />
      <svg
        viewBox="0 0 540 280"
        className="relative z-10 w-full h-full"
        fill="none"
        role="img"
        aria-label="Interactive network map with connected nodes"
      >
        <defs>
          <radialGradient id="cardNetGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.75)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
          </radialGradient>
        </defs>

        <circle
          cx="250"
          cy="155"
          r="95"
          stroke="rgba(148,163,184,0.1)"
          strokeDasharray="3 6"
        />

        {mapLinks.map(([uId, vId]) => {
          const u = mapNodes.find((n) => n.id === uId)!;
          const v = mapNodes.find((n) => n.id === vId)!;
          const hot = uId === activeId || vId === activeId;
          return (
            <line
              key={`${uId}-${vId}`}
              x1={u.x}
              y1={u.y}
              x2={v.x}
              y2={v.y}
              stroke={hot ? 'rgba(96, 165, 250, 0.8)' : 'rgba(148, 163, 184, 0.2)'}
              strokeWidth={hot ? 1.6 : 1}
              className="transition-all duration-300"
            />
          );
        })}

        <motion.circle
          r="2.8"
          fill="#e0f2fe"
          animate={{
            cx: [85, 250, 355, 465],
            cy: [120, 155, 92, 138],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        />

        {mapNodes.map((node) => {
          const isSelected = node.id === activeId;
          const isNeighbor = connected.has(node.id);
          return (
            <g
              key={node.id}
              onMouseEnter={() => setActiveId(node.id)}
              onClick={() => setActiveId(node.id)}
              className="cursor-pointer"
            >
              {isSelected && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r * 3.6}
                  fill="url(#cardNetGlow)"
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r + 4}
                fill="#050811"
                stroke={
                  isSelected
                    ? 'rgba(125, 211, 252, 0.9)'
                    : isNeighbor
                      ? 'rgba(96, 165, 250, 0.45)'
                      : 'rgba(255,255,255,0.14)'
                }
                strokeWidth={isSelected ? 1.5 : 1}
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r * 0.58}
                fill={isSelected ? '#ffffff' : isNeighbor ? '#7dd3fc' : '#64748b'}
              />
              <text
                x={node.x}
                y={node.y + node.r + 18}
                textAnchor="middle"
                fill={isSelected ? '#ffffff' : 'rgba(255,255,255,0.55)'}
                fontSize="10.5"
                style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
