/** The ropes between two ships that are held together, as drawn (docs/design/boarding-while-fighting.md, B9): thrown, fast, slack or taut, cut and parted. */
import { describe, expect, it } from "vitest";
import type { RopeSeen, RopesSeen } from "../../src/present/ropes-seen.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { FLIGHT_S, GONE_S, Tackle, type Strand } from "../../tools/deck/src/tackle.ts";
import { TackleMesh } from "../../tools/deck/src/tackle3d.ts";
import * as THREE from "three";
import type { P3 } from "../../tools/deck/src/geometry.ts";

const brig = shapeOf(ALBATROSS), half = brig.hull.beam / 2;
/** She lies along our starboard side, so far off. */
const lies = (gap = 1) => ({ shape: () => brig, inOurs: (p: P3): P3 => [p[0], p[1] + 2 * half + gap, p[2]] });
const rope = (o: Partial<RopeSeen> = {}): RopeSeen => ({ id: 1, ship: "x", kind: "grapnel", by: "ours", ours: { x: 0, y: half, on: "rail" }, hers: { x: 0, y: -half, on: "rail" }, long: 1, ...o });
const seen = (...held: RopeSeen[]): RopesSeen => ({ held, passing: [], thrown: [] });
const ropes = (l: Strand[]) => l.filter((s) => !s.iron), irons = (l: Strand[]) => l.filter((s) => s.iron);
const all = (l: Strand[]) => l.flatMap((s) => s.points), most = (l: P3[], k: 0 | 1 | 2) => Math.max(...l.map((p) => p[k])), least = (l: P3[], k: 0 | 1 | 2) => Math.min(...l.map((p) => p[k]));
/** Stepped on from `from` to `to`, and what is drawn at the last. */
const on = (t: Tackle, s: RopesSeen | undefined, from: number, to: number, gap = 1) => { let l: Strand[] = []; for (let k = Math.round(from * 10); k <= Math.round(to * 10); k++) l = t.step(s, lies(gap), k / 10); return l; };

