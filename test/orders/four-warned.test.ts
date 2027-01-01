/**
 * The four aboard yet, and the captain's "no" given to the question whether they go down into a boat: nobody spoke of them again for an hour and three quarters, and then to say that there was no landing them (an
 * independent player's nights, 2027-01-01). One plain warning while there is time for one trip with them, and no second; and what he would advise is for where she lies.
 */
import { describe, expect, it } from "vitest";
import { execute } from "../../src/cli/session.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { lastForFour, soldiersOf, tooLateForFour } from "../../src/orders/ferry.ts";
import { AS_YOU_SEND, leaveWanted } from "../../src/orders/kergoat-leave.ts";
import { landsAfter } from "../../src/crew/boats.ts";
import { onErrand } from "../../src/orders/landing.ts";
import { fourStay } from "../../src/orders/seats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { at, four, lightAnswered, sessionOf } from "../support/pool.ts";
import { CUTTER, JOLLY, LAUNCH, threeInTow } from "../support/three-in-tow.ts";

const WARNING = /The four are aboard yet, sir, and there's time to land them but no time to lose/;
/** In the pool at ten minutes to six, their light answered, the soldiers on the beach, and the captain having said no of the four, once or for good. */
const refused = keptWorld(() => { const w = threeInTow(); w.t = at(17, 52); lightAnswered(w); soldiersOf(w)!.place = "cove"; return w; });
function night(quite: boolean, first?: string) {
  const w = refused(), s = sessionOf(w), said: { t: number; line: string }[] = [];
  execute(s, "wait 0.1"); w.officers.silenced.push("boat-idle"); fourStay(w, CUTTER, quite); // their light seen first: it gives him leave to ask again
  const say = (l: string) => { const r = execute(s, l).join("\n"); said.push({ t: w.t, line: r }); return r; };
  if (first) say(first);
  const on = (till: number) => { while (w.t < till) { say("wait 0.5"); if (leaveWanted(w)) say(AS_YOU_SEND); } };
  /** The same by leaps, for a night in which no boat goes: what he says of the time is by the clock. */
  const leap = (till: number) => { while (w.t < till) { say("wait 0.5"); w.t += 120; } };
  return { w, say, leap, said, on, warned: () => said.filter((x) => WARNING.test(x.line)) };
}
const goIn = (w: World) => !!landsAfter(ours(w).boats) || onErrand(w, "land");

describe("the four, refused and still aboard", () => {
  it.each([false, true])("he warns once, with time for one trip yet (told no for good: %s)", (quite) => {
    const n = night(quite); n.leap(at(19, 25));
    expect(n.warned(), n.said.map((x) => x.line).join("\n")).toHaveLength(1);
    const { t, line } = n.warned()[0]!; expect(line).toMatch(/We've no other night for it\. Are they to go in with the cutter\? \(land the passengers at the cove\)/);
    n.w.t = t; expect(tooLateForFour(n.w, CUTTER, 4)).toBe(false); expect(lastForFour(n.w, 4, CUTTER).by - t).toBeGreaterThan(600);
  });
  it("next waits for his answer to it", () => {
    const n = night(false); while (!n.warned().length && n.w.t < at(19)) n.say("wait 0.5");
    const t = n.w.t; n.say("next"); expect(n.say("next")).toMatch(/I must have a yes or a no to this, sir\. The four are aboard yet/); expect(n.w.t).toBe(t);
    n.say("no"); expect(n.say("next")).not.toMatch(/The four are aboard yet/); expect(n.w.t).toBeGreaterThan(t);
  });
  it("yes sends them, and they are landed", () => {
    const n = night(false); while (!n.warned().length && n.w.t < at(19)) n.say("wait 0.5");
    n.say("yes"); n.say("wait 1"); expect(goIn(n.w)).toBe(true);
    for (let i = 0; i < 75 && four(n.w).where !== "ashore"; i++) n.on(n.w.t + 60); expect(four(n.w).where).toBe("ashore");
  });
  it("no is the end of it", () => {
    const n = night(false); while (!n.warned().length && n.w.t < at(19)) n.say("wait 0.5");
    n.say("no"); n.leap(at(19, 25)); expect(n.warned()).toHaveLength(1); expect(goIn(n.w)).toBe(false);
  });
  it("the cutter away for the soldiers, he names a boat that lies here", () => {
    const n = night(true, "send the cutter for the soldiers"); while (!n.warned().length && n.w.t < at(19)) { n.say("wait 0.5"); if (leaveWanted(n.w)) n.say(AS_YOU_SEND); }
    const line = n.warned()[0]!.line, boat = /\(send the passengers in the (jolly boat|launch)\)/.exec(line)?.[1]; expect(boat, line).toBeTruthy();
    n.say("yes"); n.say("wait 6"); const v = boatVessel(n.w, boat === "launch" ? LAUNCH : JOLLY); expect(v).toBeTruthy(); expect(goIn(n.w) || four(n.w).where !== "ship").toBe(true);
  });
});
describe("what would you advise?", () => {
  it("in the pool, he does not say that she is to be taken in by the pilot's marks", () => {
    const n = night(true, "send the cutter for the soldiers"); n.on(n.w.t + 60); const said = n.say("what would you advise?");
    expect(said).not.toMatch(/pilot's marks|before the light goes/); expect(said).toMatch(/passengers|four/);
  });
});
