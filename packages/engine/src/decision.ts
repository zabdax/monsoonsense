/**
 * Two-clock transplanting decision model for rainfed Aman rice.
 *
 * Clock 1 — the nursery: seedlings sown on day S can be transplanted from
 * S + minSeedlingAge and are over-aged after S + maxSeedlingAge (the farmer
 * then re-sows the nursery at a cost).
 * Clock 2 — the field: transplanting needs ≥ `transplantThreshold` mm of
 * ponded water from the bunded-paddy water balance (with soil soaking).
 *
 * After transplanting, a run of `dryStressDays` consecutive days with no ponded
 * water inside the establishment window counts as an establishment failure
 * (gap-filling / replanting). Losses are expressed in kg ha⁻¹ of grain so no
 * currency assumption is needed. Every number here is a swept assumption, not
 * a measured Bangladesh constant (see docs/research/RESEARCH_REPORT.md).
 */
import { scanOnset } from "./onset.js";
import type { Season } from "./season.js";
import { seasonIndex } from "./season.js";
import { THRESHOLD_RULE } from "./sites.js";
import type { OnsetParams } from "./types.js";
import type { WaterBalanceParams, WaterBalanceStep } from "./waterBalance.js";
import { firstTransplantDay, simulatePonding } from "./waterBalance.js";

export interface FarmParams {
  water: WaterBalanceParams;
  minSeedlingAge: number;
  maxSeedlingAge: number;
  /** Last season day on which transplanting is still attempted. */
  latestTransplant: number;
  /** Season day after which every day of delay costs `latePenalty`. */
  optimalBy: number;
  /** Yield loss per day of late transplanting, kg/ha/day (literature: ~24–109). */
  latePenalty: number;
  /** Attainable rainfed yield, kg/ha. */
  potentialYield: number;
  /** Cost of re-sowing the nursery, in kg/ha grain equivalent. */
  resowCost: number;
  /** Consecutive dry (no ponding) days after transplanting that cause establishment failure. */
  dryStressDays: number;
  /** Days after transplanting checked for establishment failure. */
  establishmentWindow: number;
  /** Fraction of potential yield lost to an establishment failure. */
  failureLoss: number;
}

export const DEFAULT_FARM: FarmParams = {
  water: {
    bund: 150,
    percolation: 2,
    kc: 1.05,
    initial: 0,
    transplantThreshold: 30,
    soak: 100,
  },
  minSeedlingAge: 21,
  maxSeedlingAge: 45,
  latestTransplant: seasonIndex("08-31"),
  // Rajshahi water-balance work finds unavoidable yield risk after ~25 July
  // (Bangladesh Rice Journal; see docs/research/RESEARCH_REPORT.md). Swept 15 Jul–15 Aug.
  optimalBy: seasonIndex("07-25"),
  latePenalty: 50,
  potentialYield: 4500,
  resowCost: 150,
  dryStressDays: 7,
  establishmentWindow: 30,
  failureLoss: 0.25,
};

export interface SeasonOutcome {
  /** Final nursery sowing day (after any re-sowing). */
  sow: number;
  transplant: number | null;
  resows: number;
  failure: boolean;
  lateDays: number;
  /** Total loss, kg/ha. */
  loss: number;
}

