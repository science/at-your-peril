/** How a painting is looked at (tools/scene/src/pan.ts): the window on it, its slow move, and the player's hand taking it over. */
import { describe, expect, it } from "vitest";
import { along, frameOn, held, inPicture, inWindow, SLOWEST, type Move, type Screen } from "../../tools/scene/src/pan.ts";

const wide: Screen = { w: 1920, h: 1080, covered: 0.3 }, tall: Screen = { w: 900, h: 1200, covered: 0 }, PIC = 16 / 9;
const move: Move = { from: { x: 0.45, y: 0.4, z: 1.4 }, to: { x: 0.35, y: 0.55, z: 1.1 }, seconds: 20 };

describe("the window on a painting", () => {
  it("shows the whole height of it at a size of 1, and less as it comes nearer", () => {
    expect(frameOn({ x: 0.5, y: 0.5, z: 1 }, PIC, { ...wide, covered: 0 })).toEqual({ left: 0, top: 0, w: 1, h: 1 });
    const near = frameOn({ x: 0.5, y: 0.5, z: 2 }, PIC, wide); expect(near.w).toBeCloseTo(0.5); expect(near.h).toBeCloseTo(0.5);
  });
  it("never shows past an edge of it, but where the words lie over it", () => {
    for (const s of [wide, tall]) for (const z of [1, 1.2, 1.7]) for (const x of [-1, 0.2, 0.5, 0.9, 2]) for (const y of [-1, 0.5, 2]) {
      const f = frameOn(held({ x, y, z }, PIC, s), PIC, s);
      expect(f.left).toBeGreaterThanOrEqual(-1e-9); expect(f.top).toBeGreaterThanOrEqual(-1e-9); expect(f.top + f.h).toBeLessThanOrEqual(1 + 1e-9); expect(f.left + f.w * (1 - s.covered)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
  it("can bring the right edge of it out from behind the words", () => {
    const f = frameOn(held({ x: 5, y: 0.5, z: 1.2 }, PIC, wide), PIC, wide); expect(f.left + f.w * 0.7).toBeCloseTo(1);
  });
  it("knows what place in it is under the pointer, and back again", () => {
    const v = held({ x: 0.4, y: 0.6, z: 1.3 }, PIC, wide), p = inPicture(v, PIC, wide, 700, 300), q = inWindow(v, PIC, wide, p.x, p.y);
    expect(q.x).toBeCloseTo(700); expect(q.y).toBeCloseTo(300);
  });
});

describe("its slow move", () => {
  it("begins where it is told, ends where it is told, and rests there", () => {
    expect(along(move, 0)).toEqual(move.from);
    for (const t of [20, 90]) { const v = along(move, t); expect(v.x).toBeCloseTo(0.35); expect(v.y).toBeCloseTo(0.55); expect(v.z).toBeCloseTo(1.1); }
  });
  it("goes only one way, without a start or a stop that can be seen", () => {
    const xs = Array.from({ length: 41 }, (_, i) => along(move, i / 2).x), steps = xs.slice(1).map((x, i) => xs[i]! - x);
    for (const [i, s] of steps.entries()) { expect(s).toBeGreaterThan(0); if (i) expect(Math.abs(s - steps[i - 1]!)).toBeLessThan(0.0004); }
  });
});

describe("the moves of the paintings", async () => {
  const { MOVES, ASHBY_STILLS, CARROW_STILLS } = await import("../../tools/scene/src/stills.ts");
  it("gives every one of them a move", () => { expect(Object.keys(MOVES)).toEqual(expect.arrayContaining([...ASHBY_STILLS, ...CARROW_STILLS])); });
  it("goes far enough to be seen as meant, and no picture creeps by a pixel now and then (the user, 2026-12-24: \"jitter\")", () => {
    for (const [n, m] of Object.entries(MOVES)) {
      const a = frameOn(held(m.from, PIC, wide), PIC, wide), b = frameOn(held(m.to, PIC, wide), PIC, wide);
      // The most that any corner of the window goes, in pixels of a common screen.
      const most = Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => Math.hypot(((a.left + i! * a.w) - (b.left + i! * b.w)) / a.w * 1920, ((a.top + j! * a.h) - (b.top + j! * b.h)) / a.h * 1080)));
      expect(most / m.seconds, n).toBeGreaterThan(SLOWEST); expect(most / m.seconds, n).toBeLessThan(30);
    }
  });
});
