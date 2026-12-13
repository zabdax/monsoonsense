/**
 * Live farmer advice: this season's rain so far, run through exactly the method the
 * farmer portal replays for 2025 (portal.ts), for all 64 districts.
 *
 *   p = P(agronomic onset, Han et al. 2024 rule, by the end of the issue week),
 *   k = 10 analog ensemble (CONFIG.analog), library = every complete past season.
 *   keep = round(10 · p). Weeks and thresholds are the ones the hindcast tested:
 *   issues 1 June … 13 July, plant ≥ 6, get ready 4–5, else wait.
 *
 * Rain this season (district polygon means, the same shapes as the 1981–2025 record):
 *   1. CHIRPS v2.0 daily via ClimateSERV (datatype 0): the record's own source. Its
 *      preliminary data lag 2–7 days (published 2 days after each pentad).
 *   2. IMERG V07 Early via ClimateSERV (datatype 227, ≈4 h latency) fills the days
 *      CHIRPS has not reached yet. These days are flagged `provisional`.
 *   CHIRPS v2.0 production ends with December 2026 data: from the 2027 season the
 *   record and this script must move to CHIRPS v3 (docs/research/live-mode-2026-12.md).
 *
 * Each past week is computed with only the rain known on its issue day, as it would
 * have been issued. The current week also uses the days after its issue day.
 * A 7-day rain outlook (Open-Meteo, GFS/ECMWF blend, not part of the tested method)
 * is attached per district for display only.
 *
 * Usage:
 *   node packages/pipeline/src/live.ts                  # today (Asia/Dhaka) → data/processed/live.json
 *   node packages/pipeline/src/live.ts --asof 2025-06-24 --replay --out live-test.json
 *       # rebuild a past day from the archive, no network: tests the whole path
 *   add --only <district-id> to run one district
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  analogForecast,
  HAN2024_PARAMS,
  type OnsetParams,
  onsetCdf,
  SEASON_LENGTH,
  type Season,
  seasonDate,
  seasonIndex,
  toSeasons,
} from "@monsoonsense/engine";
import { CONFIG } from "./backtest.ts";
import { climateServArea } from "./fetch.ts";
import { SHAPES } from "./fetch-districts.ts";

const ROOT = join(import.meta.dirname, "../../..");
const WEEK = 7;
/** Longest run of missing days we interpolate; more and the district is marked stale. */
const MAX_GAP = 3;

const arg = (k: string) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const dhakaToday = () =>
  new Date(Date.now() + 6 * 3_600_000).toISOString().slice(0, 10);
const addDays = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000)
    .toISOString()
    .slice(0, 10);
const r1 = (x: number) => Math.round(x * 10) / 10;

interface PortalMeta {
  issues: number[];
  farKm: number;
  hindcast: unknown;
  divisions: Record<string, [string, string]>;
  sites: Record<string, [string, string]>;
  method: string;
  districts: {
    id: string;
    en: string;
    bn: string;
    division: string;
    rules: { site: string; weight: number; km: number }[];
    ownRule: boolean;
    far: boolean;
  }[];
}

/** Rain from 1 April to `last` (inclusive) as one array, plus where each part came from. */
async function seasonRain(
  shape: { ring: [number, number][]; hull: [number, number][] },
  year: number,
  last: string,
  label: string,
) {
  const begin = `${year}-04-01`;
  const poly = (r: [number, number][]) => ({
    type: "Polygon",
    coordinates: [r],
  });
  // ClimateSERV rejects some simplified coastlines: fall back to the hull, as the record did.
  const get = async (dt: number, a: string, b: string) => {
    try {
      return await climateServArea(dt, poly(shape.ring), a, b, label);
    } catch {
      return await climateServArea(dt, poly(shape.hull), a, b, label);
    }
  };
  const chirps = await get(0, begin, last);
  const chirpsLast = [...chirps.keys()].sort().at(-1) ?? addDays(begin, -1);
  const imerg =
    chirpsLast < last
      ? await get(227, addDays(chirpsLast, 1), last)
      : new Map();
  const days: (number | null)[] = [];
  const provisional: string[] = [];
  for (let d = begin; d <= last; d = addDays(d, 1)) {
    if (chirps.has(d)) days.push(chirps.get(d) as number);
    else if (imerg.has(d)) {
      days.push(imerg.get(d) as number);
      provisional.push(d);
    } else days.push(null);
  }
  return {
    days,
    chirpsLast: chirps.size ? chirpsLast : null,
    provisional,
  };
}

