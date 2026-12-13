/**
 * Download daily series for the four study sites and write one validated,
 * provenance-stamped JSON file per site to data/processed/sites/.
 *
 *   - Rainfall (primary): CHIRPS v2.0 daily, 0.05°, via the SERVIR ClimateSERV API
 *     (datatype 0, spatial mean of a 0.05° box centred on the station).
 *   - Rainfall (secondary) + FAO-56 ET0: ERA5 via the Open-Meteo archive API.
 *
 * Usage: node packages/pipeline/src/fetch.ts   (Node ≥ 22.18 strips TS types)
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SITES } from "@monsoonsense/engine";

export const START = "1981-01-01";
export const END = "2025-12-31";
const OUT_DIR = join(import.meta.dirname, "../../../data/processed/sites");
const CLIMATESERV = "https://climateserv.servirglobal.net/api";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson<T>(url: string, tries = 4): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(180_000) });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return (await res.json()) as T;
    } catch (err) {
      if (i >= tries) throw new Error(`GET ${url} failed: ${String(err)}`);
      await sleep(2000 * i);
    }
  }
}

/** All ISO dates from START to END inclusive. */
export function dateAxis(): string[] {
  const out: string[] = [];
  const t1 = Date.parse(`${END}T00:00:00Z`);
  for (let t = Date.parse(`${START}T00:00:00Z`); t <= t1; t += 86_400_000)
    out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

const mdY = (iso: string) =>
  `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;

interface CsPoint {
  date: string; // MM/DD/YYYY
  value: { avg: number };
}

/** CHIRPS daily rainfall for a 0.05° box around (lat, lon). */
function fetchChirps(lat: number, lon: number): Promise<Map<string, number>> {
  const h = 0.025;
  return fetchChirpsArea({
    type: "Polygon",
    coordinates: [
      [
        [lon - h, lat - h],
        [lon + h, lat - h],
        [lon + h, lat + h],
        [lon - h, lat + h],
        [lon - h, lat - h],
      ],
    ],
  });
}

/**
 * One ClimateSERV job: the daily mean of `datatype` over a GeoJSON polygon, begin..end
 * (ISO dates, at most 20 years). Datatypes used here: 0 = CHIRPS v2.0 daily,
 * 227 = IMERG V07 Early (≈4 h latency), 226 = IMERG V07 Late (≈14 h).
 * Missing days come back negative (−9999) and are dropped.
 */
export async function climateServArea(
  datatype: number,
  shape: object,
  begin: string,
  end: string,
  label = "",
): Promise<Map<string, number>> {
  const q = new URLSearchParams({
    datatype: String(datatype),
    begintime: mdY(begin),
    endtime: mdY(end),
    intervaltype: "0",
    operationtype: "5",
    geometry: JSON.stringify(shape),
  });
  const [id] = await getJson<string[]>(
    `${CLIMATESERV}/submitDataRequest/?${q}`,
  );
  for (let i = 0; ; i++) {
    const [p] = await getJson<number[]>(
      `${CLIMATESERV}/getDataRequestProgress/?id=${id}`,
    );
    if (p === 100) break;
    if (p === -1 || i > 200) throw new Error(`ClimateSERV job ${id} failed`);
    await sleep(3000);
  }
  const res = await getJson<{ data: CsPoint[] }>(
    `${CLIMATESERV}/getDataFromRequest/?id=${id}`,
  );
  const out = new Map<string, number>();
  for (const d of res.data) {
    if (!(d.value.avg >= 0)) continue;
    const [m, day, y] = d.date.split("/");
    out.set(`${y}-${m}-${day}`, d.value.avg);
  }
  process.stdout.write(
    `  ClimateSERV ${datatype} ${label}${begin}..${end}: ${out.size} days\n`,
  );
  return out;
}

/** CHIRPS daily rainfall averaged over a GeoJSON (Multi)Polygon, START..END. */
export async function fetchChirpsArea(
  shape: object,
  label = "",
): Promise<Map<string, number>> {
  const chunks: [string, string][] = [
    ["1981-01-01", "2000-12-31"],
    ["2001-01-01", "2020-12-31"],
    ["2021-01-01", END],
  ];
  const out = new Map<string, number>();
  for (const [a, b] of chunks)
    for (const [k, v] of await climateServArea(0, shape, a, b, label))
      out.set(k, v);
  return out;
}

interface OpenMeteo {
  daily: {
    time: string[];
    precipitation_sum: (number | null)[];
    et0_fao_evapotranspiration: (number | null)[];
  };
}

async function fetchEra5(lat: number, lon: number) {
  const q = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    start_date: START,
    end_date: END,
    daily: "precipitation_sum,et0_fao_evapotranspiration",
    models: "era5",
    timezone: "Asia/Dhaka",
  });
  const r = await getJson<OpenMeteo>(
    `https://archive-api.open-meteo.com/v1/archive?${q}`,
  );
  const rain = new Map<string, number>();
  const et0 = new Map<string, number>();
  r.daily.time.forEach((t, i) => {
    const p = r.daily.precipitation_sum[i];
    const e = r.daily.et0_fao_evapotranspiration[i];
    if (p != null) rain.set(t, p);
    if (e != null) et0.set(t, e);
  });
  return { rain, et0 };
}

