/**
 * The coded captain hauls off to refit (docs/design/balance-and-spares.md, C7; the user's answer to Q14):
 * his rig badly cut and nobody pressing him, he hands the ship to his master as our captain would, and
 * fights again once she is refitted, or at once if he is pressed again.
 */
import { describe, expect, it } from "vitest";
import { rangeTo } from "../../src/core/relative.ts";
import { KNOT } from "../../src/core/units.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { REFIT_CLEAR } from "../../src/orders/refit.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { sail } from "./support.ts";

const circe = (w: World) => w.ships.find((v) => v.id === "circe")!;
const range = (a: Vessel, b: Vessel) => rangeTo({ x: a.ship.x, y: a.ship.y }, { x: b.ship.x, y: b.ship.y });

/** The sham fight, the Circe fighting and badly cut, `share` of the Apollo's reach due north of her; the Apollo hove to and doing nothing, or standing for her. */
function cutCirce(share: number, apolloComes = false): World {
  const w = createTrial("sham-fight", 1, { par: false });
  const a = ours(w), c = circe(w);
  const reach = reachOf(a.cls).long;
  c.ship.x = a.ship.x; c.ship.y = a.ship.y + share * reach; c.ship.heading = 0; c.ship.u = 4 * KNOT; c.ship.v = 0;
  a.ship.heading = 0; a.ship.u = apolloComes ? 7 * KNOT : 0; a.ship.v = 0;
  issueOrder(w, apolloComes ? { kind: "steer", heading: 0 } : { kind: "heave-to" });
  w.officers.silenced.push("spares-below", "refit-wanted", "to-quarters");
  beatToQuarters(w, c);
  outOfAction(c.ship, ["fore-topsail", "main-topsail"]);
  rulingsOf(c).cut = [{ group: "fore", done: 0 }, { group: "main", done: 0 }, { group: "mizzen", done: 0 }];
  captainOf(c)!.fighting = true;
  return w;
}

describe("the coded captain refits (C7)", () => {
  it("badly cut and not pressed: he stands away, heaves to clear of our reach, refits, and fights again", () => {
    const w = cutCirce(0.8), a = ours(w), c = circe(w);
    sail(w, 10);
    expect(c.order?.spec.kind).toBe("refit");
    sail(w, 30 * 60, () => c.order?.refit === "lying-to");
    expect(c.order?.refit).toBe("lying-to");
    expect(range(a, c)).toBeGreaterThan(REFIT_CLEAR * reachOf(a.cls).long - 50);
    sail(w, 90 * 60, () => c.order?.status === "completed");
    expect(c.order?.status).toBe("completed");
    expect(c.ship.sails["fore-topsail"]!.split).toBe(false);
    expect(rulingsOf(c).cut).toEqual([]);
    sail(w, 3 * 60);
    expect(captainOf(c)!.plan ?? captainOf(c)!.pending).not.toBeNull();
  });

  it("pressing a beaten enemy himself (the-convoy-orders.md, 8), he does not haul off to refit", () => {
    const w = cutCirce(0.8), c = circe(w);
    captainOf(c)!.pressing = true;
    sail(w, 10);
    expect(c.order?.spec.kind).not.toBe("refit");
  });

  it("pressed, he fights on", () => {
    const w = cutCirce(0.3, true), c = circe(w);
    sail(w, 10);
    expect(c.order?.spec.kind).not.toBe("refit");
  });
});
