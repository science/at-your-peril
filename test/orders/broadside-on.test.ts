/**
 * T164 (the user's UAT, 2026-12-20, seed 69910): the Vigilante lay close-hauled at 0.7 knots for five minutes with the
 * sloop on her weather quarter, raked from astern, and never turned. Her captain's plan was to bring his broadside to
 * bear, but of the two headings that put the sloop abeam one lay in the wind; held to what she could sail it came back
 * as her own close-hauled course, the nearer of the two, so she "brought it to bear" by standing on, the sloop 125° to
 * 150° off her head, until the plan failed two minutes later. Now the heading that would leave her broadside not
 * bearing is put by, and she wears round to the other.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { lookOf, startPlan } from "../../src/orders/captain.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { relativeBearing } from "../../src/core/relative.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

describe("bringing the broadside to bear with the enemy on her weather quarter (T164)", () => {
  it("close-hauled and slow, the Apollo 130° off her head, she wears to bring it round within a minute, not standing on", () => {
    // The wind from the north; the Circe close-hauled on the starboard tack (head 300°) at a knot, the Apollo 270 m off
    // bearing 070° from her: 130° off her head, on her weather quarter, where the user's sloop lay.
    const H = 300, R = 270, B = 70;
    const { w, circe, captain } = shamFight({ x: -R * Math.sin((B * Math.PI) / 180), y: -R * Math.cos((B * Math.PI) / 180), heading: H, speedKn: 1, windKn: 7.5 });
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    Object.assign(ours(w).ship, { u: 0, v: 0, heading: 90 });
    captain.strategy = "close";
    stepWorld(w);
    startPlan(lookOf(w, circe, captain)!, "bring-to-bear");
    captain.pending = null;
    captain.nextReview = Infinity;
    const before = Math.abs(relativeBearing(circe.ship, ours(w).ship));
    expect(before).toBeGreaterThan(120);
    // Within the minute she is wearing, and gathering way to do it.
    let wearing = false;
    for (let i = 0; i < 120; i++) { stepWorld(w); wearing ||= circe.crew.manoeuvre?.kind === "wear"; }
    expect(wearing).toBe(true);
    expect(circe.ship.u).toBeGreaterThan(0.8 * 0.5144);
    expect(norm180(circe.ship.heading - H)).toBeLessThan(-20);
    // Within two and a half minutes she is well round, away from the wind, the Apollo coming onto her other beam.
    for (let i = 0; i < 180; i++) stepWorld(w);
    expect(norm180(circe.ship.heading - H)).toBeLessThan(-80);
  });
});
