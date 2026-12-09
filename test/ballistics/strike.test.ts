/**
 * What a shot strikes (docs/design/gunnery.md, model 4; D5): her hull (a box from her keel to her rail,
 * heeled with her), each sail she has set (a plane where it hangs), and her masts. A shot through a sail
 * flies on; one into her hull or a mast is stopped there.
 */
import { describe, expect, it } from "vitest";
import { bodyOf, CANVAS, EFFECTIVE, effectiveCrossing, markStrikes, mastSections, strikes } from "../../src/ballistics/strike.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip, mastStation } from "../../src/ship/ship.ts";
import type { Strike } from "../../src/ballistics/strike.ts";

/** The angle from square on at which a strike met her hull. */
const incOf = (s: Strike | undefined) => (s?.part === "hull" ? s.inc : NaN);

/** The Apollo at the origin, heading north (her starboard side to the east), heeled `heel` degrees. */
function apollo(preset = "plain sail", heel = 0) {
  const ship = createShip(APOLLO, { name: "Apollo", preset, heading: 0, speed: 0 });
  ship.x = 0;
  ship.y = 0;
  ship.heel = heel;
  return bodyOf(APOLLO, ship);
}
const ONE = { radius: 0, pellets: 1 };
const across = (z: number, y = 0, fromEast = true) => ({ from: { x: fromEast ? 60 : -60, y, z }, to: { x: fromEast ? -60 : 60, y, z } });

describe("what a shot strikes", () => {
  it("strikes her side from abeam, above the water, and goes no farther", () => {
    const { from, to } = across(2);
    const hits = strikes(apollo(), from, to, ONE);
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ part: "hull", face: "side", side: "starboard", below: false, raking: false, pellets: 1 });
    expect(hits[0]!.u).toBeCloseTo(0, 6);
  });

  it("rakes her from astern: in at her stern, down her length", () => {
    const hits = strikes(apollo(), { x: 0, y: -80, z: 3 }, { x: 0, y: 80, z: 3 }, ONE);
    expect(hits[0]).toMatchObject({ part: "hull", face: "stern", raking: true });
  });

  it("meets her rounded bow at a slant from dead ahead, and her transom square on from dead astern (raking-fire.md, R1)", () => {
    const ahead = strikes(apollo(), { x: 0, y: 80, z: 2.5 }, { x: 0, y: -80, z: 2.5 }, ONE)[0]!;
    expect(ahead).toMatchObject({ part: "hull", face: "bow", raking: true });
    expect(incOf(ahead)).toBeGreaterThan(30);
    const offCentre = strikes(apollo(), { x: 2.5, y: 80, z: 2.5 }, { x: 2.5, y: -80, z: 2.5 }, ONE)[0]!;
    expect(incOf(offCentre)).toBeGreaterThan(incOf(ahead));
    const astern = strikes(apollo(), { x: 1, y: -80, z: 2.5 }, { x: 1, y: 80, z: 2.5 }, ONE)[0]!;
    expect(astern).toMatchObject({ part: "hull", face: "stern" });
    expect(incOf(astern)).toBeLessThan(3);
    const abeam = strikes(apollo(), { x: 60, y: 0, z: 2 }, { x: -60, y: 0, z: 2 }, ONE)[0]!;
    expect(incOf(abeam)).toBeLessThan(3);
  });

  it("follows her waterline plan: a shot from ahead wide of her rounded bow meets her side at a glancing slant, not a square bow", () => {
    const hit = strikes(apollo(), { x: 5.5, y: 80, z: 2.5 }, { x: 5.5, y: -80, z: 2.5 }, ONE)[0]!;
    expect(hit).toMatchObject({ part: "hull" });
    expect(hit.u).toBeLessThan(APOLLO.hull.lwl * 0.3);
    expect(incOf(hit)).toBeGreaterThan(70);
  });

  it("passes through her sails above the rail, and strikes nothing above her rig", () => {
    const high = strikes(apollo(), { x: 60, y: mastStation(APOLLO, "main") + 1, z: 20 }, { x: -60, y: mastStation(APOLLO, "main") + 1, z: 20 }, ONE);
    expect(high.length).toBeGreaterThan(0);
    expect(high.some((h) => h.part === "sail")).toBe(true);
    expect(high.every((h) => h.part === "sail" || h.part === "rigging")).toBe(true);
    expect(strikes(apollo(), { x: 60, y: 0, z: 90 }, { x: -60, y: 0, z: 90 }, ONE)).toHaveLength(0);
  });

  it("strikes a mast in its way, and stops there", () => {
    const y = mastStation(APOLLO, "main");
    const hits = strikes(apollo("bare poles"), { x: 60, y, z: 15 }, { x: -60, y, z: 15 }, ONE);
    expect(hits.at(-1)).toMatchObject({ part: "mast", mast: "main" });
    expect(hits.slice(0, -1).every((h) => h.part === "rigging")).toBe(true);
  });

  it("gives each section of a mast its own thickness: a topgallant mast is a narrower mark than the lower mast (raking-fire.md, R4)", () => {
    const main = mastSections(APOLLO).filter((s) => s.mast === "main").sort((a, b) => a.level - b.level);
    expect(main.map((s) => s.level)).toEqual([0, 1, 2]);
    expect(main[2]!.diameter).toBeLessThan(main[1]!.diameter);
    expect(main[1]!.diameter).toBeLessThan(main[0]!.diameter);
    const y = mastStation(APOLLO, "main") + 0.3, at = (z: number) => strikes(apollo("bare poles"), { x: 60, y, z }, { x: -60, y, z }, ONE);
    expect(at((main[0]!.z0 + main[0]!.z1) / 2).at(-1)).toMatchObject({ part: "mast", mast: "main", section: main[0]!.id });
    expect(at((main[2]!.z0 + main[2]!.z1) / 2).some((h) => h.part === "mast")).toBe(false);
  });

  it("does not strike sails that are furled, but strikes the rigging, the shrouds and stays, and flies on (raking-fire.md, R4)", () => {
    const y = mastStation(APOLLO, "main") + 1;
    const hits = strikes(apollo("bare poles"), { x: 60, y, z: 20 }, { x: -60, y, z: 20 }, ONE);
    expect(hits).toEqual([expect.objectContaining({ part: "rigging", mast: "main" })]);
    expect(strikes(apollo("bare poles"), { x: 60, y: mastStation(APOLLO, "main") + 6, z: 20 }, { x: -60, y: mastStation(APOLLO, "main") + 6, z: 20 }, ONE)).toHaveLength(0);
  });

  it("strikes her bottom, below her waterline, when she is heeled away from the guns", () => {
    const { from, to } = across(0.4, 0, false); // from the west: her larboard side, raised by a heel to starboard
    expect(strikes(apollo("plain sail", 15), from, to, ONE)[0]).toMatchObject({ part: "hull", side: "larboard", below: true });
    expect(strikes(apollo("plain sail", 0), from, to, ONE)[0]).toMatchObject({ part: "hull", below: false });
  });

  it("puts all of a stand of grape into her close aboard, and fewer as the cone spreads with the range", () => {
    const { from, to } = across(2.5);
    expect(strikes(apollo(), from, to, { radius: 0.5, pellets: 9 })[0]!.pellets).toBe(9);
    const far = strikes(apollo(), from, to, { radius: 6, pellets: 9 })[0]!.pellets;
    expect(far).toBeGreaterThan(0);
    expect(far).toBeLessThan(9);
  });
});

