/**
 * Track-S analyses that sit beside the main backtest, written to
 * data/processed/science.json:
 *
 *   S-1  replication of Han et al. (2024) onset statistics with CHIRPS;
 *   S-4  transferability: Han's parameter recipe re-applied to CHIRPS (and ERA5),
 *        in-sample and leave-one-year-out;
 *   S-3  archived CHIRPS-GEFS 10-day forecasts plugged into the ensemble
 *        (onset RPSS, readiness Brier skill, expected-loss sowing);
 *   S-6  Morris elementary-effects screening of the decision value.
 *
 * Usage: npm run build -w @monsoonsense/engine && node packages/pipeline/src/science.ts
 */
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type AnalogOptions,
  bayesSowingDay,
  calibrateOnsetParams,
  computeReadiness,
  DEFAULT_CROP,
  DEFAULT_FARM,
  dayOfYear,
  type FarmParams,
  fieldReadinessSeries,
  HAN2024_PARAMS,
  looClimMedians,
  mulberry32,
  type OnsetParams,
  pondingFor,
  rankedProbabilityScore,
  readinessOutcomes,
  type Season,
  SITES,
  scanOnset,
  seasonDate,
  seasonIndex,
  simulateSeason,
  summarize,
  toSeasons,
  type VerificationCase,
  verifyOnsetForecasts,
} from "@monsoonsense/engine";
import {
  CONFIG,
  decisionSummary,
  looTunedForecast,
  pairedSkill,
  r1,
  r3,
} from "./backtest.ts";

const DATA = join(import.meta.dirname, "../../../data/processed");

/** Han et al. (2024) Table 4, onset day of year from BMD stations 1981–2017, search from 15 May: mean (SD). */
const HAN_TABLE4: Record<string, { mean: number; sd: number }> = {
  barishal: { mean: 156, sd: 14 },
  jashore: { mean: 152, sd: 14 },
  rajshahi: { mean: 157, sd: 13 },
  dinajpur: { mean: 150, sd: 14 },
};

interface SiteFile {
  id: string;
  start: string;
  rainChirps: number[];
  rainEra5: number[];
  et0: number[];
}
interface GefsFile {
  lead: number;
  values: Record<string, number>;
  provenance: Record<string, unknown>;
}

const meanSd = (xs: readonly number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const sd = Math.sqrt(
    xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1),
  );
  return { mean: r1(m), sd: r1(sd), n: xs.length };
};

function onsetStats(seasons: readonly Season[], p: OnsetParams) {
  const start = seasonIndex(p.searchStart);
  let falses = 0;
  const doy: number[] = [];
  let none = 0;
  for (const s of seasons) {
    const i = scanOnset(s.rain, start, p, () => falses++);
    if (i === null) none++;
    else doy.push(dayOfYear(seasonDate(s.year, i)));
  }
  return {
    ...meanSd(doy),
    noOnset: none,
    falseOnsetsPerSeason: r3(falses / seasons.length),
  };
}

