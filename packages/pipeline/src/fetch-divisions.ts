/**
 * Station-like CHIRPS rainfall at 5 sample points in each of Bangladesh's 8 divisions,
 * 1981–2025, one provenance-stamped JSON per division in data/processed/divisions/.
 *
 * Why points, not a division average: averaging rain over a whole division fills the dry
 * spells the onset rule looks for (it rains somewhere most days), which made onsets up to
 * 19 days early against the stations. The Han rule was tuned on point rain, so it is run
 * on point rain: each point is one CHIRPS 0.05° cell, the same box the stations use.
 *
 * Points: a division holding a study station keeps that station as one point (its existing
 * series is reused); the rest are spread by farthest-point sampling over CHIRPS cells that
 * lie fully inside the division. Boundaries: geoBoundaries gbOpen BGD ADM1 simplified, CC0.
 * Resumable: each downloaded point is cached in data/raw/division-points/.
 *
 * Usage: node packages/pipeline/src/fetch-divisions.ts [--dry]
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
const CACHE = join(ROOT, "data/raw/division-points");
const POINTS = 5;
const CELL = 0.05; // CHIRPS grid
const PARALLEL = 3;

type Pt = [number, number]; // [lon, lat]
export type Ring = Pt[];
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
      const [x0, y0] = r[i] as Pt;
      const [x1, y1] = r[i + 1] as Pt;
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
    const [xi, yi] = r[i] as Pt;
    const [xj, yj] = r[j] as Pt;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      hit = !hit;
  }
  return hit;
};
const inAny = (p: Pt, rings: Ring[]) => rings.some((r) => inside(p, r));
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

/** CHIRPS cell centres whose whole cell, plus half a cell of margin, lies inside the division. */
function candidates(rings: Ring[]): Pt[] {
  const xs = rings.flat().map((p) => p[0]);
  const ys = rings.flat().map((p) => p[1]);
  const out: Pt[] = [];
  for (
    let x = Math.floor(Math.min(...xs) / CELL) * CELL + CELL / 2;
    x < Math.max(...xs);
    x += CELL
  )
    for (
      let y = Math.floor(Math.min(...ys) / CELL) * CELL + CELL / 2;
      y < Math.max(...ys);
      y += CELL
    ) {
      const m = CELL; // cell half-width 0.025 + 0.025 margin
      const p: Pt = [r3(x), r3(y)];
      const offsets: Pt[] = [
        [0, 0],
        [-m, -m],
        [m, -m],
        [m, m],
        [-m, m],
      ];
      if (offsets.every(([dx, dy]) => inAny([p[0] + dx, p[1] + dy], rings)))
        out.push(p);
    }
  return out;
}

/** Farthest-point sampling: each new point is the candidate farthest from those already chosen. */
function spread(cands: Pt[], first: Pt, n: number): Pt[] {
  const chosen: Pt[] = [first];
  while (chosen.length < n) {
    let best: Pt | null = null;
    let bestD = -1;
    for (const c of cands) {
      const d = Math.min(...chosen.map((q) => km(c, q)));
      if (d > bestD) {
        bestD = d;
        best = c;
      }
    }
    assert(best, "no candidate left");
    chosen.push(best);
  }
  return chosen;
}

