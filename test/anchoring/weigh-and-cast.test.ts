/**
 * Weighed with no course given (T234, found in T223 and T232, 2026-12-25). The anchor came up and she lay head to wind gathering sternway, or, sail ordered alone, paid off of herself and ran at
 * five knots into the shoals with nobody conning her. The master asks as soon as she is free of the ground, and casts her at a word.
 */
import { describe, expect, it } from "vitest";
import { rideFor, riding } from "./support.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { toKnots } from "../../src/core/units.ts";
import { norm180 } from "../../src/core/angles.ts";

const ASKED = /Master: She's free of the ground, sir, head to wind, and no course given\. Shall I cast her on the (larboard|starboard) tack(?:, clear of the land,)? and get her under way, sir\?/;
function weighed(then: string[] = []) {
  const { w, v } = riding({ windKn: 12, scope: 5 }); rideFor(w, 5);
  const s = createSession(w, { autoPause: "off" }), say = (l: string) => execute(s, l).join("\n");
  say("weigh anchor"); let said = "";
  for (let i = 0; i < 90 && !/a-weigh/.test(said); i++) said = say("wait 1");
  for (const l of then) said += `\n${say(l)}`;
  return { w, v, say, said };
}

describe("free of the ground with no course given", () => {
  it("the master asks at once, naming the tack; yes, and she is under way on it", () => {
    const p = weighed(), tack = ASKED.exec(p.said)?.[1]; expect(tack, p.said).toBeDefined();
    p.say("yes"); for (let i = 0; i < 12; i++) p.say("wait 1");
    expect(toKnots(p.v.ship.u)).toBeGreaterThan(2); expect(norm180(p.w.wind.meanDir - p.v.ship.heading) > 0 ? "starboard" : "larboard").toBe(tack);
  });

  it("no, and he does not ask again while she lies so", () => {
    const p = weighed(); p.say("no"); let said = ""; for (let i = 0; i < 6; i++) said += p.say("wait 1"); expect(said).not.toMatch(ASKED);
  });

  it("a course given instead gets her under way, and nothing more is asked", () => {
    const p = weighed(["steer south"]); let said = ""; for (let i = 0; i < 8; i++) said += p.say("wait 1");
    expect(said).not.toMatch(ASKED); expect(toKnots(p.v.ship.u)).toBeGreaterThan(1);
  });
});

/** The lugger's night played by a captain who does as he is told (2026-12-28): he slipped as advised, and she drifted a mile and more under bare poles, and nobody spoke of it. */
describe("free of her cable with no course given", () => {
  const FREE = /Master: She's free of her cable, sir,(?: head to wind,)? and no course given\. Shall I cast her on the (larboard|starboard) tack(?:, clear of the land,)? and get her under way, sir\?/;
  const adrift = (order: string) => { const { w, v } = riding({ windKn: 12, scope: 5 }); rideFor(w, 5); const s = createSession(w, { autoPause: "off" }), say = (l: string) => execute(s, l).join("\n"); return { w, v, say, said: [order, "wait 1", "wait 1"].map(say).join("\n") }; };

  it.each(["slip the cable", "cut the cable"])("%s: the master asks as he does when she is weighed; yes, and she is under way", (order) => {
    const p = adrift(order); expect(p.said).toMatch(FREE);
    p.say("yes"); for (let i = 0; i < 12; i++) p.say("wait 1");
    expect(toKnots(p.v.ship.u)).toBeGreaterThan(2);
  });

  it("no, and he does not ask again while she lies so", () => {
    const p = adrift("slip the cable"); p.say("no"); let said = ""; for (let i = 0; i < 6; i++) said += p.say("wait 1"); expect(said).not.toMatch(FREE);
  });

  it("the cable parted: he asks then too", () => {
    const { w, v, a } = riding({ windKn: 12, scope: 5 }); rideFor(w, 5); a.wear = 0.9; a.out = 20;
    const s = createSession(w, { autoPause: "off" }); w.wind.meanSpeed *= 4; let said = "";
    for (let i = 0; i < 40 && a.where === "down"; i++) said += execute(s, "wait 1").join("\n");
    expect(a.where).toBe("lost"); w.wind.meanSpeed /= 4; said += execute(s, "wait 1").join("\n");
    expect(v.weighedAt).toBeDefined(); expect(said).toMatch(FREE);
  });
});
