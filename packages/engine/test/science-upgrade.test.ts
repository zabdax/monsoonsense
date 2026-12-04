import { describe, expect, it } from "vitest";
import {
  cropStages,
  DEFAULT_CROP,
  DEFAULT_FARM,
  type FarmParams,
  firstAbove,
  sowingDay,
  waterStressLoss,
} from "../src/decision.js";
import { chooseAnalogs } from "../src/probabilistic.js";
import type { Season } from "../src/season.js";
import { SEASON_LENGTH, seasonIndex } from "../src/season.js";
import { HAN2024_PARAMS } from "../src/sites.js";
import { longestDrySpell, mannKendall, normalCdf } from "../src/trends.js";
import type { OnsetParams } from "../src/types.js";
import {
  bootstrapCeGain,
  certaintyEquivalent,
  looChooseThreshold,
} from "../src/value.js";
import type { WaterBalanceStep } from "../src/waterBalance.js";

const flat = (year: number, mm: number): Season => ({
  year,
  rain: new Array(SEASON_LENGTH).fill(mm),
  et0: new Array(SEASON_LENGTH).fill(4),
});

describe("trend statistics", () => {
  it("normal CDF matches reference values", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 5);
    expect(normalCdf(-1)).toBeCloseTo(0.158655, 5);
  });

  it("Mann–Kendall: a perfect increase is significant with the right Sen slope", () => {
    const years = Array.from({ length: 20 }, (_, i) => 2000 + i);
    const t = mannKendall(
      years,
      years.map((y) => 2 * (y - 2000) + 5),
    );
    expect(t.s).toBe((20 * 19) / 2);
    expect(t.slope).toBeCloseTo(2, 10);
    expect(t.perDecade).toBeCloseTo(20, 10);
    expect(t.p).toBeLessThan(0.001);
  });

  it("Mann–Kendall: a constant series has no trend; nulls are dropped", () => {
    const years = [1, 2, 3, 4, 5, 6];
    const t = mannKendall(years, [3, 3, null, 3, 3, 3]);
    expect(t.n).toBe(5);
    expect(t.s).toBe(0);
    expect(t.z).toBe(0);
    expect(t.slope).toBe(0);
  });

  it("longest dry spell counts consecutive days below 1 mm", () => {
    expect(longestDrySpell([5, 0, 0, 0.5, 2, 0, 0], 0, 7)).toBe(3);
    expect(longestDrySpell([5, 0, 0, 0.5, 2, 0, 0], 4, 7)).toBe(2);
  });
});

describe("certainty equivalent and threshold choice", () => {
  it("risk-neutral CE is the mean; risk aversion lowers it", () => {
    const ys = [4000, 4500, 1000];
    expect(certaintyEquivalent(ys, 0)).toBeCloseTo(3166.667, 2);
    const ce1 = certaintyEquivalent(ys, 1);
    const ce2 = certaintyEquivalent(ys, 2);
    expect(ce1).toBeLessThan(certaintyEquivalent(ys, 0));
    expect(ce2).toBeLessThan(ce1);
    expect(certaintyEquivalent([3000, 3000], 2)).toBeCloseTo(3000, 8);
  });

  it("leave-one-year-out choice never uses the held-out season", () => {
    // Option 1 is better in every season except season 0, where it is a disaster.
    const outcomes = [
      [4000, 4000, 4000],
      [100, 4400, 4400],
    ];
    const r = looChooseThreshold(outcomes, 0);
    // For season 0 the other seasons favour option 1 → its disaster is applied.
    expect(r.chosen[0]).toBe(1);
    expect(r.netYield[0]).toBe(100);
    // For seasons 1 and 2, option 1's training mean includes the disaster → option 0.
    expect(r.chosen.slice(1)).toEqual([0, 0]);
  });

  it("CE-gain bootstrap brackets the point value", () => {
    const a = [4500, 4400, 4300, 4200, 4100, 4000];
    const b = [4400, 4300, 4200, 4100, 4000, 3900];
    const g = bootstrapCeGain(a, b, 0, 500);
    expect(g.value).toBeCloseTo(100, 8);
    expect(g.lo).toBeLessThanOrEqual(100);
    expect(g.hi).toBeGreaterThanOrEqual(100);
  });
});

