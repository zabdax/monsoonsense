/**
 * Daily CHIRPS rain (district polygon mean) and ERA5 FAO-56 ET0 (district centroid)
 * for all 64 districts, 1981–2025: one JSON per district in data/processed/districts/.
 * Used by districts.ts for the national map and the yield validation.
 *
 * Boundaries: geoBoundaries gbOpen BGD ADM2 (simplified, 2020, CC BY 3.0 IGO), saved
 * in data/raw/boundaries/bgd-adm2-simplified.geojson (git-ignored; download with
 * `curl -L -o … $(geoboundaries API simplifiedGeometryGeoJSON)`).
 * Each district borrows the onset rule of the nearest study site. Resumable.
 *
 * Usage: node packages/pipeline/src/fetch-districts.ts [--dry | --shapes]
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SITES } from "@monsoonsense/engine";
import { align, dateAxis, END, fetchChirpsArea, START } from "./fetch.ts";
import {
  area,
  centroid,
  inside,
  km,
  type Ring,
  simplifyRing,
} from "./fetch-divisions.ts";

const ROOT = join(import.meta.dirname, "../../..");
const SRC = join(ROOT, "data/raw/boundaries/bgd-adm2-simplified.geojson");
const OUT = join(ROOT, "data/processed/districts");
const r3 = (x: number) => Math.round(x * 1000) / 1000;
export const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "");

/** Andrew's monotone-chain convex hull, closed ring. */
function convexHull(pts: Ring): Ring {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) =>
    ((a[0] as number) - (o[0] as number)) *
      ((b[1] as number) - (o[1] as number)) -
    ((a[1] as number) - (o[1] as number)) *
      ((b[0] as number) - (o[0] as number));
  const half = (xs: Ring) => {
    const h: Ring = [];
    for (const q of xs) {
      while (
        h.length >= 2 &&
        cross(h[h.length - 2] as number[], h[h.length - 1] as number[], q) <= 0
      )
        h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  const hull = [...half(p), ...half([...p].reverse())];
  return [...hull, hull[0] as [number, number]];
}

async function et0At(lat: number, lon: number): Promise<Map<string, number>> {
  const q = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    start_date: START,
    end_date: END,
    daily: "et0_fao_evapotranspiration",
    models: "era5",
    timezone: "Asia/Dhaka",
  });
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(
        `https://archive-api.open-meteo.com/v1/archive?${q}`,
        { signal: AbortSignal.timeout(180_000) },
      );
      if (!res.ok) throw new Error(`${res.status}`);
      const j = (await res.json()) as {
        daily: {
          time: string[];
          et0_fao_evapotranspiration: (number | null)[];
        };
      };
      const m = new Map<string, number>();
      j.daily.time.forEach((t, k) => {
        const v = j.daily.et0_fao_evapotranspiration[k];
        if (v != null) m.set(t, v);
      });
      return m;
    } catch (err) {
      // Open-Meteo's free tier counts long requests as many calls: wait out a 429.
      if (i >= 40) throw err;
      const limited = String(err).includes("429");
      await new Promise((r) => setTimeout(r, limited ? 70_000 : 5000 * i));
    }
  }
}

/** District request shapes (largest landmass, simplified ring + hull) from the geoBoundaries file. */
export async function districtShapes() {
  const gj = JSON.parse(await readFile(SRC, "utf8")) as {
    features: {
      properties: { shapeName: string; shapeID: string };
      geometry: { type: string; coordinates: unknown };
    }[];
  };
  const districts = gj.features.map((f) => {
    const polys = (
      f.geometry.type === "Polygon"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates
    ) as Ring[][];
    const outers = polys.map((p) => p[0] as Ring);
    const total = outers.reduce((s, r) => s + Math.abs(area(r)), 0);
    // The largest landmass only: island fringes make self-intersecting request shapes.
    const main = [...outers].sort(
      (x, y) => Math.abs(area(y)) - Math.abs(area(x)),
    )[0] as Ring;
    const ring = simplifyRing(main, 0.015).map(
      ([x, y]) => [r3(x), r3(y)] as [number, number],
    );
    const c = centroid(outers);
    const nearest = [...SITES].sort(
      (a, b) => km(c, [a.lon, a.lat]) - km(c, [b.lon, b.lat]),
    )[0] as (typeof SITES)[number];
    const home = SITES.find((s) =>
      outers.some((r) => inside([s.lon, s.lat], r)),
    );
    return {
      id: slug(f.properties.shapeName),
      name: f.properties.shapeName,
      shapeID: f.properties.shapeID,
      ring,
      hull: convexHull(main).map(
        ([x, y]) => [r3(x), r3(y)] as [number, number],
      ),
      keptShare: Math.abs(area(main)) / total,
      centroid: [r3(c[0]), r3(c[1])] as [number, number],
      rule: {
        site: nearest.id,
        hasStation: home?.id === nearest.id,
        distanceKm: Math.round(km(c, [nearest.lon, nearest.lat])),
      },
    };
  });
  return districts;
}

