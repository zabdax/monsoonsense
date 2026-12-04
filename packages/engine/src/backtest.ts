/**
 * Hindcast backtest: leave-one-year-out forecasts, strategy outcomes and
 * verification records. Pure functions; runs in Node (pipeline) and in the
 * browser (Decision Lab re-runs decisions when the user moves a slider).
 */
import { climatologyProbs, seasonOnsets } from "./climatology.js";
import type { FarmParams, SeasonOutcome, StrategyId } from "./decision.js";
import {
  cvar,
  pondingFor,
  STRATEGIES,
  simulateSeason,
  sowingDay,
} from "./decision.js";
import type { AnalogOptions } from "./probabilistic.js";
import {
  analogForecast,
  fieldReadinessSeries,
  type TwoClock,
  weeklyOnsetProbs,
} from "./probabilistic.js";
import { mulberry32 } from "./rng.js";
import type { Season } from "./season.js";
import type { OnsetParams } from "./types.js";
import { rankedProbabilityScore } from "./verification.js";

export interface Readiness {
  year: number;
  /** Analog ensemble conditioned on observations to date. */
  analog: number[];
  /** Same, with the next 15 days known perfectly (forecast-value upper bound). */
  perfect15: number[];
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2
    ? (s[m] as number)
    : ((s[m - 1] as number) + (s[m] as number)) / 2;
};

/** Leave-one-year-out two-clock readiness series for every season. */
export function computeReadiness(
  seasons: readonly Season[],
  from: number,
  to: number,
  clock: TwoClock,
  opts: AnalogOptions,
): Readiness[] {
  return seasons.map((target) => {
    const lib = seasons.filter((s) => s.year !== target.year);
    return {
      year: target.year,
      analog: fieldReadinessSeries(target, lib, from, to, clock, opts),
      perfect15: fieldReadinessSeries(target, lib, from, to, clock, {
        ...opts,
        perfectLead: 15,
      }),
    };
  });
}

/**
 * What actually happened for every possible sowing day in [from, to]: 1 if a
 * nursery sown that day would be transplanted (field ponded while seedlings are
 * 21–45 days old) and then establish without a damaging dry spell, else 0.
 * This is the observed counterpart of `fieldReadinessSeries`, used to verify it.
 */
export function readinessOutcomes(
  season: Season,
  farm: FarmParams,
  from: number,
  to: number,
): number[] {
  const ponding = pondingFor(season, farm);
  const out: number[] = [];
  for (let t = from; t <= to; t++) {
    const o = simulateSeason(t, farm, ponding);
    out.push(o.resows === 0 && !o.failure && o.transplant !== null ? 1 : 0);
  }
  return out;
}

/** Leave-one-year-out median onset day for each season (fallback: overall median). */
export function looClimMedians(
  seasons: readonly Season[],
  onset: OnsetParams,
): number[] {
  const all = seasonOnsets(seasons, onset);
  return seasons.map((_, i) => {
    const xs = all.filter((x, j): x is number => j !== i && x !== null);
    return Math.round(median(xs));
  });
}

export type StrategyOutcomes = Record<StrategyId, SeasonOutcome[]>;

export function runDecisions(
  seasons: readonly Season[],
  onset: OnsetParams,
  farm: FarmParams,
  readiness: readonly Readiness[],
  readinessFrom: number,
  pStar: number,
  climMedians: readonly number[],
): StrategyOutcomes {
  const out = Object.fromEntries(
    STRATEGIES.map((id) => [id, [] as SeasonOutcome[]]),
  ) as StrategyOutcomes;
  seasons.forEach((season, i) => {
    const ponding = pondingFor(season, farm);
    const r = readiness[i];
    for (const id of STRATEGIES) {
      const sow = sowingDay(id, {
        season,
        onset,
        climMedian: climMedians[i] as number,
        pStar,
        readinessFrom,
        ...(r ? { readiness: r.analog, readinessPerfect: r.perfect15 } : {}),
      });
      out[id].push(simulateSeason(sow, farm, ponding));
    }
  });
  return out;
}

export interface OutcomeSummary {
  meanLoss: number;
  cvar10: number;
  failureRate: number;
  resowRate: number;
  meanTransplant: number | null;
  meanSow: number;
}

