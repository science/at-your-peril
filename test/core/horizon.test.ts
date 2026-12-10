import { describe, expect, it } from "vitest";
import { curvatureDrop, hiddenHeight, horizonDistance, seenOver } from "../../src/core/horizon.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

describe("the horizon (the-captains-view.md, model 1)", () => {
  it("lies 2.08 √h nautical miles off, with h the height of eye in metres", () => {
    expect(horizonDistance(1) / NAUTICAL_MILE).toBeCloseTo(2.08, 2);
    expect(horizonDistance(25) / NAUTICAL_MILE).toBeCloseTo(10.4, 1);
    expect(horizonDistance(0)).toBe(0);
  });

  it("shows a target when the two horizons meet", () => {
    // A 40 m truck from a 30 m masthead: 2.08 (√30 + √40) = 24.5 miles.
    expect(seenOver(30, 40) / NAUTICAL_MILE).toBeCloseTo(24.5, 1);
  });

  it("hides nothing inside the observer's own horizon, and the hull of a ship beyond it", () => {
    const eye = 5.5;
    expect(hiddenHeight(horizonDistance(eye) * 0.9, eye)).toBe(0);
    // Ten miles off from the deck the first 6 m or so are below the horizon: her hull, not her topsails.
    const hidden = hiddenHeight(10 * NAUTICAL_MILE, eye);
    expect(hidden).toBeGreaterThan(5);
    expect(hidden).toBeLessThan(8);
    // Where the horizons meet, all of her is hidden.
    expect(hiddenHeight(seenOver(eye, 40), eye)).toBeCloseTo(40, 6);
  });

  it("drops the sea by the square of the distance, so a picture drawn by it agrees", () => {
    // Drawn on a sea lowered by curvatureDrop, a ray from the eye grazes the sea at horizonDistance.
    const eye = 9, d = horizonDistance(eye);
    expect(curvatureDrop(d)).toBeCloseTo(eye, 6);
    expect(curvatureDrop(2 * d)).toBeCloseTo(4 * eye, 6);
  });
});
