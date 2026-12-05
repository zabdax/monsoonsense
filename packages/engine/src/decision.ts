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
 * (gap-filling / replanting).
 *
 * Season-long water stress: a "stress day" is a day with no ponded water and a
 * soil deficit ≥ `crop.stressDeficit`. The fraction of stress days in the
 * vegetative and reproductive stages reduces yield multiplicatively,
 *   Y = Yp · (1 − vegLossMax·f_veg) · (1 − repLossMax·f_rep),
 * with maximum losses taken from Bangladesh rainfed-Aman reviews (vegetative
 * 20–25 %, reproductive 28–50 %). For photoperiod-sensitive varieties
 * (BR11-type) the reproductive stage sits on fixed calendar dates, so late
 * transplanting only shortens the vegetative stage; for short-duration,
 * photoperiod-insensitive varieties every stage moves with the transplanting
 * date, so early establishment lets the crop flower before the October
 * terminal drought.
 *
 * Early transplanting has a cost too (S-2): before `earlyBefore` the field is
 * usually still under Aus rice, jute or a fallow crop, and a photoperiod-sensitive
 * crop gains nothing from a longer vegetative stage. Each day of transplanting
 * before `earlyBefore` costs `earlyPenalty` (an opportunity cost, swept 0–30
 * kg/ha/day in the sensitivity analysis). Without it, every forecast trigger at
 * a wet delta site sows on the first possible day (issue K-1).
 *
 * Losses are in kg ha⁻¹ of grain so no currency assumption is needed. Every
 * number here is a swept assumption, not a measured Bangladesh constant (see
 * docs/research/RESEARCH_REPORT.md and docs/research/science-upgrade-2026-12.md).
 */
import { scanOnset } from "./onset.js";
import type { Season } from "./season.js";
import { seasonIndex } from "./season.js";
import { THRESHOLD_RULE } from "./sites.js";
import type { OnsetParams } from "./types.js";
import type { WaterBalanceParams, WaterBalanceStep } from "./waterBalance.js";
import { firstTransplantDay, simulatePonding } from "./waterBalance.js";

export type Variety = "sensitive" | "insensitive";

export interface CropParams {
  /** Photoperiod-sensitive (BR11-type, fixed flowering window) or short-duration insensitive. */
  variety: Variety;
  /** Relative yield loss if every vegetative-stage day is a stress day. */
  vegLossMax: number;
  /** Relative yield loss if every reproductive-stage day is a stress day. */
  repLossMax: number;
  /** Soil deficit (mm) that, with no ponded water, makes a stress day. */
  stressDeficit: number;
  /** Insensitive variety: days from transplanting to panicle initiation. */
  daysToPI: number;
  /** Insensitive variety: length of the reproductive stage (PI → grain set), days. */
  reproDays: number;
  /** Sensitive variety: season day of panicle initiation. */
  piDay: number;
  /** Sensitive variety: season day the reproductive stage ends. */
  reproEnd: number;
}

export const DEFAULT_CROP: CropParams = {
  variety: "sensitive",
  vegLossMax: 0.25,
  repLossMax: 0.5,
  stressDeficit: 20,
  daysToPI: 35,
  reproDays: 30,
  piDay: seasonIndex("09-20"),
  reproEnd: seasonIndex("10-25"),
};

export interface FarmParams {
  water: WaterBalanceParams;
  crop: CropParams;
  minSeedlingAge: number;
  maxSeedlingAge: number;
  /** Last season day on which transplanting is still attempted. */
  latestTransplant: number;
  /** Season day after which every day of delay costs `latePenalty`. */
  optimalBy: number;
  /** Yield loss per day of late transplanting, kg/ha/day (literature: ~24–109). */
  latePenalty: number;
  /** Season day before which transplanting costs `earlyPenalty` per day (field still occupied). */
  earlyBefore: number;
  /** Opportunity cost per day of transplanting before `earlyBefore`, kg/ha/day. */
  earlyPenalty: number;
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
  crop: DEFAULT_CROP,
  minSeedlingAge: 21,
  maxSeedlingAge: 45,
  latestTransplant: seasonIndex("08-31"),
  // Rajshahi water-balance work finds unavoidable yield risk after ~25 July
  // (Bangladesh Rice Journal; see docs/research/RESEARCH_REPORT.md). Swept 15 Jul–15 Aug.
  optimalBy: seasonIndex("07-25"),
  latePenalty: 50,
  // Aus rice / jute harvest and land preparation in July; swept 15 Jun–15 Jul and 0–30 kg/ha/day.
  earlyBefore: seasonIndex("07-01"),
  earlyPenalty: 10,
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
  /** Days transplanted before `earlyBefore`. */
  earlyDays: number;
  /** Fraction of vegetative / reproductive days that were water-stress days. */
  vegStress: number;
  repStress: number;
  /** Yield lost to season-long water stress, kg/ha (part of `loss`). */
  stressLoss: number;
  /** Total loss, kg/ha. */
  loss: number;
}

