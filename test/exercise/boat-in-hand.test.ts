/**
 * T135 item 2 (the user's interview, 2026-12-20; the audit of the found-and-not-mended list): following the cutter, the
 * master kept sail for her speed, and when she freshened her way bearing away he fell astern of his station while the
 * hands made sail; overrunning it he slowed to two knots, and could not turn after her. Now he keeps sail in hand for her
 * (BOAT_IN_HAND_KN) and his steerage way (BOAT_STEERAGE_KN).
 */
import { describe, expect, it } from "vitest";
import { normalWay } from "../../src/exercise/par.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { BOAT_IN_HAND_KN, BOAT_STEERAGE_KN } from "../../src/crew/station.ts";
import { cloneWorld, stepWorld } from "../../src/orders/world.ts";

/** The master's own run of the boat trial at a seed: minutes out of station while she led. */
function offStation(seed: number): number {
  const w = cloneWorld(createTrial("boat", seed, { par: false }));
  const ex = w.exercise!;
  if (ex.kind !== "lead") throw new Error("the boat trial");
  w.officers.enabled = false;
  const way = normalWay(ex);
  way.begin(w);
  for (let i = 0; i < 20000 && !ex.progress.finished; i++) { stepWorld(w); way.step?.(w); }
  expect(ex.progress.finished).toBe(true);
  return ex.progress.offStation / 60;
}

describe("following the cutter, the master keeps sail in hand and his way (T135 item 2)", () => {
  it("at seed 3 he is out of his station a few minutes, not eight and a half", () => {
    expect([BOAT_IN_HAND_KN, BOAT_STEERAGE_KN]).toEqual([2, 3]);
    expect(offStation(3)).toBeLessThan(3);
  });
});
