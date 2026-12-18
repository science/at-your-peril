/**
 * The cutter stove at the pickup (pickup seed 6 under the master, measured 2026-12-18): hoisted out with way on, she was
 * dashed against the side. The first lieutenant went on asking to "hoist out the cutter" every twenty minutes, and the
 * order to take them off sent the stove cutter, though the jolly boat and the second cutter were aboard and sound.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { pickupStep } from "../../src/orders/pickup-aims.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { ours } from "../../src/orders/world.ts";

describe("the cutter stove, another boat goes", () => {
  for (const [name, make, step] of [["the pickup", pickupLevel, pickupStep], ["the landing", landingLevel, landingStep]] as const) {
    it(`${name}: the first lieutenant asks to hoist out a boat that will swim, not the stove cutter`, () => {
      const w = make(3);
      ours(w).boats.boats["first-cutter"]!.stage = "stove";
      w.lanterns![0]!.answered = w.t;
      const s = step(w)!;
      expect(s.remind).not.toMatch(/the cutter/);
      // Not the launch, kept for laying out the anchors, while a lighter boat is aboard.
      expect(s.remind).toMatch(/shall we hoist out the (jolly boat|second cutter) .*\(hoist out the (jolly boat|second cutter)\)/);
      expect(s.aim).not.toMatch(/the cutter/);
    });
  }

  it("the pickup: hoisted out, the other boat is sent at the plain order to take them off", () => {
    const w = pickupLevel(3), s = createSession(w, { autoPause: "off" });
    ours(w).boats.boats["first-cutter"]!.stage = "stove";
    w.lanterns![0]!.answered = w.t;
    execute(s, "heave to");
    execute(s, "wait 5");
    const boat = /hoist out the ([a-z ]+)\)/.exec(pickupStep(w)!.remind!)![1]!;
    execute(s, `hoist out the ${boat}`);
    execute(s, "wait 10");
    const said = execute(s, "take off the shore party").join(" ");
    expect(said).not.toMatch(/stove/);
    expect(said).toMatch(/^First lieutenant: Take off .+ aye aye, sir/);
  });
});
