import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { CARD, parted } from "../../tools/scene/src/harbour/near.ts";
import { placed } from "../../tools/scene/src/harbour/place.ts";

/** A town of upright three-cornered pieces, each standing so far out. */
const town = (...outs: [number, number][]) => {
  const g = new THREE.BufferGeometry(), at: number[] = [];
  for (const [d, to] of outs) for (const [a, o, y] of [[0, d, 0], [4, to, 0], [0, d, 6]] as const) { const p = placed(a, o, y); at.push(p.x, p.y, p.z); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setIndex(at.map((_, i) => i).slice(0, at.length / 3));
  return new THREE.Mesh(g);
};

describe("the near roofs at the inn's window", () => {
  it("are parted from the rest of the town by how far out they stand, and nothing is lost or drawn twice", () => {
    const all = town([30, 34], [50, 58], [200, 210]), near = parted(all);
    expect([...near.geometry.index!.array]).toEqual([0, 1, 2, 3, 4, 5]);
    expect([...all.geometry.index!.array]).toEqual([6, 7, 8]);
  });
  it("leave a house that stands across the line where it was, behind the picture", () => {
    const all = town([CARD.off - 5, CARD.off + 5]), near = parted(all);
    expect(near.geometry.index!.count).toBe(0); expect(all.geometry.index!.count).toBe(3);
  });
});
