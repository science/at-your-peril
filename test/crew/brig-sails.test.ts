/**
 * The brig's sails worked by her hands (the-first-command.md, step 11, S6 step 5). The S6 audit found a
 * topsail set from furled taking 280 s against the frigate's 100 to 150, and put it down to her
 * complement. It was her boom mainsail: it stands on the mainmast, so its loosing was queued for the
 * main topmen ahead of the main topsail. In a brig it is loosed and furled from the deck and the boom,
 * by its own party, and the main topsail no longer waits behind it.
 */
import { describe, expect, it } from "vitest";
import { knots } from "../../src/core/units.ts";
import { createSailHandling, orderSailPlan, sailPlanDone, stepSailHandling } from "../../src/crew/sail-handling.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createShip } from "../../src/ship/ship.ts";

const DT = 0.5;

describe("the brig's sails", () => {
  it("topsails set from bare poles: the main topsail draws in about two minutes, as the frigate's does", () => {
    const ship = createShip(ALBATROSS, { name: "Test", preset: "bare poles", heading: 90, speed: knots(3) });
    const h = createSailHandling();
    orderSailPlan(h, ship, ALBATROSS, "topsails", 12);
    let setAt = Infinity;
    for (let t = 0; t < 3600 && !sailPlanDone(h); t += DT) {
      stepSailHandling(h, ship, DT);
      if (setAt === Infinity && ship.sails["main-topsail"]!.stage === "set") setAt = t + DT;
    }
    expect(setAt).toBeGreaterThanOrEqual(100);
    expect(setAt).toBeLessThanOrEqual(150);
    expect(ship.sails["spanker"]!.stage).toBe("set");
  });
});
