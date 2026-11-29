// Generates the app icons (PWA manifest, Apple home screen, browser tab) from the "CG" monogram.
// Run once after changing the look: node scripts/make-icons.mjs. The PNGs are committed.
import { writeFile } from "node:fs/promises";
import { createElement as h } from "react";
import { ImageResponse } from "next/og.js";

const INK = "#393025"; // Atelier Light ink-strong
const ON_INK = "#fbf9f6";
const ACCENT = "#e9c79e";

const css = await (
  await fetch("https://fonts.googleapis.com/css2?family=Anybody:wght@900", { headers: { "User-Agent": "Mozilla/4.0" } })
).text();
const fontUrl = css.match(/url\((https:[^)]+\.ttf)\)/)?.[1];
if (!fontUrl) throw new Error("Anybody font URL not found");
const font = await (await fetch(fontUrl)).arrayBuffer();

/** size: px. radius: corner radius as a share of size (0 = full bleed). text: letter height as a share of size. */
function icon(size, { radius, text }) {
  return new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: INK,
          borderRadius: radius * size,
          position: "relative",
        },
      },
      h(
        "span",
        { style: { fontFamily: "Anybody", fontWeight: 900, fontSize: text * size, color: ON_INK, letterSpacing: -0.02 * text * size, lineHeight: 1 } },
        "CG",
      ),
      h("div", {
        style: {
          position: "absolute",
          width: text * size * 0.9,
          height: Math.max(2, Math.round(size * 0.035)),
          background: ACCENT,
          borderRadius: size,
          bottom: (1 - text) * size * 0.5 - size * 0.02,
        },
      }),
    ),
    { width: size, height: size, fonts: [{ name: "Anybody", data: font, weight: 900, style: "normal" }] },
  );
}

const out = [
  ["public/icons/icon-192.png", 192, { radius: 0.22, text: 0.42 }],
  ["public/icons/icon-512.png", 512, { radius: 0.22, text: 0.42 }],
  // Maskable: full bleed, letters inside the 80% safe circle.
  ["public/icons/icon-maskable-512.png", 512, { radius: 0, text: 0.32 }],
  // iOS rounds the corners itself.
  ["src/app/apple-icon.png", 180, { radius: 0, text: 0.4 }],
  ["src/app/icon.png", 64, { radius: 0.22, text: 0.46 }],
];
for (const [path, size, opts] of out) {
  await writeFile(path, Buffer.from(await icon(size, opts).arrayBuffer()));
  console.log("wrote", path);
}
