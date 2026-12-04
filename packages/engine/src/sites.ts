import type { OnsetParams, Site } from "./types.js";

/** The four study sites of Han et al. (2024). Coordinates are approximate BMD station locations. */
export const SITES: readonly Site[] = [
  {
    id: "barishal",
    name: "Barishal",
    nameBn: "বরিশাল",
    lat: 22.7,
    lon: 90.37,
    elevation: 4,
  },
  {
    id: "jashore",
    name: "Jashore",
    nameBn: "যশোর",
    lat: 23.17,
    lon: 89.21,
    elevation: 7,
  },
  {
    id: "rajshahi",
    name: "Rajshahi",
    nameBn: "রাজশাহী",
    lat: 24.37,
    lon: 88.6,
    elevation: 20,
  },
  {
    id: "dinajpur",
    name: "Dinajpur",
    nameBn: "দিনাজপুর",
    lat: 25.63,
    lon: 88.64,
    elevation: 37,
  },
] as const;

const common = {
  checkWindow: 20,
  searchStart: "05-15",
  firstDayMin: 1,
} as const;

/**
 * Published site parameters, Han et al. (2024) Table 1.
 * These are the benchmark, not ground truth: MONSOONSENSE re-calibrates them
 * out-of-sample and studies their sensitivity.
 */
export const HAN2024_PARAMS: Readonly<Record<string, OnsetParams>> = {
  barishal: { lws: 4, aws: 55, lds: 5, ads: 19, ...common },
  jashore: { lws: 3, aws: 27, lds: 5, ads: 17, ...common },
  rajshahi: { lws: 3, aws: 31, lds: 6, ads: 11, ...common },
  dinajpur: { lws: 3, aws: 34, lds: 6, ads: 12, ...common },
};

/** Conventional "50 mm in 3 days" threshold rule (Baseline B), with no dry-spell check. */
export const THRESHOLD_RULE: OnsetParams = {
  lws: 3,
  aws: 50,
  lds: 1,
  ads: 0,
  checkWindow: 0,
  searchStart: "05-15",
  firstDayMin: 0,
};