/** S-1 + S-4 for one site. */
function transferability(id: string, chirps: Season[], era5: Season[]) {
  const han = HAN2024_PARAMS[id] as OnsetParams;
  const base = {
    checkWindow: han.checkWindow,
    searchStart: han.searchStart,
    firstDayMin: han.firstDayMin,
  };
  const hanPeriod = (ss: Season[]) =>
    ss.filter((s) => s.year >= 1981 && s.year <= 2017);
  const calChirps = calibrateOnsetParams(hanPeriod(chirps), base);
  const calEra5 = calibrateOnsetParams(hanPeriod(era5), base);
  // Leave-one-year-out: calibrate on the other years, detect in the held-out one.
  const looParams = chirps.map(
    (s) =>
      calibrateOnsetParams(
        chirps.filter((x) => x.year !== s.year),
        base,
      ).params,
  );
  const start = seasonIndex(base.searchStart);
  const loo = chirps.map((s, i) =>
    scanOnset(s.rain, start, looParams[i] as OnsetParams),
  );
  const looDoy = loo.flatMap((x, i) =>
    x === null ? [] : [dayOfYear(seasonDate(chirps[i]?.year as number, x))],
  );
  const hanOn = chirps.map((s) => scanOnset(s.rain, start, han));
  const range = (k: keyof OnsetParams) => {
    const xs = looParams.map((p) => p[k] as number);
    return [Math.min(...xs), Math.max(...xs)];
  };
  const pick = (p: OnsetParams) => ({
    lws: p.lws,
    aws: p.aws,
    lds: p.lds,
    ads: p.ads,
  });
  const round = (st: typeof calChirps.stats) =>
    Object.fromEntries(Object.entries(st).map(([k, v]) => [k, r3(v)]));
  return {
    replication: {
      hanTable4: HAN_TABLE4[id],
      chirps1981to2017: onsetStats(hanPeriod(chirps), han),
      chirps1981to2025: onsetStats(chirps, han),
      era5_1981to2017: onsetStats(hanPeriod(era5), han),
    },
    parameters: {
      han: pick(han),
      chirps: { ...pick(calChirps.params), stats: round(calChirps.stats) },
      era5: { ...pick(calEra5.params), stats: round(calEra5.stats) },
      looRange: {
        lws: range("lws"),
        aws: range("aws"),
        lds: range("lds"),
        ads: range("ads"),
      },
    },
    onsets: {
      han: onsetStats(chirps, han),
      recalibratedInSample: onsetStats(chirps, calChirps.params),
      recalibratedLoo: {
        ...meanSd(looDoy),
        noOnset: loo.filter((x) => x === null).length,
      },
      /** Seasons where both rules find an onset: median |difference| in days. */
      medianAbsDiffDays: (() => {
        const d = loo
          .map((x, i) =>
            x === null || hanOn[i] == null
              ? null
              : Math.abs(x - (hanOn[i] as number)),
          )
          .filter((x): x is number => x !== null)
          .sort((a, b) => a - b);
        return d[d.length >> 1] ?? null;
      })(),
    },
  };
}

