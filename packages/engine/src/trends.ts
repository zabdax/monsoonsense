/**
 * Monotonic trend tests for annual series (1981–2025): the Mann–Kendall test
 * with the tie-corrected variance, and the Theil–Sen slope. Missing years
 * (null / NaN) are dropped. Two-sided p-value from the normal approximation
 * with continuity correction (adequate for n ≥ 10).
 */

export interface TrendResult {
  n: number;
  /** Mann–Kendall S statistic. */
  s: number;
  z: number;
  p: number;
  /** Theil–Sen slope, units per year. */
  slope: number;
  /** Slope × 10: change per decade. */
  perDecade: number;
}

/** Standard normal CDF (Abramowitz & Stegun 26.2.17, |error| < 7.5e-8). */
export function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp((-x * x) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t *
        (-0.356563782 +
          t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
}

export function mannKendall(
  years: readonly number[],
  values: readonly (number | null)[],
): TrendResult {
  const xs: number[] = [];
  const ys: number[] = [];
  values.forEach((v, i) => {
    if (v !== null && Number.isFinite(v)) {
      xs.push(years[i] as number);
      ys.push(v);
    }
  });
  const n = ys.length;
  let s = 0;
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++)
    for (let j = i + 1; j < n; j++) {
      const dy = (ys[j] as number) - (ys[i] as number);
      s += Math.sign(dy);
      const dx = (xs[j] as number) - (xs[i] as number);
      if (dx !== 0) slopes.push(dy / dx);
    }
  // Tie correction.
  const counts = new Map<number, number>();
  for (const y of ys) counts.set(y, (counts.get(y) ?? 0) + 1);
  let ties = 0;
  for (const t of counts.values()) ties += t * (t - 1) * (2 * t + 5);
  const variance = (n * (n - 1) * (2 * n + 5) - ties) / 18;
  const z =
    variance <= 0
      ? 0
      : s > 0
        ? (s - 1) / Math.sqrt(variance)
        : s < 0
          ? (s + 1) / Math.sqrt(variance)
          : 0;
  slopes.sort((a, b) => a - b);
  const m = slopes.length;
  const slope =
    m === 0
      ? 0
      : m % 2
        ? (slopes[(m - 1) / 2] as number)
        : ((slopes[m / 2 - 1] as number) + (slopes[m / 2] as number)) / 2;
  return {
    n,
    s,
    z,
    p: 2 * (1 - normalCdf(Math.abs(z))),
    slope,
    perDecade: slope * 10,
  };
}

/** Longest run of consecutive days with rain < `dry` mm in [from, to). */
export function longestDrySpell(
  rain: ArrayLike<number>,
  from: number,
  to: number,
  dry = 1,
): number {
  let best = 0;
  let run = 0;
  for (let i = from; i < Math.min(to, rain.length); i++) {
    run = (rain[i] as number) < dry ? run + 1 : 0;
    if (run > best) best = run;
  }
  return best;
}
