/** "A mile off the cove" with no bearing given (two playtests, 2026-12-26: not understood) is a mile to seaward of it. And three more plain orders of theirs. */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

const night = () => { const w = landingLevel(1, 28, "flood", { pilot: true, rough: true }), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" }); return { w, say: (l: string) => execute(s, l).join("\n") }; };

describe("a distance off a place", () => {
  it.each([["make for a mile off the cove", 1], ["take us a mile off the cove", 1], ["lie a mile and a half off the cove", 1.5], ["heave to two miles off the cove", 2], ["bring us within a mile of the cove", 1]])("%s", (line, nm) => {
    const { w, say } = night(); expect(say(line)).toMatch(/Make for .+ north of the cove, aye aye, sir/);
    expect(ours(w).order!.spec).toMatchObject({ kind: "make-for", target: "cove", off: { bearing: 0, nm } });
  });
  it("a bearing given is kept", () => {
    const { w, say } = night(); say("take us a mile northeast of the cove"); expect(ours(w).order!.spec).toMatchObject({ off: { bearing: 45, nm: 1 } });
  });
  it("and the cove itself is still the cove", () => { const { w, say } = night(); say("make for the cove"); expect(ours(w).order!.spec).not.toHaveProperty("off"); });
});

describe("other plain words of the playtests", () => {
  it.each([["take in the sails", /bare poles/], ["can we anchor here?", /by the chart|on the arming/], ["ask Renouf about the tide", /Pilot: .*The tide sets/s], ["how far off can they see us from the cliffs?", /First lieutenant: /]])("%s", (line, said) => { expect(night().say(line)).toMatch(said); });
});
