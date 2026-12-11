/**
 * The master keeps a damaged ship balanced in the game (docs/design/balance-and-spares.md, B3): with
 * the sails his he takes the steps and says so; a ship never damaged is left alone.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { addVessel, createWorld, ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { norm180 } from "../../src/core/angles.ts";
import { sail } from "./support.ts";

const PELICAN = ["fore-course", "main-course", "spanker"];

/** The Pelican on the wind in force 3, the wind from the north, heading 062. */
function pelican(): World {
  return createWorld({ cls: ALBATROSS, name: "Pelican", preset: "all plain sail", heading: 62, speedKn: 3.5, wind: { from: 0, kn: 9 }, seed: 1, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 9) });
}

describe("with the sails his", () => {
  it("under all the sail she will bear, he hauls down the head sails and says why; she holds her course", () => {
    const w = pelican();
    issueOrder(w, { kind: "steer", heading: 62 });
    issueOrder(w, { kind: "carry-sail" });
    sail(w, 120);
    outOfAction(ours(w).ship, PELICAN);
    const events = sail(w, 900);
    const said = events.filter((e) => e.type === "SailBalanced").map((e) => describeEvent(e, w));
    expect(said[0]).toBe("Master: She's carrying a deal of lee helm with the main course and boom mainsail gone, sir, and will not keep her course: I'm hauling down the flying jib.");
    expect(said.length).toBeGreaterThanOrEqual(2);
    expect(Math.abs(norm180(ours(w).ship.heading - 62))).toBeLessThan(6);
    expect(ours(w).ship.sails["flying-jib"]!.stage).toBe("furled");
  });

  it("what he holds in for balance stays in when he shifts sail for the wind", () => {
    const w = pelican();
    issueOrder(w, { kind: "steer", heading: 62 });
    issueOrder(w, { kind: "carry-sail" });
    sail(w, 120);
    outOfAction(ours(w).ship, PELICAN);
    sail(w, 900);
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    sail(w, 300);
    expect(ours(w).ship.sails["flying-jib"]!.stage).toBe("furled");
  });
});

describe("other ships and sound ships", () => {
  it("another ship's crew balances her as our master would, and nothing of it is told to us", () => {
    const w = pelican();
    const her = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Furet", preset: "all plain sail", heading: 62, speedKn: 3.5, x: 3000, y: 0, weatherliness: ours(w).crew.weatherliness });
    issueOrder(w, { kind: "steer", heading: 62 }, her);
    sail(w, 120);
    outOfAction(her.ship, PELICAN);
    const events = sail(w, 900);
    expect(events.some((e) => e.type === "SailBalanced")).toBe(false);
    expect(her.ship.sails["flying-jib"]!.stage).toBe("furled");
  });

  it("a ship never damaged aloft has no watch on her balance made for her", () => {
    const w = pelican();
    issueOrder(w, { kind: "steer", heading: 62 });
    sail(w, 300);
    expect(ours(w).crew.balance).toBeUndefined();
  });
});
