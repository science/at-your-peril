import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";
import { clarity, judgedRange, objectTarget, seeing, shipSees, vesselTarget, type Target } from "../../src/orders/clarity.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createObject } from "../../src/objects/objects.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { heightsOf } from "../../src/ship/heights.ts";
import { clearEquivalent } from "../../src/orders/clarity.ts";
import { vesselsInSight } from "../../src/orders/tracked.ts";
import { USUAL_VISIBILITY } from "../../src/weather/visibility.ts";

const miles = (n: number) => n * NAUTICAL_MILE;

/** A frigate `nm` miles due north of ours. */
function frigateNorth(w: World, nm: number) {
  const me = ours(w).ship;
  return addVessel(w, { id: "circe", cls: APOLLO, name: "Circe", preset: "plain sail", heading: 270, speedKn: 0, x: me.x, y: me.y + miles(nm), weatherliness: F5_WEATHERLINESS });
}

function buoyNorth(w: World, nm: number): Target {
  const o = createObject("can", { id: "b1", name: "No. 1 buoy", x: ours(w).ship.x, y: ours(w).ship.y + miles(nm) });
  w.objects.push(o);
  return objectTarget(o);
}

describe("one rule of sight (the-captains-view.md, model 1)", () => {
  it("in the weather every level has had, sees a ship within 4 miles and not beyond, as before", () => {
    const w = frigateAtSea();
    const near = frigateNorth(w, 3.9);
    expect(clarity(w, ours(w), "deck", vesselTarget(near))).toBeGreaterThan(0);
    near.ship.y = ours(w).ship.y + miles(4.1);
    expect(clarity(w, ours(w), "deck", vesselTarget(near))).toBe(0);
    expect(clarity(w, ours(w), "masthead", vesselTarget(near))).toBe(0);
  });

  it("loses a thing under 5 m high beyond 2½ miles, as before", () => {
    const w = frigateAtSea();
    expect(clarity(w, ours(w), "deck", buoyNorth(w, 2.4))).toBeGreaterThan(0);
    w.objects.length = 0;
    expect(clarity(w, ours(w), "deck", buoyNorth(w, 2.6))).toBe(0);
  });

  it("sees plainly close to, and less clearly further off", () => {
    const w = frigateAtSea();
    const v = frigateNorth(w, 0.1);
    const c = (nm: number) => { v.ship.y = ours(w).ship.y + miles(nm); return clarity(w, ours(w), "deck", vesselTarget(v)); };
    expect(c(0.1)).toBeGreaterThan(0.9);
    expect(c(1)).toBeGreaterThan(c(2));
    expect(c(2)).toBeGreaterThan(c(3.5));
  });

  it("in clear weather shows a far ship's topsails over the horizon and hides her hull", () => {
    const w = frigateAtSea();
    w.visibility = { clear: miles(30) };
    const v = frigateNorth(w, 12);
    const s = seeing(w, ours(w), "deck", vesselTarget(v));
    expect(s.clarity).toBeGreaterThan(0);
    expect(s.hidden).toBeGreaterThan(8);
    expect(s.hidden).toBeLessThan(heightsOf(APOLLO).truck);
  });

  it("lets the masthead see what the deck cannot, and the ship knows what either sees", () => {
    const w = frigateAtSea();
    w.visibility = { clear: miles(30) };
    const v = frigateNorth(w, 21);
    expect(clarity(w, ours(w), "deck", vesselTarget(v))).toBe(0);
    expect(clarity(w, ours(w), "masthead", vesselTarget(v))).toBeGreaterThan(0);
    expect(shipSees(w, ours(w), vesselTarget(v))).toBe(true);
    v.ship.y = ours(w).ship.y + miles(28);
    expect(shipSees(w, ours(w), vesselTarget(v))).toBe(false);
  });

  it("draws nothing from the world's chance", () => {
    const w = frigateAtSea();
    const v = frigateNorth(w, 2);
    const before = w.rng.getState();
    seeing(w, ours(w), "deck", vesselTarget(v));
    expect(w.rng.getState()).toEqual(before);
  });

  describe("in fog (model 2)", () => {
    /** A bank half a mile across, a mile north of ours, lying still. */
    const fogNorth = (w: World) => {
      const me = ours(w).ship;
      w.visibility = { clear: miles(8), fog: { banks: [{ x: me.x, y: me.y + miles(1), radius: miles(0.4) }], thick: 150, edge: 200, drift: { east: 0, north: 0 } } };
    };

    it("hides two ships from each other across a bank, though both stand in clear air", () => {
      const w = frigateAtSea();
      fogNorth(w);
      const v = frigateNorth(w, 2);
      expect(shipSees(w, ours(w), vesselTarget(v))).toBe(false);
      expect(shipSees(w, v, vesselTarget(ours(w)))).toBe(false);
      // Moved a mile to the east, clear of the bank, she is seen.
      v.ship.x += miles(1);
      expect(shipSees(w, ours(w), vesselTarget(v))).toBe(true);
    });

    it("loses her from the watch", () => {
      const w = frigateAtSea();
      const v = frigateNorth(w, 2);
      expect(vesselsInSight(w, ours(w)).map((s) => s.id)).toContain(v.id);
      fogNorth(w);
      expect(vesselsInSight(w, ours(w)).map((s) => s.id)).not.toContain(v.id);
    });

    it("gives the distance at which the usual weather would veil her as much: her own in the usual weather, more in fog", () => {
      const w = frigateAtSea();
      const v = frigateNorth(w, 2);
      expect(clearEquivalent(w, ours(w), vesselTarget(v))).toBeCloseTo(miles(2), 3);
      fogNorth(w);
      expect(clearEquivalent(w, ours(w), vesselTarget(v))).toBeGreaterThan(USUAL_VISIBILITY);
    });
  });
});

describe("a range judged from the deck (the-captains-view.md, range by eye)", () => {
  it("is judged while any of her hull shows over the horizon, rounded the coarser the further off", () => {
    const w = frigateAtSea();
    w.visibility = { clear: miles(30) };
    const v = frigateNorth(w, 0.43);
    expect(judgedRange(w, ours(w), "circe")).toBe(0.45);
    v.ship.y = ours(w).ship.y + miles(3.3);
    expect(judgedRange(w, ours(w), "circe")).toBe(3.5);
    v.ship.y = ours(w).ship.y + miles(8.7);
    expect(judgedRange(w, ours(w), "circe")).toBe(9);
  });

  it("is not judged when she is hull down, though her sails are seen, nor when she is out of sight", () => {
    const w = frigateAtSea();
    w.visibility = { clear: miles(30) };
    const v = frigateNorth(w, 12);
    expect(clarity(w, ours(w), "deck", vesselTarget(v))).toBeGreaterThan(0);
    expect(judgedRange(w, ours(w), "circe")).toBeNull();
    v.ship.y = ours(w).ship.y + miles(25);
    expect(judgedRange(w, ours(w), "circe")).toBeNull();
    expect(judgedRange(w, ours(w), "nobody")).toBeNull();
  });

  it("judges a buoy in sight", () => {
    const w = frigateAtSea();
    buoyNorth(w, 1.26);
    expect(judgedRange(w, ours(w), "b1")).toBe(1.3);
  });
});
