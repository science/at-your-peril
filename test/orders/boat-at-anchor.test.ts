/**
 * A boat coming back to a ship at anchor in a stream (the agent's UAT, 2026-12-19: the night raid at Erquy, anchored
 * head to a two-knot tide, "she'll not come up with us while we have this way on"). At anchor the way through the
 * water is the tide running past her, which no order of the captain's takes off: the officer says so.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { letGo, tackleOf } from "../../src/orders/anchors.ts";
import { awayBoat, recallBoat } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { KNOT } from "../../src/core/units.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const run = (w: World, seconds: number, until?: (es: GameEvent[]) => boolean) => {
  const all: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) { const es = stepWorld(w); all.push(...es); if (until?.(es)) break; }
  return all;
};

describe("a boat coming back to her at anchor in a stream", () => {
  it("is told as kept off by the tide, not by way the captain could take off", () => {
    const w = landingLevel(3), v = ours(w);
    delete w.coast!.streams; // the current below is this test's own, not the shore's added to it (T224)
    expect(hoistOut(w).ok).toBe(true);
    run(w, 600, (es) => es.some((e) => e.type === "BoatHoistedOut"));
    tackleOf(v)[0]!.bent = true;
    expect(letGo(w, v, tackleOf(v)[0]!.id, 7 * depthAt(w, v.ship)).ok).toBe(true);
    run(w, 900);
    expect(awayBoat(w).ok).toBe(true);
    run(w, 600);
    w.current = { east: 2.5 * KNOT, north: 0 };
    run(w, 600);
    expect(recallBoat(w)).toEqual({ ok: true });
    const told = run(w, 3600, (es) => es.some((e) => e.type === "BoatStandingOff")).filter((e) => e.type === "BoatStandingOff");
    expect(told).toHaveLength(1);
    const said = describeEvent(told[0]!, w);
    expect(said).toMatch(/tide/);
    expect(said).not.toMatch(/this way on/);
  });
});