const round1 = (x: number) => Math.round(x * 10) / 10;

/** Align to the date axis; small gaps (≤ 3 days) are linearly filled, longer gaps fail loudly. */
export function align(axis: string[], m: Map<string, number>, label: string) {
  const v: (number | null)[] = axis.map((d) => m.get(d) ?? null);
  let filled = 0;
  for (let i = 0; i < v.length; i++) {
    if (v[i] !== null) continue;
    let j = i;
    while (j < v.length && v[j] === null) j++;
    if (j - i > 3 || i === 0 || j === v.length)
      throw new Error(`${label}: gap of ${j - i} days at ${axis[i]}`);
    const a = v[i - 1] as number;
    const b = v[j] as number;
    for (let k = i; k < j; k++)
      v[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1);
    filled += j - i;
    i = j;
  }
  for (const x of v)
    if ((x as number) < 0 || (x as number) > 600)
      throw new Error(`${label}: value out of range: ${x}`);
  return { values: (v as number[]).map(round1), filled };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const axis = dateAxis();
  const accessed = new Date().toISOString().slice(0, 10);
  for (const s of SITES) {
    process.stdout.write(`${s.name} (${s.lat}, ${s.lon})\n`);
    const [chirps, era5] = await Promise.all([
      fetchChirps(s.lat, s.lon),
      fetchEra5(s.lat, s.lon),
    ]);
    const rc = align(axis, chirps, `${s.id} CHIRPS`);
    const re = align(axis, era5.rain, `${s.id} ERA5 rain`);
    const et = align(axis, era5.et0, `${s.id} ERA5 ET0`);
    const file = {
      id: s.id,
      start: START,
      end: END,
      units: "mm/day",
      rainChirps: rc.values,
      rainEra5: re.values,
      et0: et.values,
      provenance: {
        accessed,
        rainChirps: {
          dataset: "CHIRPS v2.0 daily, 0.05°",
          citation:
            "Funk et al. (2015) Sci. Data 2:150066, doi:10.1038/sdata.2015.66",
          license: "CC BY 4.0 (UCSB Climate Hazards Center)",
          access:
            "SERVIR ClimateSERV API, datatype 0, mean over a 0.05° box at the station",
          gapFilledDays: rc.filled,
        },
        rainEra5: {
          dataset: "ERA5 reanalysis daily precipitation_sum",
          citation:
            "Hersbach et al. (2020) QJRMS 146:1999-2049; Zippenfenig (2023) Open-Meteo",
          license: "CC BY 4.0 (Copernicus / Open-Meteo)",
          access:
            "archive-api.open-meteo.com, models=era5, timezone Asia/Dhaka",
          gapFilledDays: re.filled,
        },
        et0: {
          dataset: "ERA5 FAO-56 Penman-Monteith reference ET0",
          license: "CC BY 4.0 (Copernicus / Open-Meteo)",
          access: "archive-api.open-meteo.com et0_fao_evapotranspiration",
          gapFilledDays: et.filled,
        },
      },
    };
    await writeFile(join(OUT_DIR, `${s.id}.json`), JSON.stringify(file));
    process.stdout.write(`  wrote ${s.id}.json (${axis.length} days)\n`);
  }
}

// Run only when called directly, so fetch-divisions.ts can reuse the CHIRPS client.
if (import.meta.main) await main();
