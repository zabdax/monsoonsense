/** Probabilistic forecast verification (Wilks, Statistical Methods in the Atmospheric Sciences). */

/** Brier score for binary events. p ∈ [0,1], o ∈ {0,1}. */
export function brierScore(p: readonly number[], o: readonly number[]): number {
  if (p.length !== o.length || p.length === 0)
    throw new Error("length mismatch");
  let s = 0;
  for (let i = 0; i < p.length; i++)
    s += ((p[i] as number) - (o[i] as number)) ** 2;
  return s / p.length;
}

/** Skill score relative to a reference score (1 = perfect, 0 = no better than reference). */
export const skillScore = (score: number, reference: number) =>
  reference === 0 ? Number.NaN : 1 - score / reference;

/**
 * Ranked probability score for one forecast over K ordered categories.
 * `probs` sums to 1; `obsCategory` is the index of the observed category.
 */
export function rankedProbabilityScore(
  probs: readonly number[],
  obsCategory: number,
): number {
  let cumF = 0;
  let s = 0;
  for (let k = 0; k < probs.length; k++) {
    cumF += probs[k] as number;
    const cumO = k >= obsCategory ? 1 : 0;
    s += (cumF - cumO) ** 2;
  }
  return s / Math.max(1, probs.length - 1);
}

/** CRPS of an ensemble (empirical CDF) against a scalar observation (e.g. onset day). */
export function crpsEnsemble(members: readonly number[], obs: number): number {
  const m = members.length;
  if (m === 0) return Number.NaN;
  let a = 0;
  for (const x of members) a += Math.abs(x - obs);
  let b = 0;
  for (const x of members) for (const y of members) b += Math.abs(x - y);
  return a / m - b / (2 * m * m);
}

export interface ReliabilityBin {
  lo: number;
  hi: number;
  meanForecast: number;
  observedFrequency: number;
  count: number;
}

/** Reliability diagram bins for binary forecasts. */
export function reliabilityBins(
  p: readonly number[],
  o: readonly number[],
  nBins = 10,
): ReliabilityBin[] {
  const bins = Array.from({ length: nBins }, (_, i) => ({
    lo: i / nBins,
    hi: (i + 1) / nBins,
    sumP: 0,
    sumO: 0,
    count: 0,
  }));
  for (let i = 0; i < p.length; i++) {
    const pi = p[i] as number;
    const b = bins[Math.min(nBins - 1, Math.floor(pi * nBins))];
    if (!b) continue;
    b.sumP += pi;
    b.sumO += o[i] as number;
    b.count++;
  }
  return bins.map((b) => ({
    lo: b.lo,
    hi: b.hi,
    meanForecast: b.count ? b.sumP / b.count : Number.NaN,
    observedFrequency: b.count ? b.sumO / b.count : Number.NaN,
    count: b.count,
  }));
}

/**
 * Relative economic value (Richardson 2000) of a binary warning system for a
 * user with cost/loss ratio α = C/L, given hit rate H, false-alarm rate F and
 * climatological base rate s.
 */
export function relativeEconomicValue(
  alpha: number,
  H: number,
  F: number,
  s: number,
): number {
  const eClim = Math.min(alpha, s);
  const ePerfect = s * alpha;
  const eForecast = F * (1 - s) * alpha - H * s * (1 - alpha) + s;
  const denom = eClim - ePerfect;
  return denom === 0 ? Number.NaN : (eClim - eForecast) / denom;
}

/**
 * Relative economic value curve of a probability forecast of a binary event
 * (Richardson 2000). A user with cost/loss ratio α protects when the forecast
 * probability ≥ threshold. `value` uses threshold = α (the right choice for a
 * calibrated forecast); `envelope` is the best value over all thresholds in
 * `thresholds`, the usual upper envelope.
 */
export function revCurve(
  p: readonly number[],
  o: readonly number[],
  alphas: readonly number[],
  thresholds: readonly number[] = Array.from({ length: 21 }, (_, i) => i / 20),
): { alpha: number; value: number; envelope: number }[] {
  const n = p.length;
  const events = o.reduce((a, b) => a + b, 0);
  const s = events / n;
  const hf = (thr: number) => {
    let h = 0;
    let f = 0;
    for (let i = 0; i < n; i++) {
      if ((p[i] as number) < thr) continue;
      if (o[i] === 1) h++;
      else f++;
    }
    return {
      H: events ? h / events : 0,
      F: n - events ? f / (n - events) : 0,
    };
  };
  const byThr = thresholds.map(hf);
  return alphas.map((alpha) => {
    const at = hf(alpha);
    const value = relativeEconomicValue(alpha, at.H, at.F, s);
    const envelope = Math.max(
      ...byThr.map((x) => relativeEconomicValue(alpha, x.H, x.F, s)),
    );
    return { alpha, value, envelope };
  });
}
