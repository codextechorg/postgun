import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#2440d8" }}>
        <svg width="132" height="83" viewBox="0 0 48 30">
          <circle cx="15" cy="15" r="12.5" fill="none" stroke="#fff" strokeWidth="2.4" />
          <circle cx="15" cy="15" r="5" fill="#fff" />
          <g fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
            <path d="M27 9.5c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
            <path d="M28 15c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
            <path d="M27 20.5c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
          </g>
        </svg>
      </div>
    ),
    size,
  );
}
