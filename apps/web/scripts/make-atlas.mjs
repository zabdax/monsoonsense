// Pre-draws the landing page's atlas Earth (Natural Earth 1:50m via world-atlas, public domain)
// into WebP images, so the browser loads small images instead of 740 KB of map data and a
// canvas paint. Paper sea, warm grey land, ink coastlines, 10° graticule, Bangladesh outlined.
// Usage: node apps/web/scripts/make-atlas.mjs
import { readFile, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import sharp from "sharp";
import { feature, mesh } from "topojson-client";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../public/media");
const require = createRequire(import.meta.url);
const world = JSON.parse(
  await readFile(require.resolve("world-atlas/countries-50m.json"), "utf8"),
);
const countries = feature(world, world.objects.countries);
const coast = mesh(world, world.objects.countries, (a, b) => a === b);
const bangladesh = countries.features.find((f) => String(f.id) === "050");
if (!bangladesh) throw new Error("Bangladesh (050) missing from world-atlas");

const SEA = "#eef2f4";
const LAND = "#dcdcd5";
const BD_LAND = "#c4c6bd";
const INK = "#111111";

/** Same box → pixel mapping as lib/geo.ts sphereArgs: x from west, y from north, square degrees. */
async function paint(box, width, line, name) {
  const height = Math.round(
    (width * (box.north - box.south)) / (box.east - box.west),
  );
  const k = width / (((box.east - box.west) * Math.PI) / 180);
  const proj = geoEquirectangular()
    .scale(k)
    .translate([
      (-k * box.west * Math.PI) / 180,
      (k * box.north * Math.PI) / 180,
    ])
    .precision(0.1);
  const p = geoPath(proj);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<rect width="100%" height="100%" fill="${SEA}"/>
<path d="${p(geoGraticule10())}" fill="none" stroke="${INK}" stroke-opacity="0.09" stroke-width="${Math.max(0.6, line * 0.6)}"/>
<path d="${p(countries)}" fill="${LAND}"/>
<path d="${p(bangladesh)}" fill="${BD_LAND}"/>
<path d="${p(coast)}" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="${line}" stroke-linejoin="round"/>
<path d="${p(bangladesh)}" fill="none" stroke="${INK}" stroke-width="${line * 1.6}" stroke-linejoin="round"/>
</svg>`;
  const file = join(out, name);
  await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(file);
  const { size } = await stat(file);
  console.log(
    "wrote",
    name,
    `${width}x${height}`,
    `${Math.round(size / 1024)} KB`,
  );
}

const WORLD = { south: -90, north: 90, west: -180, east: 180 };
// Must match NEAR_BOX in components/SatelliteScene.tsx.
const NEAR = { south: 5, north: 35, west: 72, east: 102 };
await paint(WORLD, 4096, 1.0, "atlas-world-4096.webp");
await paint(WORLD, 2048, 0.8, "atlas-world-2048.webp");
await paint(NEAR, 2048, 1.6, "atlas-near-2048.webp");
await paint(NEAR, 1024, 1.2, "atlas-near-1024.webp");
