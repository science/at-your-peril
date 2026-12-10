/**
 * The chasse-marée, the first command's merchantmen (docs/design/the-first-command.md, "The convoy"):
 * a Breton coaster of about 40 tonneaux, three lug masts, five or six men, unarmed
 * (docs/references/first-command-ships.md, section 4).
 */
import { describe, expect, it } from "vitest";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { presetArea } from "../../src/ship/ship.ts";
import { validateClass } from "../../src/ship/validate.ts";

describe("the chasse-marée (a Breton coaster)", () => {
  it("passes the shipyard's checks", () => {
    expect(validateClass(CHASSE_MAREE)).toEqual([]);
  });

  it("is a small coaster: 60 to 70 t laden, 150 to 200 m² of sail, five or six men, no guns", () => {
    expect(CHASSE_MAREE.hull.displacement).toBeGreaterThanOrEqual(60_000);
    expect(CHASSE_MAREE.hull.displacement).toBeLessThanOrEqual(70_000);
    const area = presetArea(CHASSE_MAREE, "plain sail");
    expect(area).toBeGreaterThanOrEqual(150);
    expect(area).toBeLessThanOrEqual(200);
    expect(CHASSE_MAREE.complement).toBeGreaterThanOrEqual(5);
    expect(CHASSE_MAREE.complement).toBeLessThanOrEqual(6);
    expect(CHASSE_MAREE.armament ?? []).toEqual([]);
  });

  it("has the lugger's rig and plans at a smaller scale: three lug masts, two topsails, a jib", () => {
    expect(CHASSE_MAREE.sails.map((s) => s.id)).toEqual(LUGGER.sails.map((s) => s.id));
    expect(Object.keys(CHASSE_MAREE.presets)).toEqual(Object.keys(LUGGER.presets));
    expect(CHASSE_MAREE.sailLadder).toEqual(LUGGER.sailLadder);
    expect(CHASSE_MAREE.hull.lwl).toBeLessThan(LUGGER.hull.lwl);
    expect(presetArea(CHASSE_MAREE, "plain sail")).toBeLessThan(presetArea(LUGGER, "plain sail") / 2);
  });

  it("works her sails with all hands: no guns, no quarter bill but the officers and the trimmers", () => {
    const bill = quarterBill(CHASSE_MAREE);
    expect(bill.groups.map((g) => g.kind)).toEqual(["officers", "sail-trimmers"]);
  });
});
