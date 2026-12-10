/**
 * The French gun-brig of the first command (docs/design/the-first-command.md, "The situation"): the
 * escort's commander, "a naval gun-brig of 10 to 14 guns and about 80 men, a slow sailer". Built on the
 * gunboat no. 93 that HMS Scylla took off Morlaix in 1811: 24.7 m on the waterline, "crank and
 * over-rigged", 50 to 77 men (docs/references/first-command-ships.md, 4.4; first-command-setting.md).
 */
import { describe, expect, it } from "vitest";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { presetArea } from "../../src/ship/ship.ts";
import { validateClass } from "../../src/ship/validate.ts";

describe("the French gun-brig (after the gunboat no. 93)", () => {
  it("passes the shipyard's checks", () => {
    expect(validateClass(GUN_BRIG)).toEqual([]);
  });

  it("is 24.7 m on the waterline, smaller and lighter than the brig-sloop", () => {
    expect(GUN_BRIG.hull.lwl).toBe(24.7);
    expect(GUN_BRIG.hull.displacement).toBeLessThan(ALBATROSS.hull.displacement);
    expect(GUN_BRIG.hull.beam).toBeLessThan(ALBATROSS.hull.beam);
  });

  it("is brig-rigged with the brig-sloop's sails and plans, so the crew and the sail orders know her", () => {
    expect(GUN_BRIG.sails.map((s) => s.id)).toEqual(ALBATROSS.sails.map((s) => s.id));
    expect(Object.keys(GUN_BRIG.presets)).toEqual(Object.keys(ALBATROSS.presets));
    expect(GUN_BRIG.sailLadder).toEqual(ALBATROSS.sailLadder);
  });

  it("is over-rigged: the brig-sloop's canvas for her displacement, set as high on masts as tall as the sloop's", () => {
    const perTonne = (c: typeof GUN_BRIG) => presetArea(c, "plain sail") / Math.pow(c.hull.displacement / 1000, 2 / 3);
    expect(perTonne(GUN_BRIG) / perTonne(ALBATROSS)).toBeCloseTo(1, 1);
    const height = (c: typeof GUN_BRIG) => c.sails.reduce((h, s) => h + s.area * s.ceZ, 0) / c.sails.reduce((a, s) => a + s.area, 0);
    expect(height(GUN_BRIG)).toBeCloseTo(height(ALBATROSS), 1);
    expect(height(GUN_BRIG) / GUN_BRIG.hull.beam).toBeGreaterThan(height(ALBATROSS) / ALBATROSS.hull.beam);
  });

  it("carries twelve French long 6-pounders, six a side: long guns that outrange the sloop's carronades", () => {
    expect(GUN_BRIG.armament?.length).toBe(12);
    expect(GUN_BRIG.armament?.filter((g) => g.side === "larboard").length).toBe(6);
    expect(new Set(GUN_BRIG.armament?.map((g) => g.kind))).toEqual(new Set(["french-long-6"]));
    expect(GUN_KINDS["french-long-6"]!.carronade).toBe(false);
    expect(GUN_BRIG.guns).toBe(12);
  });

  it("has about 80 men, enough to fight one side and work the ship", () => {
    expect(GUN_BRIG.complement).toBe(80);
    const bill = quarterBill(GUN_BRIG);
    const atGuns = bill.groups.filter((g) => g.kind === "gun-crew").reduce((n, g) => n + g.men, 0);
    expect(atGuns).toBeLessThanOrEqual(GUN_BRIG.complement / 2);
  });

  // Crank (she heels more than the brig-sloop) is a sea trial: test/trials/gun-brig-calibration.test.ts.
});
