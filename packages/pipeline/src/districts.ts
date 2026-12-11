/**
 * Steps B and C of docs/research/weakness-to-strength-2026-12.md, for all 64 districts.
 *
 *  C  National map: onset climatology, field-readiness skill, decision losses and
 *     the "who benefits" farmer-type analysis per district (1981–2025, LOYO).
 *  B  Yield validation: does the model's simulated Aman loss explain observed
 *     district Aman yield anomalies, 2015–2023 (BRRI/BBS panel, Mendeley h94z4ftts2)?
 *
 * Each district borrows the onset parameters of the nearest study site (Han et al. 2024).
 *
 * Usage (after fetch-districts.ts; the yield CSV in data/raw/yields):
 *   node packages/pipeline/src/districts.ts --shard 0/4   (run 4 shards in parallel)
 *   node packages/pipeline/src/districts.ts --merge
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  bayesSowingDay,
  computeReadiness,
  DEFAULT_FARM,
  dayOfYear,
  HAN2024_PARAMS,
  mulberry32,
  type OnsetParams,
  pondingFor,
  readinessOutcomes,
  type Season,
  scanOnset,
  seasonDate,
  seasonIndex,
  simulateSeason,
  toSeasons,
} from "@monsoonsense/engine";
import { CONFIG, farmFor, r1, r3, whoBenefits } from "./backtest.ts";

const ROOT = join(import.meta.dirname, "../../..");
const IN = join(ROOT, "data/processed/districts");
const TMP = join(ROOT, "data/processed/.districts-out");
const YIELDS = join(
  ROOT,
  "data/raw/yields/x/Growing_Season_Climate_Rice_Bangladesh_Replication/Rice_Yield_2015_2024_Audited.csv",
);

interface DistrictFile {
  id: string;
  name: string;
  shapeID: string;
  centroid: [number, number];
  rule: { site: string; hasStation: boolean; distanceKm: number };
  start: string;
  rainChirps: number[];
  et0: number[];
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[(s.length - 1) >> 1] as number) : null;
};

/** Everything for one district (the slow part). */
function analyse(d: DistrictFile) {
  const seasons = toSeasons({
    id: d.id,
    start: d.start,
    rain: d.rainChirps,
    et0: d.et0,
  });
  const onset = HAN2024_PARAMS[d.rule.site] as OnsetParams;
  const start = seasonIndex(onset.searchStart);
  let withFalse = 0;
  const onsets = seasons.map((s) => {
    let f = 0;
    const i = scanOnset(s.rain, start, onset, () => f++);
    if (f > 0) withFalse++;
    return i;
  });
  const doy = onsets.flatMap((x, k) =>
    x === null ? [] : [dayOfYear(seasonDate(seasons[k]?.year as number, x))],
  );

  const readiness = {
    lowland: computeReadiness(
      seasons,
      CONFIG.readinessFrom,
      CONFIG.readinessTo,
      farmFor("lowland"),
      CONFIG.readinessEnsemble,
    ),
    upland: computeReadiness(
      seasons,
      CONFIG.readinessFrom,
      CONFIG.readinessTo,
      farmFor("upland"),
      CONFIG.readinessEnsemble,
    ),
  };
  // Readiness Brier skill vs static climatology (lowland field).
  const obs = seasons.map((s) =>
    readinessOutcomes(
      s,
      farmFor("lowland"),
      CONFIG.readinessFrom,
      CONFIG.readinessTo,
    ),
  );
  let bsF = 0;
  let bsC = 0;
  let base = 0;
  let n = 0;
  obs.forEach((oy, i) => {
    oy.forEach((o, t) => {
      let st = 0;
      obs.forEach((oj, j) => {
        if (j !== i) st += oj[t] as number;
      });
      st /= obs.length - 1;
      const p = readiness.lowland[i]?.analog[t] as number;
      bsF += (p - o) ** 2;
      bsC += (st - o) ** 2;
      base += 1 - o;
      n++;
    });
  });

  // Decision losses, lowland and upland, default economics.
  const decisions = Object.fromEntries(
    (["lowland", "upland"] as const).map((field) => {
      const farm = farmFor(field);
      const ponding = seasons.map((s) => pondingFor(s, farm));
      const mean = (sow: (s: Season, i: number) => number) =>
        r1(
          seasons.reduce(
            (a, s, i) =>
              a + simulateSeason(sow(s, i), farm, ponding[i] ?? []).loss,
            0,
          ) / seasons.length,
        );
      return [
        field,
        {
          fixed0615: mean(() => seasonIndex("06-15")),
          fixed0701: mean(() => seasonIndex("07-01")),
          forecastBayes: mean((s) =>
            bayesSowingDay(
              s,
              seasons.filter((x) => x.year !== s.year),
              CONFIG.readinessFrom,
              seasonIndex("07-15"),
              farm,
              CONFIG.bayes,
            ),
          ),
        },
      ];
    }),
  );

  const who = whoBenefits(seasons, readiness) as {
    field: string;
    probabilistic: { value: number; lo: number };
    broadcast: { value: number; lo: number };
  }[];
  const share = (f: (w: (typeof who)[number]) => boolean) =>
    r3(who.filter(f).length / who.length);

  // Yearly model outputs for the yield validation (lowland, BR11-type, 15 June nursery).
  const upland = farmFor("upland");
  const [jul, oct] = [seasonIndex("07-01"), seasonIndex("10-01")];
  const yearly = seasons.map((s, i) => {
    const ou = simulateSeason(
      seasonIndex("06-15"),
      upland,
      pondingFor(s, upland),
    );
    let rx5 = 0;
    let heavy = 0;
    for (let d = jul; d < oct; d++) {
      if ((s.rain[d] as number) >= 50) heavy++;
      if (d + 5 <= oct)
        rx5 = Math.max(
          rx5,
          s.rain.slice(d, d + 5).reduce((x, y) => x + y, 0),
        );
    }
    const o = simulateSeason(
      seasonIndex("06-15"),
      DEFAULT_FARM,
      pondingFor(s, DEFAULT_FARM),
    );
    const sum = (a: string, b: string) =>
      s.rain.slice(seasonIndex(a), seasonIndex(b)).reduce((x, y) => x + y, 0);
    return {
      year: s.year,
      loss: r1(o.loss),
      lossUpland: r1(ou.loss),
      rx5day: r1(rx5),
      heavyDays: heavy,
      stressLoss: r1(o.stressLoss),
      failure: o.failure,
      onset: onsets[i] ?? null,
      rainJJAS: r1(sum("06-01", "10-01")),
      rainASO: r1(sum("08-01", "11-01")),
    };
  });

  return {
    id: d.id,
    name: d.name,
    shapeID: d.shapeID,
    centroid: d.centroid,
    rule: d.rule,
    onset: {
      medianDoy: median(doy),
      noOnset: onsets.filter((x) => x === null).length,
      falseOnsetShare: r3(withFalse / seasons.length),
    },
    // Undefined where sowing never fails in the record (static climatology is perfect).
    readinessBss: bsC > 0 ? r3(1 - bsF / bsC) : null,
    failureBaseRate: r3(base / n),
    decisions,
    whoBenefits: {
      types: who.length,
      broadcastLoss: share((w) => w.broadcast.value < 0),
      probabilisticLoss: share((w) => w.probabilistic.value < 0),
      probabilisticSignificant: share((w) => w.probabilistic.lo > 0),
      uplandProbabilisticGain: r1(
        who
          .filter((w) => w.field === "upland")
          .reduce((a, w) => a + w.probabilistic.value, 0) /
          Math.max(1, who.filter((w) => w.field === "upland").length),
      ),
    },
    yearly,
  };
}

