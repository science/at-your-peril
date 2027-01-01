/**
 * Her rail as the captain's eye meets it (tools/deck/src/rail.ts; finding 15, the agent's UAT of mission 2,
 * 2026-12-18): from his places on the quarterdeck he sees the horizon ahead and on the beam over her rail and
 * the hammocks in their nettings, with her at rest.
 */
import { describe, expect, it } from "vitest";
import { CLEAR_DEG, eyeOverRail, railTopAt } from "../../tools/deck/src/rail.ts";
import { hullForm, paintOf } from "../../tools/deck/src/ship3d.ts";
import { stationAt } from "../../tools/deck/src/stations.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { heightsOf } from "../../src/ship/heights.ts";

const decked = SHIP_CLASSES.filter((c) => !c.boat);

describe("her rail and the captain's eye on the quarterdeck", () => {
  it("is higher toward the bow by her sheer, and higher again where the hammocks are stowed in the waist", () => {
    const h = shapeOf(decked.find((c) => c.id === "albatross")!).hull, L = h.lwl;
    expect(railTopAt(h, 0.5 * L)).toBeGreaterThan(railTopAt(h, -0.4 * L) - 0.2);
    expect(railTopAt(h, 0)).toBeGreaterThan(h.rail + 0.3);
    expect(railTopAt(h, -0.42 * L)).toBeLessThan(h.rail + 0.3);
  });

  it("draws the French brig-corvette with a flatter sheer and more tumblehome, and her yellow carried down to the wale", () => {
    const of = (id: string) => shapeOf(decked.find((c) => c.id === id)!), her = of("brig-corvette"), ours = of("albatross");
    const rise = (h: typeof her.hull) => railTopAt(h, 0.5 * h.lwl) - h.rail;
    expect(rise(ours.hull)).toBeCloseTo(0.35, 6);
    expect(rise(her.hull)).toBeCloseTo(0.25, 6);
    expect(hullForm(her.hull).tumble(her.hull.rail)).toBeCloseTo(0.91, 6);
    expect(hullForm(ours.hull).tumble(ours.hull.rail)).toBeCloseTo(0.95, 6);
    const a = paintOf(ours), b = paintOf(her);
    expect(b.bandLo).toBeLessThan(a.bandLo - 0.3);
    expect(b.bandHi).toBeCloseTo(a.bandHi, 1);
    // The wale is black, and the yellow begins where it ends.
    expect(b.wale + 0.24).toBeLessThanOrEqual(b.bandLo);
    expect(b.wale - 0.24).toBeGreaterThan(0.12);
  });

  it("sees the horizon ahead and on the beam over every part of her rail, in every class, from either side of the quarterdeck", () => {
    for (const cls of decked) {
      const shape = shapeOf(cls), standing = heightsOf(cls).eye;
      for (const station of [0, 1]) {
        const eye = stationAt(shape, station, standing);
        for (const p of shape.hull.outline) {
          const dx = p[0] - eye.x, dy = p[1] - eye.y, d = Math.hypot(dx, dy);
          if (dx < 0 || d < 1) continue; // abaft him, or at his elbow
          const below = (Math.atan2(eye.z - railTopAt(shape.hull, p[0]), d) * 180) / Math.PI;
          expect(below, `${cls.id} station ${station}, the rail at x ${p[0].toFixed(1)}`).toBeGreaterThanOrEqual(CLEAR_DEG - 1e-9);
        }
      }
    }
  });

  it("stands no higher than he must: at his standing eye where that clears her rail, and never more than half a metre above it", () => {
    for (const cls of decked) {
      const shape = shapeOf(cls), standing = heightsOf(cls).eye;
      const raised = eyeOverRail(shape, stationAt(shape, 0, standing), standing);
      expect(raised).toBeGreaterThanOrEqual(standing);
      expect(raised - standing, cls.id).toBeLessThanOrEqual(0.5);
    }
    // Far above her rail he is left as he stands.
    const apollo = shapeOf(decked.find((c) => c.id === "apollo")!);
    expect(eyeOverRail(apollo, { x: -20, y: 0 }, 9)).toBe(9);
  });
});
