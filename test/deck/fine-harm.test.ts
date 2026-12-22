import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { HarmBook, nearestCloth, ropeEnd, splinters } from "../../tools/deck/src/fine/harm.ts";
import { sailMaker } from "../../tools/deck/src/fine/sails.ts";

const own = { heading: 90, lwl: 26, beam: 9, east: 0, north: 0 };
const strike = (o: object) => ({ dx: 4, dy: 2, age: 0.2, kind: "strike" as const, z: 9, ...o });

describe("harm as the frame tells it", () => {
  it("keeps where a ball went through her canvas, in her own axes, once however often it is seen", () => {
    const b = new HarmBook();
    b.see(10, [strike({ part: "sail" })], own, []); b.see(10.5, [strike({ part: "sail", age: 0.7 })], own, []);
    expect(b.of("own")).toHaveLength(1);
    // Heading east: four metres east of her is ahead, two north to larboard.
    expect(b.of("own")[0]).toMatchObject({ part: "sail", x: expect.closeTo(4), y: expect.closeTo(-2), z: 9, t: expect.closeTo(9.8) });
  });
  it("gives a strike to the ship it is on, and leaves out the sea, the hull and what has no height", () => {
    const b = new HarmBook();
    b.see(10, [strike({ part: "mast", dx: 203, dy: 0 }), strike({ part: "hull" }), strike({ part: "sail", z: undefined }), { ...strike({}), kind: "splash" }], own, [{ id: "her", dx: 200, dy: 0, heading: 0, lwl: 25, beam: 8 }]);
    expect(b.of("own")).toHaveLength(0);
    expect(b.of("her").map((x) => x.part)).toEqual(["mast"]);
  });
  it("finds the sail a ball passed through and where on its cloth, and none if it passed wide of them all", () => {
    const g = sailMaker.geometry("square", "main-topsail", [[0, -5, 14], [0, 5, 14], [0, 6, 8], [0, -6, 8]]);
    sailMaker.write(g, [[0, -5, 14], [0, 5, 14], [0, 6, 8], [0, -6, 8]], 180, false, 0, 0);
    const at = nearestCloth({ x: 0.5, y: 2, z: 11 }, [g]);
    expect(at?.sail).toBe(0);
    expect(at!.u).toBeGreaterThan(0.6); expect(at!.u).toBeLessThan(0.8);
    expect(at!.v).toBeGreaterThan(0.35); expect(at!.v).toBeLessThan(0.65);
    expect(nearestCloth({ x: 12, y: 2, z: 11 }, [g])).toBeNull();
  });
  it("makes splinters that stand out from where they start, the same each time", () => {
    const from = [{ at: new THREE.Vector3(1, 2, 3), out: new THREE.Vector3(0, 0, 1), n: 8, long: 0.3, wide: 0.1, seed: 4 }], g = splinters(from), p = g.getAttribute("position");
    let far = 0; for (let i = 0; i < p.count; i++) { expect(p.getZ(i)).toBeGreaterThan(2.9); far = Math.max(far, p.getZ(i) - 3); }
    expect(far).toBeGreaterThan(0.08); expect(far).toBeLessThan(0.4);
    expect([...splinters(from).getAttribute("position").array]).toEqual([...p.array]);
  });
  it("hangs a parted rope from her own rigging, its end below and to leeward", () => {
    const line = ropeEnd(shapeOf(ALBATROSS), { x: 3, y: -2, z: 12, seed: 2 }, { x: 0, z: 6 }, 0);
    const [first, last] = [line[0]!, line.at(-1)!];
    expect(last[1]).toBeLessThan(first[1] - 1); expect(last[2]).toBeGreaterThan(first[2]);
    expect(Math.abs(first[2])).toBeLessThan(5);
  });
});
