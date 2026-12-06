/**
 * CHIRPS daily rainfall averaged over each of Bangladesh's 8 divisions, 1981–2025,
 * one provenance-stamped JSON per division in data/processed/divisions/.
 *
 * Boundaries: geoBoundaries gbOpen BGD ADM1 (simplified), CC0, in data/raw/boundaries/.
 * Each division also gets its onset-rule site: the study site inside it (calibrated),
 * else the nearest study site (borrowed). Resumable: divisions already written are skipped.
 *
 * Usage: node packages/pipeline/src/fetch-divisions.ts
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SITES } from "@monsoonsense/engine";
import { align, dateAxis, END, fetchChirpsArea, START } from "./fetch.ts";

const ROOT = join(import.meta.dirname, "../../..");
const SRC = join(ROOT, "data/raw/boundaries/bgd-adm1-simplified.geojson");
const OUT = join(ROOT, "data/processed/divisions");

export type Ring = [number, number][];
// geoBoundaries ISO code → our id and names (its own names use old spellings).
const META: Record<string, { id: string; name: string; nameBn: string }> = {
  "BD-A": { id: "barishal", name: "Barishal", nameBn: "বরিশাল" },
  "BD-B": { id: "chattogram", name: "Chattogram", nameBn: "চট্টগ্রাম" },
  "BD-C": { id: "dhaka", name: "Dhaka", nameBn: "ঢাকা" },
  "BD-D": { id: "khulna", name: "Khulna", nameBn: "খুলনা" },
  "BD-E": { id: "rajshahi", name: "Rajshahi", nameBn: "রাজশাহী" },
  "BD-F": { id: "rangpur", name: "Rangpur", nameBn: "রংপুর" },
  "BD-G": { id: "sylhet", name: "Sylhet", nameBn: "সিলেট" },
  "BD-H": { id: "mymensingh", name: "Mymensingh", nameBn: "ময়মনসিংহ" },
};

/** Signed planar area in degrees² (shoelace); only used to compare parts and find centroids. */
export const area = (r: Ring) => {
  let a = 0;
  for (let i = 0; i < r.length - 1; i++) {
    const [x0, y0] = r[i] as [number, number];
    const [x1, y1] = r[i + 1] as [number, number];
    a += x0 * y1 - x1 * y0;
  }
  return a / 2;
};
export const centroid = (rings: Ring[]): [number, number] => {
  let cx = 0;
  let cy = 0;
  let A = 0;
  for (const r of rings)
    for (let i = 0; i < r.length - 1; i++) {
      const [x0, y0] = r[i] as [number, number];
      const [x1, y1] = r[i + 1] as [number, number];
      const c = x0 * y1 - x1 * y0;
      A += c / 2;
      cx += (x0 + x1) * c;
      cy += (y0 + y1) * c;
    }
  return [cx / (6 * A), cy / (6 * A)];
};
export const inside = ([x, y]: [number, number], r: Ring) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i] as [number, number];
    const [xj, yj] = r[j] as [number, number];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      hit = !hit;
  }
  return hit;
};
export const km = (
  [lon1, lat1]: [number, number],
  [lon2, lat2]: [number, number],
) => {
  const r = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) *
      Math.cos(lat2 * r) *
      Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
/** Simplify a closed ring: split it at the vertex farthest from the start, since
 *  Douglas–Peucker on a closed ring sees a zero-length baseline and keeps nothing. */
export function simplifyRing(r: Ring, tol: number): Ring {
  const [x0, y0] = r[0] as [number, number];
  let k = 1;
  for (let i = 1; i < r.length; i++)
    if (
      Math.hypot((r[i] as number[])[0]! - x0, (r[i] as number[])[1]! - y0) >
      Math.hypot((r[k] as number[])[0]! - x0, (r[k] as number[])[1]! - y0)
    )
      k = i;
  const a = simplify(r.slice(0, k + 1), tol);
  const b = simplify(r.slice(k), tol);
  return [...a, ...b.slice(1)];
}

