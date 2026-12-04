import { describe, expect, it } from "vitest";
import { detectOnset } from "../src/onset.js";
import { HAN2024_PARAMS, THRESHOLD_RULE } from "../src/sites.js";
import type { DailyRecord, OnsetParams } from "../src/types.js";

/** Build a season starting 1 May with rain values given by day offset. */
function season(
  rainByOffset: Record<number, number>,
  days = 120,
): DailyRecord[] {
  const out: DailyRecord[] = [];
  const t0 = Date.UTC(2020, 4, 1);
  for (let i = 0; i < days; i++) {
    const date = new Date(t0 + i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date, rain: rainByOffset[i] ?? 3 });
  }
  return out;
}

const rajshahi = HAN2024_PARAMS.rajshahi as OnsetParams;

describe("agronomic onset (Han et al. 2024 rule)", () => {
  it("ignores wet spells before the 15 May search start", () => {
    const s = season({ 5: 20, 6: 20, 7: 20 });
    const r = detectOnset(s, rajshahi);
    expect(r.onsetDate === null || r.onsetDate >= "2020-05-15").toBe(true);
  });

  it("flags a false onset when a damaging dry spell follows the wet spell", () => {
    // 1 May + 20 = 21 May: 3 wet days (36 mm), then 8 bone-dry days, background 3 mm/d after.
    const rain: Record<number, number> = { 20: 12, 21: 12, 22: 12 };
    for (let d = 23; d < 31; d++) rain[d] = 0;
    // Before the wet spell keep it dry so it cannot qualify earlier.
    for (let d = 14; d < 20; d++) rain[d] = 0;
    const s = season(rain);
    const r = detectOnset(s, rajshahi);
    expect(r.falseOnsets.some((f) => f.date === "2020-05-21")).toBe(true);
    expect(r.onsetDate).not.toBe("2020-05-21");
  });

  it("accepts onset when no damaging dry spell follows", () => {
    const rain: Record<number, number> = {};
    for (let d = 0; d < 40; d++) rain[d] = 0; // dry until 10 June
    rain[40] = 15;
    rain[41] = 15;
    rain[42] = 15; // 45 mm over 3 days ≥ 31 mm
    const s = season(rain); // 3 mm/day afterwards ⇒ 6-day totals = 18 ≥ 11, no dry spell
    const r = detectOnset(s, rajshahi);
    expect(r.onsetDate).toBe("2020-06-10");
    expect(r.falseOnsets).toHaveLength(0);
  });

  it("the threshold rule triggers on the false onset the agronomic rule rejects", () => {
    const rain: Record<number, number> = { 20: 20, 21: 20, 22: 20 };
    for (let d = 0; d < 20; d++) rain[d] = 0;
    for (let d = 23; d < 31; d++) rain[d] = 0;
    const s = season(rain);
    expect(detectOnset(s, THRESHOLD_RULE).onsetDate).toBe("2020-05-21");
    expect(detectOnset(s, rajshahi).onsetDate).not.toBe("2020-05-21");
  });
});
