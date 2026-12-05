/**
 * Expected-loss ("Bayes") sowing rule.
 *
 * A probability threshold p* has to be tuned, and when the readiness probability
 * saturates near 1 every threshold gives the same answer (issue K-5). A decision
 * maker who trusts the ensemble instead compares expected losses directly:
 *
 *   on day t, for each candidate sowing day t + o (o ∈ offsets), run the full
 *   two-clock decision model on every ensemble member and average the loss;
 *   sow today if today's expected loss is no worse than waiting.
 *
 * Every member is the observed season up to t (or t + perfectLead) continued with
 * another year's rain and ET0, optionally rescaled to an archived QPF (see
 * `AnalogOptions.qpf`). Waiting is judged with today's forecast only; tomorrow the
 * rule is re-run with one more observed day. It needs no tuning, and it uses every
 * cost in the farm model (late and early transplanting, re-sowing, establishment
 * failure, season-long water stress).
 */
import type { FarmParams } from "./decision.js";
import { simulateSeason } from "./decision.js";
import type { AnalogOptions } from "./probabilistic.js";
import { chooseAnalogs, spliceMember } from "./probabilistic.js";
import type { Season } from "./season.js";
import { simulatePonding } from "./waterBalance.js";

export const BAYES_OFFSETS: readonly number[] = [0, 3, 7, 14, 21, 28];

/** Expected loss of sowing on each day t + offset, under the ensemble issued on day t. */
export function expectedSowingLosses(
  target: Season,
  library: readonly Season[],
  t: number,
  farm: FarmParams,
  opts: AnalogOptions = {},
  offsets: readonly number[] = BAYES_OFFSETS,
): number[] {
  const n = target.rain.length;
  const jitter = opts.jitter ?? 0;
  const known = Math.min(n, t + (opts.perfectLead ?? 0));
  const chosen = chooseAnalogs(target, library, known, opts);
  const rain = new Float64Array(n);
  const et0 = new Float64Array(n);
  for (let i = 0; i < known; i++) {
    rain[i] = target.rain[i] as number;
    et0[i] = target.et0[i] as number;
  }
  const out = new Array<number>(offsets.length).fill(0);
  const shifts = 2 * jitter + 1;
  for (const { season, weight } of chosen) {
    for (let shift = -jitter; shift <= jitter; shift++) {
      spliceMember(rain, et0, season, known, shift, opts.qpf, target.year);
      const ponding = simulatePonding(
        Array.from(rain),
        Array.from(et0),
        farm.water,
      );
      offsets.forEach((o, k) => {
        const loss = simulateSeason(t + o, farm, ponding).loss;
        out[k] = (out[k] as number) + (weight / shifts) * loss;
      });
    }
  }
  return out;
}

/**
 * First day in [from, fallback] on which sowing now has the lowest expected loss
 * among the candidate days still before `fallback`; `fallback` if none.
 */
export function bayesSowingDay(
  target: Season,
  library: readonly Season[],
  from: number,
  fallback: number,
  farm: FarmParams,
  opts: AnalogOptions = {},
  offsets: readonly number[] = BAYES_OFFSETS,
): number {
  for (let t = from; t < fallback; t++) {
    const offs = offsets.filter((o) => t + o <= fallback);
    const el = expectedSowingLosses(target, library, t, farm, opts, offs);
    const now = el[0] as number;
    if (el.every((x) => now <= x + 1e-9)) return t;
  }
  return fallback;
}
