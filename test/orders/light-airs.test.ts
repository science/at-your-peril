/**
 * No turn for a rake in light airs (docs/review/vigilante-fight-analysis.md, item 3): in the user's fight, force 2,
 * the French captain chose to rake while making under a knot, and lay turning with his broadside off her. A rake he
 * must turn for is taken only with RAKE_WAY knots of way on her, or close aboard; a rake that bears already is always.
 */
import { describe, expect, it } from "vitest";
import { CABLE, KNOT } from "../../src/core/units.ts";
import { lookOf, RAKE_WAY, turnsToRake } from "../../src/orders/captain.ts";
import { CLOSE } from "../../src/orders/tactics.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { HOLD_ON_BEYOND, HOLD_ON_MOST, standingOnForWay } from "../../src/crew/station.ts";
import { LIGHT_WAY_KN, standsOnForWay } from "../../src/orders/routines.ts";
import { shamFight } from "./support.ts";

describe("light airs: no rake to turn for, and standing on for way before a tack", () => {
  it("the rule: way enough, or close aboard", () => {
    expect(turnsToRake({ range: 3 * CABLE }, RAKE_WAY + 0.5)).toBe(true);
    expect(turnsToRake({ range: 3 * CABLE }, RAKE_WAY - 0.5)).toBe(false);
    expect(turnsToRake({ range: CLOSE }, 0.3)).toBe(true);
  });

  it("in a sham fight, a rake he foresees beyond a cable and a half is his at a little over two knots, and not at a little under", () => {
    const { w, circe, captain } = shamFight({ seed: 2 });
    let found = false;
    for (let i = 0; i < 2 * 3600 && !found; i++) {
      stepWorld(w);
      const { u, v, heading } = circe.ship;
      const at = (kn: number) => { circe.ship.u = kn * KNOT; circe.ship.v = 0; const l = lookOf(w, circe, captain); circe.ship.u = u; circe.ship.v = v; circe.ship.heading = heading; return l; };
      const over = at(RAKE_WAY + 0.1);
      if (!over?.f.iWillRake || over.f.iRake || over.f.range <= CLOSE) continue;
      found = true;
      expect(at(RAKE_WAY - 0.1)!.f.iWillRake).toBeNull();
    }
    expect(found).toBe(true);
  }, 300_000);

  it("his own course: far from her with too little way, he stands on before he tacks, five minutes at the most", () => {
    const world = { t: 0 };
    const plan = {} as { standingOn?: number };
    const look = (kn: number, range: number) => ({ world, c: { plan }, me: { east: kn * KNOT, north: 0 }, f: { range } }) as never;
    expect(standsOnForWay(look(LIGHT_WAY_KN + 0.5, 4 * CABLE))).toBe(false);
    expect(standsOnForWay(look(1, CLOSE))).toBe(false);
    expect(standsOnForWay(look(1, 4 * CABLE))).toBe(true);
    world.t = HOLD_ON_MOST - 1;
    expect(standsOnForWay(look(1, 4 * CABLE))).toBe(true);
    world.t = HOLD_ON_MOST;
    expect(standsOnForWay(look(1, 4 * CABLE))).toBe(false);
  });

  it("his keeper's station: likewise, counting the time he stands on", () => {
    const task = { tackWayKn: LIGHT_WAY_KN, target: { x: 0, y: 4 * CABLE } } as never as Parameters<typeof standingOnForWay>[0] & { heldOn?: number };
    const ship = (kn: number, y = 0) => ({ u: kn * KNOT, v: 0, x: 0, y }) as never;
    expect(standingOnForWay(task, ship(LIGHT_WAY_KN + 0.5), 1)).toBe(false);
    expect(standingOnForWay(task, ship(1, 4 * CABLE - HOLD_ON_BEYOND), 1)).toBe(false);
    let held = 0;
    while (standingOnForWay(task, ship(1), 1)) held++;
    expect(held).toBe(HOLD_ON_MOST);
    expect(standingOnForWay({ ...task, tackWayKn: undefined } as never, ship(1), 1)).toBe(false);
  });
});
