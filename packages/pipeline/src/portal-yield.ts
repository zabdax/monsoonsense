/**
 * Yield test for the farmer portal's borrowed onset rules.
 *
 * Question: for the 60 districts without a study site, does blending the 2 nearest
 * sites' rules give an onset signal that matches real Aman yields better than
 * copying the nearest site's rule?
 *
 * Predictors per district-year (fixed before the first run):
 *   onset   season day of agronomic onset (no onset → season end), expected r < 0
 *   falses  false onsets before the real one, expected r < 0
 * "blend" averages each predictor over the 2 nearest rules, inverse-distance-squared
 * weights (outputs blended, never rule parameters).
 * Yield anomalies: district and year means removed (two-way fixed effects),
 * 90 % year-block bootstrap. Yields: Islam (2026) Mendeley h94z4ftts2 (CC BY 4.0).
 *
 * Usage: node packages/pipeline/src/portal-yield.ts  → data/processed/portal-yield.json
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  HAN2024_PARAMS,
  mulberry32,
  type OnsetParams,
  SEASON_LENGTH,
  SITES,
  scanOnset,
  seasonIndex,
  toSeasons,
} from "@monsoonsense/engine";
import { r3 } from "./backtest.ts";
import { corr, twoWay } from "./districts.ts";
import { idw, km } from "./portal.ts";

const ROOT = join(import.meta.dirname, "../../..");
const YIELDS = join(
  ROOT,
  "data/raw/yields/x/Growing_Season_Climate_Rice_Bangladesh_Replication/Rice_Yield_2015_2024_Audited.csv",
);

/** Onset day (season end if none) and number of false onsets for one rule. */
const signal = (rain: ArrayLike<number>, site: string) => {
  let falses = 0;
  const onset = scanOnset(
    rain,
    seasonIndex("05-15"),
    HAN2024_PARAMS[site] as OnsetParams,
    () => {
      falses++;
    },
  );
  return { onset: onset ?? SEASON_LENGTH, falses };
};

async function main() {
  // Aman yields by district name and year.
  const lines = (await readFile(YIELDS, "utf8")).trim().split(/\r?\n/);
  const head = (lines[0] as string).split(",");
  const col = (k: string) => head.indexOf(k);
  const yields = new Map<string, number>();
  for (const l of lines.slice(1)) {
    const r = l.split(","); // quoted fields with commas come after the columns used
    if (r[col("crop")] !== "Aman") continue;
    const y = Number(r[col("yield_t_ha")]);
    if (Number.isFinite(y))
      yields.set(`${r[col("district_climate")]}|${r[col("year_start")]}`, y);
  }

  type Row = {
    d: string;
    y: number;
    yield: number;
    borrowed: boolean;
  } & Record<
    "onsetNearest" | "onsetBlend" | "falsesNearest" | "falsesBlend",
    number
  >;
  const panel: Row[] = [];
  const dir = join(ROOT, "data/processed/districts");
  for (const f of (await readdir(dir)).filter((x) => x.endsWith(".json"))) {
    const d = JSON.parse(await readFile(join(dir, f), "utf8"));
    const [lon, lat] = d.centroid as [number, number];
    const dists = SITES.map((s) => ({
      site: s.id,
      d: km(lon, lat, s.lon, s.lat),
    }));
    const near = idw(dists, 1);
    const blend = idw(dists, 2);
    const borrowed = Math.min(...dists.map((x) => x.d)) >= 25;
    for (const s of toSeasons({
      id: d.id,
      start: d.start,
      rain: d.rainChirps,
      et0: d.et0,
    })) {
      const y = yields.get(`${d.name}|${s.year}`);
      if (y === undefined) continue;
      const n = signal(s.rain, near[0]?.site as string);
      const b = blend.map((w) => ({ w: w.w, ...signal(s.rain, w.site) }));
      panel.push({
        d: d.id,
        y: s.year,
        yield: y,
        borrowed,
        onsetNearest: n.onset,
        falsesNearest: n.falses,
        onsetBlend: b.reduce((a, x) => a + x.w * x.onset, 0),
        falsesBlend: b.reduce((a, x) => a + x.w * x.falses, 0),
      });
    }
  }

  const test = (rows: Row[], key: keyof Row, seed: number) => {
    const yA = twoWay(rows.map((p) => ({ d: p.d, y: p.y, v: p.yield })));
    const xA = twoWay(
      rows.map((p) => ({ d: p.d, y: p.y, v: p[key] as number })),
    );
    const years = [...new Set(rows.map((p) => p.y))];
    const rand = mulberry32(seed);
    const boots: number[] = [];
    for (let b = 0; b < 2000; b++) {
      const ix: number[] = [];
      for (const _ of years) {
        const yy = years[Math.floor(rand() * years.length)];
        rows.forEach((p, i) => {
          if (p.y === yy) ix.push(i);
        });
      }
      boots.push(
        corr(
          ix.map((i) => xA[i] as number),
          ix.map((i) => yA[i] as number),
        ),
      );
    }
    const paired = [...boots];
    boots.sort((a, b) => a - b);
    return {
      paired,
      r: r3(corr(xA, yA)),
      ci90: [
        r3(boots[Math.floor(0.05 * boots.length)] as number),
        r3(boots[Math.floor(0.95 * boots.length)] as number),
      ],
    };
  };
  /** Blend minus nearest on the same resamples; negative = blend tracks yield losses better. */
  const diff = (a: { paired: number[] }, b: { paired: number[] }) => {
    const d = b.paired
      .map((x, i) => x - (a.paired[i] as number))
      .sort((x, y) => x - y);
    return [
      r3(d[Math.floor(0.05 * d.length)] as number),
      r3(d[Math.floor(0.95 * d.length)] as number),
    ];
  };
  const suite = (rows: Row[]) => {
    const t = {
      onsetNearest: test(rows, "onsetNearest", 11),
      onsetBlend: test(rows, "onsetBlend", 11),
      falsesNearest: test(rows, "falsesNearest", 12),
      falsesBlend: test(rows, "falsesBlend", 12),
    };
    const strip = ({ paired, ...x }: ReturnType<typeof test>) => x;
    return {
      n: rows.length,
      districts: new Set(rows.map((p) => p.d)).size,
      onsetNearest: strip(t.onsetNearest),
      onsetBlend: strip(t.onsetBlend),
      onsetBlendMinusNearestCi90: diff(t.onsetNearest, t.onsetBlend),
      falsesNearest: strip(t.falsesNearest),
      falsesBlend: strip(t.falsesBlend),
      falsesBlendMinusNearestCi90: diff(t.falsesNearest, t.falsesBlend),
    };
  };
  const out = {
    generated: new Date().toISOString().slice(0, 10),
    note: "Correlation of yield anomalies (district and year means removed) with onset signals; a later onset or more false onsets should mean lower yield (r < 0). Same bootstrap seed for nearest and blend so their intervals are comparable. Predictors fixed before the first run.",
    years: [...new Set(panel.map((p) => p.y))].sort(),
    all: suite(panel),
    borrowedOnly: suite(panel.filter((p) => p.borrowed)),
  };
  await writeFile(
    join(ROOT, "data/processed/portal-yield.json"),
    JSON.stringify(out, null, 1),
  );
  process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);
}

if (import.meta.main) await main();
