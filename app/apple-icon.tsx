import { ImageResponse } from "next/og";
import { fonts } from "@/lib/og";

// Home-screen icon on iPhone and iPad
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: "#111111", color: "#FFFFFF", fontFamily: "Montserrat", fontSize: 76, fontWeight: 700, letterSpacing: 4 }}>
        AH
      </div>
    ),
    { ...size, fonts: await fonts() },
  );
}
