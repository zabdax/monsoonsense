import type { IsoDate } from "./types.js";

/** A whole-record daily series for one site (as written by the pipeline). */
export interface SiteSeries {
  id: string;
  /** ISO date of index 0. */
  start: IsoDate;
  rain: readonly number[];
  et0: readonly number[];
}

/**
 * One growing season, aligned so index 0 is always `SEASON_START` of `year`.
 * Aligning every season on the same calendar day lets the analog ensemble
 * splice one year's future onto another year's past by day index.
 */
export interface Season {
  year: number;
  rain: number[];
  et0: number[];
}

export const SEASON_START = "04-01";
export const SEASON_END = "11-30";
/**
 * Days from 1 April to 30 November inclusive: long enough to follow a
 * transplanted Aman crop through flowering and the October terminal-drought risk.
 */
export const SEASON_LENGTH = 244;

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** ISO date of season day `index` in `year`. */
export function seasonDate(year: number, index: number): IsoDate {
  return new Date(utc(`${year}-${SEASON_START}`) + index * DAY)
    .toISOString()
    .slice(0, 10);
}

/** Season day index of a month-day ("MM-DD"); same in every year since the season starts after February. */
export function seasonIndex(mmdd: string): number {
  return Math.round((utc(`2001-${mmdd}`) - utc(`2001-${SEASON_START}`)) / DAY);
}

/** Cut a site series into complete seasons. */
export function toSeasons(series: SiteSeries): Season[] {
  const t0 = utc(series.start);
  const firstYear = Number(series.start.slice(0, 4));
  const out: Season[] = [];
  for (let year = firstYear; ; year++) {
    const i0 = Math.round((utc(`${year}-${SEASON_START}`) - t0) / DAY);
    if (i0 < 0) continue;
    if (i0 + SEASON_LENGTH > series.rain.length) break;
    out.push({
      year,
      rain: series.rain.slice(i0, i0 + SEASON_LENGTH),
      et0: series.et0.slice(i0, i0 + SEASON_LENGTH),
    });
  }
  return out;
}
