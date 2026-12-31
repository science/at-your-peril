/**
 * The bowsprit as a body of its own (src/contact/bowsprit.ts; boarding-while-fighting.md, B3): it stands out from the
 * stem at the height of the rail and rises, so it passes over a low deck, butts against a side higher than itself, and
 * brings up in shrouds. Where it lies over another ship's deck is what the ways across, the holds and the raking read.
 */
import { describe, expect, it } from "vitest";
import { liesOver, placeAlong, sparsOf, meetings } from "../../src/contact/bowsprit.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import type { ShipClass } from "../../src/ship/types.ts";

const L = ALBATROSS.hull.lwl;
const at = (cls: ShipClass, x: number, y: number, heading: number, lost: Record<string, boolean> = {}) => ({ cls, x, y, heading, lost });
/** A brig whose stem touches the other at this place of her side (m forward of midships, starboard +), coming in at this angle off her heading. */
function stemAt(into: ShipClass, x: number, y: number, heading: number, lost: Record<string, boolean> = {}, cls: ShipClass = ALBATROSS) {
  const p = bodyToWorld({ x: 0, y: 0, heading: 0 }, x, y), s = bodyToWorld({ x: 0, y: 0, heading }, cls.hull.lwl / 2, 0);
  void into;
  return at(cls, p.x - s.x, p.y - s.y, heading, lost);
}

describe("the bowsprit's own body", () => {
  it("stands out from the stem and rises from the rail: the jib-boom beyond the bowsprit, and shorter without it, and none without either", () => {
    const whole = sparsOf(ALBATROSS, {})!, short = sparsOf(ALBATROSS, { jibboom: true })!;
    expect(whole.from).toBeCloseTo(L / 2, 6);
    expect(whole.end).toBeCloseTo(shapeOf(ALBATROSS).bowsprit!.to[0], 6);
    expect(whole.spar).toBe("jib-boom");
    expect(short.spar).toBe("bowsprit");
    expect(short.end).toBeLessThan(whole.end - 3);
    expect(whole.heightAt(whole.end)).toBeGreaterThan(shapeOf(ALBATROSS).hull.rail + 4);
    expect(sparsOf(ALBATROSS, { bowsprit: true, jibboom: true })).toBeNull();
  });

  it("every class with a bowsprit has one, and a boat has none", () => {
    for (const c of Object.values(SHIP_CLASSES)) expect(!!sparsOf(c, {})).toBe(!c.boat);
  });

  it("the places of her deck, from forward aft, are parts of a flush deck too", () => {
    for (const c of [ALBATROSS, APOLLO]) expect([0.49, 0.05, -0.45].map((f) => placeAlong(c, f * c.hull.lwl))).toEqual(["forecastle", "waist", "quarterdeck"]);
  });
});

describe("where it lies", () => {
  it("clear of her, over nothing", () => {
    expect(liesOver(at(ALBATROSS, -60, 0, 90), at(ALBATROSS, 0, 0, 0))).toBeNull();
  });

  it("her bow in the other's larboard quarter: it comes in over the rail of the quarterdeck, and lies across it", () => {
    const o = liesOver(stemAt(ALBATROSS, -0.4 * L, -4.2, 60), at(ALBATROSS, 0, 0, 0))!;
    expect(o.enters.place).toBe("quarterdeck");
    expect(o.enters.side).toBe("larboard");
    expect(o.inboard).toBeGreaterThan(5);
    expect(o.above).toBeGreaterThan(0);
    expect(o.bridge).toBe(true);
    expect(o.angle).toBeCloseTo(60, 0);
  });

  it("the jib-boom alone over her rail is no bridge", () => {
    const h = 90, reach = sparsOf(ALBATROSS, {})!.end - L / 2;
    const o = liesOver(stemAt(ALBATROSS, 2, -4.65 - reach + 3, h), at(ALBATROSS, 0, 0, 0))!;
    expect(o.spar).toBe("jib-boom");
    expect(o.bridge).toBe(false);
  });
});

describe("what it meets", () => {
  const kinds = (a: ReturnType<typeof at>, b: ReturnType<typeof at>) => meetings(a, b).map((m) => m.what);

  it("passes over the low deck of a brig: only her rigging is in its way", () => {
    const met = kinds(stemAt(ALBATROSS, 2, -4.65, 90), at(ALBATROSS, 0, 0, 0));
    expect(met).toContain("hulls");
    expect(met).not.toContain("side");
    expect(met).toContain("rigging");
  });

  it("a brig's is lower than a frigate's rail near the stem, and that much of it butts against her side", () => {
    expect(kinds(stemAt(APOLLO, 2, -5.8, 90), at(APOLLO, 0, 0, 0))).toContain("side");
  });

  it("the shrouds stand from side to side abreast of the mast and abaft it, narrower aloft; a mast gone has none", () => {
    const a = stemAt(ALBATROSS, 2, -4.65, 90), whole = meetings(a, at(ALBATROSS, 0, 0, 0)).filter((m) => m.what === "rigging" && m.of === "a");
    const main = whole.find((m) => m.mast === "main")!, xs = main.pair.b.body.map(([x]) => x), ys = main.pair.b.body.map(([, y]) => y);
    expect(Math.max(...xs)).toBeCloseTo(shapeOf(ALBATROSS).masts.find((m) => m.id === "main")!.x, 0);
    expect(Math.max(...ys)).toBeLessThan(ALBATROSS.hull.beam / 2 + 0.31);
    expect(Math.max(...ys)).toBeGreaterThan(ALBATROSS.hull.beam / 4);
    expect(meetings(a, at(ALBATROSS, 0, 0, 0, { "main-lower": true })).some((m) => m.what === "rigging" && m.of === "a" && m.mast === "main")).toBe(false);
  });
});
