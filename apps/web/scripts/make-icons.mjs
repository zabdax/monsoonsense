// PWA icons from src/app/icon.svg, on the paper background.
// Usage: node apps/web/scripts/make-icons.mjs   (sharp ships with Next.js)
import { mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const svg = await readFile(join(here, "../src/app/icon.svg"));
const out = join(here, "../public/icons");
await mkdir(out, { recursive: true });
const PAPER = "#f7f7f5";

/** Logo centred on paper; `pad` is the share of the side left empty around it. */
async function icon(size, pad, name) {
  const inner = Math.round(size * (1 - 2 * pad));
  const logo = await sharp(svg, { density: 512 })
    .resize(inner, inner)
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: PAPER },
  })
    .composite([{ input: logo, gravity: "centre" }])
    .png()
    .toFile(join(out, name));
  console.log("wrote", name);
}

await icon(192, 0.12, "icon-192.png");
await icon(512, 0.12, "icon-512.png");
// Maskable: Android may crop to a circle, so keep the logo inside the 80% safe zone.
await icon(512, 0.2, "maskable-512.png");
await icon(180, 0.12, "apple-touch-icon.png");
