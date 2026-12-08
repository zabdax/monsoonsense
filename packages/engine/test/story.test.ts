import { describe, expect, it } from "vitest";
import { falseStartEpisodes, onsetTiming } from "../src/index.js";

describe("season story helpers", () => {
  it("groups consecutive false-onset days into episodes", () => {
    expect(falseStartEpisodes([52, 53, 70, 72, 75, 86, 87, 88])).toEqual([
      52, 70, 72, 75, 86,
    ]);
    expect(falseStartEpisodes([])).toEqual([]);
  });

  it("splits onsets into terciles of the site's own record", () => {
    const all = [10, 20, 30, 40, 50, 60, null];
    expect(onsetTiming(10, all)).toBe("early");
    expect(onsetTiming(35, all)).toBe("normal");
    expect(onsetTiming(60, all)).toBe("late");
    expect(onsetTiming(null, all)).toBe("none");
  });
});
