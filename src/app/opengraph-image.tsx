import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";

export const alt = `${BRAND.name}: ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background:
          "radial-gradient(120% 90% at 85% 110%, rgba(252,135,49,0.38) 0%, rgba(255,101,87,0.12) 35%, #06070A 70%)",
        color: "#EFF0F2",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "linear-gradient(180deg, #FFA242, #F6722B)",
          }}
        />
        <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1 }}>
          {BRAND.name}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            fontSize: 76,
            fontWeight: 700,
            lineHeight: 1.04,
            letterSpacing: -2.5,
            maxWidth: 980,
          }}
        >
          {BRAND.tagline}
        </div>
        <div
          style={{
            fontSize: 28,
            color: "rgba(239,240,242,0.62)",
            maxWidth: 900,
          }}
        >
          Leads, site audits, follow-ups and approvals in one visual workflow.
        </div>
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        {["Gmail", "Google Maps", "Claude", "Netlify", "Sheets"].map((n) => (
          <div
            key={n}
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.14)",
              fontSize: 22,
              color: "rgba(239,240,242,0.8)",
            }}
          >
            {n}
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
