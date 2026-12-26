/** "What do you advise?" with the captain's own course in hand, off the cove by night (a playtest, 2026-12-26: "I intend to carry what serves her... The helm is yours", and nothing of the night's work). */
import { describe, expect, it } from "vitest";
import { pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";

describe("the master's advice while the captain steers", () => {
  it("is the next step of the night's service", () => {
    const w = pickupLevel(1), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" });
    execute(s, "darken ship"); execute(s, "set all plain sail"); execute(s, "steer north"); execute(s, "wait 3"); for (let i = 0; i < 4 && w.officers.inquiry; i++) execute(s, "no");
    const said = execute(s, "what do you advise?").join("\n");
    expect(said).toMatch(/cove/); expect(said).not.toMatch(/^Master: I intend/);
  });
});