/** Stage windows [from, to) for a crop transplanted on day `t`. */
export function cropStages(
  t: number,
  crop: CropParams,
): { veg: [number, number]; rep: [number, number] } {
  if (crop.variety === "insensitive") {
    const pi = t + crop.daysToPI;
    return { veg: [t, pi], rep: [pi, pi + crop.reproDays] };
  }
  return {
    veg: [t, Math.max(t, crop.piDay)],
    rep: [crop.piDay, crop.reproEnd],
  };
}

function stressFraction(
  ponding: readonly WaterBalanceStep[],
  [from, to]: [number, number],
  deficit: number,
): number {
  // Days beyond the record are treated as unstressed (the season ends 30 Nov).
  if (to <= from) return 0;
  let n = 0;
  for (let d = from; d < to; d++) {
    const s = ponding[d];
    if (s && s.depth === 0 && s.deficit >= deficit) n++;
  }
  return n / (to - from);
}

/** Season-long water-stress yield loss for a crop transplanted on day `t`. */
export function waterStressLoss(
  t: number,
  farm: FarmParams,
  ponding: readonly WaterBalanceStep[],
): { vegStress: number; repStress: number; loss: number } {
  const st = cropStages(t, farm.crop);
  const vegStress = stressFraction(ponding, st.veg, farm.crop.stressDeficit);
  const repStress = stressFraction(ponding, st.rep, farm.crop.stressDeficit);
  const rel =
    1 -
    (1 - farm.crop.vegLossMax * vegStress) *
      (1 - farm.crop.repLossMax * repStress);
  return { vegStress, repStress, loss: rel * farm.potentialYield };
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
      const earlyDays = Math.max(0, farm.earlyBefore - t);
      const ws = waterStressLoss(t, farm, ponding);
      return {
        sow: s,
        transplant: t,
        resows,
        failure,
        lateDays,
        earlyDays,
        vegStress: ws.vegStress,
        repStress: ws.repStress,
        stressLoss: ws.loss,
        loss: Math.min(
          farm.potentialYield + resows * farm.resowCost,
          lateDays * farm.latePenalty +
            earlyDays * farm.earlyPenalty +
            resows * farm.resowCost +
            (failure ? farm.failureLoss * farm.potentialYield : 0) +
            ws.loss,
        ),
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
        earlyDays: 0,
        vegStress: 0,
        repStress: 0,
        stressLoss: 0,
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
  | "calendarForecast"
  | "forecastPerfect15"
  | "hanHindsight";

export const STRATEGIES: readonly StrategyId[] = [
  "fixed",
  "threshold",
  "climMedian",
  "hanConfirmed",
  "forecast",
  "calendarForecast",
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

/** First season day ≥ `notBefore` on which the series (indexed from `from`) reaches `pStar`. */
export function firstAbove(
  series: readonly number[] | undefined,
  from: number,
  pStar: number,
  notBefore = from,
): number | null {
  if (!series) return null;
  for (let i = Math.max(0, notBefore - from); i < series.length; i++)
    if ((series[i] as number) >= pStar) return from + i;
  return null;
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
    case "calendarForecast": {
      // The farmer's usual date, delayed while the forecast says the field
      // is unlikely to be ready: the forecast as a "wait" signal, not a trigger.
      const d0 = x.fixedDay ?? seasonIndex("06-15");
      return cap(
        firstAbove(x.readiness, x.readinessFrom ?? start, x.pStar, d0) ??
          (x.readiness ? null : d0),
      );
    }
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
