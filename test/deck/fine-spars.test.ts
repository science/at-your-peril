import { describe, expect, it } from "vitest";
import { peakOf, sparsOf } from "../../tools/deck/src/fine/spars.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";

type P3 = [number, number, number];
const spanker: P3[] = [[-4.9, 0, 3.5], [-4.9, 0, 17], [-13, 0, 21.6], [-19.8, 0, 3.5]];

describe("the spars a fore-and-aft sail is set on", () => {
  it("a gaff along the head and a boom under the foot, each running a little past the cloth", () => {
    const [gaff, boom] = sparsOf("spanker", spanker);
    expect(gaff!.from).toEqual(spanker[1]);
    expect(gaff!.to[0]).toBeLessThan(-13); expect(gaff!.to[2]).toBeGreaterThan(21.6);
    expect(boom!.from[2]).toBeLessThan(3.5); expect(boom!.to[0]).toBeLessThan(-19.8);
    expect(boom!.r).toBeGreaterThan(gaff!.r);
  });
  it("swings with the sail, for they are taken from its corners as they stand", () => {
    const out = spanker.map(([x, , z]) => [-4.9 + (x + 4.9) * 0.6, (x + 4.9) * 0.8, z] as P3);
    expect(sparsOf("spanker", out)[1]!.to[1]).toBeLessThan(out[3]![1]);
  });
  it("a lug has its yard and no boom; a jib has neither", () => {
    expect(sparsOf("main-lug", spanker)).toHaveLength(1);
    expect(sparsOf("jib", spanker.slice(0, 3))).toHaveLength(0);
  });
  it("every class's four-cornered fore-and-aft sails are set on something", () => {
    for (const c of SHIP_CLASSES) for (const s of shapeOf(c).sails) if (s.kind === "fore-aft" && s.points.length === 4) expect(sparsOf(s.id, s.points).length, `${c.id} ${s.id}`).toBeGreaterThan(0);
  });
});

describe("where the ensign is hoisted under sail", () => {
  const gaff = [[0, 0, 3], [0, 0, 11], [-6, 1, 15], [-9, 1.5, 3]] as const;
  it("is the outer end of the gaff: its highest and its aftermost", () => { const p = peakOf("spanker", gaff)!; expect(p[0]).toBeLessThan(-6); expect(p[2]).toBeGreaterThan(15); });
  it("is nowhere on a lug or a staysail, which have no gaff", () => { expect(peakOf("main-lug", gaff)).toBeNull(); expect(peakOf("jib", gaff.slice(0, 3))).toBeNull(); });
});
