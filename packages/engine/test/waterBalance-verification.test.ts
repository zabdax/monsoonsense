import { describe, expect, it } from "vitest";
import { gamma, mulberry32 } from "../src/rng.js";
import {
  brierScore,
  crpsEnsemble,
  rankedProbabilityScore,
  relativeEconomicValue,
} from "../src/verification.js";
import {
  firstTransplantDay,
  HAN2024_WATER,
  simulatePonding,
} from "../src/waterBalance.js";

describe("paddy water balance", () => {
  it("caps ponding at bund height and reports overflow", () => {
    const steps = simulatePonding([200], [0], HAN2024_WATER);
    expect(steps[0]?.depth).toBe(150);
    expect(steps[0]?.overflow).toBe(50);
  });

  it("loses Kc·ET0 + percolation per day while ponded", () => {
    const steps = simulatePonding([50, 0], [4, 4], HAN2024_WATER);
    // day 0: 0 + 50 - 4.2 - 0 (no ponding yet) = 45.8; day 1: 45.8 - 4.2 - 2 = 39.6
    expect(steps[0]?.depth).toBeCloseTo(45.8, 6);
    expect(steps[1]?.depth).toBeCloseTo(39.6, 6);
  });

  it("respects seedling age when finding the transplant day", () => {
    const steps = simulatePonding(
      [60, 0, 0, 0, 0],
      [3, 3, 3, 3, 3],
      HAN2024_WATER,
    );
    expect(firstTransplantDay(steps, 0, 30)).toBe(0);
    expect(firstTransplantDay(steps, 3, 30)).toBe(3);
  });
});

describe("verification", () => {
  it("Brier score is 0 for perfect and 1 for perfectly wrong forecasts", () => {
    expect(brierScore([1, 0], [1, 0])).toBe(0);
    expect(brierScore([0, 1], [1, 0])).toBe(1);
  });

  it("RPS is 0 for a perfect categorical forecast", () => {
    expect(rankedProbabilityScore([0, 1, 0], 1)).toBe(0);
  });

  it("CRPS of a single-member ensemble equals absolute error", () => {
    expect(crpsEnsemble([10], 13)).toBe(3);
  });

  it("perfect warnings have relative economic value 1", () => {
    expect(relativeEconomicValue(0.2, 1, 0, 0.3)).toBeCloseTo(1, 10);
  });
});

describe("seeded RNG", () => {
  it("is reproducible", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("gamma sampler has the right mean", () => {
    const r = mulberry32(7);
    let s = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) s += gamma(r, 0.8, 10);
    expect(s / n).toBeGreaterThan(7.6);
    expect(s / n).toBeLessThan(8.4);
  });
});
