/**
 * Nothing to do but wait for the friends' light: the first lieutenant says so, how long, and what might come before it, and
 * offers to call the captain (docs/review/where-the-night-goes.md, remedy 3).
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** Hove to a mile and a half off the cove at four in the afternoon, her place known, the master's own offer out of the way. */
function off(w: World = landingLevel(1, 29), autoPause: "normal" | "off" = "normal") {
  const cove = w.shorePlaces!.find((p) => p.id === "cove")!;
  Object.assign(ours(w).ship, { x: cove.x, y: cove.y + 1.5 * NAUTICAL_MILE });
  Object.assign(w.reckoned!, { x: ours(w).ship.x, y: ours(w).ship.y });
  w.levelOrders!.sent = true;
  w.officers.silenced.push("cables-unbent", "surf-counsel", "anchor-to-wait");
  ours(w).lights = "darkened";
  const s = createSession(w, { scenario: "landing", seed: 1, autoPause }), all: string[] = [];
  const say = (line: string) => { const out = execute(s, line).join("\n"); all.push(out); return out; };
  return { w, s, say, said: () => all.join("\n") };
}

const ASKS = /First lieutenant: There's nothing to do till their light, sir, at half past five, and that's an hour and a (?:quarter|half) off\..* I'd call you sooner for a strange sail, or if we can't keep her here\. Shall I call you when it shows\?/;

describe("nothing to do till the light", () => {
  it("lying where she should, he says how long it is, what might come first, and offers to call him", () => {
    const p = off();
    expect(p.say("wait 5")).toMatch(ASKS);
    expect(p.w.officers.inquiry?.kind).toBe("call-offered");
  });

  it.each(["yes", "next", "call me", "wait for the light"])("%s: time runs on to it", (answer) => {
    const p = off(); p.say("wait 5");
    const said = p.say(answer);
    expect(said).toMatch(/I'll call you the moment it shows/);
    expect(p.w.t).toBeGreaterThan(p.w.lanterns![0]!.from - 900);
    expect(p.w.officers.inquiry?.kind).not.toBe("call-offered");
  });

  it("something worth his notice stops the clock on the way, and answered, the wait goes on", () => {
    const p = off(); p.say("wait 5");
    p.w.officers.silenced = p.w.officers.silenced.filter((k) => k !== "cables-unbent"); // a question to come: the cables
    const first = p.say("yes");
    expect(first).toMatch(/cables are not bent/);
    expect(p.w.t).toBeLessThan(p.w.lanterns![0]!.from - 1800);
    p.say("no");
    expect(p.w.t).toBeGreaterThan(p.w.lanterns![0]!.from - 900);
  });

  it("told no he does not ask again that night", () => {
    const p = off(); p.say("wait 5");
    expect(p.say("no")).toMatch(/First lieutenant: .*We'll lie as we are, and I'll wait on your orders\./);
    for (let i = 0; i < 6; i++) p.say("wait 10");
    expect(p.said().match(/nothing to do till their light/g)).toHaveLength(1);
  });

  it("nor when the captain has said to wait for it of himself", () => {
    const p = off(); p.say("wait for the light");
    expect(p.said()).not.toMatch(/nothing to do till their light/);
  });

  it("nor with another question open or soon to be put, nor a sail order still in hand, nor three miles off", () => {
    const p = off(); p.w.officers.silenced = p.w.officers.silenced.filter((k) => k !== "cables-unbent");
    expect(p.say("wait 5")).toMatch(/cables are not bent/);
    const q = off(); q.say("steer north"); q.say("wait 5"); q.say("wait 5");
    expect(q.said()).not.toMatch(/nothing to do/);
    const r = off(); ours(r.w).ship.y += 2 * NAUTICAL_MILE; r.w.reckoned!.y += 2 * NAUTICAL_MILE; r.say("wait 5"); r.say("wait 5");
    expect(r.said()).not.toMatch(/nothing to do/);
  });

  it("at the pickup too, by the hours it wants there", () => {
    const p = off(pickupLevel(1)); p.say("wait 5"); p.say("wait 5");
    expect(p.said()).toMatch(/nothing to do till their light, sir, at eight, and that's [a-z ]+hours[a-z ]* off\. The tide turns about /);
  });

  it("at her anchor he speaks of her dragging, and says nothing till she is brought up", () => {
    const p = off(pickupLevel(1)); p.w.officers.silenced.push("buoy-offered", "leadsman-at-anchor");
    p.say("have the cables bent"); p.say("come to an anchor");
    for (let i = 0; i < 12 && p.w.officers.inquiry?.kind !== "call-offered"; i++) p.say(p.w.officers.inquiry ? "no" : "next");
    expect(p.said()).toMatch(/nothing to do till their light, .*I'd call you sooner for a strange sail, or if she drags\. Shall I call you/);
  });
});
