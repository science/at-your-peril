import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { hullMaker, sweep } from "../../tools/deck/src/fine/hull.ts";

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
