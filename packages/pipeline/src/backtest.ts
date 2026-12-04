/**
 * Hindcast backtest over every site and season in data/processed/sites/.
 * Writes data/processed/backtest.json, which the dashboard reads and from
 * which every number quoted in the docs is taken.
 *
 * Usage: npm run build -w @monsoonsense/engine && node packages/pipeline/src/backtest.ts
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type AnalogOptions,
  bootstrapMeanDiff,
  brierScore,
  computeReadiness,
  DEFAULT_FARM,
  type FarmParams,
  FORECAST_METHODS,
  type ForecastMethod,
  HAN2024_PARAMS,
  looClimMedians,
  meanRps,
  mulberry32,
  type OnsetParams,
  o14,
  p14,
  rankedProbabilityScore,
  reliabilityBins,
  runDecisions,
  type Season,
  SITES,
  STRATEGIES,
  scanOnset,
  seasonIndex,
  summarize,
  THRESHOLD_RULE,
  toSeasons,
  type VerificationCase,
  verifyOnsetForecasts,
} from "@monsoonsense/engine";

const DATA = join(import.meta.dirname, "../../../data/processed");

export const CONFIG = {
  analog: { k: 10, jitter: 3, window: 30 } satisfies AnalogOptions,
  readinessFrom: seasonIndex("05-15"),
  readinessTo: seasonIndex("07-15"),
  pStar: 0.5,
  issues: ["06-01", "06-08", "06-15", "06-22", "06-29", "07-06", "07-13"].map(
    seasonIndex,
  ),
  bootstrap: 2000,
  sensitivitySamples: 300,
};

interface SiteFile {
  id: string;
  start: string;
  rainChirps: number[];
  rainEra5: number[];
  et0: number[];
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Year-block bootstrap of a skill score 1 − ΣS_m / ΣS_ref (all sites/issues of a year move together). */
function skillWithCi(
  cases: readonly VerificationCase[],
  score: (c: VerificationCase, m: ForecastMethod) => number,
  m: ForecastMethod,
  ref: ForecastMethod,
  seed: number,
) {
  const byYear = new Map<number, VerificationCase[]>();
  for (const c of cases) byYear.set(c.year, [...(byYear.get(c.year) ?? []), c]);
  const years = [...byYear.keys()];
  const ss = (cs: readonly VerificationCase[]) => {
    let a = 0;
    let b = 0;
    for (const c of cs) {
      a += score(c, m);
      b += score(c, ref);
    }
    return 1 - a / b;
  };
  const rand = mulberry32(seed);
  const boots: number[] = [];
  for (let k = 0; k < CONFIG.bootstrap; k++) {
    const sample: VerificationCase[] = [];
    for (let i = 0; i < years.length; i++)
      sample.push(
        ...(byYear.get(years[Math.floor(rand() * years.length)] as number) ??
          []),
      );
    boots.push(ss(sample));
  }
  boots.sort((a, b) => a - b);
  return {
    value: r3(ss(cases)),
    lo: r3(boots[Math.floor(0.05 * boots.length)] as number),
    hi: r3(boots[Math.floor(0.95 * boots.length)] as number),
  };
}

const rps = (c: VerificationCase, m: ForecastMethod) =>
  rankedProbabilityScore(c.probs[m], c.obs);
const bs = (c: VerificationCase, m: ForecastMethod) =>
  (p14(c.probs[m]) - o14(c)) ** 2;

