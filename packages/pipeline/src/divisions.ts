/**
 * Agronomic onset for each of the 8 divisions, 1981–2025, from division-mean CHIRPS rain
 * and the Han rule of the division's rule site (its own study site, else the nearest one).
 * Writes data/processed/divisions.json, which the 3D division map reads.
 *
 * Also checks the area-average against the station: for the 4 divisions that hold a
 * study site, it compares the division's onsets with that site's station onsets.
 *
 * Usage: node packages/pipeline/src/divisions.ts   (after fetch-divisions.ts)
 */
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  HAN2024_PARAMS,
  type OnsetParams,
  scanOnset,
  seasonIndex,
  toSeasons,
} from "@monsoonsense/engine";

const ROOT = join(import.meta.dirname, "../../..");
const DATA = join(ROOT, "data/processed");
const IDS = [
  "rangpur",
  "rajshahi",
  "mymensingh",
  "sylhet",
  "dhaka",
  "khulna",
  "barishal",
  "chattogram",
];

interface DivisionFile {
  id: string;
  name: string;
  nameBn: string;
  centroid: [number, number];
  rule: { site: string; calibrated: boolean; distanceKm: number };
  start: string;
  rainChirps: number[];
  provenance: unknown;
}
interface Backtest {
  sites: Record<
    string,
    { years: number[]; onsets: { chirps: { han: number | null }[] } }
  >;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[Math.round((s.length - 1) * 0.5)] as number) : null;
};

async function main() {
  const bt = JSON.parse(
    await readFile(join(DATA, "backtest.json"), "utf8"),
  ) as Backtest;
  const out = [];
  for (const id of IDS) {
    const f = JSON.parse(
      await readFile(join(DATA, "divisions", `${id}.json`), "utf8"),
    ) as DivisionFile;
    const params = HAN2024_PARAMS[f.rule.site] as OnsetParams;
    assert(params, `no Han params for ${f.rule.site}`);
    // ET0 is not used by the onset rule; zeros satisfy the season type.
    const seasons = toSeasons({
      id,
      start: f.start,
      rain: f.rainChirps,
      et0: f.rainChirps.map(() => 0),
    });
    const start = seasonIndex(params.searchStart);
    const onsets = seasons.map((s) => {
      let falseDays = 0;
      const han = scanOnset(s.rain, start, params, () => falseDays++);
      return { han, falseDays };
    });
    const years = seasons.map((s) => s.year);
    assert.equal(years.length, 45, `${id}: ${years.length} seasons`);
    assert.equal(years[0], 1981);

    // Area-average vs station, where a station exists.
    let check = null;
    if (f.rule.calibrated) {
      const st = bt.sites[f.rule.site];
      assert(st, `no station backtest for ${f.rule.site}`);
      const stationHan = st.onsets.chirps.map((o) => o.han);
      const pairs = onsets
        .map((o, i) => [o.han, stationHan[i]] as const)
        .filter(
          (p): p is readonly [number, number] => p[0] !== null && p[1] !== null,
        );
      const by20 = (xs: (number | null)[]) =>
        xs.filter((h) => h !== null && h <= seasonIndex("06-20")).length;
      check = {
        station: f.rule.site,
        bothOnset: pairs.length,
        within7Days: pairs.filter(([a, b]) => Math.abs(a - b) <= 7).length,
        medianDivision: median(
          onsets.flatMap((o) => (o.han === null ? [] : [o.han])),
        ),
        medianStation: median(
          stationHan.flatMap((h) => (h === null ? [] : [h])),
        ),
        by20JunDivision: by20(onsets.map((o) => o.han)),
        by20JunStation: by20(stationHan),
      };
    }
    out.push({
      id,
      name: f.name,
      nameBn: f.nameBn,
      centroid: f.centroid,
      rule: f.rule,
      years,
      onsets,
      check,
    });
    process.stdout.write(
      `${f.name.padEnd(11)} rule ${f.rule.site.padEnd(8)} median ${median(onsets.flatMap((o) => (o.han === null ? [] : [o.han])))} none ${onsets.filter((o) => o.han === null).length}` +
        (check
          ? ` | station median ${check.medianStation}, within 7 days ${check.within7Days}/${check.bothOnset}, by 20 Jun ${check.by20JunDivision} vs ${check.by20JunStation}`
          : "") +
        "\n",
    );
  }
  await writeFile(
    join(DATA, "divisions.json"),
    JSON.stringify({
      generated: new Date().toISOString().slice(0, 10),
      note: "Han-rule onset on division-mean CHIRPS rain. Season day 0 = 1 April. Borrowed rules use the nearest study site's Han (2024) parameters.",
      divisions: out,
    }),
  );
  process.stdout.write("wrote data/processed/divisions.json\n");
}

await main();
