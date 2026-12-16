import { ImageResponse } from "next/og";
import { fonts } from "@/lib/og";

// Browser tab icon: "AH" in white on black
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: "#111111", color: "#FFFFFF", fontFamily: "Montserrat", fontSize: 30, fontWeight: 700, letterSpacing: 1 }}>
        AH
      </div>
    ),
    { ...size, fonts: await fonts() },
  );
}
