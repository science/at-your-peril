/** "Bare poles" given twice (the user's game played on, 2026-12-28): with no sail on her he said "All hands to make sail". */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";

describe("bare poles, ordered again", () => {
  it("sends nobody to make sail: the hands are at it, or there is none on her", () => {
    const s = createSession(SCENARIOS["demo"]!.create(1), { autoPause: "off" });
    expect(execute(s, "bare poles").join("\n")).toContain("All hands to shorten sail");
    expect(execute(s, "bare poles").join("\n")).toContain("The hands are at it now, sir: bare poles.");
    execute(s, "wait 20");
    execute(s, "wait 20");
    expect(execute(s, "bare poles").join("\n")).toContain("She has no sail on her now, sir: she's under bare poles.");
  });
});
