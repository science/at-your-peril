/**
 * The jolly boat coming home to a ship hove to with a little way on her (a newcomer's play, 2026-12-30): her place was on the ship's other side, and she pulled
 * straight for it, with the hull between. She lay against the larboard quarter for twenty-six minutes, and her people were told of as on their way back.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { norm180 } from "../../src/core/angles.ts";
import { putInWater } from "../../src/orders/boats.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { keptWorld } from "../support/kept.ts";

/** Hove to outside the bar in the dark, the cutter on the boat rope to windward or to leeward, or in nobody's way. */
const hoveTo = keptWorld(() => {
  const w = pilotsLevel(1), me = ours(w);
  w.t = (19 - 8) * 3600;
  w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore";
  Object.assign(me.ship, onTheLine(-3200, 0), { heading: 326, u: 1, v: 0 });
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  execute(s, "heave to"); execute(s, "wait 6");
  return w;
});
const leeOf = (w: World): 1 | -1 => (norm180(w.wind.meanDir - ours(w).ship.heading) > 0 ? -1 : 1);

/** How long she is in coming alongside (s), from so far ahead of the main mast and to leeward of it (m), the ship going at so many metres a second. */
function home(from: { x: number; lee: number }, rope: "windward" | "leeward" | null, way: number): number {
  const w = hoveTo(), me = ours(w), lee = leeOf(w), t0 = w.t;
  if (rope) {
    const y = (rope === "leeward" ? 1 : -1) * lee * 6;
    putInWater(w, "first-cutter", { vessel: "first-cutter", x: 0, y });
    me.boatRope = { vessel: "first-cutter", x: 0, y };
  }
  w.channel!.guide = { stage: "coming", want: "lie", ...bodyToWorld(me.ship, from.x, from.lee * lee) };
  while (w.channel!.guide!.stage === "coming" && w.t - t0 < 1200) { stepWorld(w); me.ship.u = Math.max(me.ship.u, way); }
  return w.t - t0;
}

describe("the jolly boat home to a ship with a little way on her", () => {
  for (const [what, from, rope] of [
    ["to windward of her, with the cutter in the weather berth", { x: 0, lee: -8 }, "windward"],
    ["on the weather quarter, with the cutter in the weather berth", { x: -60, lee: -40 }, "windward"],
    ["to leeward, with the cutter in the lee berth", { x: 0, lee: 30 }, "leeward"],
    ["right ahead", { x: 80, lee: 0 }, null],
    ["ahead, a cable and a half off, with the cutter in the weather berth", { x: 300, lee: 10 }, "windward"],
  ] as const) it(`${what}, she goes round the hull and is alongside within eight minutes`, () => {
    expect(home(from, rope, 0.34)).toBeLessThan(8 * 60);
  }, 60_000);

  it("with no way on her she is no longer about it than she was", () => {
    expect(home({ x: -60, lee: -40 }, "windward", -1)).toBeLessThan(3 * 60);
  }, 60_000);
});
