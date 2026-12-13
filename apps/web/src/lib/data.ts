"use client";

import {
  HAN2024_PARAMS,
  type OnsetParams,
  type Season,
  SITES,
  seasonDate,
  toSeasons,
} from "@monsoonsense/engine";
import { useEffect, useState } from "react";

export type SiteId = "barishal" | "jashore" | "rajshahi" | "dinajpur";
export const SITE_IDS = SITES.map((s) => s.id) as SiteId[];
export const siteMeta = (id: SiteId) =>
  SITES.find((s) => s.id === id) as (typeof SITES)[number];
export const onsetParams = (id: SiteId) => HAN2024_PARAMS[id] as OnsetParams;

export interface SiteData {
  id: SiteId;
  start: string;
  seasons: Season[];
  seasonsEra5: Season[];
  provenance: Record<string, unknown>;
}

interface Skill {
  value: number;
  lo: number;
  hi: number;
}
export type Method = "static" | "evolving" | "analog" | "perfect15";
export interface Verification {
  cases: number;
  meanRps: Record<Method, number>;
  rpss: Record<
    "analog" | "perfect15" | "evolving",
    { vsStatic: Skill; vsEvolving: Skill | null }
  >;
  brier14: Record<Method, number>;
  bss14: Record<
    "analog" | "perfect15" | "evolving",
    { vsStatic: Skill; vsEvolving: Skill | null }
  >;
  reliability: Record<
    Method,
    {
      meanForecast: number | null;
      observedFrequency: number | null;
      count: number;
    }[]
  >;
}
export interface DecisionSummary {
  meanLoss: number;
  cvar10: number;
  failureRate: number;
  resowRate: number;
  meanTransplant: number | null;
  meanSow: number;
  vsFixed: { mean: number; lo: number; hi: number };
  /** Only on the leave-one-year-out strategies: the p* chosen for each year. */
  pStarChosen?: number[];
}
export interface PairedSkill extends Skill {
  years: number;
}
export interface RelBin {
  meanForecast: number | null;
  observedFrequency: number | null;
  count: number;
}
export interface ReadinessSkill {
  cases: number;
  baseRate: number;
  brier: Record<"ensemble" | "analog10" | "perfect15" | "static", number>;
  bss: Record<
    "ensembleVsStatic" | "analog10VsStatic" | "perfect15VsStatic",
    PairedSkill
  >;
  reliability: RelBin[];
}
export type PredictorSet = "enso" | "mjo" | "all";
export interface PredictorSkill {
  fromYear: number;
  vsRainOnly: PairedSkill;
  vsEvolving: PairedSkill;
  rainOnlyVsEvolving: PairedSkill;
}
export type TrendKey =
  | "onset"
  | "falseOnsets"
  | "longestDrySpellJJAS"
  | "rainJJAS"
  | "rainOct"
  | "preOnsetRainMay";
export interface Trends {
  years: number[];
  series: Record<TrendKey, (number | null)[]>;
  tests: Record<
    TrendKey,
    { n: number; z: number; p: number; slopePerDecade: number }
  >;
}
export interface FarmerType {
  field: "lowland" | "upland";
  variety: "sensitive" | "insensitive";
  usual: string;
  gamma: number;
  calendarCe: number;
  probabilistic: Skill;
  broadcast: Skill;
}
export interface SiteBacktest {
  readinessSkill: ReadinessSkill;
  predictors: Record<PredictorSet, PredictorSkill>;
  trends: Trends;
  whoBenefits: FarmerType[];
  years: number[];
  onsets: Record<
    "chirps" | "era5",
    { han: number | null; threshold: number | null; falseOnsets: number[] }[]
  >;
  wetDayFraction: { chirps: number; era5: number };
  readiness: { year: number; analog: number[]; perfect15: number[] }[];
  climMedianLoo: number[];
  verification: Verification;
  decisions: Record<string, DecisionSummary>;
  pStarSweep: { pStar: number; forecast: number; forecastPerfect15: number }[];
}
/** One point of a relative-economic-value curve (Richardson 2000). */
export interface RevPoint {
  alpha: number;
  value: number;
  envelope: number;
}

