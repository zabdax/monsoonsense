/**
 * Who benefits from a probabilistic forecast?
 *
 * Farmers differ in risk attitude and in what a failed nursery costs them, so
 * there is no single "best" action threshold (Aitken et al. 2026, arXiv:2603.07893:
 * a calibrated probabilistic forecast weakly dominates any coarsened
 * deterministic message when users have heterogeneous thresholds). We test that
 * claim empirically, for transplanted rice:
 *
 *  - "probabilistic": each farmer type picks its own probability threshold p*
 *    from past seasons (leave-one-year-out) to maximise its own expected utility;
 *  - "deterministic": everyone receives the same go / wait message (p ≥ 0.5);
 *  - "calendar": the farmer's usual sowing date, no forecast.
 *
 * Utility is constant relative risk aversion over net grain yield, reported as
 * a certainty equivalent (kg/ha): the sure yield the farmer would accept
 * instead of the risky outcome. γ = 0 is risk-neutral (the mean).
 */
import { mulberry32 } from "./rng.js";

/** CRRA certainty equivalent of net yields (kg/ha), with a small floor so log/powers stay finite. */
export function certaintyEquivalent(
  netYields: readonly number[],
  gamma: number,
  floor = 50,
): number {
  const ys = netYields.map((y) => Math.max(floor, y));
  const n = ys.length;
  if (n === 0) return Number.NaN;
  if (gamma === 0) return ys.reduce((a, b) => a + b, 0) / n;
  if (gamma === 1) return Math.exp(ys.reduce((a, y) => a + Math.log(y), 0) / n);
  const m = ys.reduce((a, y) => a + y ** (1 - gamma), 0) / n;
  return m ** (1 / (1 - gamma));
}

/**
 * Leave-one-year-out threshold choice. `outcomes[k][i]` is the net yield in
 * season i when acting on threshold k. For each held-out season the threshold
 * maximising the certainty equivalent over the other seasons is applied.
 * Returns the held-out net yields and the chosen threshold index per season.
 */
export function looChooseThreshold(
  outcomes: readonly (readonly number[])[],
  gamma: number,
): { netYield: number[]; chosen: number[] } {
  const n = outcomes[0]?.length ?? 0;
  const netYield: number[] = [];
  const chosen: number[] = [];
  for (let i = 0; i < n; i++) {
    let best = 0;
    let bestCe = Number.NEGATIVE_INFINITY;
    outcomes.forEach((o, k) => {
      const ce = certaintyEquivalent(
        o.filter((_, j) => j !== i),
        gamma,
      );
      if (ce > bestCe + 1e-9) {
        bestCe = ce;
        best = k;
      }
    });
    chosen.push(best);
    netYield.push(outcomes[best]?.[i] as number);
  }
  return { netYield, chosen };
}

/**
 * Year-bootstrap of the certainty-equivalent gain CE(a) − CE(b) on paired
 * seasons: point value and central `level` interval.
 */
export function bootstrapCeGain(
  a: readonly number[],
  b: readonly number[],
  gamma: number,
  nBoot = 1000,
  seed = 7,
  level = 0.9,
): { value: number; lo: number; hi: number } {
  const n = a.length;
  const rand = mulberry32(seed);
  const boots: number[] = [];
  const sa: number[] = new Array(n);
  const sb: number[] = new Array(n);
  for (let k = 0; k < nBoot; k++) {
    for (let i = 0; i < n; i++) {
      const j = Math.floor(rand() * n);
      sa[i] = a[j] as number;
      sb[i] = b[j] as number;
    }
    boots.push(certaintyEquivalent(sa, gamma) - certaintyEquivalent(sb, gamma));
  }
  boots.sort((x, y) => x - y);
  const q = (p: number) =>
    boots[Math.min(nBoot - 1, Math.floor(p * nBoot))] as number;
  return {
    value: certaintyEquivalent(a, gamma) - certaintyEquivalent(b, gamma),
    lo: q((1 - level) / 2),
    hi: q(1 - (1 - level) / 2),
  };
}

/**
 * Regret analysis across scenarios (e.g. unknown farm economics). `loss[r][s]` is
 * the loss of rule r in scenario s. Regret = loss − best loss in that scenario.
 * The minimax-regret rule is the one whose worst regret is smallest: the safest
 * choice when nobody knows which scenario is true.
 */
export function regretTable(loss: readonly (readonly number[])[]): {
  maxRegret: number[];
  meanRegret: number[];
  bestShare: number[];
  minimax: number;
} {
  const R = loss.length;
  const S = loss[0]?.length ?? 0;
  const maxRegret = new Array<number>(R).fill(0);
  const meanRegret = new Array<number>(R).fill(0);
  const bestShare = new Array<number>(R).fill(0);
  for (let s = 0; s < S; s++) {
    let best = Number.POSITIVE_INFINITY;
    for (let r = 0; r < R; r++) best = Math.min(best, loss[r]?.[s] as number);
    for (let r = 0; r < R; r++) {
      const g = (loss[r]?.[s] as number) - best;
      maxRegret[r] = Math.max(maxRegret[r] as number, g);
      meanRegret[r] = (meanRegret[r] as number) + g / S;
      if (g <= 1e-9) bestShare[r] = (bestShare[r] as number) + 1 / S;
    }
  }
  let minimax = 0;
  for (let r = 1; r < R; r++)
    if ((maxRegret[r] as number) < (maxRegret[minimax] as number)) minimax = r;
  return { maxRegret, meanRegret, bestShare, minimax };
}
