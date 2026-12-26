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
import { streamAt, streamByDirections } from "../../src/coast/streams.ts";
import { KNOT } from "../../src/core/units.ts";
import { EAST_ROCK, FIXTURE_BEACH, FIXTURE_ORIGIN, FIXTURE_POINTS, LEDGE, fixtureBay } from "../../src/coast/fixture-bay.ts";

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

// T224 (the user, 2026-12-25): "Runs along the shore, strongest at mid-tide, slack near high and low water, weaker close in."
describe("the stream along the shore (the-coast.md, 'The stream off an open shore')", () => {
  const night = (month: number, day: number) => ({ origin: FIXTURE_ORIGIN, coast: fixtureBay(), t: 0, epoch: Date.UTC(1796, month, day, 8, 10), current: { east: 0, north: 0 } });
  const OFFING = { x: 0, y: 5556 }, MILE = { x: 0, y: 2150 }, IN_COVE = { x: 0, y: 100 };
  const east = (on: ReturnType<typeof night>, p: { x: number; y: number }, t: number) => streamAt(on, p, t).east / KNOT;
  const most = (on: ReturnType<typeof night>, p: { x: number; y: number }) => Math.max(...Array.from({ length: 150 }, (_, i) => Math.abs(east(on, p, i * 300))));
  const landing = night(10, 29), pickup = night(11, 8);

  it("sets east on the flood and west on the ebb, along the shore and not on to it", () => {
    // High water on the 29th is about 18:03, low water about 00:12.
    expect(east(landing, MILE, 7.5 * 3600)).toBeGreaterThan(1);
    expect(east(landing, MILE, 13.5 * 3600)).toBeLessThan(-1);
    for (const h of [8, 12, 14]) expect(Math.abs(streamAt(landing, MILE, h * 3600).north)).toBeLessThan(0.02);
  });

  it("is slack within the hour after high water, later in the offing than close in", () => {
    const turns = (p: { x: number; y: number }) => { for (let t = 9 * 3600; t < 14 * 3600; t += 60) if (east(landing, p, t) < 0) return (t - 10.05 * 3600) / 60; return Infinity; };
    expect(turns(MILE)).toBeGreaterThan(20);
    expect(turns(OFFING)).toBeGreaterThan(turns(MILE));
    expect(turns(OFFING)).toBeLessThan(75);
  });

  it("runs near a knot and a half off the cove at the landing's tides, half that at the pickup's neaps, and next to nothing in the cove", () => {
    expect(most(landing, OFFING)).toBeGreaterThan(1.3);
    expect(most(landing, OFFING)).toBeLessThan(1.8);
    expect(most(landing, MILE)).toBeGreaterThan(1.1);
    expect(most(pickup, OFFING)).toBeLessThan(1);
    expect(most(pickup, OFFING)).toBeGreaterThan(0.6);
    expect(most(landing, IN_COVE)).toBeLessThan(0.25);
  });

  it("is not in the sailing directions: the master allows nothing for it", () => {
    expect(streamByDirections({ ...landing, t: 7.5 * 3600 }, MILE)).toEqual({ east: 0, north: 0 });
  });
});

// The landing at the chart (night-and-boats.md, E2, item 1): a bottom to find the cove by. The lead and the arming
// tell the captain how far out she is and which side of the cove she lies.
describe("the bay's soundings and bottom (the landing at the chart)", () => {
  const w = atDusk(), at = (x: number, y: number) => ({ depth: chartedDepth(w, { x, y }), bottom: bottomAt(w, { x, y }) });
  const FATHOM = 1.8288;

  it("has no bottom at twenty fathoms where the landing begins, three miles out, and soundings from about a mile and a half", () => {
    expect(at(0, 5556).depth).toBeGreaterThan(20 * FATHOM);
    expect(at(0, 2800).depth).toBeLessThan(20 * FATHOM);
  });

  it("deepens steadily seaward of the cove, so the lead tells how far out she is", () => {
    const ys = [800, 1400, 2000, 2600, 3200, 4000];
    const ds = ys.map((y) => at(0, y).depth);
    for (let i = 1; i < ds.length; i++) expect(ds[i]!).toBeGreaterThan(ds[i - 1]!);
  });

  it("names the side as well as the distance off: each side's bottom differs inshore and in the offing, and gravel off the points (J6's UAT)", () => {
    expect(at(0, 3500).bottom).toBe("mud");
    expect(at(0, 1000).bottom).toBe("sand");
    expect(at(-2500, 1500).bottom).toBe("shell");
    expect(at(-2500, 2500).bottom).toBe("sand");
    expect(at(2500, 1500).bottom).toBe("gravel");
    expect(at(2500, 2500).bottom).toBe("rock");
    // At every distance off the lead reaches, the three sides give three different bottoms.
    for (const y of [1200, 1600, 2200, 2800, 3400]) expect(new Set([-2500, 0, 2500].map((x) => at(x, y).bottom)).size, `${y} m north`).toBe(3);
    expect(at(FIXTURE_POINTS.east.x, FIXTURE_POINTS.east.to + 300).bottom).toBe("gravel");
    // Off the west point's end the ledge runs out, rock; the gravel lies beside it.
    expect(at(FIXTURE_POINTS.west.x + 200, FIXTURE_POINTS.west.to + 300).bottom).toBe("gravel");
    expect(at(0, -200).bottom).toBe("sand");
  });

  it("has a rocky ledge half a mile out from the west point, two fathoms over it at low water and deeper to either side", () => {
    expect(at(LEDGE.x, LEDGE.from + 400).depth).toBeCloseTo(LEDGE.least, 1);
    expect(at(LEDGE.x, LEDGE.from + 400).bottom).toBe("rock");
    expect(at(LEDGE.x + 150, LEDGE.from + 400).depth).toBeGreaterThan(at(LEDGE.x, LEDGE.from + 400).depth + 10);
    expect(at(LEDGE.x, LEDGE.from + LEDGE.length + 200).depth).toBeGreaterThan(20);
  });

  it("has a rock under the cliffs east of the east point that dries six metres, a danger on the chart", () => {
    expect(at(EAST_ROCK.x, EAST_ROCK.y).depth).toBeCloseTo(-6, 1);
    expect(w.coast!.dangers).toContainEqual(expect.objectContaining({ x: EAST_ROCK.x, y: EAST_ROCK.y, least: -6 }));
  });
});