type Result = ReturnType<typeof analyse>;

/** Pearson correlation. */
export const corr = (a: number[], b: number[]) => {
  const ma = a.reduce((x, y) => x + y, 0) / a.length;
  const mb = b.reduce((x, y) => x + y, 0) / b.length;
  let c = 0;
  let va = 0;
  let vb = 0;
  a.forEach((x, i) => {
    c += (x - ma) * ((b[i] as number) - mb);
    va += (x - ma) ** 2;
    vb += ((b[i] as number) - mb) ** 2;
  });
  return c / Math.sqrt(va * vb);
};

/**
 * Two-way fixed-effects anomalies: remove each district's mean and each year's
 * national mean (so technology trends and countrywide shocks drop out), leaving
 * "which districts did worse than usual in a given year".
 */
export function twoWay(rows: { d: string; y: number; v: number }[]) {
  const dm = new Map<string, number[]>();
  const ym = new Map<number, number[]>();
  for (const r of rows) {
    dm.set(r.d, [...(dm.get(r.d) ?? []), r.v]);
    ym.set(r.y, [...(ym.get(r.y) ?? []), r.v]);
  }
  const m = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const g = m(rows.map((r) => r.v));
  return rows.map(
    (r) => r.v - m(dm.get(r.d) as number[]) - m(ym.get(r.y) as number[]) + g,
  );
}
const oneWay = (rows: { d: string; y: number; v: number }[]) => {
  const dm = new Map<string, number[]>();
  for (const r of rows) dm.set(r.d, [...(dm.get(r.d) ?? []), r.v]);
  const m = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  return rows.map((r) => r.v - m(dm.get(r.d) as number[]));
};