function verificationSummary(cases: readonly VerificationCase[], seed: number) {
  const skill = (score: typeof rps) =>
    Object.fromEntries(
      (["analog", "perfect15", "evolving"] as const).map((m) => [
        m,
        {
          vsStatic: skillWithCi(cases, score, m, "static", seed),
          vsEvolving:
            m === "evolving"
              ? null
              : skillWithCi(cases, score, m, "evolving", seed + 1),
        },
      ]),
    );
  return {
    cases: cases.length,
    meanRps: Object.fromEntries(
      FORECAST_METHODS.map((m) => [m, r3(meanRps(cases, m))]),
    ),
    rpss: skill(rps),
    brier14: Object.fromEntries(
      FORECAST_METHODS.map((m) => [
        m,
        r3(
          brierScore(
            cases.map((c) => p14(c.probs[m])),
            cases.map(o14),
          ),
        ),
      ]),
    ),
    bss14: skill(bs),
    reliability: Object.fromEntries(
      FORECAST_METHODS.map((m) => [
        m,
        reliabilityBins(
          cases.map((c) => p14(c.probs[m])),
          cases.map(o14),
          5,
        ).map((b) => ({
          meanForecast: Number.isNaN(b.meanForecast)
            ? null
            : r3(b.meanForecast),
          observedFrequency: Number.isNaN(b.observedFrequency)
            ? null
            : r3(b.observedFrequency),
          count: b.count,
        })),
      ]),
    ),
  };
}

function decisionSummary(
  seasons: Season[],
  onset: OnsetParams,
  farm: FarmParams,
  readiness: ReturnType<typeof computeReadiness>,
  med: number[],
  pStar = CONFIG.pStar,
) {
  return runDecisions(
    seasons,
    onset,
    farm,
    readiness,
    CONFIG.readinessFrom,
    pStar,
    med,
  );
}

const P_GRID = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95];

/**
 * Forecast strategy with p* chosen by leave-one-year-out cross-validation:
 * for each held-out season, p* minimises mean loss over the other seasons.
 */
function looTunedForecast(
  seasons: Season[],
  onset: OnsetParams,
  farm: FarmParams,
  readiness: ReturnType<typeof computeReadiness>,
  med: number[],
) {
  const byP = P_GRID.map(
    (p) => decisionSummary(seasons, onset, farm, readiness, med, p).forecast,
  );
  const outcomes = seasons.map((_, i) => {
    let best = 0;
    let bestLoss = Number.POSITIVE_INFINITY;
    byP.forEach((o, k) => {
      const l = o.reduce((a, x, j) => (j === i ? a : a + x.loss), 0);
      if (l < bestLoss - 1e-9) {
        bestLoss = l;
        best = k;
      }
    });
    return {
      ...(byP[best]?.[i] as (typeof byP)[number][number]),
      pStar: P_GRID[best] as number,
    };
  });
  return outcomes;
}

