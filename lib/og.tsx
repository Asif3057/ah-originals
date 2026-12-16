// SERVER ONLY. Social share images (the picture shown when a link is shared
// on WhatsApp, Facebook, X, etc.), 1200 × 630, in the AH Originals style.
// Used by the opengraph-image.tsx files.

import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

const INK = "#111111";
const SAND = "#E9E1D6";
const BROWN = "#8B5E3C";
const SALE = "#C62828";

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 500 | 700; style: "normal" }[]> | null = null;
export function fonts() {
  fontsPromise ??= Promise.all(
    ([500, 700] as const).map(async (weight) => ({
      name: "Montserrat",
      data: await readFile(join(process.cwd(), "assets/fonts", `montserrat-latin-${weight}-normal.woff`)),
      weight,
      style: "normal" as const,
    })),
  );
  return fontsPromise;
}

// A product photo the image renderer can use: local files are read from
// /public; WebP isn't supported by the renderer, so those are skipped.
export async function photoForOg(src?: string): Promise<string | null> {
  if (!src) return null;
  if (/\.webp($|\?)/i.test(src)) return null;
  if (/^https?:\/\//.test(src)) return src;
  try {
    const file = await readFile(join(process.cwd(), "public", src.replace(/^\/+/, "")));
    const type = src.endsWith(".svg") ? "image/svg+xml" : src.endsWith(".png") ? "image/png" : "image/jpeg";
    return `data:${type};base64,${file.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function brandCard({
  eyebrow,
  title,
  subtitle,
  photo,
  price,
  salePrice,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  photo?: string | null;
  price?: string;
  salePrice?: string; // shown in sale red with the price struck through
}) {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#FFFFFF", fontFamily: "Montserrat", color: INK }}>
        {photo && (
          <div style={{ display: "flex", width: 473, height: "100%", background: SAND }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" width={473} height={630} style={{ objectFit: "cover", width: 473, height: 630 }} />
          </div>
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            padding: "64px 72px",
            background: photo ? "#FFFFFF" : SAND,
          }}
        >
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, letterSpacing: 10 }}>AH ORIGINALS</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {eyebrow && (
              <div style={{ display: "flex", fontSize: 22, fontWeight: 500, letterSpacing: 5, color: BROWN, marginBottom: 18 }}>
                {eyebrow.toUpperCase()}
              </div>
            )}
            <div
              style={{
                display: "flex",
                fontSize: title.length > 28 ? 50 : 64,
                fontWeight: 700,
                letterSpacing: 3,
                lineHeight: 1.12,
              }}
            >
              {title.toUpperCase()}
            </div>
            {subtitle && (
              <div style={{ display: "flex", fontSize: 26, fontWeight: 500, color: "#555555", marginTop: 22, lineHeight: 1.4 }}>
                {subtitle}
              </div>
            )}
            {(price || salePrice) && (
              <div style={{ display: "flex", alignItems: "baseline", fontSize: 34, fontWeight: 700, marginTop: 28 }}>
                {salePrice ? (
                  <>
                    <span style={{ color: SALE }}>{salePrice}</span>
                    <span style={{ marginLeft: 18, fontSize: 26, fontWeight: 500, color: "#888888", textDecoration: "line-through" }}>
                      {price}
                    </span>
                  </>
                ) : (
                  <span>{price}</span>
                )}
              </div>
            )}
          </div>
          <div style={{ display: "flex", fontSize: 20, fontWeight: 500, letterSpacing: 2, color: "#555555" }}>
            CASH ON DELIVERY ALL OVER PAKISTAN
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}
