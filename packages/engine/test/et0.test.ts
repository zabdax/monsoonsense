import { describe, expect, it } from "vitest";
import { et0PenmanMonteith, extraterrestrialRadiation } from "../src/et0.js";

describe("FAO-56 Penman–Monteith", () => {
  it("reproduces FAO-56 Example 8: Ra at 20°S on 3 September ≈ 32.2 MJ/m²/d", () => {
    expect(extraterrestrialRadiation(-20, 246)).toBeCloseTo(32.2, 1);
  });

  it("reproduces FAO-56 Example 18 (Brussels, 6 July): ET0 ≈ 3.9 mm/d", () => {
    const et0 = et0PenmanMonteith({
      tmax: 21.5,
      tmin: 12.3,
      ea: 1.409,
      u2: 2.078,
      rs: 22.07,
      lat: 50.8,
      elevation: 100,
      doy: 187,
    });
    expect(et0).toBeGreaterThan(3.8);
    expect(et0).toBeLessThan(4.0);
  });
});