/**
 * Broke's mark (D6): a beef cask moored with a four-foot square of canvas on a staff above it, the
 * canvas facing the way the mark is headed. A ball goes through the canvas and flies on; one into the
 * cask stops there.
 */
describe("what a shot strikes at the mark", () => {
  // The mark at the origin, its canvas facing east, toward guns to the east.
  const mark = { x: 0, y: 0, heading: 90 };
  const mid = (CANVAS.foot + CANVAS.top) / 2;

  it("goes through the canvas square and flies on", () => {
    const hits = markStrikes(mark, { x: 300, y: 0.2, z: mid }, { x: -300, y: 0.2, z: mid }, ONE);
    expect(hits).toEqual([expect.objectContaining({ part: "canvas", pellets: 1 })]);
  });

  it("strikes the cask low down, and stops there", () => {
    const hits = markStrikes(mark, { x: 300, y: 0, z: 0.2 }, { x: -300, y: 0, z: 0.2 }, ONE);
    expect(hits).toEqual([expect.objectContaining({ part: "cask" })]);
  });

  it("misses a foot wide of the canvas, and over it", () => {
    expect(markStrikes(mark, { x: 300, y: 0.95, z: mid }, { x: -300, y: 0.95, z: mid }, ONE)).toHaveLength(0);
    expect(markStrikes(mark, { x: 300, y: 0, z: CANVAS.top + 0.3 }, { x: -300, y: 0, z: CANVAS.top + 0.3 }, ONE)).toHaveLength(0);
  });

  it("shows the canvas edge-on to a shot along its face", () => {
    expect(markStrikes(mark, { x: 0.3, y: 300, z: mid }, { x: 0.3, y: -300, z: mid }, ONE)).toHaveLength(0);
  });
});

/**
 * Close enough to be called effective (the-mark-scored.md, K1): a ball that would have struck a
 * frigate's hull lying where the mark lies, broadside on to the ball's line. It is judged where the
 * ball crosses the line through the mark square to its flight, whatever the mark's own heading.
 */
describe("a shot close enough to be called effective", () => {
  const mark = { x: 0, y: 0 }, origin = { x: 500, y: 0 };
  const piece = (y: number, z: number, x0 = 20, x1 = -20) => effectiveCrossing(mark, origin, { x: x0, y, z }, { x: x1, y, z });

  it("is effective within her length and her hull's height above the water", () => {
    expect(piece(0, 2)).toBe(true);
    expect(piece(EFFECTIVE.half - 1, 0.5)).toBe(true);
    expect(piece(-(EFFECTIVE.half - 1), EFFECTIVE.top - 0.2)).toBe(true);
  });

  it("is not, wide of her ends or over her hull", () => {
    expect(piece(EFFECTIVE.half + 1, 2)).toBe(false);
    expect(piece(0, EFFECTIVE.top + 0.5)).toBe(false);
  });

  it("is judged once, in the piece of the flight that crosses the line through the mark", () => {
    expect(piece(0, 2, 120, 30)).toBeNull(); // short of it still
    expect(piece(0, 2, -30, -120)).toBeNull(); // past it
  });

  it("is judged square to the ball's own line: a shot from the north is effective east and west of the mark", () => {
    expect(effectiveCrossing(mark, { x: 0, y: 500 }, { x: 15, y: 10, z: 2 }, { x: 15, y: -10, z: 2 })).toBe(true);
    expect(effectiveCrossing(mark, { x: 0, y: 500 }, { x: 25, y: 10, z: 2 }, { x: 25, y: -10, z: 2 })).toBe(false);
  });
});
