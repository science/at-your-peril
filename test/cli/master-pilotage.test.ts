/**
 * The master's own pilotage into the cove (J7 4, the coordinator's measure: "If the master's own pilotage strands her at
 * any seed, that's a fault to fix before landing"). The night by "make for the cove", every question of his answered
 * yes, as a captain who takes his advice. Found at the pickup, seed 1: standing off the shoal, he asked "Shall we heave
 * to?" and, told yes, undid his own stand-off; back and forth until she touched at 19:54.
 */
import { describe, expect, it } from "vitest";
import { pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

describe("the master's own pilotage to the cove", () => {
  it("at the pickup, seed 1, taking every offer of his, she does not take the ground before nine", () => {
    const w = pickupLevel(1), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "normal" });
    const say = (line: string) => { execute(s, line); if (w.officers.inquiry) execute(s, "yes"); };
    say("darken ship");
    while (w.t < 11 * 3600) say("wait 10");
    say("make for the cove");
    let touched: number | null = null;
    while (w.t < 13 * 3600 && touched === null) { say("wait 2"); if (ours(w).ship.aground) touched = w.t; }
    expect(touched).toBeNull();
  });
});
