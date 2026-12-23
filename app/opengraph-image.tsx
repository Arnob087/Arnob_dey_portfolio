import { ImageResponse } from "next/og";
import { getPortfolioData } from "@/lib/data";

export const alt = "Arnob Dey — Official Portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const data = await getPortfolioData();
  const name = data.name || "Arnob Dey";
  const tagline = data.tagline || "Full-Stack Developer & Researcher";
  const location = data.location || "Bangladesh";
  const topSkills = (data.skills || [])
    .slice(0, 5)
    .map((s) => s.name)
    .join("  /  ");
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#09090b",
          color: "#f4f3ef",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 20,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#a1a1aa",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 10, color: "#e4ff75", fontWeight: 700 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: "#e4ff75",
              }}
            />
            OFFICIAL PORTFOLIO
          </span>
          <span>{location}</span>
        </div>

        {/* Center masthead */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: "780px" }}>
            <div
              style={{
                fontSize: 82,
                fontWeight: 800,
                lineHeight: 1.0,
                letterSpacing: "-0.04em",
                color: "#f4f3ef",
              }}
            >
              {name}
            </div>
            <div
              style={{
                marginTop: 20,
                fontSize: 34,
                fontWeight: 600,
                color: "#e4ff75",
                lineHeight: 1.25,
              }}
            >
              {tagline}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 210,
              height: 210,
              border: "3px solid #e4ff75",
              color: "#e4ff75",
              fontSize: 96,
              fontWeight: 800,
              letterSpacing: "-0.05em",
              background: "rgba(228, 255, 117, 0.08)",
            }}
          >
            {initials}
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: 24,
            fontSize: 20,
            color: "#cfcec8",
          }}
        >
          <span>{topSkills || "Full-Stack Web  /  AI & Research  /  UI Engineering"}</span>
          <span style={{ color: "#e4ff75", fontWeight: 700 }}>
            Projects / Research / Blogs
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
