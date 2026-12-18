/**
 * "Call me at eight" and "wait until 20:00" (J6's UAT, finding 19, and mission-2-joined.md J7 5): time runs on to the
 * hour named, past the first lieutenant's reminders and the wind's reports, and stops before it only for trouble, an
 * officer's question or a call under the night orders.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { secondOfDay } from "../../src/core/clock.ts";

const QUIET = ["LevelReminder", "WindShift", "WindRising", "WindFalling"];

describe("call me at a time", () => {
  it("runs on to eight in the evening, stopping for nothing the night orders would not call him for", () => {
    const s = createSession(landingLevel(3), { scenario: "landing", seed: 3 });
    execute(s, "darken ship");
    const said = execute(s, "call me at eight");
    expect(said[0]).toBe("Officer of the watch: Aye aye, sir: I'll call you at eight o'clock, or sooner for anything in your night orders.");
    let out = said;
    for (let i = 0; i < 12 && secondOfDay(s.clock.world.t) < 20 * 3600 - 1; i++) {
      // Stopped short: never by a reminder or the wind's report.
      expect(QUIET).not.toContain(s.clock.interrupt?.type);
      // An officer's question is answered no; a call for orders, by asking again to be called.
      out = execute(s, s.clock.world.officers.inquiry ? "no" : "call me at eight");
    }
    expect(secondOfDay(s.clock.world.t)).toBe(20 * 3600);
    expect(out).toContain("Officer of the watch: Eight o'clock, sir, as you asked.");
  });

  it("says it is eight o'clock when it comes round", () => {
    const s = createSession(landingLevel(3), { scenario: "landing", seed: 3, autoPause: "off" });
    const out = execute(s, "wait until 17:00");
    expect(out).toContain("Officer of the watch: Five o'clock, sir, as you asked.");
    expect(secondOfDay(s.clock.world.t)).toBe(17 * 3600);
  });

  it("asks what time is meant by words that are no time", () => {
    const s = createSession(landingLevel(3), { scenario: "landing", seed: 3 });
    expect(execute(s, "call me at the change of the watch")).toEqual(["Officer of the watch: At what time, sir? (call me at eight, or wait until 20:00)"]);
  });
});
