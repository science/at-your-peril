/**
 * A coded captain who cannot catch his enemy (ticket T66): closing on her beyond his reach a long while
 * without gaining, he presses home under all the sail he can carry; still not gaining, he gives the chase up,
 * hauls his wind and lies to, refitting what he can, and takes the fight up again when she comes within his
 * reach. At seed 18 of the coded matches the Circe held "close" for 98 minutes at seven cables on a refitting
 * Apollo she never caught.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { lookOf, startPlan, type Captain } from "../../src/orders/captain.ts";
import { CHASE_LONG, CHASE_WINDOW } from "../../src/orders/captain-rules.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

/** Studding sails set or flying: the canvas of a chase. */
const crowding = (v: Vessel) => v.cls.sails.some((s) => s.studding && (v.ship.sails[s.id]?.stage === "set" || v.ship.sails[s.id]?.stage === "flying"));

/**
 * The Circe closing on the Apollo seven cables dead to leeward of her, the Apollo running before the wind (or on
 * `heading`) and held there each step at the Circe's own speed: a quarry she cannot gain on, whatever she does.
 */
function quarry(heading = 180): { w: World; circe: Vessel; captain: Captain; hold: () => void } {
  const { w, circe, captain } = shamFight({ x: 0, y: 7 * CABLE, heading: 180, speedKn: 6 });
  const a = ours(w);
  a.ship.heading = heading;
  issueOrder(w, { kind: "steer", heading });
  const hold = () => {
    a.ship.x = circe.ship.x; a.ship.y = circe.ship.y - 7 * CABLE;
    a.ship.heading = heading; a.ship.u = Math.max(circe.ship.u, 2); a.ship.v = 0; a.ship.r = 0;
  };
  hold();
  captain.strategy = "close";
  stepWorld(w);
  startPlan(lookOf(w, circe, captain)!, "close");
  captain.pending = null;
  return { w, circe, captain, hold };
}

describe("a captain who cannot catch his enemy (T66)", () => {
  it("closing beyond his reach without gaining, he crowds sail after a while to press home; then gives it up, hauls his wind and lies to", () => {
    const { w, circe, captain, hold } = quarry();
    const start = w.t;
    let crowdedAt: number | undefined, gaveUpAt: number | undefined;
    for (const end = start + CHASE_LONG + CHASE_WINDOW + 900; w.t < end && gaveUpAt === undefined;) {
      stepWorld(w);
      hold();
      if (crowdedAt === undefined && crowding(circe)) crowdedAt = w.t - start;
      if (captain.gaveUp !== undefined) gaveUpAt = w.t - start;
    }
    // Not at once: a stern chase is a long chase.
    expect(crowdedAt).toBeGreaterThan(CHASE_LONG - 60);
    expect(crowdedAt).toBeLessThan(CHASE_LONG + 300); // his people take a few minutes to set the studding sails
    // Ten minutes under it and no nearer: he gives it up.
    expect(gaveUpAt).toBeGreaterThan(crowdedAt! + CHASE_WINDOW - 60);
    expect(captain.plan).toBeNull();
    expect(circe.order?.spec.kind).toBe("refit");
    // She lies to: he does not take the chase up again while she keeps beyond his reach.
    for (const end = w.t + 600; w.t < end;) { stepWorld(w); hold(); }
    expect(captain.gaveUp).toBeDefined();
    expect(captain.plan).toBeNull();
  });

  it("having given it up, he takes the fight up again once she comes within his reach", () => {
    const { w, circe, captain, hold } = quarry();
    for (const end = w.t + CHASE_LONG + CHASE_WINDOW + 900; w.t < end && captain.gaveUp === undefined;) { stepWorld(w); hold(); }
    expect(captain.gaveUp).toBeDefined();
    // She comes back and stands for him, four cables off.
    const a = ours(w);
    a.ship.x = circe.ship.x; a.ship.y = circe.ship.y - 4 * CABLE; a.ship.heading = 0;
    issueOrder(w, { kind: "steer", heading: 0 });
    for (const end = w.t + 60; w.t < end;) stepWorld(w);
    expect(captain.gaveUp).toBeUndefined();
    expect(captain.plan ?? captain.pending).not.toBeNull();
  });

  it("she not running from him (crossing ahead of him, or manoeuvring just beyond his reach), it is no chase: he keeps his fighting canvas", () => {
    const { w, circe, captain, hold } = quarry(90);
    for (const end = w.t + CHASE_LONG + CHASE_WINDOW; w.t < end;) { stepWorld(w); hold(); }
    expect(crowding(circe)).toBe(false);
    expect(captain.gaveUp).toBeUndefined();
  });
});
