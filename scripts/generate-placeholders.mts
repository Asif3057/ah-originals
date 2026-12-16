// Generates a placeholder SVG for every image path listed in data/products.ts.
// Also generates the home page banner placeholders.
// Run with:  npm run placeholders
// Each image is a simple, original garment silhouette in the product colour
// on warm sand. Existing real photos (non-.svg paths) are left alone.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { products } from "../data/products.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SAND = "#E9E1D6";

// Silhouettes on a 300 x 400 canvas. `front` details are drawn only on front views.
const TOP = "M95 120 Q100 82 150 78 Q200 82 205 120 L238 136 L258 262 L232 268 L212 172 L212 300 L88 300 L88 172 L68 268 L42 262 L62 136 Z";
const TEE = "M92 105 L128 90 Q150 106 172 90 L208 105 L244 148 L216 166 L206 152 L206 310 L94 310 L94 152 L84 166 L56 148 Z";
const LEGS = "M104 80 L196 80 L208 330 L164 330 L150 150 L136 330 L92 330 Z";
const DRESS = "M122 70 L136 70 Q150 86 164 70 L178 70 L184 140 L232 340 L68 340 L116 140 Z";

type Shape = { body: string[]; front: string[]; back?: string[] };

const shapes: Record<string, Shape> = {
  hoodies: {
    body: [TOP],
    front: ["M150 112 L150 140", "M112 232 L188 232 L180 270 L120 270 Z"],
    back: ["M110 100 Q150 140 190 100"],
  },
  "t-shirts": { body: [TEE], front: ["M128 90 Q150 112 172 90"] },
  jeans: {
    body: [LEGS],
    front: ["M104 96 L196 96", "M112 96 Q118 128 140 126", "M188 96 Q182 128 160 126", "M150 96 L150 150"],
    back: ["M104 96 L196 96", "M114 120 L138 120 L136 146 L116 146 Z", "M162 120 L186 120 L184 146 L164 146 Z"],
  },
  joggers: {
    body: [LEGS],
    front: ["M104 98 L196 98", "M146 98 L142 118", "M154 98 L158 118", "M94 316 L134 316", "M166 316 L206 316"],
    back: ["M104 98 L196 98", "M94 316 L134 316", "M166 316 L206 316"],
  },
  dresses: { body: [DRESS], front: ["M118 150 L182 150"] },
  tracksuits: {
    body: [
      "M70 70 Q74 44 110 42 Q146 44 150 70 L170 80 L184 160 L168 164 L156 108 L156 170 L64 170 L64 108 L52 164 L36 160 L50 80 Z",
      "M176 150 L250 150 L258 360 L226 360 L213 230 L200 360 L168 360 Z",
    ],
    front: ["M110 66 L110 170"],
  },
  sets: {
    body: [
      "M72 76 L100 64 Q116 76 132 64 L160 76 L186 108 L166 122 L158 112 L158 196 L74 196 L74 112 L66 122 L46 108 Z",
      "M150 200 L240 200 L248 330 L206 330 L195 250 L184 330 L142 330 Z",
    ],
    front: ["M100 64 Q116 82 132 64"],
  },
};

const SAND_DEEP = "#D6CBBC";

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

// Light garments (white, sand, off-white) sit on a deeper sand with a
// stronger outline so they don't disappear into the background.
const isLight = (hex: string) => luminance(hex) > 200;
const stroke = (hex: string) => (isLight(hex) ? "#A99C8A" : "rgba(0,0,0,0.25)");

