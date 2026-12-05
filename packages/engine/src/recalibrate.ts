/**
 * Han et al. (2024) recipe for the agronomic-onset parameters, applied to any
 * daily rainfall record (task S-4: are the station parameters transferable to
 * CHIRPS?). From the paper (§2.2), over 15 May – 31 October:
 *
 *  - LWS: mean length of wet spells (consecutive days ≥ 1 mm) + 1 SD, rounded;
 *  - AWS: mean total rain of the spells, of at least LWS days, in which every
 *    day's rain ≥ the mean pre-monsoon ET0 (Han use 1 Mar – 31 May; our record
 *    starts on 1 April, so we use 1 April – 31 May);
 *  - LDS: mean length of dry spells (consecutive days ≤ 1 mm) + 1 SD, rounded
 *    (the paper reports means of 4–5 days with SD 1 and picks 5–6);
 *  - ADS: LDS × mean ET0 over 15 May – 31 October.
 *
 * The ET0 values are rounded to whole mm/day as in Han's Table 1.
 */

import type { Season } from "./season.js";
import { seasonIndex } from "./season.js";
import type { OnsetParams } from "./types.js";

export interface CalibrationStats {
  wetSpellMean: number;
  wetSpellSd: number;
  drySpellMean: number;
  drySpellSd: number;
  et0Pre: number;
  et0Monsoon: number;
  /** Spells used for AWS. */
  awsSpells: number;
}

const meanSd = (xs: readonly number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const v =
    xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1);
  return { m, sd: Math.sqrt(v) };
};

/** Lengths of runs where `pred` holds, inside [from, to). Runs cut by the edges count as they are. */
export function runLengths(
  xs: ArrayLike<number>,
  from: number,
  to: number,
  pred: (x: number) => boolean,
): { start: number; len: number }[] {
  const out: { start: number; len: number }[] = [];
  let start = -1;
  for (let i = from; i <= to; i++) {
    const inRun = i < to && pred(xs[i] as number);
    if (inRun && start < 0) start = i;
    if (!inRun && start >= 0) {
      out.push({ start, len: i - start });
      start = -1;
    }
  }
  return out;
}

export function calibrateOnsetParams(
  seasons: readonly Season[],
  base: Pick<OnsetParams, "checkWindow" | "searchStart" | "firstDayMin">,
): { params: OnsetParams; stats: CalibrationStats } {
  const from = seasonIndex("05-15");
  const to = seasonIndex("11-01");
  const pre = [seasonIndex("04-01"), seasonIndex("06-01")] as const;
  const wet: number[] = [];
  const dry: number[] = [];
  let preSum = 0;
  let preN = 0;
  let monSum = 0;
  let monN = 0;
  for (const s of seasons) {
    for (const r of runLengths(s.rain, from, to, (x) => x >= 1))
      wet.push(r.len);
    for (const r of runLengths(s.rain, from, to, (x) => x <= 1))
      dry.push(r.len);
    for (let i = pre[0]; i < pre[1]; i++) {
      preSum += s.et0[i] as number;
      preN++;
    }
    for (let i = from; i < to; i++) {
      monSum += s.et0[i] as number;
      monN++;
    }
  }
  const w = meanSd(wet);
  const d = meanSd(dry);
  const et0Pre = Math.round(preSum / Math.max(1, preN));
  const et0Monsoon = Math.round(monSum / Math.max(1, monN));
  const lws = Math.max(1, Math.round(w.m + w.sd));
  const lds = Math.max(1, Math.round(d.m + d.sd));
  const totals: number[] = [];
  for (const s of seasons)
    for (const r of runLengths(s.rain, from, to, (x) => x >= et0Pre)) {
      if (r.len < lws) continue;
      let sum = 0;
      for (let i = r.start; i < r.start + r.len; i++)
        sum += s.rain[i] as number;
      totals.push(sum);
    }
  const aws = Math.round(meanSd(totals).m);
  return {
    params: { ...base, lws, aws, lds, ads: lds * et0Monsoon },
    stats: {
      wetSpellMean: w.m,
      wetSpellSd: w.sd,
      drySpellMean: d.m,
      drySpellSd: d.sd,
      et0Pre,
      et0Monsoon,
      awsSpells: totals.length,
    },
  };
}
