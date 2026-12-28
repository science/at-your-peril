/**
 * "Wait for the light", given while the master takes her to the cove (a third newcomer's play of mission 2, 2026-12-26): she was hove to where she was, two miles and a half off, and
 * drifted out to five in near four hours, the evening's tide gone. On the way to the place where the light is to be seen, he goes on to it, and waits there.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

/** The landing half an hour before the light is due, and the clock stopping when it shows: the wait is for minutes, not from four o'clock and on through the evening. */
const off = () => {
  const w = landingLevel(1, 28, "flood", { rough: true }), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "normal" });
  w.t = w.lanterns![0]!.from - 1800; w.sky = undefined;
  return { w, v: ours(w), say: (l: string) => execute(s, l).join("\n") };
};
const sent = () => { const p = off(); p.say("make for the cove"); p.say("wait 5"); while (p.w.officers.inquiry) p.say("no"); expect(p.v.order?.spec.kind).toBe("make-for"); return p; };

describe("waiting for the light on the way to the cove", () => {
  it.each(["wait for the light", "wait for their signal"])("%s: he goes on for the cove, and says so", (line) => {
    const p = sent(), said = p.say(line);
    expect(said).toMatch(/we'll go on for the cove, and watch for their light/);
    expect(said).not.toMatch(/Heave to/);
    expect(p.v.order?.spec.kind).toBe("make-for"); // and he is going on for it still when the clock next stops
  });
  it.each(["wait here for the light", "stop here and wait for the light", "heave to and wait for the light"])("%s: she lies where she is", (line) => {
    const p = sent(), said = p.say(line);
    expect(said).toMatch(/Heave to/i);
    expect(p.v.order?.spec.kind).not.toBe("make-for");
  });
  it("on no such errand, she is hove to as before", () => {
    const p = off(); p.say("steer north"); p.say("wait 5"); while (p.w.officers.inquiry) p.say("no");
    expect(p.say("wait for the light")).toMatch(/Heave to/i);
  });
});
