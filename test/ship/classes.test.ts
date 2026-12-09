/**
 * The shipyard's checks on a class (docs/design/the-first-command.md, S1): every class in service
 * passes them, and each check catches the fault it is for.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { validateClass } from "../../src/ship/validate.ts";

const faults = (cls: ShipClass) => validateClass(cls);

describe("the shipyard's checks on a class", () => {
  it("every class in service passes them", () => {
    for (const cls of SHIP_CLASSES) expect(faults(cls), cls.id).toEqual([]);
  });

  it("a hull figure that is not positive", () => {
    expect(faults({ ...APOLLO, hull: { ...APOLLO.hull, displacement: 0 } })).toContain("hull.displacement must be positive");
    expect(faults({ ...APOLLO, hull: { ...APOLLO.hull, gm: -1 } })).toContain("hull.gm must be positive");
  });

  it("a sail on a spar of another mast", () => {
    const sails = APOLLO.sails.map((s) => (s.id === "fore-topsail" ? { ...s, mast: "main" as const } : s));
    expect(faults({ ...APOLLO, sails })).toContain("sail fore-topsail is on the main mast but its spar fore-top is on the fore");
  });

  it("a sail whose centre is not over the ship", () => {
    const off = APOLLO.sails.map((s) => (s.id === "main-topsail" ? { ...s, ceX: -40 } : s));
    expect(faults({ ...APOLLO, sails: off })).toContain("sail main-topsail stands 40 m abaft midships, beyond her length");
    const low = APOLLO.sails.map((s) => (s.id === "main-topsail" ? { ...s, ceZ: 0 } : s));
    expect(faults({ ...APOLLO, sails: low })).toContain("sail main-topsail has its centre at or below the water");
  });

  it("a gun of a kind the gun table does not know", () => {
    const armament = APOLLO.armament!.map((g, i) => (i === 0 ? { ...g, kind: "long-99" } : g));
    expect(faults({ ...APOLLO, armament })).toContain(`gun ${APOLLO.armament![0]!.id} is of unknown kind long-99`);
  });

  it("a gun with no fellow across the deck", () => {
    const lone = APOLLO.armament!.filter((g) => !(g.deck === "upper" && g.number === 1 && g.side === "starboard"));
    expect(faults({ ...APOLLO, armament: lone })).toContain("gun upper-larboard-1 has no fellow on the starboard side");
  });

  it("a port beyond her length, or under water", () => {
    const far = APOLLO.armament!.map((g, i) => (i === 0 ? { ...g, x: 30 } : g));
    expect(faults({ ...APOLLO, armament: far })).toContain(`gun ${APOLLO.armament![0]!.id}'s port is 30 m forward of midships, beyond her length`);
    const wet = APOLLO.armament!.map((g, i) => (i === 0 ? { ...g, sill: 0 } : g));
    expect(faults({ ...APOLLO, armament: wet })).toContain(`gun ${APOLLO.armament![0]!.id}'s port sill is at or below the water`);
  });

  it("a complement too small to man her guns", () => {
    expect(faults({ ...APOLLO, complement: 50 }).some((f) => f.startsWith("her guns need"))).toBe(true);
  });
});