describe("the ropes between two ships, as drawn", () => {
  it("goes from the one rail to the other, with its iron in the ship it was thrown into", () => {
    const l = on(new Tackle(brig), seen(rope()), 0, 0), p = all(ropes(l));
    expect(least(p, 1)).toBeLessThan(half); expect(most(p, 1)).toBeGreaterThan(half + 1);
    expect(irons(l).length).toBeGreaterThan(2); expect(least(all(irons(l)), 1)).toBeGreaterThan(half + 0.5);
    const hers = on(new Tackle(brig), seen(rope({ by: "hers" })), 0, 0); expect(most(all(irons(hers)), 1)).toBeLessThan(half + 0.5);
    // Over the rails, and not through them.
    const between = p.filter((q) => q[1] > half && q[1] < half + 1); for (const q of between) expect(q[2]).toBeGreaterThan(brig.hull.rail - 0.3);
  });

  it("hangs in a bight when it is slack, and is straight when it is taut", () => {
    const low = (long: number) => least(all(ropes(on(new Tackle(brig), seen(rope({ long })), 0, 0, 6))).filter((q) => q[1] > half + 1 && q[1] < half + 5), 2);
    expect(low(7)).toBeLessThan(low(5) - 0.5);
  });

  it("is seen to fly across when it is thrown, and is simply there when he comes on deck to it", () => {
    const t = new Tackle(brig); on(t, seen(), 0, 1, 6);
    const early = all(irons(on(t, seen(rope({ long: 6 })), 1.1, 1.3, 6))), late = all(irons(on(t, seen(rope({ long: 6 })), 1.4, 1.2 + FLIGHT_S + 0.2, 6)));
    expect(most(early, 1)).toBeLessThan(half + 4); expect(most(late, 1)).toBeGreaterThan(half + 5.5);
    expect(most(all(irons(on(new Tackle(brig), seen(rope({ long: 6 })), 50, 50, 6))), 1)).toBeGreaterThan(half + 5.5);
  });

  it("parts in the middle, falls down both sides, and is got in", () => {
    const t = new Tackle(brig); on(t, seen(rope({ long: 6 })), 0, 3, 6); const l = on(t, seen(), 3.1, 5.5, 6), p = all(ropes(l));
    expect(p.length).toBeGreaterThan(0);
    // Nothing is left between them, and each half hangs lower than any rail.
    expect(p.some((q) => q[1] > half + 1 && q[1] < half + 5)).toBe(false);
    const ours = p.filter((q) => q[1] < half + 1), hers = p.filter((q) => q[1] > half + 5);
    expect(least(ours, 2)).toBeLessThan(brig.hull.rail - 1); expect(least(hers, 2)).toBeLessThan(brig.hull.rail - 1);
    for (const q of p) expect(q[2]).toBeGreaterThanOrEqual(0);
    expect(on(t, seen(), 5.6, 3.1 + GONE_S + 0.2, 6)).toEqual([]);
  });

  it("cut, falls from the hands of whoever cut it, and hangs from the other ship", () => {
    const t = new Tackle(brig); on(t, seen(rope({ kind: "lashing", long: 1, cutting: "hers" })), 0, 3, 2);
    const p = all(on(t, seen(), 3.1, 5.5, 2)), low = (q: P3) => q[2] < brig.hull.rail - 0.8 && q[2] < brig.hull.deck;
    expect(p.filter((q) => q[1] < half + 1).some(low)).toBe(true); expect(p.filter((q) => q[1] > half + 1).some(low)).toBe(false);
  });

  it("is still where it was while he cannot make out her end of it, and is not thought to have gone", () => {
    const t = new Tackle(brig), before = on(t, seen(rope()), 0, 2), hid = rope(); delete hid.hers; delete hid.long;
    expect(on(t, seen(hid), 2.1, 4)).toEqual(before);
    // Never having seen where it goes, he sees it go over his own rail.
    const p = all(on(new Tackle(brig), seen(hid), 0, 1)); expect(p.length).toBeGreaterThan(0); expect(most(p, 1)).toBeLessThan(half + 1.6);
  });

  it("does not fly or fall when the clock has been run on", () => {
    const t = new Tackle(brig); on(t, seen(rope()), 0, 1);
    expect(t.step(seen(), lies(), 60)).toEqual([]);
  });

  it("is a lashing of several turns, which are seen to be passed one after another", () => {
    const pass = (turns: number) => ropes(new Tackle(brig).step({ held: [], thrown: [], passing: [{ ship: "x", by: "ours", ours: rope().ours, hers: rope().hers!, turns }] }, lies(), 1)).length;
    expect(pass(2)).toBeGreaterThan(pass(0)); expect(pass(0)).toBe(1);
    expect(ropes(on(new Tackle(brig), seen(rope({ kind: "lashing" })), 0, 0)).length).toBeGreaterThan(pass(2));
  });

  it("falls short into the water, and is hauled in again", () => {
    const t = new Tackle(brig), short = (ago: number): RopesSeen => ({ held: [], passing: [], thrown: [{ ship: "x", by: "ours", from: { x: 0, y: half }, far: 6, ago }] }); let l: Strand[] = [], low = 9, far = 0;
    for (let k = 0; k <= 39; k++) { l = t.step(short(k / 10), lies(6), 5 + k / 10); low = Math.min(low, least(all(l), 2)); far = Math.max(far, most(all(l), 1)); }
    expect(low).toBeLessThan(0.3); expect(low).toBeGreaterThanOrEqual(0); expect(far).toBeGreaterThan(half + 3); expect(far).toBeLessThan(half + 6);
    expect(most(all(l), 1)).toBeLessThan(half + 1.5);
  });

  it("is a tangle where gear is foul, at the bowsprit, the anchor or the yards", () => {
    const at = (o: Partial<RopeSeen>) => all(on(new Tackle(brig), seen(rope(o)), 0, 0)), rail = brig.hull.rail;
    const y = at({ kind: "yards", ours: { x: 2, y: half, on: "yard" }, hers: { x: 2, y: -half, on: "yard" } }); expect(least(y, 2)).toBeGreaterThan(rail + 3);
    const b = at({ kind: "bowsprit", ours: { x: brig.bowsprit!.from[0] + 3, y: 0, on: "bowsprit" }, hers: { x: 2, y: -half, on: "shrouds" } }); expect(least(b, 2)).toBeGreaterThan(rail - 1);
    for (const p of [...y, ...b]) for (const n of p) expect(Number.isFinite(n)).toBe(true);
  });

  it("draws nothing to a ship that is not in the picture", () => {
    expect(new Tackle(brig).step(seen(rope()), { shape: () => undefined, inOurs: (p) => p }, 0)).toEqual([]);
  });

  it("is drawn piece by piece from place to place, in three's axes, and not at all when there is none", () => {
    const m = new TackleMesh(), g = new THREE.Matrix4(); m.draw([{ points: [[1, 2, 3], [1, 2, 5], [1, 4, 5]], r: 0.02 }]);
    expect(m.drawn).toBe(2); m.root.getMatrixAt(1, g);
    // Its two ends, half a piece each way along it: x forward, z up is three's y, y to starboard three's z.
    const a = new THREE.Vector3(0, -0.5, 0).applyMatrix4(g), b = new THREE.Vector3(0, 0.5, 0).applyMatrix4(g);
    expect(a.distanceTo(new THREE.Vector3(1, 5, 2))).toBeLessThan(0.05); expect(b.distanceTo(new THREE.Vector3(1, 5, 4))).toBeLessThan(0.05);
    m.draw([]); expect(m.drawn).toBe(0); expect(m.root.visible).toBe(false);
  });
});
