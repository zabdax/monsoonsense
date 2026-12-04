import { describe, expect, it } from "vitest";
import { bootstrapMeanDiff } from "../src/backtest.js";
import { climatologyProbs } from "../src/climatology.js";
import { DEFAULT_FARM, simulateSeason, sowingDay } from "../src/decision.js";
import {
  analogForecast,
  fieldReadinessSeries,
  onsetQuantile,
  probFalseOnset,
  weeklyOnsetProbs,
} from "../src/probabilistic.js";
import type { Season } from "../src/season.js";
import { SEASON_LENGTH, seasonIndex, toSeasons } from "../src/season.js";
import { HAN2024_PARAMS } from "../src/sites.js";
import type { OnsetParams } from "../src/types.js";
import { simulatePonding } from "../src/waterBalance.js";

const rajshahi = HAN2024_PARAMS.rajshahi as OnsetParams;
const MAY15 = seasonIndex("05-15");

/** A season with 0.5 mm/day background and a sustained 15 mm/day monsoon from `onset`. */
function season(year: number, onset: number, falseAt?: number): Season {
  const rain: number[] = Array.from({ length: SEASON_LENGTH }, (_, i) =>
    i >= onset ? 15 : 0.5,
  );
  if (falseAt !== undefined)
    for (let i = falseAt; i < falseAt + 3; i++) rain[i] = 20;
  return { year, rain, et0: new Array(SEASON_LENGTH).fill(4) };
}

describe("season slicing", () => {
  it("indexes 15 May as season day 44 and cuts whole seasons", () => {
    expect(MAY15).toBe(44);
    const days = 3 * 366;
    const s = toSeasons({
      id: "x",
      start: "2001-01-01",
      rain: new Array(days).fill(1),
      et0: new Array(days).fill(4),
    });
    expect(s.map((x) => x.year)).toEqual([2001, 2002, 2003]);
    expect(s[0]?.rain.length).toBe(SEASON_LENGTH);
  });
});

