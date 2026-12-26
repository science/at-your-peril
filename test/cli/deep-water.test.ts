/** "Which way is the deep water?", asked with five fathoms under her (a playtest, 2026-12-26: not understood). The answer is a course that leads clear of the land. */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

describe("the way to the deep water", () => {
  it("off the cove it is to seaward, the pilot's to say with one aboard, and the master's without", () => {
    for (const pilot of [true, false]) {
      const w = landingLevel(1, 28, "flood", pilot ? { pilot: true } : undefined), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" }), cove = w.shorePlaces!.find((p) => p.id === "cove")!;
      const at = { x: cove.x, y: cove.y + 900 }; Object.assign(ours(w).ship, at); if (w.reckoned) Object.assign(w.reckoned, at);
      const said = execute(s, "which way is the deep water?").join("\n");
      expect(said).toMatch(pilot ? /Pilot: To the north[a-z-]*, Captain, by the chart/ : /Master: To the north[a-z-]*, sir, by the chart/);
      expect(said).toMatch(/\(steer north[a-z-]*\)/);
    }
  });
  it("and the boat may be sent with the order that hoists her out", () => {
    const w = pickupLevel(3), s = createSession(w, { scenario: "pickup", seed: 3, autoPause: "off" }); w.lanterns![0]!.answered = w.t; execute(s, "heave to"); execute(s, "wait 5");
    expect(execute(s, "hoist out the cutter and send her in for the passengers").join("\n")).toMatch(/Hoist out the cutter, aye aye, sir/);
  });
});
