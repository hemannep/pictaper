import { ImageResponse } from "next/og";
import { Mark } from "@/components/icons";

export const alt = "PicTaper — Free Online Image Tools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 95,
      color: "#171717", background: "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 38, fontWeight: 700, marginBottom: 40 }}>
        <Mark size={52} />PicTaper
      </div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 86, fontWeight: 700, lineHeight: 1.05, letterSpacing: -4 }}>
        <span>Free Online</span>
        <span>Image Tools</span>
      </div>
      <div style={{ display: "flex", fontSize: 30, marginTop: 26, color: "#575757" }}>Resize, compress, and convert images in your browser.</div>
    </div>, size,
  );
}
