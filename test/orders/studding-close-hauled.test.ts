/**
 * T128, part 3 (the user's UAT, 2026-12-19): studding sails set close-hauled. Under "all the sail she can carry" the
 * master began setting the studding sails with the wind on the quarter; the captain ordered "full and by", and the
 * hands went on setting them one by one for five minutes more, the wind before the beam: the master judges sail again
 * only when no sail work is in hand, and the studding sails took that long. When at last he took them in he said "now
 * we've the wind on the quarter", with the wind forward of the beam.
 *
 * The master judges again when the wind or her course changes, sail work in hand or not, against the plan the hands
 * are making; studding sails never stay set with the wind before the beam; and taken in, he says why: the wind has come
 * forward.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { isSet } from "../../src/ship/ship.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { brigCarrying } from "./support.ts";

const studding = (w: World) => ours(w).cls.sails.filter((s) => s.studding && isSet(ours(w).ship.sails[s.id]!)).map((s) => s.id);
const twaOf = (w: World) => norm180(200 - ours(w).ship.heading);

function run(w: World, seconds: number, each?: (w: World) => void): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) { out.push(...stepWorld(w)); each?.(w); }
  return out;
}

describe("studding sails with the wind forward of the beam (T128)", () => {
  it("full and by while they are going up: the master takes them in, and none is set with the wind before the beam two minutes on", () => {
    for (const seed of [1, 2, 3]) {
      const w = brigCarrying({ seed });
      run(w, 120);
      expect(ours(w).crew.sails.target, `seed ${seed}: setting them`).toBe("all sail");
      issueOrder(w, { kind: "full-and-by" });
      const said = run(w, 120).filter((e) => e.type === "SailShifted");
      let forward = 0;
      run(w, 600, (x) => { if (Math.abs(twaOf(x)) < 80 && studding(x).length) forward++; });
      expect(said.length, `seed ${seed}`).toBeGreaterThan(0);
      expect(forward, `seed ${seed}: seconds/2 with studding sails set and the wind before the beam`).toBe(0);
    }
  }, 120_000);

  it("he says the wind has come forward, not that it is on the quarter", () => {
    const w = brigCarrying();
    run(w, 240);
    expect(studding(w).length).toBeGreaterThan(0);
    issueOrder(w, { kind: "full-and-by" });
    const said = run(w, 180).filter((e) => e.type === "SailShifted");
    const words = said.map((e) => describeEvent(e, w)).join(" | ");
    expect(words).toMatch(/Taking in the studding sails, sir, now we're close-hauled: they'll not draw with the wind forward\./);
    expect(words).not.toMatch(/on the quarter/);
  }, 60_000);
});
