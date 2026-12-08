import { describe, expect, it } from "vitest";
import { CABLE, KNOT } from "../../src/core/units.ts";
import {
  bandOf, broadsideAt, factsOf, gaugeOf, heelAgainst, rakeOf, reachOf, sideBearing, type ShipSeen,
} from "../../src/orders/tactics.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";

/** A ship seen: at (x, y), heading `heading`, making `kn` knots along it. */
const seen = (cls: typeof APOLLO, x: number, y: number, heading: number, kn = 6, heel = 0): ShipSeen => {
  const h = (heading * Math.PI) / 180;
  return { id: cls.id, cls, x, y, heading, east: kn * KNOT * Math.sin(h), north: kn * KNOT * Math.cos(h), heel };
};

describe("the reach of her guns (the-opposing-captain.md, P1)", () => {
  it("is the long guns' range at two degrees, and the carronades' at one", () => {
    const apollo = reachOf(APOLLO), thames = reachOf(THAMES);
    expect(apollo.long).toBeGreaterThan(1000);
    expect(thames.long).toBeLessThan(apollo.long);
    expect(thames.carronade).toBeGreaterThan(400);
    expect(thames.carronade).toBeLessThan(thames.long / 2);
  });

  it("names the range band: beyond, long, carronade, close, too close", () => {
    expect(bandOf(3000, APOLLO, THAMES)).toBe("beyond");
    expect(bandOf(900, APOLLO, THAMES)).toBe("long");
    expect(bandOf(420, APOLLO, THAMES)).toBe("carronade");
    expect(bandOf(1.2 * CABLE, APOLLO, THAMES)).toBe("close");
    expect(bandOf(0.6 * CABLE, APOLLO, THAMES)).toBe("too-close");
  });

  it("weighs a broadside by the guns that reach: at long range the Apollo's long guns against the Circe's", () => {
    expect(broadsideAt(APOLLO, 900)).toBe(13 * 18 + 2 * 9);
    expect(broadsideAt(THAMES, 900)).toBe(13 * 12);
    // Close in, the carronades bear and the gap narrows.
    expect(broadsideAt(THAMES, 300)).toBe(13 * 12 + 6 * 24);
    expect(broadsideAt(THAMES, 300) / broadsideAt(APOLLO, 300)).toBeGreaterThan(broadsideAt(THAMES, 900) / broadsideAt(APOLLO, 900));
  });
});

describe("the geometry between two ships", () => {
  it("gives the weather gauge to the ship upwind, either way round", () => {
    // Wind from the north: the ship farther north holds the gauge.
    const north = seen(APOLLO, 0, 1000, 90), south = seen(THAMES, 0, 0, 90);
    expect(gaugeOf(north, south, 0)).toBe("mine");
    expect(gaugeOf(south, north, 0)).toBe("hers");
    expect(gaugeOf(seen(APOLLO, 0, 0, 90), seen(THAMES, 1000, 50, 90), 0)).toBe("even");
  });

  it("says which of her sides bears on the other ship, or none when it lies ahead or astern", () => {
    const me = seen(THAMES, 0, 0, 90); // heading east
    expect(sideBearing(me, { x: 0, y: -500 })).toBe("starboard"); // south: her starboard beam
    expect(sideBearing(me, { x: 0, y: 500 })).toBe("larboard");
    expect(sideBearing(me, { x: 800, y: 10 })).toBeNull(); // right ahead
  });

  it("finds a raking position: across her stern with the broadside bearing, either way round", () => {
    const her = seen(APOLLO, 0, 0, 90); // heading east
    const astern = seen(THAMES, -300, 0, 0); // 300 m astern of her, heading north: her stern under my starboard guns
    expect(rakeOf(astern, her)).toBe("stern");
    expect(rakeOf(her, astern)).toBeNull(); // she cannot bring a gun to bear on me
    const ahead = seen(THAMES, 300, 0, 180); // across her bow, heading south: her bow under my starboard guns
    expect(rakeOf(ahead, her)).toBe("bow");
    const abeam = seen(THAMES, 0, -300, 90);
    expect(rakeOf(abeam, her)).toBeNull();
    expect(rakeOf(her, abeam)).toBeNull();
  });

  it("says whether the heel puts her engaged guns out of reach, or fires them over", () => {
    // Heeled 10 degrees to larboard (heel -10; wind on her starboard side): her larboard guns are the lee guns.
    expect(heelAgainst(APOLLO, -10, "larboard", 900)).toBe("short");
    expect(heelAgainst(APOLLO, -10, "starboard", 150)).toBe("over");
    expect(heelAgainst(APOLLO, -2, "larboard", 900)).toBe("ok");
  });
});

describe("the facts for her captain, all at once", () => {
  it("are the same facts seen from the other side, turned about", () => {
    const circe = seen(THAMES, 0, 0, 90, 6), apollo = seen(APOLLO, 0, -600, 90, 7);
    const mine = factsOf(circe, apollo, { from: 0, kn: 13 }, 0);
    const hers = factsOf(apollo, circe, { from: 0, kn: 13 }, 0);
    expect(mine.range).toBeCloseTo(600, 6);
    expect(mine.band).toBe(hers.band);
    expect(mine.gauge).toBe("mine");
    expect(hers.gauge).toBe("hers");
    expect(mine.myBroadside).toBe(broadsideAt(THAMES, 600));
    expect(mine.herBroadside).toBe(broadsideAt(APOLLO, 600));
    expect(mine.mySide).toBe("starboard");
    expect(hers.mySide).toBe("larboard");
  });

  it("foresee a rake from dead reckoning: she will cross my stern inside a minute", () => {
    // I head north at 4 knots; she comes east at 8 knots, 200 m short of crossing my wake 150 m astern.
    const me = seen(THAMES, 0, 0, 0, 4), her = seen(APOLLO, -260, -150, 90, 8);
    const f = factsOf(me, her, { from: 270, kn: 13 }, 0);
    expect(f.sheRakes).toBeNull();
    expect(f.sheWillRake).toBe("stern");
    expect(f.closingKn).toBeGreaterThan(0);
  });
});
