/**
 * Goose-winged lugs before the wind (tickets.md, T51): a lug boat running sets her lugs one each side, so
 * that the main lug does not take the fore lug's wind. The fore lug is sheeted out on the side away from the
 * main lug once the wind is nearly dead aft, and comes back to leeward when it draws onto the quarter.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { knots } from "../../src/core/units.ts";
import { stepShip, type Telemetry } from "../../src/sailing/step.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";
import { WING_IN, WING_OUT } from "../../src/sailing/trim.ts";

const F4 = 13.5;

/** The cutter under both lugs, her heading held, the true wind at each angle in turn for so long. */
function sail(legs: [twa: number, seconds: number][], windKn = F4): { boat: ShipState; tel: Telemetry } {
  const boat = createShip(CUTTER, { name: "trial", preset: "both lugs", speed: knots(3) });
  const rng = new Rng(1);
  let tel: Telemetry | null = null;
  for (const [twa, seconds] of legs) {
    const env = { wind: { dir: twa, speed: knots(windKn) }, waveHeight: 0.5, current: { east: 0, north: 0 } };
    for (let t = 0; t < seconds; t += 0.5) {
      tel = stepShip(boat, CUTTER, env, 0.5, rng);
      boat.heading = 0; boat.r = 0; boat.seaYawAmp = 0;
    }
  }
  return { boat, tel: tel! };
}

const fore = (b: ShipState) => b.trim.head.brace, main = (b: ShipState) => b.trim.spanker.brace;

describe("goose-winged lugs before the wind (T51)", () => {
  for (const twa of [180, 172, -172]) {
    it(`with the true wind ${twa}° off the bow, the fore lug is set out on the side away from the main lug`, () => {
      const { boat } = sail([[twa, 300]]);
      expect(Math.sign(fore(boat))).toBe(-Math.sign(main(boat)));
      expect(Math.abs(fore(boat))).toBeGreaterThan(60);
      expect(Math.abs(main(boat))).toBeGreaterThan(60);
    });
  }

  it("goose-winged, the fore lug draws: the main lug does not take its wind", () => {
    const { tel } = sail([[180, 300]]);
    const perM2 = (id: string, area: number) => tel.sailForces[id]!.x / area;
    expect(perM2("fore-lug", 10)).toBeGreaterThan(0.8 * perM2("main-lug", 12.5));
  });

  it("on a broad reach both lugs are to leeward, and the fore lug comes back to leeward when the wind draws onto the quarter", () => {
    const reach = sail([[135, 300]]).boat;
    expect(Math.sign(fore(reach))).toBe(Math.sign(main(reach)));
    const back = sail([[180, 300], [140, 120]]).boat;
    expect(Math.sign(fore(back))).toBe(Math.sign(main(back)));
  });

  it("does not wing out and back with every yaw: a little off dead aft she stays goose-winged", () => {
    // The wind on the quarter the main lug is set for (a wind on the starboard side, + off the bow, has her to larboard, +).
    // At 167° true she has the apparent wind between WING_IN and WING_OUT, 150° and 165°: she stays winged out, but
    // from a reach she would not wing out at it.
    const side = Math.sign(main(sail([[180, 300]]).boat));
    const { boat, tel } = sail([[180, 300], [167 * side, 120]]);
    expect(Math.abs(tel.awa)).toBeGreaterThan(WING_IN);
    expect(Math.abs(tel.awa)).toBeLessThan(WING_OUT);
    expect(Math.sign(main(boat))).toBe(side);
    expect(Math.sign(fore(boat))).toBe(-side);
    const fresh = sail([[135 * side, 300], [167 * side, 120]]).boat;
    expect(Math.sign(fore(fresh))).toBe(Math.sign(main(fresh)));
  });
});