/** Run async jobs with at most `n` in flight. */
async function pool<T>(jobs: (() => Promise<T>)[], n: number): Promise<T[]> {
  const out: T[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (next < jobs.length) {
        const i = next++;
        out[i] = await (jobs[i] as () => Promise<T>)();
      }
    }),
  );
  return out;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await mkdir(CACHE, { recursive: true });
  const gj = JSON.parse(await readFile(SRC, "utf8")) as {
    features: {
      properties: { shapeISO: string };
      geometry: { type: string; coordinates: unknown };
    }[];
  };
  const axis = dateAxis();
  const accessed = new Date().toISOString().slice(0, 10);
  const sitePt = (s: (typeof SITES)[number]): Pt => [s.lon, s.lat];

  const divisions = gj.features.map((f) => {
    const meta = META[f.properties.shapeISO];
    assert(meta, `unknown division ${f.properties.shapeISO}`);
    const polys = (
      f.geometry.type === "Polygon"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates
    ) as Ring[][];
    return {
      ...meta,
      iso: f.properties.shapeISO,
      outers: polys.map((p) => p[0] as Ring),
    };
  });
  assert.equal(divisions.length, 8);

  // Each study site must fall in exactly one division, and no two in the same one.
  const home = new Map<string, (typeof SITES)[number]>();
  for (const s of SITES) {
    const hits = divisions.filter((d) => inAny(sitePt(s), d.outers));
    assert.equal(hits.length, 1, `${s.id} in ${hits.length} divisions`);
    const [hit] = hits;
    assert(hit && !home.has(hit.id), `two sites in ${hit?.id}`);
    home.set(hit.id, s);
  }

  const plans = divisions.map((d) => {
    const c = centroid(d.outers);
    const station = home.get(d.id);
    const cands = candidates(d.outers);
    assert(
      cands.length >= POINTS * 4,
      `${d.id}: only ${cands.length} candidate cells`,
    );
    const nearestToCentre = [...cands].sort(
      (a, b) => km(a, c) - km(b, c),
    )[0] as Pt;
    const pts = spread(
      cands,
      station ? sitePt(station) : nearestToCentre,
      POINTS,
    );
    const nearest = [...SITES].sort(
      (a, b) => km(c, sitePt(a)) - km(c, sitePt(b)),
    )[0] as (typeof SITES)[number];
    const rule = station
      ? { site: station.id, calibrated: true, distanceKm: 0 }
      : {
          site: nearest.id,
          calibrated: false,
          distanceKm: Math.round(km(c, sitePt(nearest))),
        };
    process.stdout.write(
      `${d.name.padEnd(11)} ${cands.length} cells, rule ${rule.site}${rule.calibrated ? "" : ` (borrowed, ${rule.distanceKm} km)`}: ${pts.map((p) => p.map((v) => v.toFixed(3)).join(",")).join("  ")}\n`,
    );
    return { d, c, rule, pts, station };
  });
  if (process.argv.includes("--dry")) return;

  // Download every point not cached yet (a station point reuses the station's series).
  const jobs = plans.flatMap(({ d, pts, station }) =>
    pts.map((p, k) => async () => {
      const cache = join(CACHE, `${d.id}-${k}.json`);
      if (k === 0 && station) {
        const f = JSON.parse(
          await readFile(
            join(ROOT, "data/processed/sites", `${station.id}.json`),
            "utf8",
          ),
        ) as { rainChirps: number[] };
        return f.rainChirps;
      }
      if (existsSync(cache))
        return JSON.parse(await readFile(cache, "utf8")) as number[];
      const h = CELL / 2;
      const [x, y] = p;
      const box = {
        type: "Polygon",
        coordinates: [
          [
            [x - h, y - h],
            [x + h, y - h],
            [x + h, y + h],
            [x - h, y + h],
            [x - h, y - h],
          ],
        ],
      };
      const rc = align(
        axis,
        await fetchChirpsArea(box, `${d.id}#${k} `),
        `${d.id}#${k} CHIRPS`,
      );
      await writeFile(cache, JSON.stringify(rc.values));
      return rc.values;
    }),
  );
  const series = await pool(jobs, PARALLEL);

  let j = 0;
  for (const { d, c, rule, pts, station } of plans) {
    const points = pts.map((p, k) => ({
      lon: p[0],
      lat: p[1],
      station: k === 0 && station ? station.id : null,
      rain: series[j++] as number[],
    }));
    for (const p of points)
      assert.equal(p.rain.length, axis.length, `${d.id}: short series`);
    await writeFile(
      join(OUT, `${d.id}.json`),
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
        points,
        provenance: {
          accessed,
          rainChirps: {
            dataset: "CHIRPS v2.0 daily, 0.05°",
            citation:
              "Funk et al. (2015) Sci. Data 2:150066, doi:10.1038/sdata.2015.66",
            license: "CC BY 4.0 (UCSB Climate Hazards Center)",
            access:
              "SERVIR ClimateSERV API, datatype 0, mean over one 0.05° CHIRPS cell per point",
          },
          boundary: {
            dataset: "geoBoundaries gbOpen BGD ADM1 (simplified), 2015",
            license: "CC0 1.0",
          },
          sampling: `${POINTS} points: study station (if any) first, then farthest-point sampling over CHIRPS cells fully inside the division`,
        },
      }),
    );
    process.stdout.write(`wrote ${d.id}.json\n`);
  }
}

// Run only when called directly, so fetch-districts.ts can reuse the geometry helpers.
if (import.meta.main) await main();