async function yieldValidation(results: Result[]) {
  if (!existsSync(YIELDS)) return null;
  const lines = (await readFile(YIELDS, "utf8")).trim().split(/\r?\n/);
  const head = (lines[0] as string).split(",");
  const col = (k: string) => head.indexOf(k);
  // The CSV has quoted fields with commas only after the columns we need.
  const rows = lines.slice(1).map((l) => l.split(","));
  const byName = new Map(results.map((r) => [r.name, r]));
  const panel: {
    d: string;
    y: number;
    yield: number;
    loss: number;
    stress: number;
    jjas: number;
    aso: number;
    upland: number;
    rx5: number;
    heavy: number;
  }[] = [];
  for (const r of rows) {
    if (r[col("crop")] !== "Aman") continue;
    const dist = byName.get(r[col("district_climate")] as string);
    const year = Number(r[col("year_start")]);
    const y = Number(r[col("yield_t_ha")]);
    const m = dist?.yearly.find((x) => x.year === year);
    if (!dist || !m || !Number.isFinite(y)) continue;
    panel.push({
      d: dist.id,
      y: year,
      yield: y,
      loss: m.loss,
      stress: m.stressLoss,
      jjas: m.rainJJAS,
      aso: m.rainASO,
      upland: m.lossUpland,
      rx5: m.rx5day,
      heavy: m.heavyDays,
    });
  }
  const years = [...new Set(panel.map((p) => p.y))].sort();
  const test = (
    key: "loss" | "stress" | "jjas" | "aso" | "upland" | "rx5" | "heavy",
    fe: typeof twoWay,
    seed: number,
  ) => {
    const yA = fe(panel.map((p) => ({ d: p.d, y: p.y, v: p.yield })));
    const xA = fe(panel.map((p) => ({ d: p.d, y: p.y, v: p[key] })));
    const r = corr(xA, yA);
    // Year-block bootstrap of the correlation.
    const rand = mulberry32(seed);
    const boots: number[] = [];
    for (let b = 0; b < 2000; b++) {
      const pick = years.map(() => years[Math.floor(rand() * years.length)]);
      const ix: number[] = [];
      for (const yy of pick)
        panel.forEach((p, i) => {
          if (p.y === yy) ix.push(i);
        });
      boots.push(
        corr(
          ix.map((i) => xA[i] as number),
          ix.map((i) => yA[i] as number),
        ),
      );
    }
    boots.sort((a, b) => a - b);
    // Leave-one-year-out prediction: slope from the other years, skill vs a zero-anomaly forecast.
    let sse = 0;
    let sst = 0;
    for (const yy of years) {
      const tr = panel.flatMap((p, i) => (p.y !== yy ? [i] : []));
      const te = panel.flatMap((p, i) => (p.y === yy ? [i] : []));
      const xs = tr.map((i) => xA[i] as number);
      const ys = tr.map((i) => yA[i] as number);
      const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
      const my = ys.reduce((a, b) => a + b, 0) / ys.length;
      let sxy = 0;
      let sxx = 0;
      xs.forEach((x, k) => {
        sxy += (x - mx) * ((ys[k] as number) - my);
        sxx += (x - mx) ** 2;
      });
      const beta = sxx ? sxy / sxx : 0;
      for (const i of te) {
        const pred = my + beta * ((xA[i] as number) - mx);
        sse += ((yA[i] as number) - pred) ** 2;
        sst += (yA[i] as number) ** 2;
      }
    }
    return {
      r: r3(r),
      lo: r3(boots[Math.floor(0.05 * boots.length)] as number),
      hi: r3(boots[Math.floor(0.95 * boots.length)] as number),
      looSkill: r3(1 - sse / sst),
    };
  };
  const tests = (fe: typeof twoWay, s: number) => ({
    modelLoss: test("loss", fe, s),
    modelStressLoss: test("stress", fe, s + 1),
    rainJJAS: test("jjas", fe, s + 2),
    rainAugOct: test("aso", fe, s + 3),
    modelLossUplandField: test("upland", fe, s + 4),
    maxFiveDayRainJulSep: test("rx5", fe, s + 5),
    heavyRainDaysJulSep: test("heavy", fe, s + 6),
  });
  return {
    source:
      "District Aman yield (t/ha), BRRI compilation of BBS yearbooks, audited panel: Islam (2026) Mendeley Data doi:10.17632/h94z4ftts2.1 (CC BY 4.0)",
    observations: panel.length,
    districts: new Set(panel.map((p) => p.d)).size,
    years,
    meanYield: r3(panel.reduce((a, p) => a + p.yield, 0) / panel.length),
    note: "Correlations of anomalies; a loss should correlate negatively with yield. 90 % year-block bootstrap. modelLoss, modelStressLoss, rainJJAS and rainAugOct were defined before the first run. modelLossUplandField, maxFiveDayRainJulSep and heavyRainDaysJulSep were added after that run showed JJAS rain correlating negatively with yield: treat those three as exploratory.",
    districtAndYearEffectsRemoved: tests(twoWay, 101),
    districtEffectsRemoved: tests(oneWay, 201),
  };
}