/** Interpolate short gaps; returns the number of usable leading days (stops at a long gap or trailing nulls). */
function fillGaps(v: (number | null)[]): number {
  let n = v.length;
  while (n > 0 && v[n - 1] === null) n--;
  for (let i = 0; i < n; i++) {
    if (v[i] !== null) continue;
    let j = i;
    while (j < n && v[j] === null) j++;
    if (j - i > MAX_GAP || i === 0) return i;
    const a = v[i - 1] as number;
    const b = v[j] as number;
    for (let k = i; k < j; k++)
      v[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1);
    i = j;
  }
  return n;
}

/** 7-day rain forecast for every district centroid in one request. */
async function outlook(centroids: [number, number][]) {
  const q = new URLSearchParams({
    latitude: centroids.map((c) => c[1]).join(","),
    longitude: centroids.map((c) => c[0]).join(","),
    daily: "precipitation_sum",
    forecast_days: "7",
    timezone: "Asia/Dhaka",
  });
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, {
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    type Day = {
      daily: { time: string[]; precipitation_sum: (number | null)[] };
    };
    // One location comes back as an object, several as a list.
    const raw = (await res.json()) as Day | Day[];
    const j = Array.isArray(raw) ? raw : [raw];
    return {
      from: j[0]?.daily.time[0] ?? null,
      mm: j.map((x) => x.daily.precipitation_sum.map((p) => r1(p ?? 0))),
    };
  } catch (err) {
    process.stdout.write(`outlook failed (kept out): ${String(err)}\n`);
    return null;
  }
}

