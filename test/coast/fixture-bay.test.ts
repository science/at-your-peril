/**
 * A world begun at any hour, and the fixture bay (docs/design/night-and-boats.md, NB5): the ship's clock at the
 * start is the level's hour, the tide is the date's, and the bay has its beach, cove and points.
 */
import { describe, expect, it } from "vitest";
import { createWorld } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { clockTime } from "../../src/present/text.ts";
import { bottomAt, chartedDepth, tideHeight } from "../../src/coast/coast.ts";
import { FIXTURE_BEACH, FIXTURE_ORIGIN, FIXTURE_POINTS, fixtureBay } from "../../src/coast/fixture-bay.ts";

const DUSK = 9 * 3600; // 17:00 on the ship's clock
const EPOCH = Date.UTC(1796, 10, 29, 8, 10); // 08:00 local mean time at Erquy, 29 November 1796

function atDusk() {
  return createWorld({
    cls: APOLLO, name: "Apollo", preset: "plain sail", heading: 0, speedKn: 0, wind: { from: 225, kn: 8 }, seed: 1,
    weatherliness: F5_WEATHERLINESS, origin: FIXTURE_ORIGIN, coast: fixtureBay(), t: DUSK, epoch: EPOCH,
  });
}

describe("a world begun at any hour", () => {
  it("the ship's clock reads the level's hour at the start", () => {
    const w = atDusk();
    expect(w.t).toBe(DUSK);
    expect(clockTime(w.t)).toBe("17:00");
    expect(w.epoch).toBe(EPOCH);
  });

  it("the tide at the start is the date's at that hour", () => {
    const w = atDusk();
    const later = Date.UTC(1796, 10, 29, 17, 10);
    const day = createWorld({ ...setupOf(), coast: fixtureBay(), epoch: later });
    expect(tideHeight(w, w.t, FIXTURE_BEACH)).toBeCloseTo(tideHeight(day, 0, FIXTURE_BEACH), 6);
  });

  it("a world with no hour named begins at 08:00, as before", () => {
    const w = createWorld(setupOf());
    expect(w.t).toBe(0);
    expect(w.epoch).toBeUndefined();
  });
});

function setupOf() {
  return {
    cls: APOLLO, name: "Apollo", preset: "plain sail", heading: 0, speedKn: 0, wind: { from: 225, kn: 8 }, seed: 1,
    weatherliness: F5_WEATHERLINESS, origin: FIXTURE_ORIGIN,
  };
}

describe("the fixture bay", () => {
  const w = { origin: FIXTURE_ORIGIN, coast: fixtureBay(), t: 0, epoch: EPOCH };

  it("has a sandy beach at the cove's head that dries at low water and covers at high water", () => {
    expect(bottomAt(w, FIXTURE_BEACH)).toBe("sand");
    expect(chartedDepth(w, { x: 0, y: -300 })).toBeCloseTo(-6, 0);
    expect(chartedDepth(w, { x: 0, y: 400 })).toBeCloseTo(10, 0);
    // Above the highest tide the head of the beach is dry.
    expect(chartedDepth(w, { x: 0, y: -700 })).toBeLessThan(-13);
  });

  it("has a range of about ten metres at springs", () => {
    let lo = Infinity, hi = -Infinity;
    for (let t = 0; t < 15 * 86400; t += 600) {
      const z = tideHeight(w, t, FIXTURE_BEACH);
      lo = Math.min(lo, z);
      hi = Math.max(hi, z);
    }
    expect(hi - lo).toBeGreaterThan(9);
    expect(hi - lo).toBeLessThan(11.5);
    expect(lo).toBeGreaterThan(0);
  });

  it("has rocky points either side of the mouth, the east the higher, each with a reef off its end", () => {
    const west = FIXTURE_POINTS.west, east = FIXTURE_POINTS.east;
    expect(bottomAt(w, { x: west.x, y: 0 })).toBe("rock");
    expect(bottomAt(w, { x: east.x, y: 0 })).toBe("rock");
    expect(-chartedDepth(w, { x: east.x, y: -600 })).toBeGreaterThan(-chartedDepth(w, { x: west.x, y: -600 }));
    expect(chartedDepth(w, { x: east.x, y: east.to + 100 })).toBeCloseTo(-2, 0);
    expect(chartedDepth(w, { x: east.x, y: east.to + 300 })).toBeGreaterThan(5);
  });

  it("opens to the north into deep water", () => {
    expect(chartedDepth(w, { x: 0, y: 2000 })).toBeGreaterThan(25);
    expect(bottomAt(w, { x: 2000, y: 0 })).toBe("rock");
  });
});
