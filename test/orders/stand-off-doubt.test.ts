/**
 * Standing off with the lead against the chart (T218, the agent's play of the rough night, seed 7): hove to heading north,
 * off a lee shore she was nearer than he reckoned, the master filled and put her about to the south-west, onto the rock.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { leeRoomPoint } from "../../src/orders/pilotage.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { DT, ours, stepWorld, type GameEvent } from "../../src/orders/world.ts";
import { COVE } from "../../src/cli/landing-level.ts";

describe("standing off with the lead against the chart", () => {
  it("hove to heading north, the lead less than the chart: he fills away to the north, not about to the south-west", () => {
    const w = landingLevel(1, 28, "flood", { rough: true }), v = ours(w);
    Object.assign(v.ship, { x: -900, y: 300, heading: 0, u: 1.5, v: 0, r: 0 });
    w.reckoned!.x = -1500; w.reckoned!.y = 1600; // his reckoning out by three-quarters of a mile
    issueOrder(w, { kind: "heave-to" });
    let asked: GameEvent | undefined;
    for (let i = 0; i < 1500 / DT && !asked; i++) {
      for (const e of stepWorld(w)) {
        if (e.type !== "Inquiry") continue;
        if (e.data!.kind === "setting-down") { asked = e; break; }
        const spec = answerInquiry(w, "no");
        if (spec) issueOrder(w, spec);
      }
    }
    expect(asked).toBeDefined();
    expect(Math.cos(((asked!.data!.proposal as { heading: number }).heading * Math.PI) / 180)).toBeGreaterThan(0.9);
  }, 60_000);

  it("on the rough night he finds a place to lie with room to leeward, and does not make for the cove itself", () => {
    const w = landingLevel(1, 28, "flood", { rough: true }), p = leeRoomPoint(w, ours(w), COVE);
    expect(Math.hypot(p.x - COVE.x, p.y - COVE.y)).toBeGreaterThan(1852);
  });

  it("he chooses it by the chart and his own reckoning: out by a mile, he means to lie where he would have if he were right", () => {
    // Found in play over the landing's seeds: he read the chart at her true place, and so lay always the same way off the
    // true shore, whatever his error.
    const chosen = (dx: number, dy: number) => {
      const w = landingLevel(1, 29), v = ours(w);
      w.reckoned!.x = v.ship.x + dx; w.reckoned!.y = v.ship.y + dy;
      const p = leeRoomPoint(w, v, { x: COVE.x - dx, y: COVE.y - dy }); // the cove where he has it, his error off the truth
      return { x: Math.round(p.x + dx), y: Math.round(p.y + dy) };
    };
    expect(chosen(0, 1852)).toEqual(chosen(0, 0));
    expect(chosen(1500, -1852)).toEqual(chosen(0, 0));
  });
});