export function summarize(xs: readonly SeasonOutcome[]): OutcomeSummary {
  const n = xs.length;
  const tps = xs
    .filter((x) => x.transplant !== null)
    .map((x) => x.transplant as number);
  return {
    meanLoss: xs.reduce((a, x) => a + x.loss, 0) / n,
    cvar10: cvar(
      xs.map((x) => x.loss),
      0.1,
    ),
    failureRate: xs.filter((x) => x.failure).length / n,
    resowRate: xs.filter((x) => x.resows > 0).length / n,
    meanTransplant: tps.length
      ? tps.reduce((a, b) => a + b, 0) / tps.length
      : null,
    meanSow: xs.reduce((a, x) => a + x.sow, 0) / n,
  };
}

/** Paired year-bootstrap of mean(a − b): mean and central `level` interval. */
export function bootstrapMeanDiff(
  a: readonly number[],
  b: readonly number[],
  nBoot = 2000,
  seed = 42,
  level = 0.9,
): { mean: number; lo: number; hi: number } {
  const d = a.map((x, i) => x - (b[i] as number));
  const n = d.length;
  const rand = mulberry32(seed);
  const means: number[] = [];
  for (let k = 0; k < nBoot; k++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += d[Math.floor(rand() * n)] as number;
    means.push(s / n);
  }
  means.sort((x, y) => x - y);
  const q = (p: number) =>
    means[Math.min(nBoot - 1, Math.floor(p * nBoot))] as number;
  return {
    mean: d.reduce((x, y) => x + y, 0) / n,
    lo: q((1 - level) / 2),
    hi: q(1 - (1 - level) / 2),
  };
}

/** One verification case: a (year, issue day) pair with every method's category probabilities. */
export interface VerificationCase {
  year: number;
  issue: number;
  /** Observed category: 0 = before issue, 1..weeks = onset week, weeks+1 = later/never. */
  obs: number;
  probs: Record<ForecastMethod, number[]>;
}

export type ForecastMethod = "static" | "evolving" | "analog" | "perfect15";
export const FORECAST_METHODS: readonly ForecastMethod[] = [
  "static",
  "evolving",
  "analog",
  "perfect15",
];

/**
 * Leave-one-year-out verification of weekly onset-category forecasts at each
 * issue day. A case is kept while the season's onset is not yet confirmable
 * from observations (onset + LWS + check window > issue): that is when a
 * farmer still needs a forecast, and it is knowable at the issue date, so the
 * case selection itself leaks no future information.
 */
export function verifyOnsetForecasts(
  seasons: readonly Season[],
  onset: OnsetParams,
  issues: readonly number[],
  opts: AnalogOptions,
  weeks = 4,
): VerificationCase[] {
  const truth = seasonOnsets(seasons, onset);
  const cases: VerificationCase[] = [];
  seasons.forEach((target, i) => {
    const lib = seasons.filter((s) => s.year !== target.year);
    const libOnsets = truth.filter((_, j) => j !== i);
    const o = truth[i] ?? null;
    for (const issue of issues) {
      // Keep the case while the onset is not yet confirmable from observations.
      if (o !== null && o + onset.lws + onset.checkWindow <= issue) continue;
      const obs =
        o === null
          ? weeks + 1
          : Math.min(weeks + 1, 1 + Math.floor((o - issue) / 7));
      cases.push({
        year: target.year,
        issue,
        obs,
        probs: {
          static: climatologyProbs(libOnsets, issue, weeks),
          evolving: climatologyProbs(
            libOnsets,
            issue,
            weeks,
            issue - onset.lws - onset.checkWindow,
          ),
          analog: weeklyOnsetProbs(
            analogForecast(target, lib, issue, onset, opts),
            weeks,
          ),
          perfect15: weeklyOnsetProbs(
            analogForecast(target, lib, issue, onset, {
              ...opts,
              perfectLead: 15,
            }),
            weeks,
          ),
        },
      });
    }
  });
  return cases;
}

/** Mean RPS of a method over cases. */
export function meanRps(
  cases: readonly VerificationCase[],
  m: ForecastMethod,
): number {
  return (
    cases.reduce((s, c) => s + rankedProbabilityScore(c.probs[m], c.obs), 0) /
    cases.length
  );
}

/** Probability of onset within the next 14 days (categories week 1 + week 2). */
export const p14 = (probs: readonly number[]) =>
  (probs[1] ?? 0) + (probs[2] ?? 0);
export const o14 = (c: VerificationCase) =>
  c.obs === 1 || c.obs === 2 ? 1 : 0;
