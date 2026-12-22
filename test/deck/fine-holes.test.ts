/** Shot holes, no two alike (tools/deck/src/fine/holes.ts). */
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { fit } from "../../tools/deck/src/fine/holes.ts";
import { splinters } from "../../tools/deck/src/fine/harm.ts";

describe("shot holes, in the new view", () => {
  const at = Array.from({ length: 30 }, (_, i) => ({ x: i * 0.7 - 10, z: 2 + (i % 5) * 0.31 }));
  it("are small where the ball went in and larger where it burst out, each its own size, and always the same", () => {
    for (const h of at) { const o = fit(h, 1), i = fit(h, -1); expect(i.wide * i.high).toBeGreaterThan(1.3 * o.wide * o.high); expect(i.wide).toBeGreaterThan(i.high); expect(fit(h, -1)).toEqual(i); }
    const sizes = at.map((h) => fit(h, -1).wide); expect(Math.max(...sizes)).toBeGreaterThan(1.4 * Math.min(...sizes));
    expect(new Set(at.map((h) => fit(h, 1).turn)).size).toBeGreaterThan(1);
  });
  it("splinters on a mast lie along its grain, and do not stand out past its sides", () => {
    const g = splinters([{ at: new THREE.Vector3(0, 5, 0.2), out: new THREE.Vector3(0, 0, 1), grain: new THREE.Vector3(0, 1, 0), n: 40, long: 0.4, wide: 0.05, seed: 3, close: true }]).getAttribute("position");
    let side = 0, out = 0; for (let i = 0; i < g.count; i++) { side = Math.max(side, Math.abs(g.getX(i))); out = Math.max(out, g.getZ(i) - 0.2); }
    expect(side).toBeLessThan(0.13); expect(out).toBeLessThan(0.16);
  });
  it("splinters are of many shades, and some hang by the grain", () => {
    const g = splinters([{ at: new THREE.Vector3(0, 5, 0), out: new THREE.Vector3(0, 0, 1), n: 60, long: 0.3, wide: 0.1, seed: 3 }]), c = g.getAttribute("color"), p = g.getAttribute("position");
    expect(new Set(Array.from({ length: c.count }, (_, i) => c.getX(i).toFixed(2))).size).toBeGreaterThan(10);
    let low = 9; for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i)); expect(low).toBeLessThan(4.83);
  });
});
