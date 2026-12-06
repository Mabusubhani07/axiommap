import { useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, Network, Search, Sparkles } from 'lucide-react';

interface GraphNode {
  id: string;
  label: string;
  cluster: string;
  x: number;
  y: number;
  size: number;
  summary: string;
}

const graphNodes: GraphNode[] = [
  {
    id: 'core',
    label: 'Core Thesis',
    cluster: 'Central Synthesis',
    x: 430,
    y: 195,
    size: 11,
    summary: 'Central anchor connecting foundational research, patterns, and key insights.',
  },
  {
    id: 'signals',
    label: 'Key Signals',
    cluster: 'Research',
    x: 245,
    y: 135,
    size: 8,
    summary: 'Emerging themes surfaced across notes and reference material.',
  },
  {
    id: 'patterns',
    label: 'Hidden Patterns',
    cluster: 'Discovery',
    x: 615,
    y: 130,
    size: 8.5,
    summary: 'Cross-cutting relationships revealed when ideas are mapped spatially.',
  },
  {
    id: 'context',
    label: 'Shared Context',
    cluster: 'Structure',
    x: 285,
    y: 265,
    size: 7.5,
    summary: 'Supporting context grouped into clean, navigable visual branches.',
  },
  {
    id: 'insights',
    label: 'Clear Insights',
    cluster: 'Clarity',
    x: 590,
    y: 255,
    size: 9,
    summary: 'High-confidence takeaways distilled directly from connected nodes.',
  },
  {
    id: 'questions',
    label: 'Open Questions',
    cluster: 'Exploration',
    x: 420,
    y: 95,
    size: 7,
    summary: 'Unresolved threads linked to the exact evidence needed to explore them.',
  },
  {
    id: 'concepts',
    label: 'Related Ideas',
    cluster: 'Research',
    x: 175,
    y: 215,
    size: 6.5,
    summary: 'Adjacent concepts connected by semantic proximity and shared themes.',
  },
  {
    id: 'direction',
    label: 'Next Direction',
    cluster: 'Clarity',
    x: 715,
    y: 195,
    size: 7.5,
    summary: 'Actionable clarity built on a transparent map of reasoning.',
  },
];

const graphEdges: Array<[string, string]> = [
  ['core', 'signals'],
  ['core', 'patterns'],
  ['core', 'context'],
  ['core', 'insights'],
  ['core', 'questions'],
  ['signals', 'questions'],
  ['signals', 'concepts'],
  ['signals', 'context'],
  ['patterns', 'questions'],
  ['patterns', 'insights'],
  ['patterns', 'direction'],
  ['insights', 'direction'],
  ['context', 'insights'],
  ['concepts', 'context'],
];

const clusters = [
  { name: 'Central Synthesis', count: 12, active: true },
  { name: 'Research Threads', count: 24, active: false },
  { name: 'Visual Clusters', count: 9, active: false },
  { name: 'Open Questions', count: 7, active: false },
];

