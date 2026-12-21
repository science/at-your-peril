/**
 * Sail ordered while she lies hove to is kept for when she fills away (T80). An order to make sail that fills her away
 * is the plan now: the plan kept from before must not be set over it (T174, item 3: the user's journal of 2026-12-21,
 * the Vigilante taken, signalled to follow, answered, and lay under bare poles for the rest of the game).
 */
import { describe, expect, it } from "vitest";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { prizeDuty, signalPrizes, takePrize } from "../../src/orders/prizes.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

describe("making sail from hove to", () => {
  it("our ship: topsails ordered as she lies, then all plain sail, fills away under all plain sail", () => {
    const w = frigateAtSea({ preset: "all plain sail" });
    const v = ours(w);
    issueOrder(w, { kind: "heave-to" });
    sail(w, 240);
    expect(v.crew.manoeuvre?.kind).toBe("heave-to");
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    expect(v.crew.sails.target).toBe("all plain sail");
  });

  it("the Vigilante taken and signalled to follow makes sail and keeps up with us", () => {
    const w = createFirstCommand(1);
    const us = ours(w), v = w.ships.find((x) => x.id === "vigilante")!;
    for (const o of w.ships) if (o !== us && o !== v && !o.cls.boat) o.ship.x = us.ship.x + 30 * NAUTICAL_MILE;
    v.ship.x = us.ship.x + 0.2 * NAUTICAL_MILE; v.ship.y = us.ship.y;
    w.convoy!.vessels.find((x) => x.id === "vigilante")!.state = "taken";
    takePrize(w, v);
    signalPrizes(w, ["vigilante"], [{ kind: "follow" }]);
    sail(w, 900);
    expect(prizeDuty(v).kind).toBe("follow");
    expect(Math.hypot(v.ship.x - us.ship.x, v.ship.y - us.ship.y)).toBeLessThan(0.4 * NAUTICAL_MILE);
  }, 120000);
});
