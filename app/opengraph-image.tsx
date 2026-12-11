import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Nawaknow Media — Indonesian Music & Culture";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const logoBuffer = readFileSync(
    path.join(process.cwd(), "public/images/nawaknow-logo-white.png")
  );
  const logoSrc = `data:image/png;base64,${logoBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0a0a0c",
          backgroundImage:
            "radial-gradient(circle at 50% 45%, rgba(127, 29, 29, 0.35), rgba(10, 10, 12, 1) 70%)",
          padding: "64px",
        }}
      >
        <img
          src={logoSrc}
          alt="Nawaknow Media"
          width={640}
          height={68}
          style={{
            objectFit: "contain",
          }}
        />
        <div
          style={{
            marginTop: "28px",
            fontSize: "24px",
            fontWeight: 600,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#d4d4d8",
          }}
        >
          Music, Culture &amp; Pendar Panggung Lokal
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
