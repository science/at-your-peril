/** Canvas against the shrouds (tools/deck/src/fine/sails.ts, `bear`; docs/design/the-naval-view.md). */
import { BufferAttribute } from "three";
import { describe, expect, it } from "vitest";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { bear, sailMaker } from "../../tools/deck/src/fine/sails.ts";
import { shroudsBy } from "../../tools/deck/src/rigging.ts";

const shape = shapeOf(SHIP_CLASSES.find((c) => c.id === "albatross")!), ladders = shroudsBy(shape, "main");
/** A sail's cut at one height, braced sharp: x and y (to leeward) along it. */
function cut(z: number, foot: number, slope: number): BufferAttribute { return new BufferAttribute(new Float32Array(Array.from({ length: 81 }, (_, i) => { const y = (i - 40) * 0.2; return [foot - y * slope, z, y]; }).flat()), 3); }

describe("a sail braced sharp up", () => {
  it("goes round before the lee shrouds and not through them", () => {
    expect(ladders).toHaveLength(2);
    for (const l of ladders) for (const t of [0.2, 0.5, 0.7]) {
      const z = l.z0 + t * (l.z1 - l.z0), y = l.y0 + t * (l.y1 - l.y0), fore = l.fore0 + t * (l.fore1 - l.fore0), p = cut(z, fore + 0.5, 0.9); bear(p, ladders, false);
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - y) < 0.11) expect(p.getX(i)).toBeGreaterThan(fore);
    }
  });
  it("is left alone where it is clear of them", () => {
    const l = ladders[0]!, p = cut((l.z0 + l.z1) / 2, l.fore0 + 9, 0.1), was = Array.from(p.array); bear(p, ladders, false); expect(Array.from(p.array)).toEqual(was);
  });
});

describe("the cloth, written for every picture", () => {
  const cuts = { square: [[0, -4, 12], [0, 4, 12], [0.5, 5, 4], [0.5, -5, 4]], jib: [[9, 0, 10], [12, 0, 2], [6, 0, 2]], spanker: [[-3, 0, 9], [-7, 1, 11], [-9, 1, 2], [-3, 0, 2]] } as const;
  it("faces the way three.js would have it face, and lies in its ball", () => {
    for (const [name, pts] of Object.entries(cuts)) for (const flogging of [false, true]) {
      const g = sailMaker.geometry(name === "square" ? "square" : "fore-aft", name, pts as never); sailMaker.write(g, pts as never, 140, flogging, 3.3, 5);
      const ours = Array.from(g.getAttribute("normal").array), ball = g.boundingSphere!.clone(), p = g.getAttribute("position");
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i) - ball.center.x, p.getY(i) - ball.center.y, p.getZ(i) - ball.center.z)).toBeLessThanOrEqual(ball.radius + 1e-4);
      g.computeVertexNormals(); const theirs = g.getAttribute("normal").array; let worst = 0; ours.forEach((x, i) => { worst = Math.max(worst, Math.abs(x - theirs[i]!)); }); expect(worst).toBeLessThan(1e-3);
    }
  });
});
