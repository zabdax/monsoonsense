import type { DailyRecord, OnsetParams, OnsetResult } from "./types.js";

/** Prefix sums so any window total is O(1). */
function prefixSums(rain: readonly number[]): Float64Array {
  const p = new Float64Array(rain.length + 1);
  for (let i = 0; i < rain.length; i++)
    p[i + 1] = (p[i] as number) + (rain[i] as number);
  return p;
}

const windowSum = (p: Float64Array, start: number, len: number) =>
  (p[start + len] as number) - (p[start] as number);

/** Index of the first record on/after the month-day `mmdd` in the same year as `series[0]`. */
export function indexOfMonthDay(
  series: readonly DailyRecord[],
  mmdd: string,
): number {
  const first = series[0];
  if (!first) return -1;
  const target = `${first.date.slice(0, 4)}-${mmdd}`;
  return series.findIndex((d) => d.date >= target);
}

/**
 * Detect agronomic monsoon onset in a single season's daily series.
 *
 * The series should start before `params.searchStart` and run long enough to
 * cover the wet spell plus `checkWindow` days after it. Days near the end of
 * the series whose dry-spell window cannot be fully checked are not accepted
 * as onset (conservative: no onset rather than an unverified one).
 */
export function detectOnset(
  series: readonly DailyRecord[],
  params: OnsetParams,
): OnsetResult {
  const rain = series.map((d) => d.rain);
  const p = prefixSums(rain);
  const start = indexOfMonthDay(series, params.searchStart);
  const falseOnsets: OnsetResult["falseOnsets"] = [];
  if (start < 0) return { onsetIndex: null, onsetDate: null, falseOnsets };

  const n = rain.length;
  for (let i = start; i + params.lws <= n; i++) {
    if ((rain[i] as number) < params.firstDayMin) continue;
    if (windowSum(p, i, params.lws) < params.aws) continue;

    // Wet spell qualifies. Check the following window for a damaging dry spell.
    const afterWet = i + params.lws;
    const checkEnd = afterWet + params.checkWindow; // exclusive
    if (params.checkWindow > 0 && checkEnd > n) break; // cannot verify yet

    let dryStart = -1;
    for (let j = afterWet; j + params.lds <= checkEnd; j++) {
      if (windowSum(p, j, params.lds) < params.ads) {
        dryStart = j;
        break;
      }
    }

    if (dryStart === -1) {
      return { onsetIndex: i, onsetDate: series[i]?.date ?? null, falseOnsets };
    }
    falseOnsets.push({
      index: i,
      date: series[i]?.date ?? "",
      dryStartIndex: dryStart,
    });
  }
  return { onsetIndex: null, onsetDate: null, falseOnsets };
}

/** Day-of-year (1-based) of an ISO date. */
export function dayOfYear(iso: string): number {
  const d = new Date(`${iso}T00:00:00Z`);
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.floor((d.getTime() - start) / 86_400_000) + 1;
}
