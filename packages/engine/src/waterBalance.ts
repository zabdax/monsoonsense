/**
 * Daily bunded-paddy ponding water balance (bucket model):
 *
 *   H_t = clamp(H_{t-1} + P_t - Kc·ET0_t - Perc_t, 0, bund)
 *
 * Defaults mirror the DSSAT setup in Han et al. (2024): 15 cm bunds,
 * 2 mm/day percolation, transplanting requires ≥ 30 mm ponded water.
 * This is a transparent screening model, not a crop-growth model. The
 * decision model turns its daily stress signal (no ponding and a soil deficit)
 * into a stage-weighted relative yield loss; see decision.ts.
 */
export interface WaterBalanceParams {
  /** Bund height = maximum ponding depth, mm. */
  bund: number;
  /** Percolation + seepage loss, mm/day (only while water is ponded). */
  percolation: number;
  /** Crop coefficient applied to ET0. */
  kc: number;
  /** Initial ponded depth, mm. */
  initial: number;
  /** Ponding depth required to transplant, mm. */
  transplantThreshold: number;
  /** Optional supplementary irrigation: top up to this depth when below `irrigateBelow`. */
  irrigateTo?: number;
  irrigateBelow?: number;
  /**
   * Pre-puddling soil soaking requirement, mm. Rain must first refill this
   * soil-water deficit before any water can pond; while the field is dry,
   * evapotranspiration re-opens the deficit (up to this cap). Omit or 0 to
   * start ponding immediately, as in the plain bucket.
   */
  soak?: number;
}

export const HAN2024_WATER: WaterBalanceParams = {
  bund: 150,
  percolation: 2,
  kc: 1.05,
  initial: 0,
  transplantThreshold: 30,
};

export interface WaterBalanceStep {
  depth: number;
  overflow: number;
  irrigation: number;
  /** Unfilled soil-water deficit at the end of the day, mm (0 while ponded). */
  deficit: number;
}

/** Water state carried between days: ponded depth and unfilled soil-soaking deficit, mm. */
export interface PondState {
  h: number;
  deficit: number;
}

export const initialPondState = (params: WaterBalanceParams): PondState => ({
  h: params.initial,
  deficit: params.initial > 0 ? 0 : (params.soak ?? 0),
});

/** Advance the bucket by one day, mutating `s`. Returns that day's step. */
export function pondingStep(
  s: PondState,
  rain: number,
  et0: number,
  params: WaterBalanceParams,
): WaterBalanceStep {
  const soakCap = params.soak ?? 0;
  const et = et0 * params.kc;
  let next: number;
  if (s.h === 0 && s.deficit > 0) {
    // Unsaturated soil: the day's net water goes into the soil deficit.
    s.deficit = Math.min(soakCap, s.deficit - (rain - et));
    if (s.deficit >= 0)
      return { depth: 0, overflow: 0, irrigation: 0, deficit: s.deficit };
    next = -s.deficit; // surplus beyond saturation starts to pond
    s.deficit = 0;
  } else {
    next = s.h + rain - et - (s.h > 0 ? params.percolation : 0);
  }
  let irrigation = 0;
  if (
    params.irrigateBelow !== undefined &&
    params.irrigateTo !== undefined &&
    next < params.irrigateBelow
  ) {
    irrigation = params.irrigateTo - Math.max(0, next);
    next = params.irrigateTo;
  }
  let overflow = 0;
  if (next > params.bund) {
    overflow = next - params.bund;
    next = params.bund;
  }
  s.h = Math.max(0, next);
  // A pond that drains below zero leaves the soil drying out again.
  if (s.h === 0 && soakCap > 0)
    s.deficit = Math.min(soakCap, Math.max(0, -next));
  return { depth: s.h, overflow, irrigation, deficit: s.deficit };
}

export function simulatePonding(
  rain: readonly number[],
  et0: readonly number[],
  params: WaterBalanceParams,
): WaterBalanceStep[] {
  const s = initialPondState(params);
  return rain.map((p, t) => pondingStep(s, p, et0[t] ?? 0, params));
}

/**
 * First day index ≥ `earliest` on which ponding reaches the transplant
 * threshold, or null. `earliest` encodes seedling age (e.g. sowing + 21 days).
 */
export function firstTransplantDay(
  steps: readonly WaterBalanceStep[],
  earliest: number,
  threshold: number,
): number | null {
  for (let t = Math.max(0, earliest); t < steps.length; t++) {
    if ((steps[t]?.depth ?? 0) >= threshold) return t;
  }
  return null;
}

/** Count of days in [from, to) where ponding is below `threshold` (stress days). */
export function deficitDays(
  steps: readonly WaterBalanceStep[],
  from: number,
  to: number,
  threshold = 0.0001,
): number {
  let c = 0;
  for (let t = Math.max(0, from); t < Math.min(to, steps.length); t++) {
    if ((steps[t]?.depth ?? 0) < threshold) c++;
  }
  return c;
}