async function main() {
  const replay = process.argv.includes("--replay");
  const asOf = arg("--asof") ?? dhakaToday();
  const out = arg("--out") ?? join(ROOT, "data/processed/live.json");
  const year = Number(asOf.slice(0, 4));
  const today = seasonIndex(asOf.slice(5));
  const portal = JSON.parse(
    await readFile(join(ROOT, "data/processed/portal.json"), "utf8"),
  ) as PortalMeta;
  // --only <id>: one district, for testing the network path quickly.
  const only = arg("--only");
  if (only) portal.districts = portal.districts.filter((d) => d.id === only);
  const issues = CONFIG.issues;
  const first = issues[0] as number;
  const lastIssue = issues.at(-1) as number;

  const base = {
    generated: new Date().toISOString(),
    asOf,
    season: year,
    issues,
    farKm: portal.farKm,
    hindcast: portal.hindcast,
    divisions: portal.divisions,
    sites: portal.sites,
  };
  // Before the first tested week there is nothing honest to say yet; from September
  // on, the season is over and the page waits for next year's (it shows the replay).
  const offSeason = today >= seasonIndex("09-01");
  if (today < first - WEEK || offSeason) {
    await writeFile(
      out,
      JSON.stringify({
        ...base,
        season: offSeason ? year + 1 : year,
        mode: "preseason",
        districts: [],
      }),
    );
    process.stdout.write(`${asOf}: pre-season, wrote ${out}\n`);
    return;
  }
  // After the last tested week the advice stops changing; keep showing the final weeks.
  const mode = today > lastIssue + 2 * WEEK ? "postseason" : "live";
  // Data are complete up to yesterday (today's rain is still falling).
  const last = seasonDate(year, Math.min(today, lastIssue + WEEK) - 1);

  const shapes = JSON.parse(await readFile(SHAPES, "utf8")) as {
    districts: {
      id: string;
      centroid: [number, number];
      ring: [number, number][];
      hull: [number, number][];
    }[];
  };
  const shapeOf = new Map(shapes.districts.map((d) => [d.id, d]));

  const results: Record<string, unknown>[] = new Array(portal.districts.length);
  let chirpsThrough: string | null = null;
  let provisionalFrom: string | null = null;
  let next = 0;
  const worker = async () => {
    for (;;) {
      const k = next++;
      const meta = portal.districts[k];
      if (!meta) return;
      const arch = JSON.parse(
        await readFile(
          join(ROOT, `data/processed/districts/${meta.id}.json`),
          "utf8",
        ),
      );
      const all = toSeasons({
        id: meta.id,
        start: arch.start,
        rain: arch.rainChirps,
        et0: arch.et0,
      });
      const library = all.filter((s) => s.year < year);
      let days: (number | null)[];
      let provisional: string[] = [];
      if (replay) {
        const s = all.find((x) => x.year === year);
        if (!s) throw new Error(`${year} is not in the archive: drop --replay`);
        days = s.rain.slice(0, seasonIndex(last.slice(5)) + 1);
      } else {
        const shape = shapeOf.get(meta.id);
        if (!shape)
          throw new Error(
            `no shape for ${meta.id}: run fetch-districts --shapes`,
          );
        const r = await seasonRain(shape, year, last, `${meta.id} `);
        days = r.days;
        provisional = r.provisional;
        if (r.chirpsLast && (!chirpsThrough || r.chirpsLast < chirpsThrough))
          chirpsThrough = r.chirpsLast;
        const p0 = provisional[0];
        if (p0 && (!provisionalFrom || p0 < provisionalFrom))
          provisionalFrom = p0;
      }
      const known = fillGaps(days);
      const rain = new Array<number>(SEASON_LENGTH).fill(0);
      for (let i = 0; i < known; i++) rain[i] = r1(days[i] as number);
      const target: Season = {
        year,
        rain,
        et0: new Array<number>(SEASON_LENGTH).fill(4),
      };
      const weights = meta.rules.map((r) => ({ site: r.site, w: r.weight }));
      // A week is shown once its issue day has passed and the rain up to it is known.
      const keep: number[] = [];
      for (const issue of issues) {
        if (issue > today || issue > known) break;
        const current = issue + WEEK > today;
        const lead = current ? Math.max(0, known - issue) : 0;
        const p = weights.reduce((a, x) => {
          const f = analogForecast(
            target,
            library,
            issue,
            HAN2024_PARAMS[x.site] as OnsetParams,
            { ...CONFIG.analog, perfectLead: lead },
          );
          return a + x.w * (onsetCdf(f, [issue + WEEK - 1])[0] as number);
        }, 0);
        keep.push(Math.round(10 * p));
      }
      results[k] = {
        ...meta,
        observed2025: null,
        keep,
        rainSoFar: r1(rain.slice(0, known).reduce((a, b) => a + b, 0)),
        dataThrough: known ? seasonDate(year, known - 1) : null,
        stale: known < Math.min(today, lastIssue + WEEK) - MAX_GAP - 4,
      };
      process.stdout.write(`${meta.id}(${keep.join(",")}) `);
    }
  };
  await Promise.all(Array.from({ length: replay ? 1 : 4 }, worker));

  // The outlook is today's forecast: only meaningful when running for today.
  const fc =
    replay || asOf !== dhakaToday()
      ? null
      : await outlook(
          portal.districts.map(
            (d) => shapeOf.get(d.id)?.centroid ?? [90.4, 23.8],
          ),
        );
  if (fc) for (const [i, r] of results.entries()) r.outlook = fc.mm[i];

  const current = Math.max(0, issues.filter((i) => i <= today).length - 1);
  await writeFile(
    out,
    JSON.stringify({
      ...base,
      mode,
      replay,
      current,
      dataThrough: { chirps: replay ? last : chirpsThrough, all: last },
      provisionalFrom,
      outlookFrom: fc?.from ?? null,
      method: `${portal.method} Live: rain so far this season (CHIRPS v2.0, newest days IMERG V07 Early, flagged provisional), library 1981–${year - 1}.`,
      sources: [
        "CHIRPS v2.0 daily (Funk et al. 2015, CC BY 4.0) via SERVIR ClimateSERV",
        "IMERG V07 Early (NASA GPM) via SERVIR ClimateSERV",
        "7-day outlook: Open-Meteo forecast API (CC BY 4.0)",
      ],
      districts: results,
    }),
  );
  process.stdout.write(`\n${mode} ${asOf}: wrote ${out}\n`);
}

if (import.meta.main) await main();
