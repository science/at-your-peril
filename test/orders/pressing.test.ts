/**
 * Pressing (docs/design/balance-and-spares.md, C4; the user's answer to Q10): an armed enemy within her
 * long reach that closes, or is within half of it; and the French bending a split sail at quarters only
 * when nobody presses them.
 */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { pressing } from "../../src/orders/pressing.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { KNOT } from "../../src/core/units.ts";
import { sail } from "./support.ts";

/** The sham fight with the Circe `d` metres due north of the Apollo, heading `heading` at 5 kn; the Apollo lying still. */
function placed(d: number, heading: number): World {
  const w = createTrial("sham-fight", 1, { par: false });
  const a = ours(w), c = w.ships.find((v) => v.id === "circe")!;
  a.ship.u = 0; a.ship.v = 0;
  c.ship.x = a.ship.x; c.ship.y = a.ship.y + d; c.ship.heading = heading; c.ship.u = 5 * KNOT; c.ship.v = 0;
  return w;
}

const reach = (w: World) => reachOf(w.ships.find((v) => v.id === "circe")!.cls).long;

describe("pressing (C4)", () => {
  it("out of her reach she does not press, closing or not", () => {
    const far = reach(placed(0, 0)) * 1.2, w = placed(far, 180);
    expect(pressing(w, ours(w))).toBe(false);
  });

  it("within her reach and closing she presses; opening beyond half her reach she does not; within half she does", () => {
    const r = reach(placed(0, 0));
    const at = (d: number, heading: number) => { const w = placed(d, heading); return pressing(w, ours(w)); };
    expect(at(r * 0.75, 180)).toBe(true);
    expect(at(r * 0.75, 0)).toBe(false);
    expect(at(r * 0.3, 0)).toBe(true);
  });

  it("opening the range within her reach, she presses while she fires on us, and not once she ceases", () => {
    const r = reach(placed(0, 0));
    const w = placed(r * 0.75, 0), c = w.ships.find((v) => v.id === "circe")!;
    expect(pressing(w, ours(w))).toBe(false);
    const g = ensureGuns(c);
    g.target = ours(w).id; g.fire = "as-they-bear";
    expect(pressing(w, ours(w))).toBe(true);
    g.ceased = true;
    expect(pressing(w, ours(w))).toBe(false);
  });

  it("works both ways: the Apollo presses the Circe", () => {
    const r = reach(placed(0, 0));
    const w = placed(r * 0.3, 0), c = w.ships.find((v) => v.id === "circe")!;
    expect(pressing(w, c)).toBe(true);
  });
});

describe("the French bend in action by their captain's judgement (C4, Q10)", () => {
  const bends = (d: number) => {
    const w = placed(d, 0), c = w.ships.find((v) => v.id === "circe")!;
    beatToQuarters(w, c);
    outOfAction(c.ship, ["fore-topsail"]);
    sail(w, 5);
    return (c.crew.bending?.jobs ?? []).map((j) => j.sail);
  };

  it("at quarters out of gunshot she bends a new sail; pressed close she does not", () => {
    const r = reach(placed(0, 0));
    expect(bends(r * 1.5)).toEqual(["fore-topsail"]);
    expect(bends(r * 0.2)).toEqual([]);
  });
});
