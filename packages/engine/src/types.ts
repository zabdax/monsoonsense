/** ISO date string, YYYY-MM-DD. */
export type IsoDate = string;

/** One day of weather at a site. Rainfall and ET in mm/day. */
export interface DailyRecord {
  date: IsoDate;
  /** Precipitation, mm/day. */
  rain: number;
  /** Reference evapotranspiration (FAO-56), mm/day. Optional until computed. */
  et0?: number;
}

/** Study site metadata. */
export interface Site {
  id: "barishal" | "jashore" | "rajshahi" | "dinajpur" | (string & {});
  name: string;
  nameBn?: string;
  lat: number;
  lon: number;
  /** Elevation above sea level, metres. */
  elevation: number;
}

/**
 * Agronomic onset definition (Han et al. 2024, Climatic Change 177:77, Table 1).
 *
 * Onset = first day (on/after `searchStart`) that begins a wet spell of `lws`
 * days accumulating at least `aws` mm, which is NOT followed within
 * `checkWindow` days by a damaging dry spell: `lds` consecutive days whose
 * total rainfall is below `ads` mm.
 */
export interface OnsetParams {
  /** Length of initial wet spell, days. */
  lws: number;
  /** Minimum accumulated rainfall over the wet spell, mm. */
  aws: number;
  /** Length of damaging dry spell, days. */
  lds: number;
  /** Rainfall below which an `lds`-day window counts as a dry spell, mm. */
  ads: number;
  /** Days after the wet spell in which a dry spell makes it a false onset. */
  checkWindow: number;
  /** Month-day to begin the search, e.g. "05-15". */
  searchStart: string;
  /** Minimum rain on the first day of the wet spell, mm (avoids starting on a dry day). */
  firstDayMin: number;
}

export interface OnsetResult {
  /** Index into the series of the agronomic onset day, or null if none found. */
  onsetIndex: number | null;
  onsetDate: IsoDate | null;
  /** Wet spells that qualified but were followed by a damaging dry spell. */
  falseOnsets: { index: number; date: IsoDate; dryStartIndex: number }[];
}
