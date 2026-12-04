import type { DailyRecord, OnsetParams, OnsetResult } from "./types.js";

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
 * Core scan for the agronomic onset rule on a plain rainfall array.
 *
 * Returns the onset index (or null) starting the search at `start`. Every
 * qualifying wet spell that is followed by a damaging dry spell is reported
 * through `onFalse`. Wet spells whose dry-spell window runs past the end of the
 * array are not accepted (conservative: no onset rather than an unverified one).
 */
export function scanOnset(
  rain: ArrayLike<number>,
  start: number,
  params: OnsetParams,
  onFalse?: (index: number, dryStart: number) => void,
): number | null {
  const n = rain.length;
  const p = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) p[i + 1] = (p[i] as number) + (rain[i] as number);
  for (let i = Math.max(0, start); i + params.lws <= n; i++) {
    if ((rain[i] as number) < params.firstDayMin) continue;
    if (windowSum(p, i, params.lws) < params.aws) continue;

    // Wet spell qualifies. Check the following window for a damaging dry spell.
    const afterWet = i + params.lws;
    const checkEnd = afterWet + params.checkWindow; // exclusive
    if (params.checkWindow > 0 && checkEnd > n) return null; // cannot verify yet

    let dryStart = -1;
    for (let j = afterWet; j + params.lds <= checkEnd; j++) {
      if (windowSum(p, j, params.lds) < params.ads) {
        dryStart = j;
        break;
      }
    }
    if (dryStart === -1) return i;
    onFalse?.(i, dryStart);
  }
  return null;
}

/**
 * Detect agronomic monsoon onset in a single season's daily series.
 *
 * The series should start before `params.searchStart` and run long enough to
 * cover the wet spell plus `checkWindow` days after it.
 */
export function detectOnset(
  series: readonly DailyRecord[],
  params: OnsetParams,
): OnsetResult {
  const start = indexOfMonthDay(series, params.searchStart);
  const falseOnsets: OnsetResult["falseOnsets"] = [];
  if (start < 0) return { onsetIndex: null, onsetDate: null, falseOnsets };
  const onsetIndex = scanOnset(
    series.map((d) => d.rain),
    start,
    params,
    (index, dryStartIndex) =>
      falseOnsets.push({
        index,
        date: series[index]?.date ?? "",
        dryStartIndex,
      }),
  );
  return {
    onsetIndex,
    onsetDate: onsetIndex === null ? null : (series[onsetIndex]?.date ?? null),
    falseOnsets,
  };
}

/** Day-of-year (1-based) of an ISO date. */
export function dayOfYear(iso: string): number {
  const d = new Date(`${iso}T00:00:00Z`);
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.floor((d.getTime() - start) / 86_400_000) + 1;
}
