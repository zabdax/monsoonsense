/**
 * Archived CHIRPS-GEFS precipitation forecasts for the four study sites (task S-3).
 *
 * ClimateSERV datatype 32 ("CHIRPS-GEFS forecast, mean"): for each issue date, the
 * GEFS 10-day forecast total, bias-corrected to CHIRPS and downscaled to 0.05°
 * (Harrison et al. 2022, Sci. Data 9:375). We checked the convention on Rajshahi 2001 and 2015:
 * the value on date D correlates best with observed CHIRPS rain on D … D + 9
 * (r ≈ 0.78–0.81, mean ratio ≈ 1), so it is the total for the 10 days starting
 * on the issue date. Only 1 April – 31 August is kept.
 *
 * Usage: node packages/pipeline/src/fetch-gefs.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SITES } from "@monsoonsense/engine";

const OUT_DIR = join(import.meta.dirname, "../../../data/processed/gefs");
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

interface CsPoint {
  date: string;
  value: { avg: number };
}

async function fetchGefs(lat: number, lon: number) {
  const h = 0.025;
  const geometry = JSON.stringify({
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
  const out: Record<string, number> = {};
  for (const [a, b] of [
    ["01/01/2000", "12/31/2012"],
    ["01/01/2013", "12/31/2025"],
  ] as const) {
    const q = new URLSearchParams({
      datatype: "32",
      begintime: a,
      endtime: b,
      intervaltype: "0",
      operationtype: "5",
      geometry,
    });
    const [id] = await getJson<string[]>(
      `${CLIMATESERV}/submitDataRequest/?${q}`,
    );
    for (let i = 0; ; i++) {
      const [p] = await getJson<number[]>(
        `${CLIMATESERV}/getDataRequestProgress/?id=${id}`,
      );
      if (p === 100) break;
      if (p === -1 || i > 300) throw new Error(`ClimateSERV job ${id} failed`);
      await sleep(3000);
    }
    const res = await getJson<{ data: CsPoint[] }>(
      `${CLIMATESERV}/getDataFromRequest/?id=${id}`,
    );
    for (const d of res.data) {
      const [m, day, y] = d.date.split("/");
      const mm = Number(m);
      if (d.value.avg < 0 || d.value.avg > 2000 || mm < 4 || mm > 8) continue;
      out[`${y}-${m}-${day}`] = Math.round(d.value.avg * 10) / 10;
    }
  }
  return out;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  for (const s of SITES) {
    const values = await fetchGefs(s.lat, s.lon);
    const years = new Map<string, number>();
    for (const k of Object.keys(values))
      years.set(k.slice(0, 4), (years.get(k.slice(0, 4)) ?? 0) + 1);
    await writeFile(
      join(OUT_DIR, `${s.id}.json`),
      JSON.stringify({
        id: s.id,
        lead: 10,
        units: "mm per 10 days, starting on the issue date",
        provenance: {
          accessed: new Date().toISOString().slice(0, 10),
          dataset:
            "CHIRPS-GEFS 10-day forecast (GEFS mean, bias-corrected to CHIRPS, 0.05°)",
          citation:
            "Harrison et al. (2022) Sci. Data 9:375, doi:10.1038/s41597-022-01468-2",
          access:
            "SERVIR ClimateSERV API, datatype 32, mean over a 0.05° box at the station; 1 Apr–31 Aug kept",
          daysPerYear: Object.fromEntries(years),
        },
        values,
      }),
    );
    process.stdout.write(
      `${s.id}: ${Object.keys(values).length} issue days, years ${[...years.keys()].join(",")}\n`,
    );
  }
}

if (import.meta.main) await main();