describe("analog onset forecast", () => {
  const library = [60, 70, 80, 90].map((o, i) => season(2000 + i, o));
  const target = season(2010, 75);

  it("member weights sum to 1 and weekly categories sum to 1", () => {
    const f = analogForecast(target, library, 50, rajshahi);
    const w = f.members.reduce((s, m) => s + m.weight, 0);
    expect(w).toBeCloseTo(1, 10);
    const probs = weeklyOnsetProbs(f);
    expect(probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it("collapses onto the truth when the whole season is known", () => {
    const f = analogForecast(target, library, 50, rajshahi, {
      perfectLead: SEASON_LENGTH,
    });
    expect(onsetQuantile(f, 0.05)).toBe(75);
    expect(onsetQuantile(f, 0.95)).toBe(75);
  });

  it("detects a wet spell that is followed by a dry spell as a false onset", () => {
    const t = season(2011, 120, 60);
    const f = analogForecast(t, library, 58, rajshahi, {
      perfectLead: SEASON_LENGTH,
    });
    expect(probFalseOnset(f)).toBe(1);
  });

  it("k-NN keeps only the k closest years", () => {
    const f = analogForecast(target, library, 50, rajshahi, {
      k: 2,
      jitter: 0,
    });
    expect(new Set(f.members.map((m) => m.year)).size).toBe(2);
  });
});

describe("climatology benchmarks", () => {
  const onsets = [60, 65, 70, 75, 80, null];
  it("static and evolving category probabilities each sum to 1", () => {
    for (const knownNotBefore of [undefined, 70]) {
      const p = climatologyProbs(onsets, 70, 4, knownNotBefore);
      expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    }
  });
  it("evolving expectations put zero mass before the issue date", () => {
    expect(climatologyProbs(onsets, 70, 4, 70)[0]).toBe(0);
    // Not yet confirmable ≠ not yet happened: recent onsets stay possible.
    expect(climatologyProbs(onsets, 70, 4, 50)[0]).toBeGreaterThan(0);
  });
});

describe("soil soaking", () => {
  it("delays ponding until the soak deficit is filled", () => {
    const rain = new Array(10).fill(30);
    const et0 = new Array(10).fill(0);
    const base = {
      bund: 150,
      percolation: 0,
      kc: 1,
      initial: 0,
      transplantThreshold: 30,
    };
    const plain = simulatePonding(rain, et0, base);
    const soaked = simulatePonding(rain, et0, { ...base, soak: 100 });
    expect(plain[0]?.depth).toBe(30);
    expect(soaked[2]?.depth).toBe(0); // 90 mm absorbed so far
    expect(soaked[3]?.depth).toBe(20); // 120 − 100
  });
});

describe("two-clock decision model", () => {
  const farm = DEFAULT_FARM;

  it("transplants once seedlings are old enough and the field is ponded", () => {
    const s = season(2001, 70);
    const pond = simulatePonding(s.rain, s.et0, farm.water);
    const r = simulateSeason(60, farm, pond);
    expect(r.transplant).not.toBeNull();
    expect(r.transplant as number).toBeGreaterThanOrEqual(
      60 + farm.minSeedlingAge,
    );
    expect(r.resows).toBe(0);
    expect(r.failure).toBe(false);
  });

  it("re-sows the nursery when seedlings over-age before the field ponds", () => {
    const s = season(2001, 110);
    const pond = simulatePonding(s.rain, s.et0, farm.water);
    const r = simulateSeason(50, farm, pond);
    expect(r.resows).toBeGreaterThan(0);
    expect(r.loss).toBeGreaterThanOrEqual(farm.resowCost);
  });

  it("real-time Han sowing waits for the dry-spell check window", () => {
    const s = season(2001, 70);
    const common = { season: s, onset: rajshahi, climMedian: 70, pStar: 0.5 };
    expect(sowingDay("hanHindsight", common)).toBe(70);
    expect(sowingDay("hanConfirmed", common)).toBe(
      70 + rajshahi.lws + rajshahi.checkWindow,
    );
  });
});

describe("year bootstrap", () => {
  it("gives a zero interval for identical strategies", () => {
    const r = bootstrapMeanDiff([1, 2, 3], [1, 2, 3]);
    expect(r).toEqual({ mean: 0, lo: 0, hi: 0 });
  });
});

describe("two-clock field readiness", () => {
  const library = [60, 70, 80, 90].map((o, i) => season(2000 + i, o));
  const clock = DEFAULT_FARM;

  it("is 1 when the known future ponds the field in the seedling window, else 0", () => {
    const target = season(2010, 75); // 15 mm/day from day 75 ponds within days
    const r = fieldReadinessSeries(target, library, 20, 80, clock, {
      perfectLead: SEASON_LENGTH,
    });
    expect(r[60 - 20]).toBeCloseTo(1, 12); // sow day 60: window 81..105 is wet
    expect(r[20 - 20]).toBe(0); // sow day 20: window 41..65 is still dry
  });

  it("is 0 when the field ponds but then dries out (a field-scale false onset)", () => {
    const t = season(2012, 150, 60); // 60 mm burst on days 60-62, then dry until day 150
    t.rain[60] = 60;
    t.rain[61] = 60;
    t.rain[62] = 60;
    const r = fieldReadinessSeries(t, library, 40, 40, clock, {
      perfectLead: SEASON_LENGTH,
    });
    expect(r[0]).toBe(0); // sow day 40: ponds ~day 62 but drains within days
  });

  it("returns probabilities between 0 and 1 that rise as the season advances", () => {
    const target = season(2010, 75);
    const r = fieldReadinessSeries(target, library, 30, 70, clock, { k: 3 });
    for (const p of r) expect(p).toBeGreaterThanOrEqual(0);
    for (const p of r) expect(p).toBeLessThanOrEqual(1 + 1e-12);
    expect(r[r.length - 1] as number).toBeGreaterThan(r[0] as number);
  });
});
