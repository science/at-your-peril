/**
 * A boat with no orders while there are men on the beach: her question holds "next" till it is answered, and one that lies alongside manned is spoken of once (an independent player's nights, 2027-01-01: the second
 * "next" ran on fifty-six minutes with the cutter idle, and the launch lay manned for an hour and was never offered).
 */
import { describe, expect, it } from "vitest";
import { execute } from "../../src/cli/session.ts";
import { onBeach, soldiersOf } from "../../src/orders/ferry.ts";
import { AS_YOU_SEND, leaveWanted } from "../../src/orders/kergoat-leave.ts";
import { keptWorld } from "../support/kept.ts";
import { at, four, lightAnswered, sessionOf } from "../support/pool.ts";
import { LAUNCH, lies, threeInTow, works } from "../support/three-in-tow.ts";

/** The four ashore at five o'clock, the jolly boat at it, and the launch hauled up and manned by order. */
const begun = keptWorld(() => {
  const w = threeInTow(), s = sessionOf(w); w.t = at(17, 0); lightAnswered(w);
  Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
  execute(s, "send the jolly boat for the soldiers"); execute(s, "man the launch"); execute(s, "wait 3");
  return w;
});
const played = () => {
  const w = begun(), s = sessionOf(w), say = (l: string) => execute(s, l).join("\n"), asks = () => w.officers.inquiry?.kind === "boat-idle" && w.officers.inquiry.facts.name === "launch";
  const on = (minutes: number) => { let n = 0, was = asks(); for (let i = 0; i < minutes * 2; i++) { say("wait 0.5"); if (leaveWanted(w)) say(AS_YOU_SEND); if (asks() && !was) n++; was = asks(); } return n; };
  const till = () => { for (let i = 0; i < 30 && !asks(); i++) on(0.5); expect(asks()).toBe(true); };
  return { w, say, on, till, asks };
};

describe("the launch alongside and manned, with no orders", () => {
  it("is spoken of when she has lain so a few minutes, and next does not run past it", () => {
    const { w, say, till } = played(); expect(lies(w, LAUNCH)).toBe(true); till();
    const t = w.t; expect(say("next")).toMatch(/The launch has no orders/);
    for (let i = 0; i < 2; i++) expect(say("next")).toMatch(/I must have a yes or a no to this, sir\. The launch has no orders, and there are men on the beach yet/);
    expect(w.t).toBe(t); say("yes"); say("wait 3"); expect(works(w, LAUNCH)).toBe(true);
  });
  it("and no more after a no", () => {
    const { w, say, till, on } = played(); till(); say("no"); expect(on(30)).toBe(0); expect(onBeach(w)).toBeGreaterThan(0); expect(works(w, LAUNCH)).toBe(false);
  });
  it("kept alongside by his order, she is not spoken of", () => { const { say, on } = played(); say("keep the launch alongside"); expect(on(20)).toBe(0); });
});
