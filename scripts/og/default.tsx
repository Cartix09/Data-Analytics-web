import { ImageResponse } from "next/og";

/**
 * Social preview image (1200 x 630 PNG) for every page: public/og/default.png,
 * rendered by `pnpm og:render` (scripts/og/render.mjs). LinkedIn, WhatsApp,
 * Slack and X do not render SVG previews. A static file, so the Worker does not
 * carry an image renderer.
 */
export const alt = "ANLYTICS, analytics consulting for business";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// An illustrative trend line, drawn as a polyline (no data, decorative only).
const points = [
  [0, 210],
  [80, 196],
  [160, 204],
  [240, 170],
  [320, 176],
  [400, 138],
  [480, 146],
  [560, 104],
  [640, 92],
  [720, 60],
];

export default function OpenGraphImage() {
  const line = points.map(([x, y]) => `${x},${y}`).join(" ");
  const area = `0,240 ${line} 720,240`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b0c0e", padding: "64px 72px", color: "#ffffff", position: "relative" }}>
        <svg width="1200" height="630" style={{ position: "absolute", left: 0, top: 0 }}>
          {Array.from({ length: 13 }, (_, i) => (
            <line key={`v${i}`} x1={i * 100} y1={0} x2={i * 100} y2={630} stroke="#ffffff" strokeOpacity={0.045} />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 100} x2={1200} y2={i * 100} stroke="#ffffff" strokeOpacity={0.045} />
          ))}
        </svg>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: "#1b1d21", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="24" height="24" viewBox="0 0 24 24">
              <polyline points="4,17 9,12 13,15 20,7" fill="none" stroke="#3cc8da" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 8 }}>ANLYTICS</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
            <div style={{ fontSize: 22, color: "#3cc8da", letterSpacing: 3 }}>ANALYTICS CONSULTING FOR BUSINESS</div>
            <div style={{ marginTop: 18, fontSize: 64, lineHeight: 1.05, fontWeight: 700, letterSpacing: -1.5 }}>Reporting your leadership trusts.</div>
            <div style={{ marginTop: 22, fontSize: 25, lineHeight: 1.4, color: "#a9adb4" }}>Power BI dashboards, reporting automation, financial, commercial and supply chain analytics, corporate training.</div>
          </div>
          <svg width="420" height="250" viewBox="0 0 720 250" style={{ flexShrink: 0 }}>
            <polygon points={area} fill="#3cc8da" fillOpacity={0.12} />
            <polyline points={line} fill="none" stroke="#3cc8da" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    ),
    size
  );
}