export interface Backtest {
  /** Contract version (docs/WORK_SPLIT.md §1); bumped on breaking changes. */
  schemaVersion: number;
  generated: string;
  /** Commit of the code that produced the file; `dirty` = uncommitted engine/pipeline edits. */
  code: { sha: string | null; dirty: boolean | null };
  config: {
    analog: { k: number; jitter: number; window: number };
    readinessFrom: number;
    readinessTo: number;
    lead: number;
    pStar: number;
    issues: number[];
  };
  sites: Record<SiteId, SiteBacktest>;
  pooled: {
    verification: Verification;
    readinessSkill: {
      cases: number;
      ensembleVsStatic: PairedSkill;
      analog10VsStatic: PairedSkill;
      perfect15VsStatic: PairedSkill;
      /** REV of the readiness forecast for the event "a nursery sown today fails". */
      rev: {
        event: string;
        baseRate: number;
        ensemble: RevPoint[];
        analog10: RevPoint[];
        perfect15: RevPoint[];
        static: RevPoint[];
      };
      reliability: RelBin[];
    };
    predictors: Record<PredictorSet, PredictorSkill>;
    whoBenefits: {
      types: number;
      probabilisticGain: number;
      probabilisticSignificant: number;
      probabilisticLoss: number;
      broadcastGain: number;
      broadcastSignificant: number;
      broadcastLoss: number;
      probabilisticBeatsBroadcast: number;
    };
  };
  sensitivity: {
    samples: number;
    forecastWinRate: Record<string, number>;
    forecastLooWinRate: Record<string, number>;
    byYieldDeclineDate: {
      from: string;
      to: string;
      n: number;
      forecastLooBeatsFixed: number;
      medianLossReduction: number;
    }[];
    lossReductionVsFixed: { p10: number; median: number; p90: number };
  };
}

const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    });
    cache.set(url, p);
  }
  return p as Promise<T>;
}

