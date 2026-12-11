import { describe, expect, it } from "vitest";
import { STATIONS, stationForKey, weatherSide, nextStation, stationAt } from "../../tools/deck/src/stations.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { halfBreadthAt } from "../../src/core/shapes.ts";
import { heightsOf } from "../../src/ship/heights.ts";

const key = (code: string, mods: Partial<{ altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }> = {}) =>
  ({ code, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...mods });

describe("the captain's places on deck and the keys that take him there", () => {
  it("names the four places: the larboard and starboard sides of the quarterdeck, the taffrail, the forecastle", () => {
    expect(STATIONS).toEqual([
      "the larboard side of the quarterdeck",
      "the starboard side of the quarterdeck",
      "the taffrail",
      "the forecastle",
    ]);
  });

  it("takes him there with Alt and W (forward), A (larboard), S (aft to the taffrail) and D (starboard), typing or not", () => {
    expect(stationForKey(key("KeyW", { altKey: true }), true)).toBe(3);
    expect(stationForKey(key("KeyA", { altKey: true }), true)).toBe(0);
    expect(stationForKey(key("KeyS", { altKey: true }), false)).toBe(2);
    expect(stationForKey(key("KeyD", { altKey: true }), false)).toBe(1);
  });

  it("leaves the plain letters, and Ctrl or Cmd with them, to the order line", () => {
    expect(stationForKey(key("KeyW"), true)).toBeNull();
    expect(stationForKey(key("KeyA", { altKey: true, ctrlKey: true }), true)).toBeNull();
    expect(stationForKey(key("KeyS", { altKey: true, metaKey: true }), true)).toBeNull();
  });

  it("takes him there with the number pad's 8, 4, 5 and 6 while the order line is empty, and types the digits once it is not", () => {
    expect(stationForKey(key("Numpad8"), true)).toBe(3);
    expect(stationForKey(key("Numpad4"), true)).toBe(0);
    expect(stationForKey(key("Numpad5"), true)).toBe(2);
    expect(stationForKey(key("Numpad6"), true)).toBe(1);
    expect(stationForKey(key("Numpad8"), false)).toBeNull();
    expect(stationForKey(key("Digit8"), true)).toBeNull();
  });

  it("starts him on the weather side: the wind's side of her deck", () => {
    expect(weatherSide(40)).toBe(1);
    expect(weatherSide(-40)).toBe(0);
  });

  it("walks the four places in turn with Page Up and Page Down", () => {
    expect(nextStation(0, 1)).toBe(1);
    expect(nextStation(3, 1)).toBe(0);
    expect(nextStation(0, -1)).toBe(3);
  });

  it("stands the captain's eye well inboard of her side (in a narrow vessel, more than half her half-breadth) at every place, on every class, the quarterdeck's sides each on their own side", () => {
    for (const cls of SHIP_CLASSES.filter((c) => !c.boat)) {
      const shape = shapeOf(cls), eye = heightsOf(cls).eye;
      for (let st = 0; st < STATIONS.length; st++) {
        const p = stationAt(shape, st, eye);
        const half = halfBreadthAt(shape.hull.outline, p.x), room = half - Math.abs(p.y);
        expect(room, `${cls.id} at ${STATIONS[st]}`).toBeGreaterThanOrEqual(Math.min(1.5, 0.55 * half));
      }
      expect(stationAt(shape, 0, eye).y).toBeLessThan(0);
      expect(stationAt(shape, 1, eye).y).toBeGreaterThan(0);
    }
  });
});
