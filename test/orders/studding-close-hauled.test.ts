/**
 * T128, part 3 (the user's UAT, 2026-12-19): studding sails set close-hauled. Under "all the sail she can carry" the
 * master began setting the studding sails with the wind on the quarter; the captain ordered "full and by", and the
 * hands went on setting them one by one for five minutes more, the wind before the beam: the master judges sail again
 * only when no sail work is in hand, and the studding sails took that long. When at last he took them in he said "now
 * we've the wind on the quarter", with the wind forward of the beam.
 *
 * Taken in, he says why: the wind has come forward. (That he should not let the hands finish setting them is held
 * back: judging sail sooner moved the master's start in windward and leeward at seed 23 onto the pin buoy, and the
 * start is mended first. See the handoff's T128 entry.)
 */
import { describe, expect, it } from "vitest";
import { isSet } from "../../src/ship/ship.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { brigCarrying } from "./support.ts";

const studding = (w: World) => ours(w).cls.sails.filter((s) => s.studding && isSet(ours(w).ship.sails[s.id]!)).map((s) => s.id);

function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) out.push(...stepWorld(w));
  return out;
}

describe("studding sails with the wind forward of the beam (T128)", () => {
  it("he says the wind has come forward, not that it is on the quarter", () => {
    const w = brigCarrying();
    run(w, 240);
    expect(studding(w).length).toBeGreaterThan(0);
    issueOrder(w, { kind: "full-and-by" });
    const said = run(w, 900).filter((e) => e.type === "SailShifted");
    const words = said.map((e) => describeEvent(e, w)).join(" | ");
    expect(words).toMatch(/Taking in the studding sails, sir, now we're close-hauled: they'll not draw with the wind forward\./);
    expect(words).not.toMatch(/on the quarter/);
  }, 60_000);
});
