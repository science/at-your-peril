/** Shrouds that give, and a bowsprit that bends (src/contact/shrouds.ts; boarding-while-fighting.md, "B4's figures"). */
import { describe, expect, it } from "vitest";
import { bendingBears, bendingPart, pressed, ropeStrength, SHROUD_STRETCH, shroudsOf } from "../../src/contact/shrouds.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";

describe("shrouds", () => {
  it("are Steel's in number and size: a seven-inch one parts at 67 kN, a frigate's at 111; and as long as Steel cuts a sloop's, 13 metres or so", () => {
    const a = shroudsOf(ALBATROSS, "main"), f = shroudsOf(APOLLO, "main");
    expect([a.legs, f.legs]).toEqual([6, 7]);
    expect(a.strength / 1000).toBeCloseTo(67, 0);
    expect(f.strength / 1000).toBeCloseTo(111, 0);
    expect(a.length).toBeGreaterThan(12); expect(a.length).toBeLessThan(15.5);
    expect(shroudsOf(LUGGER, "main").strength).toBeLessThan(a.strength);
  });

  it("push back harder the further they are pressed aside, from nothing, and part when they have stretched what hemp will", () => {
    const s = shroudsOf(ALBATROSS, "main");
    let was = -1, parted = 0;
    for (let w = 0; w < 6 && !parted; w += 0.05) { const p = pressed(s, 3, w); expect(p.push).toBeGreaterThan(was); was = p.push; if (p.parts) parted = w; }
    expect(pressed(s, 3, 0).push).toBe(0);
    const grown = Math.hypot(3, parted) + Math.hypot(s.length - 3, parted) - s.length;
    expect(grown / s.length).toBeCloseTo(SHROUD_STRETCH, 2);
    expect(parted).toBeGreaterThan(1.5); expect(parted).toBeLessThan(3);
  });

  it("near the deck they give less before they part than half-way up", () => {
    const s = shroudsOf(ALBATROSS, "main"), at = (up: number) => { let w = 0; while (!pressed(s, up, w).parts) w += 0.02; return w; };
    expect(at(1)).toBeLessThan(at(s.length / 2));
  });
});

describe("a spar", () => {
  it("bears by the cube of its thickness; a push along it does not bend it, and one across it does wholly", () => {
    expect(bendingBears(0.4) / bendingBears(0.2)).toBeCloseTo(8, 6);
    expect(bendingPart(1000, 0, 0)).toBeCloseTo(0, 6);
    expect(bendingPart(0, 1000, 0.36)).toBeCloseTo(1000, 6);
    expect(bendingPart(1000, 0, 0.36)).toBeCloseTo(1000 * Math.sin(Math.atan(0.36)), 6);
  });
  it("rope goes by the square of its size: the Book of Allowances' fifth, in tons", () => expect(ropeStrength(10) / 9964).toBeCloseTo(20, 6));
});
