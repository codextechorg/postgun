import { ImageResponse } from "next/og";

export const alt = "Postgun: thousands of emails, each one addressed by name, sent through your own Mailgun";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#f2f4f3",
          color: "#15223b",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 44, fontWeight: 800 }}>
          <svg width="70" height="44" viewBox="0 0 48 30">
            <circle cx="15" cy="15" r="12.5" fill="none" stroke="#2a43c4" strokeWidth="2.4" />
            <circle cx="15" cy="15" r="5" fill="#2a43c4" />
            <g fill="none" stroke="#2a43c4" strokeWidth="2" strokeLinecap="round">
              <path d="M27 9.5c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
              <path d="M28 15c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
              <path d="M27 20.5c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
            </g>
          </svg>
          Postgun
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontSize: 84, fontWeight: 900, lineHeight: 1, letterSpacing: -2, maxWidth: 960 }}>
            Thousands of emails. Each one addressed by name.
          </div>
          <div style={{ fontSize: 32, color: "#475569" }}>Mass email campaigns through your own Mailgun account.</div>
        </div>
      </div>
    ),
    size,
  );
}
