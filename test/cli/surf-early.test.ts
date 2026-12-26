/**
 * At the pickup the surf was judged by daylight, three hours before the boat could go in (T235; found in T224, 2026-12-25). The master says what he sees and that it may change;
 * the officers give their judgement, and the first lieutenant asks his question, when the friends' light is all but due.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** The pickup, the ship a mile and a half off the cove at an hour before or after the light is due (s), with this much sea (m). */
const off = (after: number, sea: number) => {
  const w: World = pickupLevel(1, 6), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" }), cove = w.shorePlaces!.find((p) => p.id === "cove")!;
  w.t = w.lanterns![0]!.from + after; w.sky = undefined;
  ours(w).ship.x = cove.x; ours(w).ship.y = cove.y + 1500;
  w.sea.waveHeight = sea;
  return { w, said: execute(s, "wait 1").join("\n") };
};

describe("the surf at the pickup, seen before it matters", () => {
  it("by daylight the master says what he sees and that he will look again; nobody judges it, and nothing is asked", () => {
    const { w, said } = off(-3 * 3600, 3);
    expect(said).toMatch(/As it is now I'd not send a boat in, but there are three hours for it to go down before their light's due\. I'll look again then\./);
    expect(w.service!.surfTold).toBeUndefined(); expect(w.officers.inquiry?.kind).not.toBe("surf-counsel");
    const fair = off(-3 * 3600, 0.5);
    expect(fair.said).toMatch(/A boat could go in as it is now, but there are three hours yet before their light's due\. I'll look again then\./);
    expect(fair.said).not.toMatch(/It's not good, sir, but it can be done/);
  });

  it("he says it once, and judges it when the light is all but due", () => {
    const { w } = off(-3 * 3600, 0.5), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" });
    expect(execute(s, "wait 1").join("\n")).not.toMatch(/three hours/);
    w.t = w.lanterns![0]!.from - 20 * 60;
    expect(execute(s, "wait 1").join("\n")).toMatch(/It's not good, sir, but it can be done/); expect(w.service!.surfTold).toBe(true);
  });

  it("too much for the boat, he is asked what he would do and gives his own opinion; what now is his word awaited; and when it has gone down the first lieutenant says so, once", () => {
    const { w } = off(-10 * 60, 3), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" }), say = (l: string) => execute(s, l).join("\n");
    say("wait 1"); expect(w.service!.surfTold).toBe(true);
    expect(say("what would you advise?")).toMatch(/I'd not send her as it is, sir\. I'd lie off and watch it/);
    expect(say("what now?")).toMatch(/We're waiting for your word, sir: whether to risk the boat, or come back tomorrow\./);
    w.sea.waveHeight = 2.4; expect(say("what would you advise?")).toMatch(/It's lower than it was when I first spoke of it/);
    w.sea.waveHeight = 0.5; const eased = say("wait 1");
    expect(eased).toMatch(/The sea's gone down, sir\. The cutter could be run in now/); expect(say("wait 1")).not.toMatch(/The sea's gone down/);
  });

  it("two lights shown toward the shore with his question open are the answer to it", () => {
    const w = landingLevel(1, 28, "flood", { rough: true }), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" }), l = w.lanterns![0]!, cove = w.shorePlaces!.find((p) => p.id === "cove")!;
    ours(w).ship.x = cove.x; ours(w).ship.y = cove.y + 1500; w.sky = undefined; w.t = l.from + 1;
    for (let i = 0; i < 40 && (w.officers.inquiry?.kind !== "surf-counsel" || l.watch?.reported === undefined); i++) execute(s, "wait 1");
    expect(w.officers.inquiry?.kind).toBe("surf-counsel");
    expect(execute(s, "show two lights").join("\n")).toMatch(/Two lights toward the shore, aye aye, sir: not tonight, tomorrow/);
    expect(w.officers.inquiry).toBeNull(); execute(s, "wait 5"); expect((w.officers.inquiry as { kind: string } | null)?.kind).not.toBe("surf-counsel");
  });
});