export function ProductShowcaseVisual() {
  const [selectedId, setSelectedId] = useState<string>('core');

  const selectedNode =
    graphNodes.find((n) => n.id === selectedId) ?? graphNodes[0];

  const connectedIds = new Set<string>([selectedId]);
  graphEdges.forEach(([a, b]) => {
    if (a === selectedId) connectedIds.add(b);
    if (b === selectedId) connectedIds.add(a);
  });

  const connectionCount = connectedIds.size - 1;

  return (
    <div className="relative w-full h-full bg-[#04070d] select-none overflow-hidden">
      {/* Subtle electric-blue ambient background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_40%,_rgba(37,99,235,0.22)_0%,_rgba(14,165,233,0.08)_40%,_rgba(0,0,0,0.9)_82%)]" />
      {/* Subtle coordinate dot grid */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top Application Chrome */}
      <div className="relative z-10 flex items-center justify-between px-4 md:px-6 py-3 border-b border-white/10 bg-black/50 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
          </div>
          <div className="h-3.5 w-px bg-white/15 hidden sm:block" />
          <div className="flex items-center gap-2 text-xs text-white/80 font-medium">
            <Network className="w-3.5 h-3.5 text-sky-400" />
            <span>AxiomMap</span>
            <span className="text-white/30 hidden sm:inline">/</span>
            <span className="text-white/50 hidden sm:inline">Knowledge Topology</span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] text-white/45">
          <Search className="w-3 h-3" />
          <span>Explore nodes, clusters & relationships...</span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px]">
          <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
            Map View
          </span>
          <span className="px-2.5 py-1 rounded-full text-white/45 hidden sm:inline">
            Clusters
          </span>
        </div>
      </div>

      {/* Main Workspace Area */}
      <div className="relative z-10 grid grid-cols-12 h-[calc(100%-46px)]">
        {/* Left Sidebar (Desktop) */}
        <div className="hidden lg:flex lg:col-span-3 flex-col p-4 border-r border-white/10 bg-black/35">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-white/40">
              <span>Clusters</span>
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div className="space-y-1.5">
              {clusters.map((cluster) => (
                <div
                  key={cluster.name}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                    cluster.active
                      ? 'bg-sky-500/15 text-white border border-sky-400/25'
                      : 'text-white/55 bg-white/[0.02] border border-white/[0.05]'
                  }`}
                >
                  <span className="truncate">{cluster.name}</span>
                  <span className="text-[10px] text-white/40">{cluster.count}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-white/10 text-[11px] text-white/35 space-y-1.5">
              <div className="flex items-center justify-between">
                <span>Mapped Nodes</span>
                <span className="text-white/70">52</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Active Links</span>
                <span className="text-sky-300">128</span>
              </div>
            </div>
          </div>
        </div>

        {/* Center Interactive Map */}
        <div className="col-span-12 lg:col-span-9 relative">
          <svg
            viewBox="110 42 675 395"
            className="w-full h-full"
            fill="none"
            role="img"
            aria-label="AxiomMap interactive workspace graph"
          >
            <defs>
              <radialGradient id="showcaseNodeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0.65)" />
                <stop offset="100%" stopColor="rgba(37, 99, 235, 0)" />
              </radialGradient>
            </defs>

            {/* Subtle spatial map rings */}
            <circle
              cx="430"
              cy="195"
              r="118"
              stroke="rgba(148, 163, 184, 0.12)"
              strokeDasharray="3 6"
            />
            <circle
              cx="430"
              cy="195"
              r="210"
              stroke="rgba(56, 189, 248, 0.08)"
              strokeDasharray="2 8"
            />

            {/* Edges */}
            {graphEdges.map(([fromId, toId]) => {
              const from = graphNodes.find((n) => n.id === fromId)!;
              const to = graphNodes.find((n) => n.id === toId)!;
              const isHighlighted = fromId === selectedId || toId === selectedId;
              const midX = (from.x + to.x) / 2;
              const midY = (from.y + to.y) / 2 - 14;

              return (
                <g key={`${fromId}-${toId}`}>
                  <path
                    d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
                    stroke={
                      isHighlighted
                        ? 'rgba(96, 165, 250, 0.72)'
                        : 'rgba(148, 163, 184, 0.18)'
                    }
                    strokeWidth={isHighlighted ? 1.6 : 1}
                    className="transition-all duration-300"
                  />
                </g>
              );
            })}

            {/* Animated traveling signal */}
            <motion.circle
              r="3"
              fill="#bae6fd"
              animate={{
                cx: [245, 430, 615, 590],
                cy: [135, 195, 130, 255],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Interactive Nodes */}
            {graphNodes.map((node) => {
              const isSelected = node.id === selectedId;
              const isNeighbor = connectedIds.has(node.id);

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  onMouseEnter={() => setSelectedId(node.id)}
                  className="cursor-pointer"
                >
                  {(isSelected || node.id === 'core') && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.size * 3.2}
                      fill="url(#showcaseNodeGlow)"
                      opacity={isSelected ? 0.95 : 0.45}
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.size + (isSelected ? 5 : 2)}
                    stroke={
                      isSelected
                        ? 'rgba(125, 211, 252, 0.85)'
                        : isNeighbor
                          ? 'rgba(96, 165, 250, 0.35)'
                          : 'rgba(255, 255, 255, 0.12)'
                    }
                    strokeWidth={isSelected ? 1.5 : 1}
                    fill="rgba(4, 7, 13, 0.85)"
                  />
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.size * 0.62}
                    fill={isSelected ? '#ffffff' : isNeighbor ? '#7dd3fc' : '#64748b'}
                  />
                  <text
                    x={node.x}
                    y={node.y + node.size + 18}
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : isNeighbor ? '#e2e8f0' : '#94a3b8'}
                    fontSize="11"
                    fontWeight={isSelected ? 600 : 400}
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Top-right live node inspector pill (kept clear of bottom overlay) */}
          <div className="hidden sm:block absolute top-4 right-4 w-60 rounded-2xl bg-black/70 backdrop-blur-md border border-white/10 p-3.5 text-left">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] uppercase tracking-widest text-sky-300/80">
                {selectedNode.cluster}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-white/50">
                <Sparkles className="w-2.5 h-2.5 text-sky-400" />
                {connectionCount} links
              </span>
            </div>
            <div className="text-xs font-medium text-white mb-1">
              {selectedNode.label}
            </div>
            <p className="text-[11px] leading-relaxed text-white/55">
              {selectedNode.summary}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
