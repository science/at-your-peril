/**
 * The Albatross class, the player's first command (docs/design/the-first-command.md): an 18-gun
 * brig-sloop of 1795–96, sixteen 32-pounder carronades and two long 6-pounder bow chasers.
 */
import { describe, expect, it } from "vitest";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { refit } from "../../src/ship/refit.ts";
import { presetArea } from "../../src/ship/ship.ts";
import { validateClass } from "../../src/ship/validate.ts";

const guns = ALBATROSS.armament ?? [];
const count = (kind: string) => guns.filter((g) => g.kind === kind).length;

describe("the Albatross class (18-gun brig-sloop, 1795)", () => {
  it("passes the shipyard's checks", () => {
    expect(validateClass(ALBATROSS)).toEqual([]);
  });

  it("has her recorded dimensions: 96 ft on the gundeck, 30 ft 6 in broad, 121 men", () => {
    expect(ALBATROSS.historical.gundeckFt).toBe(96);
    expect(ALBATROSS.hull.beam).toBeCloseTo(30.5 * 0.3048, 4);
    expect(ALBATROSS.complement).toBe(121);
    expect(ALBATROSS.guns).toBe(18);
  });

  it("is a brig: a fore and a main mast, no mizzen, and a boom mainsail on the main", () => {
    expect(new Set(ALBATROSS.sails.map((s) => s.mast))).toEqual(new Set(["bowsprit", "fore", "main"]));
    expect(ALBATROSS.sections.some((s) => s.mast === "mizzen")).toBe(false);
    const boom = ALBATROSS.sails.find((s) => s.name === "boom mainsail")!;
    expect(boom.mast).toBe("main");
    expect(boom.kind).toBe("fore-aft");
  });

  it("names the same sail plans as the frigates, so the crew's orders name them too", () => {
    expect(Object.keys(ALBATROSS.presets)).toEqual(Object.keys(APOLLO.presets));
    expect(ALBATROSS.sailLadder).toEqual(APOLLO.sailLadder);
  });

  it("is far smaller than the Thames: about a third of her displacement and two thirds of her canvas", () => {
    expect(ALBATROSS.hull.displacement).toBeLessThan(THAMES.hull.displacement * 0.5);
    expect(presetArea(ALBATROSS, "plain sail")).toBeLessThan(presetArea(THAMES, "plain sail") * 0.7);
  });

  it("carries sixteen 32-pounder carronades and two long 6-pounders forward, a broadside of 262 lb", () => {
    expect(count("carronade-32")).toBe(16);
    expect(count("long-6")).toBe(2);
    const chasers = guns.filter((g) => g.kind === "long-6");
    for (const c of chasers) expect(c.x).toBeGreaterThan(Math.max(...guns.filter((g) => g.kind !== "long-6").map((g) => g.x)));
    const broadside = guns.filter((g) => g.side === "starboard").reduce((lb, g) => lb + GUN_KINDS[g.kind]!.shotLb, 0);
    expect(broadside).toBe(8 * 32 + 6);
  });

  it("has a quarter bill of nine crews and a third of her people at the guns (first-command-ships.md, 1.3)", () => {
    const bill = quarterBill(ALBATROSS);
    expect(bill.groups.reduce((n, g) => n + g.men, 0)).toBe(ALBATROSS.complement);
    const crews = bill.groups.filter((g) => g.kind === "gun-crew");
    expect(crews).toHaveLength(9);
    const at = (kind: string) => bill.groups.filter((g) => g.kind === kind).reduce((n, g) => n + g.men, 0);
    // With one side manned, 8 carronades at 4 men and a long 6 at 5: the note's "40 to 60" at its low end.
    expect(at("gun-crew") / ALBATROSS.complement).toBeGreaterThan(0.3);
    expect(at("gun-crew") / ALBATROSS.complement).toBeLessThan(0.5);
    expect(at("sail-trimmers")).toBeGreaterThanOrEqual(20);
  });

  it("refitted with 24-pounder carronades is lighter by 64 hundredweight and stiffer", () => {
    const lighter = guns.map((g) => (g.kind === "carronade-32" ? { ...g, kind: "carronade-24" } : g));
    const refitted = refit(ALBATROSS, lighter, "24-pounder carronades");
    expect(ALBATROSS.hull.displacement - refitted.hull.displacement).toBeCloseTo(16 * 4 * 112 * 0.45359237, 3);
    expect(refitted.hull.gm).toBeGreaterThan(ALBATROSS.hull.gm);
  });
});
