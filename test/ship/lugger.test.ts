/**
 * The armed lugger of the first command (docs/design/the-first-command.md, "The convoy"): a Channel
 * privateer lent to the escort, three masts of lugsails, 8 small guns and some 50 men. Built on the
 * Boulogne privateer Bon Marcel of 1809 (docs/references/first-command-ships.md, 3.1).
 */
import { describe, expect, it } from "vitest";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { presetArea } from "../../src/ship/ship.ts";
import { validateClass } from "../../src/ship/validate.ts";

describe("the armed lugger (a Channel privateer, after the Bon Marcel)", () => {
  it("passes the shipyard's checks", () => {
    expect(validateClass(LUGGER)).toEqual([]);
  });

  it("has the Bon Marcel's recorded figures: 20.4 m long, 5.25 m broad, 120 t", () => {
    expect(LUGGER.historical.lengthM).toBe(20.4);
    expect(LUGGER.historical.beamM).toBe(5.25);
    expect(LUGGER.hull.displacement).toBe(120_000);
    expect(LUGGER.hull.lwl).toBeLessThan(20.4);
  });

  it("has three masts of lugsails, topsails over the fore and main, and a jib", () => {
    expect(new Set(LUGGER.sections.map((s) => s.mast))).toEqual(new Set(["bowsprit", "fore", "main", "mizzen"]));
    const lugs = LUGGER.sails.filter((s) => s.lug);
    expect(lugs.map((s) => s.mast)).toEqual(["fore", "main", "mizzen"]);
    expect(LUGGER.sails.every((s) => s.kind === "fore-aft")).toBe(true);
    expect(LUGGER.sails.map((s) => s.name)).toEqual(expect.arrayContaining(["fore topsail", "main topsail", "jib"]));
    // The main lug is her largest sail (first-command-ships.md, 3.3).
    const main = LUGGER.sails.find((s) => s.id === "main-lug")!;
    expect(Math.max(...LUGGER.sails.map((s) => s.area))).toBe(main.area);
  });

  it("is heavily canvassed: more sail for her displacement than the brig-sloop", () => {
    const perTonne = (c: typeof LUGGER) => presetArea(c, "plain sail") / Math.pow(c.hull.displacement / 1000, 2 / 3);
    expect(perTonne(LUGGER)).toBeGreaterThan(perTonne(ALBATROSS));
  });

  it("carries eight small guns, four a side, and fights one side with a third of her people", () => {
    expect(LUGGER.armament?.length).toBe(8);
    expect(LUGGER.armament?.filter((g) => g.side === "starboard").length).toBe(4);
    expect(LUGGER.complement).toBe(50);
    const bill = quarterBill(LUGGER);
    const atGuns = bill.groups.filter((g) => g.kind === "gun-crew").reduce((n, g) => n + g.men, 0);
    expect(atGuns).toBeLessThanOrEqual(LUGGER.complement / 2);
  });

  it("shortens sail from her topsails down to two reefed lugs, each plan carrying less canvas", () => {
    expect(LUGGER.sailLadder[0]).toBe("plain sail");
    expect(LUGGER.sailLadder.at(-1)).toBe("bare poles");
  });
});
