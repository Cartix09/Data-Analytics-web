import { ImageResponse } from "next/og";

/**
 * Link preview for /bootcamp (Instagram, WhatsApp and Telegram show it when
 * the link is shared): public/og/bootcamp.png, rendered by `pnpm og:render`. The built-in font has no Azerbaijani letters, so the
 * text keeps to words that need none. The bars repeat the page's opening
 * example: five stores, two of them down.
 */
export const alt = "ANLYTICS Data Analitika Bootcamp: Excel, Statistika, SQL, Power BI, Python";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BARS = [100, 100, 100, 70, 70];

export default function BootcampImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#10172e", padding: "60px 72px", color: "#ffffff" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 8 }}>ANLYTICS</div>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: "#10172e", background: "#f5a623", borderRadius: 999, padding: "8px 22px" }}>2027</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
            <div style={{ fontSize: 78, lineHeight: 1.02, fontWeight: 700, letterSpacing: -2 }}>Data Analitika Bootcamp</div>
            <div style={{ marginTop: 26, fontSize: 30, lineHeight: 1.4, color: "#b8c0d9" }}>Excel, Statistika, SQL, Power BI, Python</div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 18, height: 260, borderBottom: "3px solid rgba(255,255,255,0.2)" }}>
            {BARS.map((v, i) => (
              <div key={i} style={{ width: 52, height: v * 2.4, borderRadius: "6px 6px 0 0", background: v < 100 ? "#f5a623" : "#8f9bbd" }} />
            ))}
          </div>
        </div>
      </div>
    ),
    size
  );
}
