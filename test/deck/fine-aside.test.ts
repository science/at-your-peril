import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { paceAside, UP } from "../../tools/deck/src/fine/aside.ts";
import { railTopAt } from "../../tools/deck/src/rail.ts";
import { stationAt } from "../../tools/deck/src/stations.ts";

const half = 7, mast = [{ x: 5, r: 0.2 }];
/** How far off the middle of his glass the mast stands from where he has stepped to (deg), its nearer edge. */
const edge = (yaw: number, step: number) => { const a = (yaw * Math.PI) / 180, ex = -Math.sin(a) * step, ey = Math.cos(a) * step, along = (5 - ex) * Math.cos(a) - ey * Math.sin(a), across = -(5 - ex) * Math.sin(a) - ey * Math.cos(a); return (Math.atan((Math.abs(across) - 0.2) / along) * 180) / Math.PI; };

describe("the captain steps round his own mast to use the glass", () => {
  it("stands where he is when no mast is in the glass, or it is behind him", () => {
    expect(paceAside({ x: 0, y: 0 }, 40, half, mast)).toBe(0);
    expect(paceAside({ x: 0, y: 0 }, 180, half, mast)).toBe(0);
  });
  it("steps the shorter way, until the mast is out of the glass", () => {
    for (const yaw of [-5, -1, 0, 3, 6]) { const s = paceAside({ x: 0, y: 0 }, yaw, half, mast); expect(Math.abs(s)).toBeGreaterThan(0); expect(edge(yaw, s)).toBeGreaterThan(half - 0.1); }
    // Looking a little to starboard of the mast, he steps to starboard; to larboard of it, to larboard.
    expect(paceAside({ x: 0, y: 0 }, 5, half, mast)).toBeGreaterThan(0); expect(paceAside({ x: 0, y: 0 }, -5, half, mast)).toBeLessThan(0);
    expect(Math.abs(paceAside({ x: 0, y: 0 }, 6, half, mast))).toBeLessThan(Math.abs(paceAside({ x: 0, y: 0 }, 2, half, mast)));
  });
  it("steps round a man who must keep his place, as round a mast", () => {
    const man = { x: 3.5, y: 2.9, r: 0.3 }, yaw = (Math.atan2(2.9, 3.5) * 180) / Math.PI, s = paceAside({ x: 0, y: 0 }, yaw, half, [man]);
    expect(Math.abs(s)).toBeGreaterThan(0.6); expect(Math.abs(s)).toBeLessThan(1.21);
  });
  it("takes the clearest place when it cannot be rid of them all, and does not shift for a hair's breadth", () => {
    const two = [{ x: 5, y: -0.2, r: 0.3 }, { x: 5, y: 0.7, r: 0.3 }], s = paceAside({ x: 0, y: 0 }, 0, half, two);
    expect(s).toBeLessThan(0); // the shorter way to have both of them on one side
    const evenly = [{ x: 5, y: 0, r: 0.3 }]; expect(paceAside({ x: 0, y: 0 }, 0, half, evenly, 0.9)).toBeGreaterThan(0); expect(paceAside({ x: 0, y: 0 }, 0, half, evenly, -0.9)).toBeLessThan(0);
  });
  it("goes no more than a pace and a half", () => { expect(Math.abs(paceAside({ x: -20, y: 0 }, 0, half, mast))).toBeLessThanOrEqual(1.2); });
});

describe("getting up to look through the glass, in the new view", () => {
  it("shows him the water a cable off over her hammocks, which he cannot see from the deck, on either beam", () => {
    const shape = shapeOf(ALBATROSS), below = (up: number, side: 1 | -1) => { // how far below the level of his eye the rail abeam of him stands, in degrees
      const at = stationAt(shape, 0, shape.hull.deck + 1.6, 1); return (Math.atan((at.z + up - railTopAt(shape.hull, at.x)) / Math.abs(side * shape.hull.beam / 2 - at.y)) * 180) / Math.PI; };
    for (const side of [1, -1] as const) expect(below(UP, side)).toBeGreaterThan(below(0, side) + 2.5);
    // The water beside a ship a cable off is about two degrees below him.
    for (const side of [1, -1] as const) expect(below(UP, side)).toBeGreaterThan(3);
  });
});