/** Shapes the live job needs, without the 1.7 MB raw boundary file: data/processed/district-shapes.json. */
export const SHAPES = join(ROOT, "data/processed/district-shapes.json");

async function main() {
  await mkdir(OUT, { recursive: true });
  const districts = await districtShapes();
  const accessed = new Date().toISOString().slice(0, 10);
  const axis = dateAxis();
  if (process.argv.includes("--shapes")) {
    await writeFile(
      SHAPES,
      JSON.stringify({
        source:
          "geoBoundaries gbOpen BGD ADM2 2020 (CC BY 3.0 IGO), largest landmass, Douglas–Peucker 0.015°",
        districts: districts.map(({ id, centroid, ring, hull }) => ({
          id,
          centroid,
          ring,
          hull,
        })),
      }),
    );
    process.stdout.write(`wrote ${SHAPES}\n`);
    return;
  }
  process.stdout.write(`${districts.length} districts\n`);
  if (process.argv.includes("--dry")) {
    for (const d of districts)
      process.stdout.write(
        `${d.id}: ${d.ring.length} vertices, ${(d.keptShare * 100).toFixed(0)}% area, rule ${d.rule.site} ${d.rule.distanceKm} km\n`,
      );
    return;
  }
  const todo = districts.filter((d) => !existsSync(join(OUT, `${d.id}.json`)));
  let next = 0;
  const worker = async () => {
    for (;;) {
      const d = todo[next++];
      if (!d) return;
      let shapeUsed = "simplified polygon";
      let rain: Map<string, number>;
      const et0P = et0At(d.centroid[1], d.centroid[0]);
      try {
        rain = await fetchChirpsArea(
          { type: "Polygon", coordinates: [d.ring] },
          `${d.id} `,
        );
      } catch {
        // ClimateSERV rejects some simplified coastlines (self-intersections): use the hull.
        shapeUsed = "convex hull of the largest landmass";
        try {
          rain = await fetchChirpsArea(
            { type: "Polygon", coordinates: [d.hull] },
            `${d.id} `,
          );
        } catch (err) {
          process.stdout.write(`FAILED ${d.id}: ${String(err).slice(0, 120)}
`);
          continue;
        }
      }
      const et0 = await et0P;
      const rc = align(axis, rain, `${d.id} CHIRPS`);
      const et = align(axis, et0, `${d.id} ET0`);
      await writeFile(
        join(OUT, `${d.id}.json`),
        JSON.stringify({
          id: d.id,
          name: d.name,
          shapeID: d.shapeID,
          centroid: d.centroid,
          rule: d.rule,
          start: START,
          end: END,
          units: "mm/day",
          rainChirps: rc.values,
          et0: et.values,
          provenance: {
            accessed,
            rainChirps:
              "CHIRPS v2.0 daily 0.05° (Funk et al. 2015, CC BY 4.0), ClimateSERV datatype 0, mean over the district polygon",
            et0: "ERA5 FAO-56 ET0 at the district centroid (Open-Meteo archive, CC BY 4.0)",
            boundary: `geoBoundaries gbOpen BGD ADM2 2020 (CC BY 3.0 IGO); largest landmass (${(d.keptShare * 100).toFixed(1)}% of area), ${shapeUsed}, Douglas–Peucker 0.015°`,
            gapFilledDays: { rain: rc.filled, et0: et.filled },
          },
        }),
      );
      process.stdout.write(`wrote ${d.id} (${todo.length - next} left)\n`);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

if (import.meta.main) await main();
