/**
 * Agronomic onset at the 5 sample points of each division, 1981–2025, with the Han rule of
 * the division's rule site (its own study site, else the nearest one).
 * Writes data/processed/divisions.json, which the 3D division map reads.
 *
 * Check: in the 4 divisions that hold a study station, the station is point 0 and its onsets
 * must equal the station backtest exactly; the other 4 points show how much places inside one
 * division differ from the station.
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
const JUN20 = seasonIndex("06-20");

interface DivisionFile {
  id: string;
  name: string;
  nameBn: string;
  centroid: [number, number];
  rule: { site: string; calibrated: boolean; distanceKm: number };
  start: string;
  points: {
    lon: number;
    lat: number;
    station: string | null;
    rain: number[];
  }[];
}
interface Backtest {
  sites: Record<
    string,
    { onsets: { chirps: { han: number | null; falseOnsets: number[] }[] } }
  >;
}
type Onset = { han: number | null; falseDays: number };

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[Math.round((s.length - 1) * 0.5)] as number) : null;
};
const hans = (os: Onset[]) =>
  os.flatMap((o) => (o.han === null ? [] : [o.han]));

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
    const start = seasonIndex(params.searchStart);
    let years: number[] = [];
    const onsets: Onset[][] = f.points.map((p) => {
      // ET0 is not used by the onset rule; zeros satisfy the season type.
      const seasons = toSeasons({
        id,
        start: f.start,
        rain: p.rain,
        et0: p.rain.map(() => 0),
      });
      years = seasons.map((s) => s.year);
      return seasons.map((s) => {
        let falseDays = 0;
        const han = scanOnset(s.rain, start, params, () => falseDays++);
        return { han, falseDays };
      });
    });
    assert.equal(years.length, 45, `${id}: ${years.length} seasons`);
    assert.equal(years[0], 1981);

    let check = null;
    if (f.rule.calibrated) {
      const st = bt.sites[f.rule.site]?.onsets.chirps;
      assert(st, `no station backtest for ${f.rule.site}`);
      assert.equal(
        f.points[0]?.station,
        f.rule.site,
        `${id}: point 0 is not the station`,
      );
      // Same rain, same rule: point 0 must reproduce the station backtest exactly.
      onsets[0]?.forEach((o, i) => {
        assert.equal(
          o.han,
          st[i]?.han,
          `${id} ${years[i]}: point 0 onset differs from station`,
        );
        assert.equal(
          o.falseDays,
          st[i]?.falseOnsets.length,
          `${id} ${years[i]}: false days differ`,
        );
      });
      const others = onsets.slice(1);
      check = {
        station: f.rule.site,
        medianStation: median(hans(onsets[0] as Onset[])),
        otherMedians: others.map((os) => median(hans(os))),
        by20Station: (onsets[0] as Onset[]).filter(
          (o) => o.han !== null && o.han <= JUN20,
        ).length,
        by20Others: others
          .flat()
          .filter((o) => o.han !== null && o.han <= JUN20).length,
        othersSeasons: others.flat().length,
      };
    }
    const all = onsets.flat();
    out.push({
      id,
      name: f.name,
      nameBn: f.nameBn,
      centroid: f.centroid,
      rule: f.rule,
      points: f.points.map(({ lon, lat, station }) => ({ lon, lat, station })),
      years,
      onsets,
      check,
    });
    const pm = onsets.map((os) => median(hans(os)));
    process.stdout.write(
      `${f.name.padEnd(11)} rule ${f.rule.site.padEnd(8)} median ${median(hans(all))} (points ${pm.join(", ")}) none ${all.filter((o) => o.han === null).length}/${all.length} false ${Math.round((all.filter((o) => o.falseDays > 0).length / all.length) * 100)}% by20Jun ${Math.round((all.filter((o) => o.han !== null && o.han <= JUN20).length / all.length) * 100)}%\n`,
    );
  }
  await writeFile(
    join(DATA, "divisions.json"),
    JSON.stringify({
      generated: new Date().toISOString().slice(0, 10),
      note: "Han-rule onset at 5 CHIRPS sample points per division. Season day 0 = 1 April. onsets[point][season]. Borrowed rules use the nearest study site's Han (2024) parameters.",
      divisions: out,
    }),
  );
  process.stdout.write("wrote data/processed/divisions.json\n");
}

await main();
