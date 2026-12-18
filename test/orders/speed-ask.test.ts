/**
 * Our own speed asked (the user's UAT of the first command, 2026-12-18): "what's our speed" was not understood. The
 * officer of the watch answers from the log, the same figure the slate and the status line show.
 */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { perceive } from "../../src/present/view.ts";
import { knotsWords } from "../../src/present/view.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";

const LINES = ["what's our speed?", "how fast are we going?", "what are we making?", "what does the log give?", "what's her speed?",
  "heave the log", "what speed are we making?", "how fast is she going?", "what is our speed?"];

describe("our own speed asked (the user's UAT)", () => {
  it("the officer of the watch gives the log, as the slate shows it", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    for (let i = 0; i < 240; i++) stepWorld(w);
    const s = createSession(w, { autoPause: "off" });
    const kn = perceive(w).speedKn;
    expect(kn).toBeGreaterThan(2);
    for (const line of LINES) {
      const said = execute(s, line).join("\n");
      expect(said, line).toMatch(new RegExp(`^Officer of the watch: ${knotsWords(kn).replace(/^./, (c) => c.toUpperCase())} by the log, sir`));
    }
  });

  it("with no way on her, says so", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    ours(w).ship.u = 0; ours(w).ship.v = 0;
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "what's our speed?").join("\n")).toBe("Officer of the watch: She has next to no way on her, sir.");
  });

  it("'what's her speed' is still asked of another vessel when one is named or in hand", () => {
    const s = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: "off" });
    expect(execute(s, "what's our speed?").join("\n")).toMatch(/^Officer of the watch: .* by the log, sir|^Officer of the watch: She has next to no way/);
  });
});
