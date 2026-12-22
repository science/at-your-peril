/**
 * T178 part 1 (the user's design of the landing nights, 2026-12-21; inside T141): no level opens with her hove to
 * close under the land. Hove to at six points the sloop forereaches a knot or more, so the landing and the raid open
 * with her in the offing on the offshore tack, and nothing she does while waiting puts her on the coast.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, offshoreHeading } from "../../src/cli/landing-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { chartedDepth } from "../../src/coast/coast.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { angleDiff } from "../../src/core/angles.ts";

/** Left to lie as the level opens, four hours: the least depth under her, and whether she took the ground. */
function lieFourHours(w: World): { least: number; aground: boolean } {
  let least = Infinity, aground = false;
  for (let i = 0; i < 4 * 7200; i++) {
    stepWorld(w);
    if (i % 60 === 0) least = Math.min(least, chartedDepth(w, ours(w).ship));
    aground ||= !!ours(w).ship.aground;
  }
  return { least, aground };
}

describe("the offing (T178 part 1)", () => {
  it("the offshore tack is the one whose head lies nearer to seaward", () => {
    // A westerly on a coast to the south (seaward north): the larboard tack, her head to the north of west.
    expect(Math.abs(angleDiff(offshoreHeading(270, 0), 0))).toBeLessThan(90);
    // An easterly on the same coast: the starboard tack, her head to the north of east.
    expect(Math.abs(angleDiff(offshoreHeading(90, 0), 0))).toBeLessThan(90);
    // Either way her head is about six points from the wind.
    expect(Math.abs(angleDiff(offshoreHeading(270, 0), 270))).toBeGreaterThan(55);
  });

  it("the landing opens hove to on the offshore tack, and four hours left so she keeps the sea", () => {
    for (const night of [28, 29] as const) {
      const w = landingLevel(1, night);
      expect(Math.abs(angleDiff(ours(w).ship.heading, 0)), `the ${night}th`).toBeLessThan(90);
      const y0 = ours(w).ship.y;
      const { least, aground } = lieFourHours(w);
      expect(aground, `the ${night}th`).toBe(false);
      expect(least, `the ${night}th`).toBeGreaterThan(20);
      expect(ours(w).ship.y, `the ${night}th`).toBeGreaterThan(y0 - 0.5 * NAUTICAL_MILE);
    }
  });

  it("the raid opens hove to on the offshore tack, and four hours left so she keeps the sea", () => {
    const w = raidLevel(1);
    const { least, aground } = lieFourHours(w);
    expect(aground).toBe(false);
    expect(least).toBeGreaterThan(8);
  });
});
