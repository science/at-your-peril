import { describe, expect, it } from "vitest";
import { nightDim, nightfall, opened } from "../../tools/deck/src/fine/nightfall.ts";

describe("the eye in the twilight", () => {
  it("opens to the deck once the sun is well down, and not by day, and stays open until the night's sky takes over", () => {
    expect(opened(30)).toBe(1); expect(opened(0)).toBe(1);
    expect(opened(-6)).toBeGreaterThan(1.5); expect(opened(-12)).toBe(opened(-6));
  });
});

describe("the turn from dusk to night in the new view", () => {
  it("comes once the sun's light is as weak as the night's own, and sooner under a moon", () => {
    expect(nightfall(false)).toBeLessThanOrEqual(-12);
    expect(nightfall(true)).toBeGreaterThan(nightfall(false));
    expect(nightfall(true)).toBeLessThan(-8);
  });
  it("the night begins no brighter than the evening left off, and never grows lighter as the light goes", () => {
    for (const moon of [false, true]) { let was = Infinity; for (let day = 0.2; day >= 0; day -= 0.001) { const d = nightDim(day, moon); expect(d).toBeLessThanOrEqual(was); expect(d).toBeGreaterThan(0); was = d; } }
    expect(nightDim(0.012, false)).toBeLessThan(0.05);
  });
});
