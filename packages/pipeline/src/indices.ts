/**
 * Download large-scale climate-driver indices and write
 * data/processed/indices.json for the analog-predictor experiment.
 *
 *   - ENSO: Oceanic Niño Index (NOAA CPC), 3-month running ERSSTv5 anomaly.
 *     We use FMA (Feb–Apr), which CPC publishes in early May, so it is known
 *     before the first forecast (15 May).
 *   - IOD: Dipole Mode Index from HadISST (NOAA PSL). We use March, published by
 *     early May.
 *   - MJO: Real-time OLR MJO Index, ROMI (NOAA PSL, from 1991). It needs no future
 *     data, so the value on the day before each issue date is genuinely known then.
 *     (The BoM RMM series stopped in Feb 2024.)
 *
 * Montes et al. (2021, Atmos. Sci. Lett. 22:e1069) link earlier Bangladesh onset to
 * negative ENSO and IOD phases; the MJO / boreal-summer intraseasonal oscillation
 * is the main source of 2–4-week monsoon predictability.
 *
 * Usage: node packages/pipeline/src/indices.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT = join(import.meta.dirname, "../../../data/processed/indices.json");
const SOURCES = {
  oni: "https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt",
  dmi: "https://psl.noaa.gov/gcos_wgsp/Timeseries/Data/dmi.had.long.data",
  romi: "https://psl.noaa.gov/mjo/mjoindex/romi.cpcolr.1x.txt",
};
const FIRST = 1981;
const LAST = 2025;

async function getText(url: string): Promise<string> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "monsoonsense-research/0.1" },
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return await res.text();
    } catch (err) {
      if (i >= 4) throw new Error(`GET ${url} failed: ${String(err)}`);
      await new Promise((r) => setTimeout(r, 2000 * i));
    }
  }
}

const inRange = (y: number) => y >= FIRST && y <= LAST;

function parseOni(text: string): Record<number, number> {
  const out: Record<number, number> = {};
  for (const line of text.split("\n")) {
    const [seas, yr, , anom] = line.trim().split(/\s+/);
    const y = Number(yr);
    if (seas === "FMA" && inRange(y)) out[y] = Number(anom);
  }
  return out;
}

function parseDmi(text: string): Record<number, number> {
  const out: Record<number, number> = {};
  for (const line of text.split("\n")) {
    const f = line.trim().split(/\s+/).map(Number);
    const y = f[0] as number;
    // Year rows have 13 numbers: year + 12 months. March is column 3.
    if (f.length === 13 && inRange(y) && (f[3] as number) > -90)
      out[y] = f[3] as number;
  }
  return out;
}

/** ROMI (PC1, PC2) for 1 May – 31 Aug of each year, keyed "MM-DD". */
function parseRomi(text: string): Record<number, Record<string, number[]>> {
  const out: Record<number, Record<string, number[]>> = {};
  for (const line of text.split("\n")) {
    const f = line.trim().split(/\s+/).map(Number);
    if (f.length < 7) continue;
    const [y, m, d, , pc1, pc2] = f as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (!inRange(y) || m < 5 || m > 8) continue;
    const key = `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    out[y] ??= {};
    (out[y] as Record<string, number[]>)[key] = [pc1, pc2];
  }
  return out;
}

const [oniT, dmiT, romiT] = await Promise.all([
  getText(SOURCES.oni),
  getText(SOURCES.dmi),
  getText(SOURCES.romi),
]);
const oni = parseOni(oniT);
const dmi = parseDmi(dmiT);
const romi = parseRomi(romiT);
for (let y = FIRST; y <= LAST; y++) {
  if (oni[y] === undefined) throw new Error(`ONI FMA missing for ${y}`);
  if (dmi[y] === undefined) throw new Error(`DMI March missing for ${y}`);
}
await mkdir(join(OUT, ".."), { recursive: true });
await writeFile(
  OUT,
  JSON.stringify({
    generated: new Date().toISOString().slice(0, 10),
    provenance: {
      oni: { url: SOURCES.oni, use: "FMA anomaly, °C" },
      dmi: { url: SOURCES.dmi, use: "March DMI, °C" },
      romi: {
        url: SOURCES.romi,
        use: "daily PC1, PC2 (1 May – 31 Aug), 1991 onward",
      },
    },
    oni,
    dmi,
    romi,
  }),
);
process.stdout.write(
  `indices: ONI ${Object.keys(oni).length} y, DMI ${Object.keys(dmi).length} y, ROMI ${Object.keys(romi).length} y\n`,
);