function svg(type: string, hex: string, view: "front" | "back") {
  const s = shapes[type] ?? shapes["t-shirts"];
  const details = view === "front" ? s.front : (s.back ?? []);
  const line = stroke(hex);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="900" height="1200">
  <rect width="300" height="400" fill="${isLight(hex) ? SAND_DEEP : SAND}"/>
  <g stroke="${line}" stroke-width="1.5" stroke-linejoin="round">
    ${s.body.map((d) => `<path d="${d}" fill="${hex}"/>`).join("\n    ")}
  </g>
  <g fill="none" stroke="${line}" stroke-width="1.5" stroke-linecap="round">
    ${details.map((d) => `<path d="${d}"/>`).join("\n    ")}
  </g>
  <text x="150" y="385" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="7" letter-spacing="2.5" fill="#8B5E3C" opacity="0.6">AH ORIGINALS · ${view.toUpperCase()}</text>
</svg>
`;
}

// ---------- home page banners ----------
// Each banner places garments (300x400 shapes) on a wider canvas.
type Piece = { type: string; hex: string; x: number; y: number; scale: number };
type Banner = { file: string; w: number; h: number; bg: string; pieces: Piece[] };

function piece({ type, hex, x, y, scale }: Piece) {
  const s = shapes[type];
  const line = stroke(hex);
  return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="${line}" stroke-width="1.5" stroke-linejoin="round">
    ${s.body.map((d) => `<path d="${d}" fill="${hex}"/>`).join("")}
    <g fill="none" stroke-linecap="round">${s.front.map((d) => `<path d="${d}"/>`).join("")}</g>
  </g>`;
}

const SAND_LIGHT = "#F2EDE6";
const banners: Banner[] = [
  // Hero slides: 1600x800, garments on the right so text can sit on the left.
  { file: "hero-tracksuits.svg", w: 1600, h: 800, bg: SAND, pieces: [
    { type: "tracksuits", hex: "#1F2A44", x: 780, y: 140, scale: 1.45 },
    { type: "tracksuits", hex: "#111111", x: 1150, y: 120, scale: 1.55 },
  ] },
  { file: "hero-hoodies.svg", w: 1600, h: 800, bg: SAND_DEEP, pieces: [
    { type: "hoodies", hex: "#3A3D40", x: 760, y: 120, scale: 1.45 },
    { type: "hoodies", hex: "#EFEBE3", x: 1010, y: 90, scale: 1.6 },
    { type: "hoodies", hex: "#5B5F3A", x: 1270, y: 120, scale: 1.45 },
  ] },
  { file: "hero-kids.svg", w: 1600, h: 800, bg: SAND_LIGHT, pieces: [
    { type: "sets", hex: "#1F2A44", x: 820, y: 190, scale: 1.3 },
    { type: "sets", hex: "#D8B4AE", x: 1180, y: 170, scale: 1.35 },
  ] },
  // Split banners: 800x1000
  { file: "split-tracksuits.svg", w: 800, h: 1000, bg: SAND, pieces: [
    { type: "tracksuits", hex: "#111111", x: 130, y: 180, scale: 2.0 },
  ] },
  { file: "split-hoodies.svg", w: 800, h: 1000, bg: SAND_DEEP, pieces: [
    { type: "hoodies", hex: "#8B5E3C", x: 100, y: 170, scale: 2.0 },
  ] },
  // Shop the Look: an outfit, hoodie over jeans. 800x1000
  { file: "look-weekend.svg", w: 800, h: 1000, bg: SAND, pieces: [
    { type: "jeans", hex: "#2E3A5C", x: 250, y: 400, scale: 1.45 },
    { type: "hoodies", hex: "#111111", x: 175, y: 30, scale: 1.5 },
  ] },
];

for (const b of banners) {
  const file = join(root, "public", "home", "placeholders", b.file);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b.w} ${b.h}" width="${b.w}" height="${b.h}">
  <rect width="${b.w}" height="${b.h}" fill="${b.bg}"/>
  ${b.pieces.map(piece).join("\n  ")}
</svg>
`,
  );
}
console.log(`Wrote ${banners.length} home banners to public/home/placeholders/`);

let count = 0;
for (const p of products) {
  for (const img of p.images) {
    if (!img.src.endsWith(".svg") || !img.src.startsWith("/products/placeholders/")) continue;
    const colour = p.colours.find((c) => c.name === img.colour);
    if (!colour) throw new Error(`${p.slug}: image colour "${img.colour}" not in colours`);
    const view = img.src.includes("-back.") ? "back" : "front";
    const file = join(root, "public", img.src);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, svg(p.type, colour.hex, view));
    count++;
  }
}
console.log(`Wrote ${count} placeholder images to public/products/placeholders/`);