async function main() {
  const files = (await readdir(IN)).filter((f) => f.endsWith(".json")).sort();
  if (process.argv.includes("--merge")) {
    const results: Result[] = [];
    for (const f of files) {
      const p = join(TMP, f);
      if (existsSync(p)) results.push(JSON.parse(await readFile(p, "utf8")));
    }
    const validation = await yieldValidation(results);
    const lossShare = (k: "broadcastLoss" | "probabilisticLoss") =>
      r3(results.reduce((a, r) => a + r.whoBenefits[k], 0) / results.length);
    await writeFile(
      join(ROOT, "data/processed/districts.json"),
      JSON.stringify({
        generated: new Date().toISOString().slice(0, 10),
        method:
          "CHIRPS district mean rain, ERA5 ET0 at the centroid; onset rule of the nearest study site; LOYO 1981–2025",
        national: {
          districts: results.length,
          broadcastLoss: lossShare("broadcastLoss"),
          probabilisticLoss: lossShare("probabilisticLoss"),
          readinessBssMedian: median(
            results.flatMap((r) =>
              r.readinessBss === null ? [] : [r.readinessBss],
            ),
          ),
          /** Share of districts where the expected-loss rule loses ≤ 1 kg/ha more than a 15 June nursery. */
          bayesNotWorseThanFixed: Object.fromEntries(
            (["lowland", "upland"] as const).map((fl) => [
              fl,
              r3(
                results.filter(
                  (r) =>
                    (r.decisions[fl]?.forecastBayes as number) <=
                    (r.decisions[fl]?.fixed0615 as number) + 1,
                ).length / results.length,
              ),
            ]),
          ),
          /** Districts with a readiness BSS (null where climatology never misses: nothing to beat). */
          readinessBssDefined: results.filter((r) => r.readinessBss !== null)
            .length,
        },
        yieldValidation: validation,
        districts: results.map(({ yearly, ...r }) => r),
      }),
    );
    process.stdout.write(
      `merged ${results.length} districts; validation ${validation ? "done" : "skipped (no yield CSV)"}\n`,
    );
    return;
  }
  const shardArg = process.argv[process.argv.indexOf("--shard") + 1] ?? "0/1";
  const [k, of] = shardArg.split("/").map(Number) as [number, number];
  await mkdir(TMP, { recursive: true });
  for (const [i, f] of files.entries()) {
    if (i % of !== k || existsSync(join(TMP, f))) continue;
    const t0 = performance.now();
    const d = JSON.parse(await readFile(join(IN, f), "utf8")) as DistrictFile;
    await writeFile(join(TMP, f), JSON.stringify(analyse(d)));
    process.stdout.write(
      `${d.id}: ${((performance.now() - t0) / 1000).toFixed(0)} s\n`,
    );
  }
}

if (import.meta.main) await main();