/** Douglas–Peucker: keeps the request URL short; tolerance in degrees (0.01° ≈ 1 km). */
function simplify(r: Ring, tol: number): Ring {
  if (r.length < 4) return r;
  const keep = new Uint8Array(r.length);
  keep[0] = keep[r.length - 1] = 1;
  const stack: [number, number][] = [[0, r.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop() as [number, number];
    const [ax, ay] = r[a] as [number, number];
    const [bx, by] = r[b] as [number, number];
    const L = Math.hypot(bx - ax, by - ay) || 1e-12;
    let best = -1;
    let dmax = 0;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = r[i] as [number, number];
      const d = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / L;
      if (d > dmax) {
        dmax = d;
        best = i;
      }
    }
    if (dmax > tol && best > 0) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return r.filter((_, i) => keep[i]);
}
const r3 = (x: number) => Math.round(x * 1000) / 1000;

async function main() {
  await mkdir(OUT, { recursive: true });
  const gj = JSON.parse(await readFile(SRC, "utf8")) as {
    features: {
      properties: { shapeISO: string };
      geometry: { type: string; coordinates: unknown };
    }[];
  };
  const axis = dateAxis();
  const accessed = new Date().toISOString().slice(0, 10);
  const sitePt = (s: (typeof SITES)[number]): [number, number] => [
    s.lon,
    s.lat,
  ];

  const divisions = gj.features.map((f) => {
    const meta = META[f.properties.shapeISO];
    assert(meta, `unknown division ${f.properties.shapeISO}`);
    const polys = (
      f.geometry.type === "Polygon"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates
    ) as Ring[][];
    const outers = polys.map((p) => p[0] as Ring);
    return { ...meta, iso: f.properties.shapeISO, outers };
  });
  assert.equal(divisions.length, 8);

  // Each study site must fall in exactly one division, and no two in the same one.
  const home = new Map<string, string>();
  for (const s of SITES) {
    const hits = divisions.filter((d) =>
      d.outers.some((r) => inside(sitePt(s), r)),
    );
    assert.equal(hits.length, 1, `${s.id} in ${hits.length} divisions`);
    assert(!home.has(hits[0]!.id), `two sites in ${hits[0]!.id}`);
    home.set(hits[0]!.id, s.id);
  }

  for (const d of divisions) {
    const file = join(OUT, `${d.id}.json`);
    const totalArea = d.outers.reduce((s, r) => s + Math.abs(area(r)), 0);
    // Drop slivers under 1% of the division's area; they add URL length, not rain.
    const parts = d.outers.filter((r) => Math.abs(area(r)) >= 0.01 * totalArea);
    const keptShare =
      parts.reduce((s, r) => s + Math.abs(area(r)), 0) / totalArea;
    const rings = parts.map((r) =>
      simplifyRing(r, 0.01).map(([x, y]) => [r3(x), r3(y)] as [number, number]),
    );
    // The simplified request shape must keep the division's area within 2%.
    const simpleArea = rings.reduce((s, r) => s + Math.abs(area(r)), 0);
    assert(
      Math.abs(simpleArea / (keptShare * totalArea) - 1) < 0.02,
      `${d.id}: simplified area off by ${((simpleArea / (keptShare * totalArea) - 1) * 100).toFixed(1)}%`,
    );
    const c = centroid(d.outers);
    const own = home.get(d.id);
    const nearest = [...SITES].sort(
      (a, b) => km(c, sitePt(a)) - km(c, sitePt(b)),
    )[0]!;
    const rule = own
      ? { site: own, calibrated: true, distanceKm: 0 }
      : {
          site: nearest.id,
          calibrated: false,
          distanceKm: Math.round(km(c, sitePt(nearest))),
        };
    process.stdout.write(
      `${d.name}: ${parts.length}/${d.outers.length} parts, ${(keptShare * 100).toFixed(1)}% area, ${rings.reduce((s, r) => s + r.length, 0)} vertices, rule ${rule.site}${rule.calibrated ? "" : ` (borrowed, ${rule.distanceKm} km)`}\n`,
    );
    if (process.argv.includes("--dry")) continue;
    if (existsSync(file)) {
      process.stdout.write("  exists, skipped\n");
      continue;
    }
    const shape =
      rings.length === 1
        ? { type: "Polygon", coordinates: [rings[0]] }
        : { type: "MultiPolygon", coordinates: rings.map((r) => [r]) };
    const rc = align(
      axis,
      await fetchChirpsArea(shape, `${d.id} `),
      `${d.id} CHIRPS`,
    );
    await writeFile(
      file,
      JSON.stringify({
        id: d.id,
        name: d.name,
        nameBn: d.nameBn,
        iso: d.iso,
        centroid: [r3(c[0]), r3(c[1])],
        rule,
        start: START,
        end: END,
        units: "mm/day",
        rainChirps: rc.values,
        provenance: {
          accessed,
          rainChirps: {
            dataset: "CHIRPS v2.0 daily, 0.05°",
            citation:
              "Funk et al. (2015) Sci. Data 2:150066, doi:10.1038/sdata.2015.66",
            license: "CC BY 4.0 (UCSB Climate Hazards Center)",
            access:
              "SERVIR ClimateSERV API, datatype 0, mean over the division polygon",
            gapFilledDays: rc.filled,
          },
          boundary: {
            dataset: "geoBoundaries gbOpen BGD ADM1 (simplified), 2015",
            license: "CC0 1.0",
            requestShape: `Douglas–Peucker 0.01°, parts under 1% of area dropped; ${(keptShare * 100).toFixed(1)}% of the area kept`,
          },
        },
      }),
    );
    process.stdout.write(`  wrote ${d.id}.json\n`);
  }
}

// Run only when called directly, so fetch-districts.ts can reuse the geometry helpers.
if (import.meta.main) await main();
