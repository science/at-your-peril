/**
 * The reckoning set right by a line of soundings (J7 4, the measure's finding, 2026-12-18): the landing and the pickup
 * open with the master's reckoning two miles or more astray, by design, and he cannot find the cove by his chart from
 * it. Standing in with the lead going, he matches the last casts, depth and bottom, against the chart around where he
 * reckons her; when they disagree with his reckoning and agree, unmistakably, with one place within his doubt, he moves
 * her there on the chart, and says so.
 */
import { describe, expect, it } from "vitest";
import { pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { ours, type World } from "../../src/orders/world.ts";

const error = (w: World) => { const s = ours(w).ship, r = reckonedOf(w); return Math.hypot(s.x - r.x, s.y - r.y); };

/** Stand in from her opening place toward the cove, the lead going, until the lead finds ten fathoms or less. */
function standIn(w: World): string[] {
  const s = createSession(w, { autoPause: "off" }), said: string[] = [];
  said.push(...execute(s, "steer south"));
  for (let i = 0; i < 60; i++) {
    said.push(...execute(s, "wait 1"));
    const cast = ours(w).casts?.at(-1);
    if (cast?.fathoms != null && cast.fathoms <= 10) break;
  }
  return said;
}

describe("the reckoning set right by the lead", () => {
  it("the pickup at seed 7: two miles out at the start, set within half a mile by the soundings before ten fathoms, and said", () => {
    const w = pickupLevel(7);
    expect(error(w)).toBeGreaterThan(2000);
    const said = standIn(w);
    expect(error(w)).toBeLessThan(900);
    expect(w.reckoned!.doubt!.by.kind).toBe("lead");
    expect(said.join("\n")).toMatch(/Master: The soundings put her .+ of where I reckoned her, sir/);
  });

  it("a reckoning already right is left where it is", () => {
    const w = pickupLevel(7), me = ours(w).ship;
    w.reckoned!.x = me.x; w.reckoned!.y = me.y;
    const said = standIn(w);
    expect(error(w)).toBeLessThan(600);
    expect(said.join("\n")).not.toMatch(/The soundings put her/);
  });
});