/** S-3: archived CHIRPS-GEFS forecasts for one site. */
function gefsAnalysis(
  id: string,
  seasons: Season[],
  gefs: GefsFile,
  onset: OnsetParams,
) {
  const lead = gefs.lead;
  const total = (year: number, known: number) =>
    gefs.values[seasonDate(year, known)] ?? null;
  const qpf = { lead, total };
  // Years with the forecast on ≥ 90 % of days 15 May – 31 July.
  const from = seasonIndex("05-15");
  const to = seasonIndex("07-31");
  const years = seasons
    .filter((s) => {
      let k = 0;
      for (let d = from; d <= to; d++) if (total(s.year, d) !== null) k++;
      return k >= 0.9 * (to - from + 1);
    })
    .map((s) => s.year);
  const inYears = (s: Season) => years.includes(s.year);

  // 1. Raw skill of the 10-day totals vs CHIRPS (15 May – 31 July issues).
  const f: number[] = [];
  const o: number[] = [];
  const clim: number[] = [];
  for (const s of seasons.filter(inYears))
    for (let d = from; d <= to; d++) {
      const v = total(s.year, d);
      if (v === null) continue;
      let obs = 0;
      for (let k = d; k < d + lead; k++) obs += s.rain[k] as number;
      // Climatology: mean 10-day total for the same window in the other years.
      let c = 0;
      for (const x of seasons)
        if (x.year !== s.year)
          for (let k = d; k < d + lead; k++) c += x.rain[k] as number;
      f.push(v);
      o.push(obs);
      clim.push(c / (seasons.length - 1));
    }
  const corr = (a: number[], b: number[]) => {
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
  const mse = (a: number[]) =>
    a.reduce((s, x, i) => s + (x - (o[i] as number)) ** 2, 0) / a.length;
  const totals = {
    cases: f.length,
    correlation: r3(corr(f, o)),
    correlationClimatology: r3(corr(clim, o)),
    msssVsClimatology: r3(1 - mse(f) / mse(clim)),
    meanForecast: r1(f.reduce((a, b) => a + b, 0) / f.length),
    meanObserved: r1(o.reduce((a, b) => a + b, 0) / o.length),
  };

  // 2. Weekly onset RPSS: ensemble with and without the forecast, same cases.
  const sub = (cases: VerificationCase[]) =>
    cases.filter((c) => years.includes(c.year));
  const plain = sub(
    verifyOnsetForecasts(seasons, onset, CONFIG.issues, CONFIG.analog),
  );
  const withQ = sub(
    verifyOnsetForecasts(seasons, onset, CONFIG.issues, {
      ...CONFIG.analog,
      qpf,
    }),
  );
  const allPlain = sub(
    verifyOnsetForecasts(seasons, onset, CONFIG.issues, { jitter: 3 }),
  );
  const allQ = sub(
    verifyOnsetForecasts(seasons, onset, CONFIG.issues, { jitter: 3, qpf }),
  );
  const rps = (c: VerificationCase) =>
    rankedProbabilityScore(c.probs.analog, c.obs);
  const rpsItems = plain.map((c, k) => ({
    year: c.year,
    analog: rps(c),
    analogGefs: rps(withQ[k] as VerificationCase),
    all: rps(allPlain[k] as VerificationCase),
    allGefs: rps(allQ[k] as VerificationCase),
    evolving: rankedProbabilityScore(c.probs.evolving, c.obs),
    perfect15: rankedProbabilityScore(c.probs.perfect15, c.obs),
  }));

  // 3. Readiness (lowland field) with and without the forecast, verified per sowing day.
  const rFrom = CONFIG.readinessFrom;
  const rTo = CONFIG.readinessTo;
  const readyItems: {
    year: number;
    o: number;
    base: number;
    gefs: number;
  }[] = [];
  const bayes: { year: number; base: number; gefs: number; fixed: number }[] =
    [];
  for (const target of seasons.filter(inYears)) {
    const lib = seasons.filter((x) => x.year !== target.year);
    const opts: AnalogOptions = CONFIG.readinessEnsemble;
    const base = fieldReadinessSeries(
      target,
      lib,
      rFrom,
      rTo,
      DEFAULT_FARM,
      opts,
    );
    const withG = fieldReadinessSeries(target, lib, rFrom, rTo, DEFAULT_FARM, {
      ...opts,
      qpf,
    });
    const obs = readinessOutcomes(target, DEFAULT_FARM, rFrom, rTo);
    obs.forEach((x, t) => {
      readyItems.push({
        year: target.year,
        o: x,
        base: base[t] as number,
        gefs: withG[t] as number,
      });
    });
    // 4. Expected-loss sowing with and without the forecast.
    const ponding = pondingFor(target, DEFAULT_FARM);
    const loss = (o2: AnalogOptions) =>
      simulateSeason(
        bayesSowingDay(
          target,
          lib,
          rFrom,
          seasonIndex("07-15"),
          DEFAULT_FARM,
          o2,
        ),
        DEFAULT_FARM,
        ponding,
      ).loss;
    bayes.push({
      year: target.year,
      base: loss(CONFIG.bayes),
      gefs: loss({ ...CONFIG.bayes, qpf }),
      fixed: simulateSeason(seasonIndex("06-15"), DEFAULT_FARM, ponding).loss,
    });
  }
  return {
    years,
    totals,
    rpsItems,
    readyItems,
    bayes,
    perSite: {
      id,
      years: years.length,
      totals,
      rpssAnalogGefsVsAnalog: pairedSkill(
        rpsItems.map((x) => ({ year: x.year, a: x.analogGefs, b: x.analog })),
        71,
      ),
      bssReadinessGefsVsEnsemble: pairedSkill(
        readyItems.map((x) => ({
          year: x.year,
          a: (x.gefs - x.o) ** 2,
          b: (x.base - x.o) ** 2,
        })),
        72,
      ),
      bayesMeanLoss: {
        fixed: r1(bayes.reduce((a, x) => a + x.fixed, 0) / bayes.length),
        ensemble: r1(bayes.reduce((a, x) => a + x.base, 0) / bayes.length),
        ensembleGefs: r1(bayes.reduce((a, x) => a + x.gefs, 0) / bayes.length),
      },
    },
  };
}

/** S-6: Morris (1991) elementary effects with r trajectories on a p-level grid. */
const MORRIS_FACTORS: {
  name: string;
  lo: number;
  hi: number;
  set: (f: FarmParams, v: number) => void;
}[] = [
  {
    name: "percolation",
    lo: 0.5,
    hi: 6,
    set: (f, v) => {
      f.water.percolation = v;
    },
  },
  {
    name: "bund",
    lo: 100,
    hi: 200,
    set: (f, v) => {
      f.water.bund = v;
    },
  },
  {
    name: "soak",
    lo: 50,
    hi: 200,
    set: (f, v) => {
      f.water.soak = v;
    },
  },
  {
    name: "transplantThreshold",
    lo: 20,
    hi: 50,
    set: (f, v) => {
      f.water.transplantThreshold = v;
    },
  },
  {
    name: "latePenalty",
    lo: 20,
    hi: 110,
    set: (f, v) => {
      f.latePenalty = v;
    },
  },
  {
    name: "optimalBy",
    lo: seasonIndex("07-01"),
    hi: seasonIndex("08-15"),
    set: (f, v) => {
      f.optimalBy = Math.round(v);
    },
  },
  {
    name: "earlyBefore",
    lo: seasonIndex("06-15"),
    hi: seasonIndex("07-15"),
    set: (f, v) => {
      f.earlyBefore = Math.round(v);
    },
  },
  {
    name: "earlyPenalty",
    lo: 0,
    hi: 30,
    set: (f, v) => {
      f.earlyPenalty = v;
    },
  },
  {
    name: "resowCost",
    lo: 50,
    hi: 400,
    set: (f, v) => {
      f.resowCost = v;
    },
  },
  {
    name: "dryStressDays",
    lo: 5,
    hi: 10,
    set: (f, v) => {
      f.dryStressDays = Math.round(v);
    },
  },
  {
    name: "failureLoss",
    lo: 0.1,
    hi: 0.5,
    set: (f, v) => {
      f.failureLoss = v;
    },
  },
  {
    name: "stressDeficit",
    lo: 10,
    hi: 50,
    set: (f, v) => {
      f.crop.stressDeficit = v;
    },
  },
  {
    name: "vegLossMax",
    lo: 0.15,
    hi: 0.3,
    set: (f, v) => {
      f.crop.vegLossMax = v;
    },
  },
  {
    name: "repLossMax",
    lo: 0.3,
    hi: 0.6,
    set: (f, v) => {
      f.crop.repLossMax = v;
    },
  },
];

function morris(
  perSite: {
    seasons: Season[];
    onset: OnsetParams;
    readiness: ReturnType<typeof computeReadiness>;
    med: number[];
  }[],
  r: number,
  levels = 4,
) {
  const delta = levels / (2 * (levels - 1));
  const rand = mulberry32(1991);
  const farmAt = (x: number[]): FarmParams => {
    const f: FarmParams = {
      ...DEFAULT_FARM,
      water: { ...DEFAULT_FARM.water },
      crop: { ...DEFAULT_CROP },
    };
    MORRIS_FACTORS.forEach((m, i) => {
      m.set(f, m.lo + (m.hi - m.lo) * (x[i] as number));
    });
    return f;
  };
  const outputs = (x: number[]) => {
    const farm = farmAt(x);
    let fixed = 0;
    let fLoo = 0;
    let cfLoo = 0;
    for (const s of perSite) {
      fixed += summarize(
        decisionSummary(s.seasons, s.onset, farm, s.readiness, s.med).fixed,
      ).meanLoss;
      fLoo += summarize(
        looTunedForecast(s.seasons, s.onset, farm, s.readiness, s.med),
      ).meanLoss;
      cfLoo += summarize(
        looTunedForecast(
          s.seasons,
          s.onset,
          farm,
          s.readiness,
          s.med,
          "calendarForecast",
        ),
      ).meanLoss;
    }
    const n = perSite.length;
    return {
      fixedLoss: fixed / n,
      forecastGain: (fixed - fLoo) / n,
      calendarForecastGain: (fixed - cfLoo) / n,
    };
  };
  type Out = ReturnType<typeof outputs>;
  const ee: Record<keyof Out, number[][]> = {
    fixedLoss: MORRIS_FACTORS.map(() => []),
    forecastGain: MORRIS_FACTORS.map(() => []),
    calendarForecastGain: MORRIS_FACTORS.map(() => []),
  };
  const grid = Array.from({ length: levels / 2 }, (_, i) => i / (levels - 1));
  for (let t = 0; t < r; t++) {
    let x = MORRIS_FACTORS.map(
      () => grid[Math.floor(rand() * grid.length)] as number,
    );
    let y = outputs(x);
    const order = MORRIS_FACTORS.map((_, i) => i).sort(() => rand() - 0.5);
    for (const i of order) {
      const x2 = [...x];
      const up = rand() < 0.5 || (x[i] as number) + delta > 1;
      x2[i] =
        up && (x[i] as number) + delta <= 1
          ? (x[i] as number) + delta
          : (x[i] as number) - delta;
      const sign = (x2[i] as number) > (x[i] as number) ? 1 : -1;
      const y2 = outputs(x2);
      for (const key of Object.keys(ee) as (keyof Out)[])
        (ee[key][i] as number[]).push((sign * (y2[key] - y[key])) / delta);
      x = x2;
      y = y2;
    }
    process.stdout.write(`  morris trajectory ${t + 1}/${r}\n`);
  }
  return {
    method: "Morris (1991) elementary effects, Campolongo et al. (2007) μ*",
    trajectories: r,
    levels,
    outputs: {
      fixedLoss: "mean loss of the fixed 15-June nursery, kg/ha",
      forecastGain: "fixed − LOYO-tuned forecast trigger, kg/ha",
      calendarForecastGain: "fixed − LOYO-tuned usual-date + forecast, kg/ha",
    },
    factors: MORRIS_FACTORS.map((m, i) => ({
      name: m.name,
      range: [r3(m.lo), r3(m.hi)],
      ...Object.fromEntries(
        (Object.keys(ee) as (keyof Out)[]).map((key) => {
          const xs = ee[key][i] as number[];
          const mu = xs.reduce((a, b) => a + b, 0) / xs.length;
          const muStar = xs.reduce((a, b) => a + Math.abs(b), 0) / xs.length;
          const sd = Math.sqrt(
            xs.reduce((a, b) => a + (b - mu) ** 2, 0) /
              Math.max(1, xs.length - 1),
          );
          return [key, { muStar: r1(muStar), mu: r1(mu), sigma: r1(sd) }];
        }),
      ),
    })),
  };
}

async function main() {
  const out: Record<string, unknown> = {
    generated: new Date().toISOString().slice(0, 10),
  };
  const transfer: Record<string, unknown> = {};
  const gefsSites: unknown[] = [];
  const pooledRps: ReturnType<typeof gefsAnalysis>["rpsItems"] = [];
  const pooledReady: ReturnType<typeof gefsAnalysis>["readyItems"] = [];
  const pooledBayes: ReturnType<typeof gefsAnalysis>["bayes"] = [];
  const perSite: Parameters<typeof morris>[0] = [];
  let gefsProvenance: unknown = null;
  for (const site of SITES) {
    const t0 = performance.now();
    const f = JSON.parse(
      await readFile(join(DATA, "sites", `${site.id}.json`), "utf8"),
    ) as SiteFile;
    const seasons = toSeasons({
      id: f.id,
      start: f.start,
      rain: f.rainChirps,
      et0: f.et0,
    });
    const era5 = toSeasons({
      id: f.id,
      start: f.start,
      rain: f.rainEra5,
      et0: f.et0,
    });
    const onset = HAN2024_PARAMS[site.id] as OnsetParams;
    transfer[site.id] = transferability(site.id, seasons, era5);

    const gPath = join(DATA, "gefs", `${site.id}.json`);
    if (existsSync(gPath)) {
      const g = JSON.parse(await readFile(gPath, "utf8")) as GefsFile;
      gefsProvenance = g.provenance;
      const a = gefsAnalysis(site.id, seasons, g, onset);
      gefsSites.push(a.perSite);
      pooledRps.push(...a.rpsItems);
      pooledReady.push(...a.readyItems);
      pooledBayes.push(...a.bayes);
    }
    perSite.push({
      seasons,
      onset,
      readiness: computeReadiness(
        seasons,
        CONFIG.readinessFrom,
        CONFIG.readinessTo,
        DEFAULT_FARM,
        CONFIG.readinessEnsemble,
      ),
      med: looClimMedians(seasons, onset),
    });
    process.stdout.write(
      `${site.id}: ${((performance.now() - t0) / 1000).toFixed(1)} s\n`,
    );
  }
  out.transferability = transfer;
  if (gefsSites.length) {
    const p = (
      a: keyof (typeof pooledRps)[number],
      b: keyof (typeof pooledRps)[number],
      seed: number,
    ) =>
      pairedSkill(
        pooledRps.map((x) => ({
          year: x.year,
          a: x[a] as number,
          b: x[b] as number,
        })),
        seed,
      );
    out.gefs = {
      source: gefsProvenance,
      method:
        "Each ensemble member's first 10 days after the issue date are rescaled to the archived CHIRPS-GEFS 10-day total, keeping the analog's daily pattern.",
      sites: gefsSites,
      pooled: {
        onsetCases: pooledRps.length,
        rpss: {
          analogGefsVsAnalog: p("analogGefs", "analog", 81),
          analogGefsVsEvolving: p("analogGefs", "evolving", 82),
          analogVsEvolving: p("analog", "evolving", 83),
          allYearsGefsVsAllYears: p("allGefs", "all", 84),
          perfect15VsEvolving: p("perfect15", "evolving", 85),
        },
        readinessCases: pooledReady.length,
        bssReadinessGefsVsEnsemble: pairedSkill(
          pooledReady.map((x) => ({
            year: x.year,
            a: (x.gefs - x.o) ** 2,
            b: (x.base - x.o) ** 2,
          })),
          86,
        ),
        bayes: {
          seasons: pooledBayes.length,
          meanLoss: {
            fixed: r1(
              pooledBayes.reduce((a, x) => a + x.fixed, 0) / pooledBayes.length,
            ),
            ensemble: r1(
              pooledBayes.reduce((a, x) => a + x.base, 0) / pooledBayes.length,
            ),
            ensembleGefs: r1(
              pooledBayes.reduce((a, x) => a + x.gefs, 0) / pooledBayes.length,
            ),
          },
          gefsVsEnsemble: pairedSkill(
            pooledBayes.map((x) => ({ year: x.year, a: x.gefs, b: x.base })),
            87,
          ),
        },
      },
    };
  }
  out.morris = morris(perSite, 12);
  await writeFile(join(DATA, "science.json"), JSON.stringify(out));
  process.stdout.write("wrote data/processed/science.json\n");
}

if (import.meta.main) await main();