async function main() {
  const sites: Record<string, unknown> = {};
  const pooledCases: VerificationCase[] = [];
  const perSite: {
    id: string;
    seasons: Season[];
    onset: OnsetParams;
    readiness: ReturnType<typeof computeReadiness>;
    med: number[];
  }[] = [];

  for (const site of SITES) {
    const t0 = performance.now();
    const f = JSON.parse(
      await readFile(join(DATA, "sites", `${site.id}.json`), "utf8"),
    ) as SiteFile;
    const onset = HAN2024_PARAMS[site.id] as OnsetParams;
    const seasons = toSeasons({
      id: f.id,
      start: f.start,
      rain: f.rainChirps,
      et0: f.et0,
    });
    const seasonsEra5 = toSeasons({
      id: f.id,
      start: f.start,
      rain: f.rainEra5,
      et0: f.et0,
    });
    const start = seasonIndex(onset.searchStart);

    const onsets = (ss: Season[]) =>
      ss.map((s) => {
        const falses: number[] = [];
        const han = scanOnset(s.rain, start, onset, (i) => falses.push(i));
        return {
          han,
          threshold: scanOnset(s.rain, start, THRESHOLD_RULE),
          falseOnsets: falses,
        };
      });
    // Wet-day frequency (≥ 1 mm) in June–September: a quick check of reanalysis drizzle bias.
    const jjas = [seasonIndex("06-01"), seasonIndex("10-01")] as const;
    const wetFrac = (ss: Season[]) =>
      r3(
        ss.reduce(
          (a, s) => a + s.rain.slice(...jjas).filter((x) => x >= 1).length,
          0,
        ) /
          (ss.length * (jjas[1] - jjas[0])),
      );

    // The forecaster's model uses the default field; sensitivity runs below vary the
    // *real* field, so they also test robustness to a misspecified soil model.
    const readiness = computeReadiness(
      seasons,
      CONFIG.readinessFrom,
      CONFIG.readinessTo,
      DEFAULT_FARM,
      CONFIG.analog,
    );
    const med = looClimMedians(seasons, onset);
    const cases = verifyOnsetForecasts(
      seasons,
      onset,
      CONFIG.issues,
      CONFIG.analog,
    );
    pooledCases.push(...cases);

    const out = decisionSummary(seasons, onset, DEFAULT_FARM, readiness, med);
    const fixedLoss = out.fixed.map((x) => x.loss);
    const decisions: Record<string, unknown> = Object.fromEntries(
      STRATEGIES.map((id) => {
        const s = summarize(out[id]);
        const d = bootstrapMeanDiff(
          out[id].map((x) => x.loss),
          fixedLoss,
          CONFIG.bootstrap,
        );
        return [
          id,
          {
            meanLoss: r1(s.meanLoss),
            cvar10: r1(s.cvar10),
            failureRate: r3(s.failureRate),
            resowRate: r3(s.resowRate),
            meanTransplant:
              s.meanTransplant === null ? null : r1(s.meanTransplant),
            meanSow: r1(s.meanSow),
            vsFixed: { mean: r1(d.mean), lo: r1(d.lo), hi: r1(d.hi) },
          },
        ];
      }),
    );
    const loo = looTunedForecast(seasons, onset, DEFAULT_FARM, readiness, med);
    {
      const s = summarize(loo);
      const d = bootstrapMeanDiff(
        loo.map((x) => x.loss),
        fixedLoss,
        CONFIG.bootstrap,
      );
      decisions.forecastLoo = {
        meanLoss: r1(s.meanLoss),
        cvar10: r1(s.cvar10),
        failureRate: r3(s.failureRate),
        resowRate: r3(s.resowRate),
        meanTransplant: s.meanTransplant === null ? null : r1(s.meanTransplant),
        meanSow: r1(s.meanSow),
        vsFixed: { mean: r1(d.mean), lo: r1(d.lo), hi: r1(d.hi) },
        pStarChosen: loo.map((x) => x.pStar),
      };
    }
    const pStarSweep = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map(
      (p) => {
        const o = decisionSummary(
          seasons,
          onset,
          DEFAULT_FARM,
          readiness,
          med,
          p,
        );
        return {
          pStar: p,
          forecast: r1(summarize(o.forecast).meanLoss),
          forecastPerfect15: r1(summarize(o.forecastPerfect15).meanLoss),
        };
      },
    );

    sites[site.id] = {
      years: seasons.map((s) => s.year),
      onsets: { chirps: onsets(seasons), era5: onsets(seasonsEra5) },
      wetDayFraction: { chirps: wetFrac(seasons), era5: wetFrac(seasonsEra5) },
      readiness: readiness.map((r) => ({
        year: r.year,
        analog: r.analog.map(r3),
        perfect15: r.perfect15.map(r3),
      })),
      climMedianLoo: med,
      verification: verificationSummary(cases, 7),
      decisions,
      pStarSweep,
    };
    perSite.push({ id: site.id, seasons, onset, readiness, med });
    process.stdout.write(
      `${site.id}: ${((performance.now() - t0) / 1000).toFixed(1)} s\n`,
    );
  }

  // Global sensitivity screen: random farm/economic parameters, pooled over sites.
  const rand = mulberry32(2026);
  const u = (a: number, b: number) => a + (b - a) * rand();
  const baselines = [
    "fixed",
    "threshold",
    "climMedian",
    "hanConfirmed",
  ] as const;
  const wins = Object.fromEntries(baselines.map((b) => [b, 0])) as Record<
    (typeof baselines)[number],
    number
  >;
  const winsLoo = { ...wins };
  const gaps: number[] = [];
  const samples: { optimalBy: number; gapLoo: number }[] = [];
  for (let k = 0; k < CONFIG.sensitivitySamples; k++) {
    const farm: FarmParams = {
      ...DEFAULT_FARM,
      water: {
        ...DEFAULT_FARM.water,
        percolation: u(0.5, 6),
        bund: u(100, 200),
        soak: u(50, 200),
        transplantThreshold: u(20, 50),
      },
      latePenalty: u(20, 110),
      optimalBy: Math.round(u(seasonIndex("07-01"), seasonIndex("08-15"))),
      resowCost: u(50, 400),
      dryStressDays: Math.round(u(5, 10)),
      failureLoss: u(0.1, 0.5),
    };
    const mean: Record<string, number> = {};
    for (const s of perSite) {
      const o = decisionSummary(s.seasons, s.onset, farm, s.readiness, s.med);
      for (const id of STRATEGIES)
        mean[id] = (mean[id] ?? 0) + summarize(o[id]).meanLoss / perSite.length;
      const loo = looTunedForecast(
        s.seasons,
        s.onset,
        farm,
        s.readiness,
        s.med,
      );
      mean.forecastLoo =
        (mean.forecastLoo ?? 0) + summarize(loo).meanLoss / perSite.length;
    }
    for (const b of baselines) {
      if ((mean.forecast as number) < (mean[b] as number)) wins[b]++;
      if ((mean.forecastLoo as number) < (mean[b] as number)) winsLoo[b]++;
    }
    gaps.push((mean.fixed as number) - (mean.forecast as number));
    samples.push({
      optimalBy: farm.optimalBy,
      gapLoo: (mean.fixed as number) - (mean.forecastLoo as number),
    });
  }
  gaps.sort((a, b) => a - b);
  // Decision value depends on when yield starts to fall with transplanting date.
  const bands = [
    ["07-01", "07-15"],
    ["07-15", "08-01"],
    ["08-01", "08-16"],
  ].map(([a, b]) => {
    const lo = seasonIndex(a as string);
    const hi = seasonIndex(b as string);
    const xs = samples
      .filter((x) => x.optimalBy >= lo && x.optimalBy < hi)
      .map((x) => x.gapLoo);
    xs.sort((p, q) => p - q);
    return {
      from: a,
      to: b,
      n: xs.length,
      forecastLooBeatsFixed: r3(
        xs.filter((x) => x > 0).length / Math.max(1, xs.length),
      ),
      medianLossReduction: r1(xs[Math.floor(xs.length / 2)] ?? Number.NaN),
    };
  });

  const result = {
    generated: new Date().toISOString().slice(0, 10),
    config: { ...CONFIG, farm: DEFAULT_FARM },
    sites,
    pooled: { verification: verificationSummary(pooledCases, 11) },
    sensitivity: {
      samples: CONFIG.sensitivitySamples,
      forecastWinRate: Object.fromEntries(
        baselines.map((b) => [b, r3(wins[b] / CONFIG.sensitivitySamples)]),
      ),
      forecastLooWinRate: Object.fromEntries(
        baselines.map((b) => [b, r3(winsLoo[b] / CONFIG.sensitivitySamples)]),
      ),
      byYieldDeclineDate: bands,
      lossReductionVsFixed: {
        p10: r1(gaps[Math.floor(0.1 * gaps.length)] as number),
        median: r1(gaps[Math.floor(0.5 * gaps.length)] as number),
        p90: r1(gaps[Math.floor(0.9 * gaps.length)] as number),
      },
    },
  };
  await writeFile(join(DATA, "backtest.json"), JSON.stringify(result));
  process.stdout.write("wrote data/processed/backtest.json\n");
}

await main();
