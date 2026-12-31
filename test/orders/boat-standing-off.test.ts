/**
 * What is said of a boat of ours that will not come alongside for the way on the ship is true of where she lies when it is said (found while Jev was tried
 * as judge of the officers' choices, docs/review/officers-judged.md: "still standing by under our lee", said of a cutter miles off): under our lee only
 * when she is there; else how far off she is, and what keeps her from coming; and out of sight, only that we cannot see her.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import * as boats from "../../src/orders/boat-officer.ts";
import { BOAT_WAITING, noNearer } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { aimAbout } from "../../src/orders/kept.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { KNOT } from "../../src/core/units.ts";
import { away, cutter } from "../support/order-table.ts";

/** The ship at five knots to the north with the wind west (her lee is to starboard), the cutter coming back and standing off for her way; the captain has said no already. */
function standingOff(o: { m?: number; hour?: number } = {}) {
  const w = away("returning", null, { kn: 5, ...o }), s = createSession(w, { autoPause: "off" }), said: string[] = [];
  const say = (l: string): string => { const out = execute(s, l).join("\n"); said.push(out); return out; };
  /** Put at (x ahead, y to starboard) of the ship, moving with her. */
  const put = (x: number, y: number): void => { const me = ours(w).ship; Object.assign(cutter(w)!.ship, { ...bodyToWorld(me, x, y), heading: me.heading, u: me.u, v: 0 }); };
  return { w, say, put, all: () => said.join("\n") };
}
/** The master's reminder come due with her at this place: the words of it. */
function reminded(x: number, y: number, o: { hour?: number; stuck?: number } = {}): string {
  const g = standingOff({ m: 926, ...o });
  g.say("wait 1");
  const bo = boats.officerOf(g.w)!;
  expect(bo.standingOff).toBe(true);
  g.w.officers.inquiry = null;
  g.put(x, y);
  bo.standingSince = g.w.t - BOAT_WAITING;
  if (o.stuck) Object.assign(aimAbout(g.w, "first-cutter")!, { best: 10, moved: g.w.t - o.stuck });
  return g.say("wait 1").split("\n").find((l) => /Master: .*cutter/.test(l)) ?? "";
}

describe("the first word of it", () => {
  it("half a mile off, she is coming back and so far off, and not under our lee", () => {
    const g = standingOff({ m: 926 });
    g.say("wait 1");
    expect(g.all()).toMatch(/The cutter's coming back, sir, and is [a-z -]+ cables off: she'll not come alongside while we have this way on\./);
    expect(g.all()).not.toMatch(/under our lee/);
  });
});

describe("the master's reminder", () => {
  it("under our lee, says so", () => {
    expect(reminded(-20, 50)).toMatch(/The cutter's still standing by under our lee, sir: we have [a-z -]+ knots of way on\. Shall we heave to, sir\?/);
  });

  it("close by and not to leeward, says close by", () => {
    expect(reminded(-20, -80)).toMatch(/The cutter's still standing by close to us, sir: we have [a-z -]+ knots of way on\. Shall we heave to/);
  });

  it("off, says how far, and what keeps her from coming alongside", () => {
    expect(reminded(-1249, 0)).toMatch(/The cutter's still coming back to us, sir, and is (six|seven|eight) cables off: we have [a-z -]+ knots of way on, and she'll not come alongside with more than (?:three|two and a half|two)\. Shall we heave to/);
  });

  it("off, and no nearer these ten minutes, says that she is not gaining on us", () => {
    expect(reminded(-1249, 0, { stuck: 600 })).toMatch(/The cutter's (six|seven|eight) cables off, sir, and has got no nearer these (ten|eleven) minutes: we have [a-z -]+ knots of way on\. Shall we heave to/);
  });

  it("out of sight by night, says no more than that we cannot see her", () => {
    const words = reminded(-9000, 0, { hour: 23 });
    expect(words).toMatch(/The cutter's not back, sir, and we can't see her: we have [a-z -]+ knots of way on, and she'll not come alongside with more than (?:three|two and a half|two)\. Shall we heave to/);
    expect(words).not.toMatch(/off|lee/);
  });
});

describe("asked of her again, or read among the orders in hand", () => {
  const orders = (w: World, x: number, y: number, put: (x: number, y: number) => void, say: (l: string) => string): { orders: string; recalled: string } => {
    put(x, y);
    w.officers.inquiry = null;
    aimAbout(w, "first-cutter")!.own = undefined; // as if the captain had ordered it
    return { orders: say("orders"), recalled: say("recall the cutter") };
  };

  it("she has come back only when she is by us", () => {
    const g = standingOff({ m: 926 });
    g.say("wait 1");
    const near = orders(g.w, -20, 50, g.put, g.say);
    expect(near.orders).toMatch(/she is standing by till the way is off us/);
    expect(near.recalled).toMatch(/She's come back, sir, and is standing by/);
    const far = orders(g.w, -1249, 0, g.put, g.say);
    expect(far.orders).toMatch(/she is on her way, and will not come alongside till the way is off us/);
    expect(far.recalled).toMatch(/She's on her way back to us already, sir, and is (six|seven) cables off: she'll not come alongside while we've this way on\.\nMaster: .*Shall we heave to, sir\?/);
  });

  it("out of sight, nobody says that she gains on us", () => {
    const g = standingOff({ m: 926, hour: 23 });
    g.say("wait 1");
    const lost = orders(g.w, -9000, 0, g.put, g.say);
    expect(lost.orders).toMatch(/she is out of sight/);
    expect(lost.recalled).toMatch(/She has her orders to come back, sir, but we can't see her/);
  });
});

it("long in coming and out of sight, the first lieutenant says so, and does not say how she does or offer to run down to her", () => {
  const w = away("returning", null, { m: 926, hour: 23 }), s = createSession(w, { autoPause: "off" });
  execute(s, "wait 1");
  Object.assign(cutter(w)!.ship, { x: 9000, y: -9000 });
  Object.assign(aimAbout(w, "first-cutter")!, { best: 10, moved: w.t - 600 });
  const f = noNearer(w, "first-cutter")!;
  expect(f.proposal).toBeNull();
  expect(inquiryWords(f, w)).toBe("The cutter should be coming back to us, sir, and we can't see her.");
});

it("out of sight and way on the ship, he asks to heave to for her, and not once he has been told to (the pickup played, 2026-12-30)", () => {
  const w = away("returning", null, { m: 926, hour: 23 }), s = createSession(w, { autoPause: "off" });
  execute(s, "wait 1");
  Object.assign(cutter(w)!.ship, { x: 9000, y: -9000 });
  Object.assign(aimAbout(w, "first-cutter")!, { best: 10, moved: w.t - 600 });
  ours(w).ship.u = 3 * KNOT; ours(w).crew.manoeuvre = null;
  expect(noNearer(w, "first-cutter")!.proposal).toEqual({ kind: "heave-to" });
  issueOrder(w, { kind: "heave-to" });
  expect(noNearer(w, "first-cutter")).toBeNull();
});

it("under our lee is within a cable, and to leeward", () => {
  const g = standingOff();
  const at = (x: number, y: number): boolean => { g.put(x, y); return boats.underOurLee(g.w, cutter(g.w)!); };
  expect([at(-20, 50), at(0, 150), at(-20, -50), at(0, 400), at(-1249, 60)]).toEqual([true, true, false, false, false]);
  expect(ours(g.w).ship.u).toBeCloseTo(5 * KNOT, 1);
});
