/**
 * Climatological onset benchmarks.
 *
 *  - Static climatology: the historical onset distribution, ignoring the issue date.
 *  - Evolving expectations (Aitken et al. 2026, arXiv:2603.07893): the same
 *    distribution, kernel-smoothed and conditioned on "no onset known yet" — the
 *    benchmark a farmer's own experience already provides, and the one a
 *    forecast has to beat.
 */
import { scanOnset } from "./onset.js";
import type { Season } from "./season.js";
import { SEASON_LENGTH, seasonIndex } from "./season.js";
import type { OnsetParams } from "./types.js";

/** Onset season-day for each season (null = no onset by season end). */
export function seasonOnsets(
  seasons: readonly Season[],
  params: OnsetParams,
): (number | null)[] {
  const start = seasonIndex(params.searchStart);
  return seasons.map((s) => scanOnset(s.rain, start, params));
}

/** Gaussian-kernel smoothed daily onset density (sums to the fraction of years with an onset). */
export function onsetDensity(
  onsets: readonly (number | null)[],
  bandwidth?: number,
): number[] {
  const xs = onsets.filter((x): x is number => x !== null);
  const dens = new Array<number>(SEASON_LENGTH).fill(0);
  if (xs.length === 0) return dens;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(
    xs.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, xs.length - 1),
  );
  // Silverman's rule of thumb, floored at 2 days.
  const h = bandwidth ?? Math.max(2, 1.06 * sd * xs.length ** -0.2);
  for (const x of xs) {
    let z = 0;
    const k = new Array<number>(SEASON_LENGTH);
    for (let d = 0; d < SEASON_LENGTH; d++) {
      k[d] = Math.exp(-0.5 * ((d - x) / h) ** 2);
      z += k[d] as number;
    }
    for (let d = 0; d < SEASON_LENGTH; d++)
      dens[d] = (dens[d] as number) + (k[d] as number) / z / onsets.length;
  }
  return dens;
}

/**
 * Category probabilities [before issue, week 1..weeks, later or never] from a
 * kernel-smoothed onset density plus a "never" mass.
 *
 * `knownNotBefore` = evolving expectations: the day before which an onset
 * would already be known at the issue date; mass earlier than that is removed
 * and the rest renormalised. With a false-onset check, an onset is only
 * *confirmable* once its wet spell and dry-spell window have been observed,
 * so pass `issue − lws − checkWindow`, not `issue`: "no onset yet" is itself
 * uncertain for the last few weeks. Omit for static climatology.
 */
export function climatologyProbs(
  onsets: readonly (number | null)[],
  issue: number,
  weeks = 4,
  knownNotBefore?: number,
): number[] {
  const dens = onsetDensity(onsets);
  const never = onsets.filter((x) => x === null).length / onsets.length;
  const out = new Array<number>(weeks + 2).fill(0);
  let removed = 0;
  for (let d = 0; d < SEASON_LENGTH; d++) {
    if (knownNotBefore !== undefined && d < knownNotBefore) {
      removed += dens[d] as number;
      continue;
    }
    const c =
      d < issue ? 0 : Math.min(weeks + 1, 1 + Math.floor((d - issue) / 7));
    out[c] = (out[c] as number) + (dens[d] as number);
  }
  out[weeks + 1] = (out[weeks + 1] as number) + never;
  const remaining = 1 - removed;
  if (remaining <= 1e-9) return out.map((_, i) => (i === weeks + 1 ? 1 : 0));
  return out.map((p) => p / remaining);
}
