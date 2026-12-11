import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo } from "../../src/core/relative.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

/** Step the world `seconds`. */
function run(w: World, seconds: number): void {
  for (const end = w.t + seconds; w.t < end - 1e-9;) stepWorld(w);
}

/** Thick fog over both ships and the sea between (the whole fight's sea). */
function thickFog(w: World): void {
  w.visibility = { clear: 8 * NAUTICAL_MILE, fog: { banks: [{ x: 0, y: 0, radius: 20 * NAUTICAL_MILE }], thick: 50, edge: 50, drift: { east: 0, north: 0 } } };
}

describe("the opposing captain in fog (fog-for-every-ship.md, model 4)", () => {
  it("searches where she would be on her last course, not where she is, and thinks again when she is sighted", () => {
    // The Apollo heads east at 6 knots; the Circe two miles to her north-north-east. They see each other, and he settles a plan.
    const { w, circe, captain } = shamFight();
    issueOrder(w, { kind: "steer", heading: 90 });
    run(w, 90);
    expect(captain.plan).not.toBeNull();
    // Fog shuts down. The Apollo, unseen, wears and runs west.
    thickFog(w);
    run(w, 10);
    issueOrder(w, { kind: "steer", heading: 270 });
    run(w, 6 * 60);
    expect(captain.search).toBeDefined();
    expect(captain.plan).toBeNull();
    expect(captain.pending).toBeNull();
    // He stands for where she would be, east of where he lost her; she is far to the west of that.
    const guess = { x: captain.search!.x, y: captain.search!.y };
    const me = circe.ship, apollo = ours(w).ship;
    expect(Math.abs(norm180(me.heading - bearingTo(me, guess)))).toBeLessThan(30);
    expect(Math.abs(norm180(me.heading - bearingTo(me, apollo)))).toBeGreaterThan(25);
    expect(circe.guns!.fire).not.toBe("as-they-bear");
    // The fog lifts: he sees her again, and a plan is raised at once on its changed grounds.
    delete w.visibility;
    const before = captain.decided.length;
    run(w, 20);
    expect(captain.search).toBeUndefined();
    const raised = [captain.pending, ...captain.decided.slice(before)].filter(Boolean);
    expect(raised[0]).toMatchObject({ about: "plan", why: "assumption" });
  }, 120_000);
});
