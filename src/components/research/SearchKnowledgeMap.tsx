import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ResearchSourceId } from '../../data/researchSources';
import type { UnifiedResearchResult } from '../../services/researchSearchService';

interface SearchKnowledgeMapProps {
  query: string;
  results: UnifiedResearchResult[];
  onSelectResult: (result: UnifiedResearchResult) => void;
}

const SOURCE_COLORS: Record<ResearchSourceId, string> = {
  google: '#67e8f9',
  ieee: '#38bdf8',
  scholar: '#60a5fa',
  arxiv: '#a5b4fc',
  'semantic-scholar': '#7dd3fc',
  crossref: '#93c5fd',
  pubmed: '#5eead4',
};

function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 1).trimEnd() + '…';
}

export function SearchKnowledgeMap({
  query,
  results,
  onSelectResult,
}: SearchKnowledgeMapProps) {
  const mappedResults = results.slice(0, 12);
  const [hoveredId, setHoveredId] = useState<string | null>(
    mappedResults[0]?.id ?? null
  );

  if (mappedResults.length === 0) return null;

  const cx = 420;
  const cy = 200;

  const positioned = mappedResults.map((item, idx) => {
    const isInner = idx < 5;
    const ringCount = isInner
      ? Math.min(5, mappedResults.length)
      : Math.max(1, mappedResults.length - 5);
    const ringIndex = isInner ? idx : idx - 5;
    const angleOffset = isInner ? -Math.PI / 2 : -Math.PI / 2 + Math.PI / ringCount;
    const angle = angleOffset + (ringIndex / ringCount) * Math.PI * 2;
    const rx = isInner ? 165 : 315;
    const ry = isInner ? 105 : 158;

    return {
      item,
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
      color: SOURCE_COLORS[item.sourceId] ?? '#7dd3fc',
    };
  });

  const activeNode =
    positioned.find((p) => p.item.id === hoveredId) ?? positioned[0];

  return (
    <div className="relative rounded-3xl liquid-glass border border-white/10 bg-[#04070e] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(37,99,235,0.2)_0%,_rgba(14,165,233,0.06)_45%,_transparent_76%)] pointer-events-none" />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-white/10 bg-black/40">
        <div className="flex items-center gap-2 text-xs text-white/75">
          <span className="w-2 h-2 rounded-full bg-sky-400" />
          <span className="uppercase tracking-widest text-[11px] text-white/50">
            Live Research Topology
          </span>
          <span className="text-white/30">·</span>
          <span className="text-white font-medium">{mappedResults.length} mapped nodes</span>
        </div>
        <span className="text-[11px] text-white/45">
          Click any node to read inside AxiomMap
        </span>
      </div>

      <div className="relative aspect-[16/10] sm:aspect-[21/9] w-full">
        <svg
          viewBox="0 0 840 400"
          className="w-full h-full"
          fill="none"
          role="img"
          aria-label={`Interactive knowledge map for ${query}`}
        >
          <defs>
            <radialGradient id="searchCenterGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.7)" />
              <stop offset="100%" stopColor="rgba(37, 99, 235, 0)" />
            </radialGradient>
          </defs>

          {/* Concentric mapping orbits */}
          <ellipse
            cx={cx}
            cy={cy}
            rx={165}
            ry={105}
            stroke="rgba(148,163,184,0.12)"
            strokeDasharray="3 6"
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={315}
            ry={158}
            stroke="rgba(56,189,248,0.09)"
            strokeDasharray="2 8"
          />

          {/* Connecting edges from query core to each live result */}
          {positioned.map(({ item, x, y, color }) => {
            const isHovered = activeNode?.item.id === item.id;
            const mx = (cx + x) / 2;
            const my = (cy + y) / 2 - 14;
            return (
              <motion.path
                key={`edge-${item.id}`}
                d={`M ${cx} ${cy} Q ${mx} ${my} ${x} ${y}`}
                stroke={isHovered ? color : 'rgba(148,163,184,0.22)'}
                strokeOpacity={isHovered ? 0.85 : 0.65}
                strokeWidth={isHovered ? 1.8 : 1}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.6 }}
              />
            );
          })}

          {/* Central Query Core Node */}
          <g>
            <circle cx={cx} cy={cy} r={46} fill="url(#searchCenterGlow)" />
            <circle
              cx={cx}
              cy={cy}
              r={20}
              fill="#050811"
              stroke="rgba(125,211,252,0.85)"
              strokeWidth="1.6"
            />
            <circle cx={cx} cy={cy} r={7} fill="#ffffff" />
            <text
              x={cx}
              y={cy + 36}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="12"
              fontWeight="600"
              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
            >
              {truncate(query, 24)}
            </text>
          </g>

          {/* Live Result Nodes */}
          {positioned.map(({ item, x, y, color }) => {
            const isHovered = activeNode?.item.id === item.id;
            return (
              <g
                key={item.id}
                onMouseEnter={() => setHoveredId(item.id)}
                onClick={() => onSelectResult(item)}
                className="cursor-pointer"
              >
                {isHovered && (
                  <circle cx={x} cy={y} r={22} fill={color} fillOpacity={0.22} />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 11 : 8}
                  fill="#050811"
                  stroke={color}
                  strokeWidth={isHovered ? 1.8 : 1.1}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 5 : 3.6}
                  fill={isHovered ? '#ffffff' : color}
                />
                <text
                  x={x}
                  y={y + 22}
                  textAnchor="middle"
                  fill={isHovered ? '#ffffff' : 'rgba(255,255,255,0.68)'}
                  fontSize="10.5"
                  fontWeight={isHovered ? 600 : 400}
                  style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                >
                  {truncate(item.title, 22)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Active Node Summary Strip */}
        {activeNode && (
          <div className="px-5 py-3.5 border-t border-white/10 bg-black/65 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-sky-300/90 mb-0.5">
                <span className="uppercase tracking-widest">
                  {activeNode.item.sourceLabel}
                </span>
                {activeNode.item.year && (
                  <span className="text-white/45">· {activeNode.item.year}</span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-white truncate">
                {activeNode.item.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectResult(activeNode.item)}
              className="shrink-0 bg-white text-black rounded-full px-4 py-1.5 text-xs font-medium hover:bg-white/90 transition-colors self-start sm:self-auto"
            >
              Read Inside AxiomMap
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
