import { describe, expect, it } from "vitest";
import { beforeLand, shownAt } from "../../tools/deck/src/fine/clear.ts";

describe("how plainly the new view draws what the game says is in sight", () => {
  it("never less than half, for a sail at the edge of sight as for one near", () => { for (const air of [0.005, 0.013, 0.055, 0.175, 0.6, 1]) expect(shownAt(air, 0)).toBeGreaterThanOrEqual(0.5); });
  it("the clearer the air the plainer, and whole when it is quite clear", () => {
    let was = 0; for (let a = 0; a <= 1; a += 0.01) { const now = shownAt(a, 0); expect(now).toBeGreaterThanOrEqual(was - 1e-9); was = now; }
    expect(shownAt(1, 0)).toBe(1);
  });
  it("comes up out of nothing, and does not leap", () => { expect(shownAt(0, 0)).toBe(0); expect(shownAt(0.001, 0)).toBeLessThan(0.2); });
  it("in fog she comes up by degrees, and is still plainer than the game's own measure of her", () => { expect(shownAt(0.02, 1)).toBeLessThan(0.5); for (const air of [0.02, 0.1, 0.5]) expect(shownAt(air, 1)).toBeGreaterThan(Math.sqrt(air)); });
});

describe("a vessel before the land", () => {
  it("is the dark shape with little air over her in clear weather, and has all of the fog", () => { expect(beforeLand(0)).toBe(1); expect(beforeLand(1)).toBe(0); expect(beforeLand(0.5)).toBe(0.5); });
});
