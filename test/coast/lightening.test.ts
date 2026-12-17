import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { gunsOverboard, lightenedKg, riseOf, startWater, waterAboard } from "../../src/orders/lighten.ts";
import type { Coast } from "../../src/coast/coast.ts";
import { describeEvent } from "../../src/present/text.ts";
import { expendedOf } from "../../src/orders/expended.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { BANK, TEST_ORIGIN, testCoast } from "./support.ts";

/** The same coast with the tide standing `h` m above datum everywhere. */
function tideAt(coast: Coast, h: number): Coast {
  return { ...coast, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0: h } };
}

/** The sloop lying on the middle of the bank, her keel lacking `lacking` m of water all along it. */
function sloopOnTheBank(lacking: number): World {
  const coast = tideAt(testCoast(), ALBATROSS.hull.draught - BANK.depth - lacking);
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: 0,
    wind: { from: 0, kn: 10 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast,
  });
  Object.assign(w.ships[0]!.ship, { x: BANK.x, y: BANK.y });
  return w;
}

describe("lightening her (the-coast.md, Decided here 7; CS5)", () => {
  it("knows the water she carries and how far a weight taken out raises her", () => {
    expect(waterAboard(ALBATROSS) / 1000).toBeGreaterThan(36);
    expect(waterAboard(ALBATROSS) / 1000).toBeLessThan(44);
    expect(riseOf(ALBATROSS, 1890)).toBeCloseTo(0.01, 3);
  });

  it("starts the water: the casks staved and pumped out over half an hour, and she floats higher", () => {
    const w = sloopOnTheBank(0.15), v = w.ships[0]!;
    expect(startWater(w, v)).toBe(true);
    const early = sail(w, 300);
    expect(lightenedKg(v)).toBeLessThan(waterAboard(ALBATROSS) / 2);
    const events = [...early, ...sail(w, 2400)];
    expect(lightenedKg(v)).toBeCloseTo(waterAboard(ALBATROSS), -2);
    expect(describeEvent(events.find((e) => e.type === "WaterStarted")!, w)).toMatch(/^First lieutenant: The water's started and pumped over the side, sir: some [a-z-]+ tons of it\.$/);
    expect(events.some((e) => e.type === "Floated")).toBe(true);
    expect(v.ship.aground).toBeUndefined();
  });

  it("heaves her guns over the side, heaviest first, each one lost to her", () => {
    const w = sloopOnTheBank(0.05), v = w.ships[0]!;
    const going = gunsOverboard(w, v, 4);
    expect(going).toHaveLength(4);
    for (const id of going) expect(ALBATROSS.armament!.find((g) => g.id === id)!.kind).toBe("carronade-32");
    const events = sail(w, 1200);
    const over = events.find((e) => e.type === "GunsOverboard")!;
    expect(over.data).toMatchObject({ count: 4 });
    expect(describeEvent(over, w)).toBe("First lieutenant: Four guns over the side, sir.");
    for (const id of going) expect(gunsOf(v).state[id]).toMatchObject({ overboard: true, dismounted: true });
    expect(lightenedKg(v) / 1000).toBeCloseTo(4 * 17 * 0.0508, 1);
    expect(gunsOverboard(w, v, 100)).toHaveLength(ALBATROSS.armament!.length - 4); // the rest, and no more
  });

  it("writes the guns thrown over as stores expended of necessity (T75's expended.ts)", () => {
    const w = sloopOnTheBank(0.05), v = w.ships[0]!;
    sail(w, 1); // she is found aground, and the guns are ordered over
    gunsOverboard(w, v, 4);
    sail(w, 1200);
    expect(expendedOf(v)).toEqual([
      { kind: "carronade-32", count: 4, why: "necessity", what: "thrown overboard to lighten her, aground", t: expect.any(Number) },
    ]);
  });

  it("does not start the water twice", () => {
    const w = sloopOnTheBank(0.15), v = w.ships[0]!;
    expect(startWater(w, v)).toBe(true);
    expect(startWater(w, v)).toBe(false);
  });
});
