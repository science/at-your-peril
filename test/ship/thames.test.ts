import { describe, expect, it } from "vitest";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { createShip, presetArea } from "../../src/ship/ship.ts";
import { RAW_CREW } from "../../src/ship/types.ts";
import { validateClass } from "../../src/ship/validate.ts";

describe("the Thames class, the Circe's (gunnery.md, D7)", () => {
  it("is a valid class", () => {
    expect(validateClass(THAMES)).toEqual([]);
  });

  it("is clearly lesser than the Apollo: shorter, narrower, lighter, fewer men", () => {
    expect(THAMES.id).toBe("thames");
    expect(THAMES.historical.gundeckFt).toBe(127);
    expect(THAMES.guns).toBe(32);
    expect(THAMES.complement).toBe(215);
    expect(THAMES.hull.lwl).toBeLessThan(APOLLO.hull.lwl);
    expect(THAMES.hull.beam).toBeLessThan(APOLLO.hull.beam);
    expect(THAMES.hull.displacement).toBeLessThan(APOLLO.hull.displacement * 0.8);
    expect(presetArea(THAMES, "plain sail")).toBeLessThan(presetArea(APOLLO, "plain sail") * 0.85);
  });

  it("carries 26 long 12s on the upper deck, sills at 7 ft, and twelve 24-pounder carronades above", () => {
    const guns = THAMES.armament ?? [];
    const count = (deck: string, kind: string) => guns.filter((g) => g.deck === deck && g.kind === kind).length;
    expect(count("upper", "long-12")).toBe(26);
    expect(count("quarterdeck", "carronade-24")).toBe(8);
    expect(count("forecastle", "carronade-24")).toBe(4);
    expect(guns.length).toBe(38);
    for (const g of guns.filter((g) => g.deck === "upper")) expect(g.sill).toBeCloseTo(7 * 0.3048, 3);
  });

  it("throws a lighter broadside than the Apollo: about 300 lb against 476", () => {
    const broadside = (guns: typeof THAMES.armament) =>
      (guns ?? []).filter((g) => g.side === "starboard").reduce((lb, g) => lb + GUN_KINDS[g.kind]!.shotLb, 0);
    expect(broadside(THAMES.armament)).toBe(13 * 12 + 6 * 24);
    expect(broadside(THAMES.armament)).toBeLessThan(broadside(APOLLO.armament) * 0.7);
  });

  it("mans her guns from a complement of 215, with hands left for the sails", () => {
    const bill = quarterBill(THAMES);
    const men = bill.groups.reduce((n, g) => n + g.men, 0);
    expect(men).toBe(215);
    const trimmers = bill.groups.find((g) => g.id === "sail-trimmers")!;
    expect(trimmers.men).toBeGreaterThanOrEqual(20);
  });

  it("carries boats, smaller than the Apollo's, none of them in use", () => {
    const boats = THAMES.boats ?? [];
    expect(boats.length).toBeGreaterThan(0);
    expect(boats.every((b) => b.vessel === undefined)).toBe(true);
    expect(Math.max(...boats.map((b) => b.lengthFt))).toBeLessThan(30);
  });

  it("shortens sail by the Apollo's ladder, every step one of her plans", () => {
    expect(THAMES.sailLadder).toEqual(APOLLO.sailLadder);
    for (const plan of THAMES.sailLadder) expect(THAMES.presets[plan]).toBeDefined();
  });

  it("can be put in the water under topsails", () => {
    const ship = createShip(THAMES, { name: "Circe", preset: "topsails" });
    expect(ship.classId).toBe("thames");
  });

  it("has a raw company: a capable captain and master, lubbers at the sails and the guns", () => {
    expect(RAW_CREW).toEqual({ seamanship: 0.6, master: 0.5, training: 0.15, gunnery: 0.15 });
  });
});