function useAsync<T>(fn: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` identifies the request.
  useEffect(() => {
    let live = true;
    setState({});
    fn().then(
      (data) => live && setState({ data }),
      (e: unknown) => live && setState({ error: String(e) }),
    );
    return () => {
      live = false;
    };
  }, [key]);
  return state;
}

export const useBacktest = () =>
  useAsync(() => load<Backtest>("/data/backtest.json"), "backtest");

interface SiteFile {
  id: SiteId;
  start: string;
  rainChirps: number[];
  rainEra5: number[];
  et0: number[];
  provenance: Record<string, unknown>;
}

export function useSite(id: SiteId) {
  return useAsync(
    () =>
      load<SiteFile>(`/data/sites/${id}.json`).then(
        (f): SiteData => ({
          id: f.id,
          start: f.start,
          seasons: toSeasons({
            id: f.id,
            start: f.start,
            rain: f.rainChirps,
            et0: f.et0,
          }),
          seasonsEra5: toSeasons({
            id: f.id,
            start: f.start,
            rain: f.rainEra5,
            et0: f.et0,
          }),
          provenance: f.provenance,
        }),
      ),
    `site-${id}`,
  );
}

/** ISO date for a season day, in a fixed non-leap reference year (for axis labels). */
export const dayIso = (index: number, year = 2001) => seasonDate(year, index);

/** One division's onset history at its 5 sample points (pipeline: packages/pipeline/src/divisions.ts). */
export interface DivisionOnsets {
  id: string;
  name: string;
  nameBn: string;
  centroid: [number, number];
  /** Han rule site: the study site inside the division, else the nearest one. */
  rule: { site: SiteId; calibrated: boolean; distanceKm: number };
  /** Sample points; a division with a study station has it as point 0. */
  points: { lon: number; lat: number; station: SiteId | null }[];
  years: number[];
  /** onsets[point][season]: season day of onset (0 = 1 April) or null, and false-onset days. */
  onsets: { han: number | null; falseDays: number }[][];
  /** Station vs the division's other 4 points, where a station exists. */
  check: {
    station: SiteId;
    medianStation: number | null;
    otherMedians: (number | null)[];
    by20Station: number;
    by20Others: number;
    othersSeasons: number;
  } | null;
}

export const useDivisions = () =>
  useAsync(
    () =>
      load<{ generated: string; divisions: DivisionOnsets[] }>(
        "/data/divisions.json",
      ),
    "divisions",
  );

// ── Track S, step A: farmer-set economics (data/processed/costs.json) ─────────
export type CostRule =
  | "fixed0601"
  | "fixed0615"
  | "fixed0701"
  | "climMedian"
  | "threshold"
  | "forecastLoo"
  | "calendarForecastLoo"
  | "forecastBayes";

export interface CostScenario {
  field: "lowland" | "upland";
  /** kg/ha per day of transplanting before 1 July. */
  earlyPenalty: number;
  /** kg/ha per day of transplanting after `optimalBy`. */
  latePenalty: number;
  /** Yield-decline date, "MM-DD". */
  optimalBy: string;
}

export interface Costs {
  generated: string;
  grid: {
    fields: ("lowland" | "upland")[];
    earlyPenalty: number[];
    latePenalty: number[];
    optimalBy: string[];
  };
  rules: CostRule[];
  scenarios: CostScenario[];
  /** Mean loss (kg/ha) per site, rule and scenario (index into `scenarios`). */
  sites: Record<SiteId, Record<CostRule, number[]>>;
  /** Regret across all scenarios of a field type, 4-site mean loss. */
  regret: Record<
    "lowland" | "upland",
    {
      minimax: CostRule;
      rules: Record<
        CostRule,
        { maxRegret: number; meanRegret: number; bestShare: number }
      >;
    }
  >;
  regretBySite: Record<
    SiteId,
    Record<
      "lowland" | "upland",
      { minimax: CostRule; maxRegret: Record<CostRule, number> }
    >
  >;
}

// ── Track S, steps B and C: 64 districts (data/processed/districts.json) ──────
export type YieldPredictor =
  | "modelLoss"
  | "modelStressLoss"
  | "rainJJAS"
  | "rainAugOct"
  | "modelLossUplandField"
  | "maxFiveDayRainJulSep"
  | "heavyRainDaysJulSep";

export interface YieldTest {
  r: number;
  lo: number;
  hi: number;
  looSkill: number;
}

export interface DistrictResult {
  id: string;
  name: string;
  /** geoBoundaries ADM2 shapeID, to join with the boundary file. */
  shapeID: string;
  centroid: [number, number];
  rule: { site: string; hasStation: boolean; distanceKm: number };
  onset: { medianDoy: number | null; noOnset: number; falseOnsetShare: number };
  /** Null where sowing never fails in the record. */
  readinessBss: number | null;
  failureBaseRate: number;
  decisions: Record<
    "lowland" | "upland",
    { fixed0615: number; fixed0701: number; forecastBayes: number }
  >;
  whoBenefits: {
    types: number;
    broadcastLoss: number;
    probabilisticLoss: number;
    probabilisticSignificant: number;
    uplandProbabilisticGain: number;
  };
}

export interface Districts {
  generated: string;
  method: string;
  national: {
    districts: number;
    broadcastLoss: number;
    probabilisticLoss: number;
    readinessBssMedian: number | null;
    bayesNotWorseThanFixed: { lowland: number; upland: number };
    readinessBssDefined: number;
  };
  yieldValidation: {
    source: string;
    observations: number;
    districts: number;
    years: number[];
    meanYield: number;
    note: string;
    districtAndYearEffectsRemoved: Record<YieldPredictor, YieldTest>;
    districtEffectsRemoved: Record<YieldPredictor, YieldTest>;
  } | null;
  districts: DistrictResult[];
}

// ── Farmer portal: weekly advice for 64 districts, 2025 replay (data/processed/portal.json) ──
export interface PortalDistrict {
  id: string;
  en: string;
  bn: string;
  division: string;
  rules: { site: string; weight: number; km: number }[];
  ownRule: boolean;
  far: boolean;
  /** Season day (0 = 1 April) of the observed 2025 onset; null = none. */
  observed2025: number | null;
  /** round(10 × P(onset by the end of each issue week)), one per `issues` entry. Live: only weeks issued so far. */
  keep: number[];
  /** Live only: mm since 1 April, last day with rain data, data too old to trust. */
  rainSoFar?: number;
  dataThrough?: string | null;
  stale?: boolean;
  /** Live only: next 7 days of forecast rain (mm/day), weather model, not part of the tested method. */
  outlook?: number[];
}

export interface Portal {
  season: number;
  /** Absent in the 2025 replay (portal.json). Present in live.json (packages/pipeline/src/live.ts). */
  mode?: "live" | "preseason" | "postseason";
  asOf?: string;
  /** Index of this week in `issues`. */
  current?: number;
  dataThrough?: { chirps: string | null; all: string };
  /** First day filled from IMERG Early because CHIRPS has not reached it yet. */
  provisionalFrom?: string | null;
  outlookFrom?: string | null;
  issues: number[];
  farKm: number;
  divisions: Record<string, [string, string]>;
  sites: Record<string, [string, string]>;
  districts: PortalDistrict[];
  /** How often each verdict was right when the same rules were replayed on past seasons. */
  hindcast?: {
    weeks: number;
    plant: { weeks: number; onsetHadCome: number; onAFalseOnset: number };
    wait: { weeks: number; onsetNotYet: number };
    ready: { weeks: number; onsetHadCome: number };
  };
}

export const usePortal = () =>
  useAsync(() => load<Portal>("/data/portal.json"), "portal");

/**
 * This season's live advice, or null when there is none (off-season, never published,
 * or offline with nothing cached). Never throws: the replay is the fallback.
 */
export const useLive = () =>
  useAsync(async () => {
    try {
      const r = await fetch("/data/live.json", { cache: "no-cache" });
      if (!r.ok) return null;
      const j = (await r.json()) as Portal;
      return j.mode ? j : null;
    } catch {
      return null;
    }
  }, "live");

export const useDistricts = () =>
  useAsync(() => load<Districts>("/data/districts.json"), "districts");
