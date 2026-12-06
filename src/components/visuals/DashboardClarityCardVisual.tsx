export function DashboardClarityCardVisual() {
  const clusters = [
    { label: 'Core Themes', width: '84%', count: '18 nodes' },
    { label: 'Linked Insights', width: '68%', count: '14 nodes' },
    { label: 'Supporting Context', width: '54%', count: '11 nodes' },
  ];

  return (
    <div className="relative w-full h-full bg-[#050811] p-5 md:p-6 flex flex-col justify-between overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(56,189,248,0.18)_0%,_rgba(37,99,235,0.06)_42%,_transparent_75%)]" />

      {/* Top mini-bar */}
      <div className="relative z-10 flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-sky-400" />
          <span className="text-[11px] text-white/80 font-medium tracking-wide">
            Structured Overview
          </span>
        </div>
        <span className="text-[10px] uppercase tracking-widest text-white/40">
          3 Clusters
        </span>
      </div>

      {/* Main dashboard split */}
      <div className="relative z-10 grid grid-cols-12 gap-3.5 my-auto py-3">
        {/* Left structured bars */}
        <div className="col-span-7 rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-3">
          {clusters.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-white/80">{item.label}</span>
                <span className="text-white/40">{item.count}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-300"
                  style={{ width: item.width }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Right mini visual hierarchy */}
        <div className="col-span-5 rounded-2xl bg-white/[0.03] border border-white/10 p-3 flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-widest text-white/40">
            Map View
          </span>
          <svg viewBox="0 0 140 90" className="w-full h-20" fill="none">
            <line
              x1="70"
              y1="20"
              x2="30"
              y2="68"
              stroke="rgba(96,165,250,0.45)"
              strokeWidth="1.2"
            />
            <line
              x1="70"
              y1="20"
              x2="70"
              y2="68"
              stroke="rgba(125,211,252,0.65)"
              strokeWidth="1.2"
            />
            <line
              x1="70"
              y1="20"
              x2="110"
              y2="68"
              stroke="rgba(96,165,250,0.45)"
              strokeWidth="1.2"
            />
            <circle cx="70" cy="20" r="7" fill="#e0f2fe" />
            <circle cx="30" cy="68" r="5" fill="#60a5fa" />
            <circle cx="70" cy="68" r="5.5" fill="#38bdf8" />
            <circle cx="110" cy="68" r="5" fill="#60a5fa" />
          </svg>
          <div className="flex items-center justify-between text-[10px] text-white/50">
            <span>Clarity</span>
            <span className="text-sky-300">Organized</span>
          </div>
        </div>
      </div>

      {/* Bottom status pills */}
      <div className="relative z-10 flex items-center gap-2 text-[10px] text-white/50">
        <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10">
          Visual Hierarchy
        </span>
        <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10">
          Grouped Insights
        </span>
      </div>
    </div>
  );
}
