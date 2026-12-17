/**
 * Darkness in the one rule of sight (docs/design/night-and-boats.md, model 3): at night a ship is made out only
 * within the night's range, and every reader of clarity() sees less without being changed.
 */
import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { describeEvent } from "../../src/present/text.ts";
import { clarity, clearEquivalent, objectTarget, seeing, vesselTarget } from "../../src/orders/clarity.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createObject } from "../../src/objects/objects.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const miles = (n: number) => n * NAUTICAL_MILE;
const ERQUY = { lat: 48.636, lon: -2.47 };
const HOUR = 3600;

/** Our frigate off Erquy on a day of 1796, the ship's clock at 08:00 local (08:10 by Greenwich) at game time 0. */
function offErquy(month: number, day: number): World {
  const w = frigateAtSea({ speedKn: 0, preset: "bare poles" });
  w.origin = { ...ERQUY };
  w.epoch = Date.UTC(1796, month, day, 8, 10);
  return w;
}

/** The ship's clock at `hour` (local) on the world's first day, or the next day's for hours past 24. */
const at = (w: World, hour: number) => { w.t = (hour - 8) * HOUR; };

/** A frigate `nm` miles due north of ours, darkened: these tests are of her hull in the dark, not her lights. */
function frigateNorth(w: World, nm: number) {
  const me = ours(w).ship;
  const v = addVessel(w, { id: "circe", cls: APOLLO, name: "Circe", preset: "plain sail", heading: 270, speedKn: 0, x: me.x, y: me.y + miles(nm), weatherliness: F5_WEATHERLINESS });
  v.lights = "darkened";
  return v;
}

describe("darkness in the rule of sight", () => {
  it("on the night of the new moon a ship a mile off is seen at noon and lost at ten at night", () => {
    const w = offErquy(10, 29);
    const t = vesselTarget(frigateNorth(w, 1));
    at(w, 12);
    expect(clarity(w, ours(w), "deck", t)).toBeGreaterThan(0.3);
    at(w, 22);
    expect(clarity(w, ours(w), "deck", t)).toBe(0);
    expect(clarity(w, ours(w), "masthead", t)).toBe(0);
  });

  it("by starlight she is made out within about half a mile, faintly", () => {
    const w = offErquy(10, 29);
    const v = frigateNorth(w, 0.4);
    at(w, 22);
    const c = clarity(w, ours(w), "deck", vesselTarget(v));
    expect(c).toBeGreaterThan(0);
    expect(c).toBeLessThan(0.5);
    v.ship.y = ours(w).ship.y + miles(0.7);
    expect(clarity(w, ours(w), "deck", vesselTarget(v))).toBe(0);
  });

  it("under the full moon of 14 December she is seen at two miles and not at three", () => {
    const w = offErquy(11, 14);
    const v = frigateNorth(w, 2);
    at(w, 23 + 40 / 60);
    expect(clarity(w, ours(w), "deck", vesselTarget(v))).toBeGreaterThan(0);
    v.ship.y = ours(w).ship.y + miles(3);
    expect(clarity(w, ours(w), "deck", vesselTarget(v))).toBe(0);
  });

  it("a boat is lost at a quarter of a ship's range", () => {
    const w = offErquy(11, 14);
    at(w, 23 + 40 / 60);
    const near = createObject("can", { id: "b1", name: "a buoy", x: ours(w).ship.x, y: ours(w).ship.y + miles(0.4) });
    const far = createObject("can", { id: "b2", name: "a buoy", x: ours(w).ship.x, y: ours(w).ship.y + miles(1) });
    expect(clarity(w, ours(w), "deck", objectTarget(near))).toBeGreaterThan(0);
    expect(clarity(w, ours(w), "deck", objectTarget(far))).toBe(0);
  });

  it("darkness fades her as fog does, so stages and pictures dim with it", () => {
    const w = offErquy(11, 14);
    const t = vesselTarget(frigateNorth(w, 1));
    at(w, 12);
    const day = seeing(w, ours(w), "deck", t).air;
    at(w, 23 + 40 / 60);
    expect(seeing(w, ours(w), "deck", t).air).toBeLessThan(day);
  });

  it("flags are read as if further off at night", () => {
    const w = offErquy(11, 14);
    const t = vesselTarget(frigateNorth(w, 1));
    at(w, 12);
    const day = clearEquivalent(w, ours(w), t);
    at(w, 23 + 40 / 60);
    expect(clearEquivalent(w, ours(w), t)).toBeGreaterThan(day * 1.5);
  });

  it("adds nothing by day: a world with no date sees at noon as it always has", () => {
    const w = frigateAtSea();
    const v = frigateNorth(w, 3.9);
    const before = seeing(w, ours(w), "deck", vesselTarget(v));
    w.epoch = Date.UTC(1796, 5, 21, 8);
    expect(seeing(w, ours(w), "deck", vesselTarget(v))).toEqual(before);
  });

  it("a ship lost in the dark is reported lost in the dark, not in the fog", () => {
    const w = offErquy(10, 29);
    const v = frigateNorth(w, 0.3);
    at(w, 22);
    sail(w, 60);
    v.ship.y = ours(w).ship.y + miles(0.9);
    const lost = sail(w, 120).filter((e) => e.type === "LostToSight");
    expect(lost).toHaveLength(1);
    expect(describeEvent(lost[0]!, w)).toBe("Officer of the watch: We have lost Circe in the dark, sir.");
  });
});
