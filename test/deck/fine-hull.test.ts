import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { cathead, headRails, hullMaker, sideRaked, sweep } from "../../tools/deck/src/fine/hull.ts";
import { HOW } from "../../tools/deck/src/fine/light.ts";
import { smoothOutline } from "../../tools/deck/src/geometry.ts";
import { hullForm } from "../../tools/deck/src/ship3d.ts";
import { halfBreadthAt } from "../../src/core/shapes.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";

/** Six times the volume a closed surface holds: positive when its faces look outward. */
function volume(g: THREE.BufferGeometry): number {
  const p = g.getAttribute("position"), i = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let v = 0;
  for (let k = 0; k < i.count; k += 3) { a.fromBufferAttribute(p, i.getX(k)); b.fromBufferAttribute(p, i.getX(k + 1)); c.fromBufferAttribute(p, i.getX(k + 2)); v += a.dot(b.cross(c)); }
  return v;
}

describe("the finer hull's work", () => {
  it("lays a board along a line with its faces outward, whichever side of the ship it is on", () => {
    const board: [number, number][] = [[-0.2, 0], [-0.2, 0.1], [0.2, 0.1], [0.2, 0]];
    for (const y of [5, -5]) expect(volume(sweep([[-6, y, 0], [0, y, 0], [6, y, 0]], board))).toBeCloseTo(6 * 0.4 * 0.1 * 12, 3);
  });
  it("stows a sail with its faces outward, and fuller in the bunt than at the arms", () => {
    const g = hullMaker.furl(10, 0.15), p = g.getAttribute("position");
    expect(volume(g)).toBeGreaterThan(0);
    const reach = (from: number, to: number) => { let m = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) >= from && Math.abs(p.getZ(i)) < to) m = Math.max(m, p.getY(i)); return m; };
    expect(reach(0, 0.5)).toBeGreaterThan(reach(4, 5) * 1.2);
  });
});

// The user's UAT, 2026-12-25 (T221): "weird rectangular object pointing off the side of the ship ... not attached to anything else".
describe("the catheads, fixed to the ship and carrying her anchors", () => {
  for (const shape of SHIP_CLASSES.map((c) => shapeOf(c)).filter((s) => s.bowsprit)) for (const side of [1, -1] as const) {
    it(`${shape.id}, ${side > 0 ? "starboard" : "larboard"}`, () => {
      const h = shape.hull, drawn = smoothOutline(h.outline, 14), form = hullForm(h), c = cathead(shape, drawn, form, side), out = (p: readonly number[]) => p[1]! * side;
      const rail = form.top + form.sheer(c.plan) + 0.10, half = halfBreadthAt(drawn, c.plan) * form.tumble(rail);
      // It lies on the rail: its underside there within a couple of centimetres of the rail's top, and at her side.
      expect(c.onRail[2] - c.thick / 2).toBeCloseTo(rail, 1); expect(Math.abs(out(c.onRail) - half)).toBeLessThan(0.12);
      // Its tail is inboard, on the head of a post that stands on the deck there.
      const deck = h.raised && c.tail[0] > h.raised.foreOf ? h.raised.deck : h.deck;
      expect(out(c.tail)).toBeLessThan(out(c.onRail) - 0.3); expect(out(c.tail)).toBeGreaterThan(0.3);
      expect(c.post.foot).toBeCloseTo(deck, 5); expect(c.post.head).toBeGreaterThan(c.tail[2] - c.thick); expect(c.post.head).toBeLessThanOrEqual(c.tail[2]);
      // Its head is well outboard and no lower than the rail; the knee under it starts from her side and ends under the beam.
      expect(out(c.head) - half).toBeGreaterThan(0.5); expect(c.head[2]).toBeGreaterThan(c.onRail[2]);
      const low = c.knee[0]!, high = c.knee.at(-1)!;
      expect(low[2]).toBeLessThan(rail - 0.3); expect(low[2]).toBeGreaterThan(0.3); expect(out(high)).toBeGreaterThan(out(low) + 0.2); expect(high[2]).toBeLessThan(c.head[2]);
      // The anchor's ring hangs under its head, clear of her side and above the water.
      expect(Math.hypot(c.ring[0] - c.head[0], c.ring[1] - c.head[1])).toBeLessThan(0.3); expect(c.ring[2]).toBeLessThan(c.head[2] - c.thick); expect(c.ring[2]).toBeGreaterThan(0.3);
      // Nothing of the knee, nor of the rails of her head, comes through her side to be seen on deck: her planking is one surface.
      expect(out(c.knee[0]!) - c.thick * 0.3).toBeGreaterThanOrEqual(sideRaked(drawn, form, c.knee[0]![0], c.knee[0]![2]));
      expect(out(c.knee[1]!) - c.thick * 0.3).toBeGreaterThanOrEqual(sideRaked(drawn, form, c.knee[1]![0], c.knee[1]![2]));
      for (const r of headRails(shape, drawn, form, side)) for (const q of r.path) expect(out(q) - r.half).toBeGreaterThanOrEqual(sideRaked(drawn, form, q[0], q[2]) - 1e-9);
      // The post is clear of every gun on its deck.
      for (const g of shape.guns.filter((g) => Math.abs(g.deck - deck) < 0.3)) expect(Math.abs(g.x - c.tail[0]) > 0.5 || Math.abs(g.y - c.tail[1]) > g.length / 2 + 0.2).toBe(true);
    });
  }
});

// The user's UAT, 2026-12-25 (T221): "cannon rendered as shiny when I believe cannon would be flat black iron (or blacked)?"
it("gives the guns' blacking no shine", () => { expect(HOW.iron[0]).toBeGreaterThan(0.85); expect(HOW.iron[1]).toBeLessThanOrEqual(0.03); expect(HOW.iron[2]).toBe(0); });