describe("season-long water-stress yield model", () => {
  const steps = (dryFrom: number, dryTo: number): WaterBalanceStep[] =>
    Array.from({ length: SEASON_LENGTH }, (_, d) => {
      const dry = d >= dryFrom && d < dryTo;
      return {
        depth: dry ? 0 : 50,
        overflow: 0,
        irrigation: 0,
        deficit: dry ? 60 : 0,
      };
    });

  it("photoperiod-sensitive crops have a fixed reproductive window", () => {
    const a = cropStages(seasonIndex("07-01"), DEFAULT_CROP);
    const b = cropStages(seasonIndex("07-25"), DEFAULT_CROP);
    expect(a.rep).toEqual(b.rep);
    expect(a.veg[1] - a.veg[0]).toBeGreaterThan(b.veg[1] - b.veg[0]);
  });

  it("an October drought hurts the late short-duration crop, not the early one", () => {
    const farm: FarmParams = {
      ...DEFAULT_FARM,
      crop: { ...DEFAULT_CROP, variety: "insensitive" },
    };
    const oct = steps(seasonIndex("09-25"), seasonIndex("11-01"));
    const early = waterStressLoss(seasonIndex("07-01"), farm, oct);
    const late = waterStressLoss(seasonIndex("08-10"), farm, oct);
    expect(early.repStress).toBe(0);
    expect(late.repStress).toBeGreaterThan(0.5);
    expect(late.loss).toBeGreaterThan(early.loss);
  });

  it("full reproductive stress costs repLossMax of the potential yield", () => {
    const allDry = steps(0, SEASON_LENGTH);
    const r = waterStressLoss(seasonIndex("07-01"), DEFAULT_FARM, allDry);
    expect(r.vegStress).toBe(1);
    expect(r.repStress).toBe(1);
    expect(r.loss).toBeCloseTo(
      DEFAULT_FARM.potentialYield *
        (1 - (1 - DEFAULT_CROP.vegLossMax) * (1 - DEFAULT_CROP.repLossMax)),
      6,
    );
  });
});

describe("calendar + forecast strategy", () => {
  const onset = HAN2024_PARAMS.rajshahi as OnsetParams;
  const from = seasonIndex("05-15");
  const base = {
    season: flat(2000, 5),
    onset,
    climMedian: 80,
    readinessFrom: from,
    fixedDay: seasonIndex("06-15"),
    pStar: 0.7,
  };

  it("keeps the usual date when the forecast is confident", () => {
    const readiness = new Array(62).fill(0.9);
    expect(sowingDay("calendarForecast", { ...base, readiness })).toBe(
      seasonIndex("06-15"),
    );
  });

  it("waits until the forecast crosses p*, never sowing before the usual date", () => {
    const readiness = Array.from({ length: 62 }, (_, i) =>
      from + i >= seasonIndex("06-25") ? 0.8 : from + i < 20 ? 0.95 : 0.2,
    );
    expect(sowingDay("calendarForecast", { ...base, readiness })).toBe(
      seasonIndex("06-25"),
    );
  });

  it("firstAbove respects notBefore", () => {
    expect(firstAbove([0.9, 0.1, 0.9], 10, 0.5)).toBe(10);
    expect(firstAbove([0.9, 0.1, 0.9], 10, 0.5, 11)).toBe(12);
    expect(firstAbove([0.1, 0.1], 10, 0.5)).toBeNull();
  });
});

describe("climate-driver analogs", () => {
  it("covariates re-rank analogs with identical rainfall", () => {
    const target = flat(2010, 5);
    const lib = [flat(2001, 5), flat(2002, 5), flat(2003, 5)];
    const enso: Record<number, number> = {
      2010: 1.5,
      2001: -1,
      2002: 1.4,
      2003: 0,
    };
    const chosen = chooseAnalogs(target, lib, 60, {
      k: 1,
      covariates: (y) => [enso[y] as number],
    });
    expect(chosen[0]?.season.year).toBe(2002);
  });

  it("without covariates the ranking is unchanged (rain only)", () => {
    const target = flat(2010, 5);
    const lib = [flat(2001, 1), flat(2002, 5), flat(2003, 9)];
    const chosen = chooseAnalogs(target, lib, 60, { k: 1 });
    expect(chosen[0]?.season.year).toBe(2002);
  });
});