export function simulateSeason(
  sow: number,
  farm: FarmParams,
  ponding: readonly WaterBalanceStep[],
): SeasonOutcome {
  const thr = farm.water.transplantThreshold;
  let s = sow;
  let resows = 0;
  for (;;) {
    const t = firstTransplantDay(ponding, s + farm.minSeedlingAge, thr);
    const ok = t !== null && t <= farm.latestTransplant;
    if (ok && t <= s + farm.maxSeedlingAge) {
      let run = 0;
      let failure = false;
      const end = Math.min(ponding.length, t + farm.establishmentWindow);
      for (let d = t; d < end; d++) {
        run = (ponding[d]?.depth ?? 0) > 0 ? 0 : run + 1;
        if (run >= farm.dryStressDays) {
          failure = true;
          break;
        }
      }
      const lateDays = Math.max(0, t - farm.optimalBy);
      return {
        sow: s,
        transplant: t,
        resows,
        failure,
        lateDays,
        loss:
          lateDays * farm.latePenalty +
          resows * farm.resowCost +
          (failure ? farm.failureLoss * farm.potentialYield : 0),
      };
    }
    // Seedlings over-age (or the field never ponds in time): re-sow if it can still work.
    const resowDay = s + farm.maxSeedlingAge;
    if (!ok || resowDay + farm.minSeedlingAge > farm.latestTransplant) {
      return {
        sow: s,
        transplant: null,
        resows,
        failure: true,
        lateDays: Math.max(0, farm.latestTransplant - farm.optimalBy),
        loss: farm.potentialYield + resows * farm.resowCost,
      };
    }
    s = resowDay;
    resows++;
  }
}

export type StrategyId =
  | "fixed"
  | "threshold"
  | "climMedian"
  | "hanConfirmed"
  | "forecast"
  | "forecastPerfect15"
  | "hanHindsight";

export const STRATEGIES: readonly StrategyId[] = [
  "fixed",
  "threshold",
  "climMedian",
  "hanConfirmed",
  "forecast",
  "forecastPerfect15",
  "hanHindsight",
];

export interface StrategyInputs {
  season: Season;
  onset: OnsetParams;
  /** Median onset day of the training years (leave-one-year-out). */
  climMedian: number;
  /** Daily two-clock readiness P(field ponded while seedlings are usable), indexed from `readinessFrom`. */
  readiness?: readonly number[];
  readinessPerfect?: readonly number[];
  readinessFrom?: number;
  /** Probability needed before the forecast strategy sows the nursery. */
  pStar: number;
  /** Day for the "fixed" calendar strategy (default 15 June, Han's Static 1). */
  fixedDay?: number;
  /** Sowing day if a rule-based strategy has not triggered (default 15 July). */
  fallbackDay?: number;
}

function firstAbove(
  series: readonly number[] | undefined,
  from: number,
  pStar: number,
): number | null {
  if (!series) return null;
  const i = series.findIndex((p) => p >= pStar);
  return i < 0 ? null : from + i;
}

/** Nursery sowing day chosen by each strategy, using only the information that strategy is allowed. */
export function sowingDay(id: StrategyId, x: StrategyInputs): number {
  const fallback = x.fallbackDay ?? seasonIndex("07-15");
  const start = seasonIndex(x.onset.searchStart);
  const cap = (d: number | null) =>
    d === null ? fallback : Math.min(d, fallback);
  switch (id) {
    case "fixed":
      return x.fixedDay ?? seasonIndex("06-15");
    case "climMedian":
      return x.climMedian;
    case "threshold": {
      const i = scanOnset(x.season.rain, start, THRESHOLD_RULE);
      return cap(i === null ? null : i + THRESHOLD_RULE.lws);
    }
    case "hanConfirmed": {
      // Real time: the onset is only certain once its dry-spell check window has passed.
      const i = scanOnset(x.season.rain, start, x.onset);
      return cap(i === null ? null : i + x.onset.lws + x.onset.checkWindow);
    }
    case "hanHindsight": {
      const i = scanOnset(x.season.rain, start, x.onset);
      return cap(i);
    }
    case "forecast":
      return cap(firstAbove(x.readiness, x.readinessFrom ?? start, x.pStar));
    case "forecastPerfect15":
      return cap(
        firstAbove(x.readinessPerfect, x.readinessFrom ?? start, x.pStar),
      );
  }
}

export function pondingFor(season: Season, farm: FarmParams) {
  return simulatePonding(season.rain, season.et0, farm.water);
}

/** Mean of the worst `alpha` fraction of losses (conditional value at risk). */
export function cvar(losses: readonly number[], alpha = 0.1): number {
  const xs = [...losses].sort((a, b) => b - a);
  const k = Math.max(1, Math.round(alpha * xs.length));
  return xs.slice(0, k).reduce((a, b) => a + b, 0) / k;
}
