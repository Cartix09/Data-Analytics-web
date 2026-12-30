import type { ProjectVisual } from "@/content/bootcamp/types";

/**
 * Small, decorative dashboard sketches for the six portfolio projects. They
 * are illustrations (no real data), hidden from screen readers, and the
 * card's text names the project. Lines draw in and bars grow when the card
 * scrolls into view (data-reveal, see RevealObserver).
 */

const S = "#8f9bbd";
const G = "#f5a623";
const L = "rgba(255,255,255,0.10)";

function Excel() {
  const rev = "M16 140 L56 128 L96 120 L136 104 L176 96 L216 80 L256 66 L300 50";
  const profit = "M16 70 L56 74 L96 72 L136 86 L176 94 L216 110 L256 118 L300 134";
  return (
    <>
      {[50, 90, 130].map((y) => (
        <line key={y} x1="16" x2="304" y1={y} y2={y} stroke={L} />
      ))}
      <path className="draw" pathLength={1} d={rev} fill="none" stroke={S} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path className="draw" pathLength={1} d={profit} fill="none" stroke={G} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="300" cy="50" r="4.5" fill={S} />
      <circle cx="300" cy="134" r="4.5" fill={G} />
    </>
  );
}

function Stats() {
  return (
    <>
      <line x1="40" x2="280" y1="150" y2="150" stroke={L} />
      <rect className="grow" x="80" y="70" width="64" height="80" rx="4" fill={S} />
      <rect className="grow" x="176" y="46" width="64" height="104" rx="4" fill={G} />
      <path d="M112 54v32M104 54h16M104 86h16" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" />
      <path d="M208 30v32M200 30h16M200 62h16" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" />
    </>
  );
}

function Sql() {
  const code = [120, 180, 96, 150, 70];
  return (
    <>
      {code.map((w, i) => (
        <rect key={i} x={i === 2 ? 36 : 20} y={24 + i * 16} width={w} height="7" rx="3.5" fill={i === 0 ? G : S} fillOpacity={i === 0 ? 1 : 0.55} />
      ))}
      <rect x="20" y="112" width="284" height="52" rx="8" fill="rgba(255,255,255,0.05)" />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x="30" y={120 + r * 14} width="70" height="6" rx="3" fill={r === 0 ? G : S} fillOpacity={r === 0 ? 1 : 0.5} />
          <rect x="120" y={120 + r * 14} width="50" height="6" rx="3" fill={S} fillOpacity=".5" />
          <rect x="190" y={120 + r * 14} width={90 - r * 22} height="6" rx="3" fill={S} fillOpacity=".5" />
        </g>
      ))}
    </>
  );
}

function Sales() {
  const bars = [54, 78, 40, 92, 66];
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={16 + i * 98} y="16" width="90" height="40" rx="8" fill="rgba(255,255,255,0.05)" />
          <rect x={26 + i * 98} y="26" width="34" height="6" rx="3" fill={S} fillOpacity=".55" />
          <rect x={26 + i * 98} y="38" width={i === 1 ? 52 : 44} height="9" rx="4.5" fill={i === 1 ? G : "#fff"} fillOpacity={i === 1 ? 1 : 0.8} />
        </g>
      ))}
      {bars.map((h, i) => (
        <rect key={i} className="grow" x={22 + i * 28} y={164 - h} width="18" height={h} rx="3" fill={i === 3 ? G : S} />
      ))}
      <path className="draw" pathLength={1} d="M176 150 L206 132 L236 140 L266 104 L300 92" fill="none" stroke={S} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="16" x2="304" y1="164" y2="164" stroke={L} />
    </>
  );
}

function Hr() {
  const c = 2 * Math.PI * 42;
  return (
    <>
      <circle cx="78" cy="92" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="16" />
      <circle cx="78" cy="92" r="42" fill="none" stroke={S} strokeWidth="16" strokeDasharray={`${c * 0.72} ${c}`} transform="rotate(-90 78 92)" />
      <circle cx="78" cy="92" r="42" fill="none" stroke={G} strokeWidth="16" strokeDasharray={`${c * 0.14} ${c}`} strokeDashoffset={-c * 0.72} transform="rotate(-90 78 92)" />
      {[70, 84, 62, 96, 88, 76].map((h, i) => (
        <rect key={i} className="grow" x={160 + i * 24} y={150 - h} width="14" height={h} rx="3" fill={i === 3 ? G : S} />
      ))}
      <line x1="150" x2="304" y1="150" y2="150" stroke={L} />
    </>
  );
}

function Python() {
  return (
    <>
      {[0, 1, 2, 3, 4].map((r) => (
        <g key={r}>
          <rect x={18 + (r % 2) * 6} y={30 + r * 24} width={r === 2 ? 40 : 72} height="8" rx="4" fill={S} fillOpacity=".45" />
          {r === 1 || r === 3 ? <rect x="98" y={30 + r * 24} width="24" height="8" rx="4" fill="#e06a5f" fillOpacity=".8" /> : null}
        </g>
      ))}
      <path d="M140 92h26m-8-8 8 8-8 8" stroke="#fff" strokeOpacity=".6" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="182" y="28" width="122" height="128" rx="10" fill="rgba(255,255,255,0.06)" />
      <rect x="196" y="44" width="70" height="8" rx="4" fill="#fff" fillOpacity=".8" />
      <rect className="grow" x="196" y="100" width="22" height="40" rx="3" fill={S} />
      <rect className="grow" x="226" y="84" width="22" height="56" rx="3" fill={S} />
      <rect className="grow" x="256" y="66" width="22" height="74" rx="3" fill={G} />
    </>
  );
}

const MAP: Record<ProjectVisual, () => React.ReactElement> = { excel: Excel, stats: Stats, sql: Sql, sales: Sales, hr: Hr, python: Python };

export function ProjectViz({ kind }: { kind: ProjectVisual }) {
  const Viz = MAP[kind];
  return (
    <div className="bc-viz" data-reveal aria-hidden>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet">
        <Viz />
      </svg>
    </div>
  );
}
