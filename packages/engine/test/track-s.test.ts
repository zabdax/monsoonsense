import { describe, expect, it } from "vitest";
import { bayesSowingDay, expectedSowingLosses } from "../src/bayes.js";
import { climatologyProbs } from "../src/climatology.js";
import {
  DEFAULT_FARM,
  type FarmParams,
  pondingFor,
  simulateSeason,
} from "../src/decision.js";
import { scanOnset } from "../src/onset.js";
import { analogForecast, spliceMember } from "../src/probabilistic.js";
import { calibrateOnsetParams, runLengths } from "../src/recalibrate.js";
import type { Season } from "../src/season.js";
import { SEASON_LENGTH, seasonIndex } from "../src/season.js";
import { HAN2024_PARAMS } from "../src/sites.js";
import type { OnsetParams } from "../src/types.js";
import { relativeEconomicValue, revCurve } from "../src/verification.js";
import { simulatePonding } from "../src/waterBalance.js";

const season = (year: number, f: (d: number) => number, et0 = 4): Season => ({
  year,
  rain: Array.from({ length: SEASON_LENGTH }, (_, d) => f(d)),
  et0: new Array(SEASON_LENGTH).fill(et0),
});

describe("early-transplant cost (S-2)", () => {
  const wet = season(2000, () => 20);
  const ponding = pondingFor(wet, DEFAULT_FARM);

  it("charges earlyPenalty per day before earlyBefore", () => {
    const sow = seasonIndex("05-20");
    const o = simulateSeason(sow, DEFAULT_FARM, ponding);
    expect(o.transplant).not.toBeNull();
    expect(o.earlyDays).toBe(
      DEFAULT_FARM.earlyBefore - (o.transplant as number),
    );
    const free = simulateSeason(
      sow,
      { ...DEFAULT_FARM, earlyPenalty: 0 },
      ponding,
    );
    expect(o.loss - free.loss).toBeCloseTo(
      o.earlyDays * DEFAULT_FARM.earlyPenalty,
      8,
    );
  });

  it("no early cost from the usual 15 June nursery", () => {
    const o = simulateSeason(seasonIndex("06-15"), DEFAULT_FARM, ponding);
    expect(o.earlyDays).toBe(0);
  });
});

describe("Han parameter recipe (S-4)", () => {
  it("run lengths respect the window and the predicate", () => {
    const r = runLengths([0, 2, 3, 0, 0, 5, 5, 5], 0, 8, (x) => x >= 1);
    expect(r).toEqual([
      { start: 1, len: 2 },
      { start: 5, len: 3 },
    ]);
    expect(runLengths([5, 5, 5], 1, 3, (x) => x >= 1)).toEqual([
      { start: 1, len: 2 },
    ]);
  });

  it("recovers LWS/AWS/LDS/ADS on a regular synthetic climate", () => {
    // 3 wet days of 10 mm then 4 dry days, forever: wet spells 3 (SD 0), dry spells 4.
    const s = season(2001, (d) => (d % 7 < 3 ? 10 : 0), 4);
    const { params, stats } = calibrateOnsetParams([s, { ...s, year: 2002 }], {
      checkWindow: 20,
      searchStart: "05-15",
      firstDayMin: 1,
    });
    expect(stats.et0Pre).toBe(4);
    expect(params.lws).toBe(3);
    expect(params.lds).toBe(4);
    expect(params.ads).toBe(16);
    expect(params.aws).toBe(30);
  });
});

describe("archived QPF conditioning (S-3)", () => {
  const n = SEASON_LENGTH;
  it("rescales the first `lead` days to the forecast total, keeping the pattern", () => {
    const rain = new Float64Array(n);
    const et0 = new Float64Array(n);
    const analog = season(1990, (d) => (d % 2 ? 4 : 0));
    spliceMember(
      rain,
      et0,
      analog,
      100,
      0,
      { lead: 10, total: () => 60 },
      2010,
    );
    let s = 0;
    for (let i = 100; i < 110; i++) s += rain[i] as number;
    expect(s).toBeCloseTo(60, 8);
    expect(rain[100]).toBe(0); // dry days stay dry
    expect(rain[110]).toBe(analog.rain[110]); // beyond the lead: untouched
  });

  it("spreads the total evenly over a dry analog and ignores missing forecasts", () => {
    const rain = new Float64Array(n);
    const et0 = new Float64Array(n);
    const dry = season(1990, () => 0);
    spliceMember(rain, et0, dry, 50, 0, { lead: 10, total: () => 20 }, 2010);
    expect(rain[55]).toBeCloseTo(2, 10);
    spliceMember(rain, et0, dry, 50, 0, { lead: 10, total: () => null }, 2010);
    expect(rain[55]).toBe(0);
  });

  it("a wet forecast brings the onset forecast forward", () => {
    const onset = HAN2024_PARAMS.rajshahi as OnsetParams;
    const target = season(2010, () => 0);
    const lib = [1, 2, 3].map((k) =>
      season(2000 + k, (d) => (d >= seasonIndex("07-10") ? 15 : 0)),
    );
    const issue = seasonIndex("06-15");
    const base = analogForecast(target, lib, issue, onset, { jitter: 0 });
    const wet = analogForecast(target, lib, issue, onset, {
      jitter: 0,
      qpf: { lead: 10, total: () => 150 },
    });
    // The forecast wet spell appears in every member; with dry analogs after it,
    // it is (correctly) flagged as a false onset.
    const first = (f: typeof base) =>
      Math.min(...f.members.map((m) => m.nextWet ?? Number.POSITIVE_INFINITY));
    expect(first(base)).toBe(seasonIndex("07-10"));
    expect(first(wet)).toBe(issue);
    expect(wet.members.every((m) => m.nextWetFalse)).toBe(true);
  });
});

