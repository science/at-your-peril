/** Plain words of a third newcomer's play of mission 2 (2026-12-26), not understood then without the services. */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";

const night = (level: "landing" | "pickup") => {
  const s = createSession(level === "landing" ? landingLevel(1, 28, "flood", { pilot: true, rough: true }) : pickupLevel(1), { scenario: level, seed: 1, autoPause: "off" });
  return (l: string) => execute(s, l).join("\n");
};

describe("a third newcomer's plain words", () => {
  it.each(["wait until we are off the cove", "keep on for the cove", "no, keep on for the cove", "close the cove", "carry on to the cove"])("%s", (line) => {
    expect(night("landing")(line)).toMatch(/Make for the cove, aye aye, sir/);
  });
  it.each([["Renouf, will the surf go down tonight?", /surf|beach/], ["what's the weather going to do?", /The wind's/], ["Mr Lisle, what is the weather like?", /The wind's/]] as const)("%s", (line, answer) => {
    expect(night("landing")(line)).toMatch(answer);
  });
  it.each(["send the cutter in for them, oars muffled", "send the cutter in with muffled oars"])("at the pickup, %s", (line) => {
    const as = (l: string) => night("pickup")(l);
    expect(as(line)).toBe(as("send the cutter in"));
  });
  it("how they fared is asked of the passengers", () => { expect(night("pickup")("How did they fare ashore?")).toMatch(/They're ashore yet, sir/); });
  it("an hour that is no hour is still asked for", () => { expect(night("landing")("wait until teatime")).toMatch(/At what time, sir\?/); });
});
