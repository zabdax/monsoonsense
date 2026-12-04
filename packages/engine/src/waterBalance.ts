/**
 * Daily bunded-paddy ponding water balance (bucket model):
 *
 *   H_t = clamp(H_{t-1} + P_t - Kc·ET0_t - Perc_t, 0, bund)
 *
 * Defaults mirror the DSSAT setup in Han et al. (2024): 15 cm bunds,
 * 2 mm/day percolation, transplanting requires ≥ 30 mm ponded water.
 * This is a transparent screening model, not a crop-growth model; it does not
 * predict yield.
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
}

export function simulatePonding(
  rain: readonly number[],
  et0: readonly number[],
  params: WaterBalanceParams,
): WaterBalanceStep[] {
  const out: WaterBalanceStep[] = [];
  let h = params.initial;
  for (let t = 0; t < rain.length; t++) {
    const p = rain[t] ?? 0;
    const et = (et0[t] ?? 0) * params.kc;
    const perc = h > 0 ? params.percolation : 0;
    let next = h + p - et - perc;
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
    h = Math.max(0, next);
    out.push({ depth: h, overflow, irrigation });
  }
  return out;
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