describe("expected-loss sowing rule", () => {
  const farm: FarmParams = DEFAULT_FARM;
  it("waits for the early-cost date on a reliably wet site", () => {
    const wet = (y: number) => season(y, () => 15);
    const target = wet(2010);
    const lib = [wet(2001), wet(2002)];
    const sow = bayesSowingDay(
      target,
      lib,
      seasonIndex("05-15"),
      seasonIndex("07-15"),
      farm,
    );
    // Sowing earlier than earlyBefore − minSeedlingAge only adds early cost.
    expect(sow).toBeGreaterThanOrEqual(farm.earlyBefore - farm.minSeedlingAge);
    expect(sow).toBeLessThanOrEqual(farm.earlyBefore - farm.minSeedlingAge + 3);
  });

  it("expected losses equal the single-member loss when there is one analog", () => {
    const a = season(2001, (d) => (d > 90 ? 12 : 0));
    const target = season(2010, () => 0);
    const t = seasonIndex("06-01");
    const el = expectedSowingLosses(target, [a], t, farm, {}, [0, 7]);
    const trace = {
      ...a,
      rain: a.rain.map((x, d) => (d < t ? 0 : x)),
    };
    const ponding = simulatePonding(trace.rain, trace.et0, farm.water);
    expect(el[0]).toBeCloseTo(simulateSeason(t, farm, ponding).loss, 8);
    expect(el[1]).toBeCloseTo(simulateSeason(t + 7, farm, ponding).loss, 8);
  });
});

describe("relative economic value curve (S-5)", () => {
  it("a perfect forecast has value 1 for every cost/loss ratio", () => {
    const o = [1, 0, 0, 1, 0, 0, 0, 1, 0, 0];
    const c = revCurve(o, o, [0.1, 0.3, 0.5]);
    for (const r of c) {
      expect(r.value).toBeCloseTo(1, 10);
      expect(r.envelope).toBeCloseTo(1, 10);
    }
  });

  it("a constant climatological forecast has no value; envelope ≥ value", () => {
    const o = [1, 0, 0, 1, 0, 0, 0, 1, 0, 0];
    const p = o.map(() => 0.3);
    const c = revCurve(p, o, [0.1, 0.2, 0.5, 0.8]);
    for (const r of c) {
      expect(r.envelope).toBeLessThanOrEqual(1e-12);
      expect(r.envelope).toBeGreaterThanOrEqual(r.value - 1e-12);
    }
    expect(relativeEconomicValue(0.3, 1, 1, 0.3)).toBeCloseTo(0, 10);
  });
});

describe("engine edge cases (S-8)", () => {
  const onset = HAN2024_PARAMS.rajshahi as OnsetParams;
  it("scanOnset refuses an onset whose dry-spell window runs past the record", () => {
    const rain = new Array(30).fill(0);
    rain[25] = 20;
    rain[26] = 20;
    rain[27] = 20;
    expect(scanOnset(rain, 0, onset)).toBeNull();
  });

  it("scanOnset needs firstDayMin on the first wet day", () => {
    const rain = new Array(100).fill(15);
    rain[10] = 0.5;
    expect(scanOnset(rain, 10, onset)).toBe(11);
  });

  it("evolving climatology drops mass that would already be known", () => {
    const onsets = [60, 62, 64, 90, 92, 94, null];
    const st = climatologyProbs(onsets, 70);
    const ev = climatologyProbs(onsets, 70, 4, 66);
    expect(st[0]).toBeGreaterThan(0.3);
    expect(ev[0]).toBeLessThan(0.1);
    expect(ev[0]).toBeLessThan((st[0] as number) / 3);
    expect(ev.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 8);
  });

  it("the paddy never ponds above the bund and overflow is the excess", () => {
    const rain = [300, 0, 0];
    const steps = simulatePonding(rain, [0, 0, 0], {
      ...DEFAULT_FARM.water,
      soak: 0,
      percolation: 0,
    });
    expect(steps[0]?.depth).toBe(DEFAULT_FARM.water.bund);
    expect(steps[0]?.overflow).toBeCloseTo(300 - DEFAULT_FARM.water.bund, 8);
  });
});

describe("regret across unknown economics", () => {
  it("picks the rule whose worst regret is smallest", async () => {
    const { regretTable } = await import("../src/value.js");
    // Rule 0 is best in scenario 0 but terrible in 1; rule 1 is never best but always close.
    const t = regretTable([
      [10, 100],
      [15, 30],
      [40, 20],
    ]);
    expect(t.maxRegret).toEqual([80, 10, 30]);
    expect(t.minimax).toBe(1);
    expect(t.bestShare).toEqual([0.5, 0, 0.5]);
    expect(t.meanRegret[1]).toBeCloseTo(7.5, 10);
  });
});
