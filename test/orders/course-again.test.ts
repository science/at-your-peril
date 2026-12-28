/**
 * Turned from a danger, and brought back (a newcomer's play of mission 2, 2026-12-28: a yes to "shall we put her about?", and she stood out to sea
 * till midnight, thirty-seven miles, with nobody saying a word). Once she is clear, he who turned her says so, and asks to go back to what was ordered.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createObject } from "../../src/objects/objects.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { shoalStop } from "../../src/orders/shoal-stop.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea } from "./support.ts";

const HOUR = 3600;
const isAgain = (e: GameEvent) => (e.type === "Inquiry" || e.type === "Remark") && e.data!.kind === "course-again";

/** Run on: every other question answered `others`; until he speaks of going back, or the time is out. */
function untilAgain(w: World, seconds: number, others: "yes" | "no" = "no"): GameEvent | undefined {
  for (let i = 0; i < seconds * 2; i++) {
    const hit = stepWorld(w).find(isAgain);
    if (hit) return hit;
    if (w.officers.inquiry) { const spec = answerInquiry(w, others); if (spec) issueOrder(w, spec); }
  }
  return undefined;
}
const yes = (w: World) => issueOrders(w, [answerInquiry(w, "yes")!]);

/** Two miles and a half off the cove, making for it, and put about by the lead. */
function putAbout(): World {
  const w = landingLevel(4, 29), v = ours(w);
  Object.assign(v.ship, { x: 0, y: 4600, heading: 180, u: 4 * KNOT });
  Object.assign(w.reckoned!, { x: 0, y: 4600 });
  issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
  expect(shoalStop(w, [{ t: w.t, type: "Sounding", significance: 1, data: { fathoms: 3 } }])).toHaveLength(1);
  return w;
}

describe("put about by the lead, making for the cove", () => {
  it("within a mile he says she is clear, and asks to make for it; and a yes does it", () => {
    const w = putAbout(), at = { ...reckonedOf(w) }, hit = untilAgain(w, HOUR)!;
    expect(hit?.type).toBe("Inquiry");
    expect(hit.data!.proposal).toMatchObject({ kind: "make-for", target: "cove" });
    expect(describeEvent(hit, w)).toMatch(/^Master: We're clear of the shoal water, sir, and she's standing [a-z -]+\. Shall we make for the cove, sir\?$/);
    const r = reckonedOf(w);
    expect(Math.hypot(r.x - at.x, r.y - at.y)).toBeLessThan(NAUTICAL_MILE);
    yes(w);
    expect(ours(w).order?.spec).toMatchObject({ kind: "make-for", target: "cove" });
  });
  it("put about from it again, he says how she stands, and proposes nothing: one yes does not undo another", () => {
    const w = putAbout();
    untilAgain(w, HOUR); yes(w);
    delete w.keepOff;
    expect(shoalStop(w, [{ t: w.t, type: "Sounding", significance: 1, data: { fathoms: 3 } }])).toHaveLength(1);
    const hit = untilAgain(w, HOUR)!;
    expect(hit?.type).toBe("Remark");
    expect(describeEvent(hit, w)).toMatch(/clear of the shoal water again, sir, and she's standing [a-z -]+\. She'll stand on so till you give her another course\.$/);
    expect(untilAgain(w, HOUR)).toBeUndefined();
  });
  it("told no, he does not ask again; and with another course ordered he does not ask at all", () => {
    const w = putAbout();
    untilAgain(w, HOUR); expect(answerInquiry(w, "no")).toBeNull();
    expect(untilAgain(w, HOUR)).toBeUndefined();
    const o = putAbout();
    issueOrder(o, { kind: "steer", heading: 0 });
    expect(untilAgain(o, HOUR)).toBeUndefined();
  });
  it("the captain below is called for it, and the clock stops", () => {
    const w = putAbout(), s = createSession(w, { scenario: "landing", seed: 4, autoPause: "normal" }), heard: string[] = [];
    goTo(w, "below");
    for (let i = 0; i < 60 && w.officers.inquiry?.kind !== "course-again"; i++) heard.push(...execute(s, w.officers.inquiry ? "no" : "next 10"));
    expect(w.officers.inquiry?.kind).toBe("course-again");
    expect(heard.join("\n").replace(/\s+/g, " ")).toMatch(/My compliments, sir, and she's clear again, and waits for your orders\. Will you come on deck\?/);
  });
});

/** Standing in by a course of the captain's, and put about for the lead with his yes. */
function stoodBack(heading: number): World {
  const w = landingLevel(4, 29), v = ours(w);
  Object.assign(v.ship, { x: 0, y: 4600, heading, u: 4 * KNOT });
  Object.assign(w.reckoned!, { x: 0, y: 4600 });
  issueOrder(w, { kind: "steer", heading });
  w.officers.inquiry = { kind: "shoaling-fast", role: "master", nature: "danger", facts: {}, proposal: { kind: "steer", heading: 0 } as OrderSpec, at: w.t, matter: "shoaling-fast|the lead" };
  yes(w);
  return w;
}

/** Among the rocks east of the cove, steering south-southwest: turned from them twice and three times over (way-out.test.ts). */
function amongTheRocks(x: number, y: number, heading: number): World {
  const w = landingLevel(1, 29), me = ours(w);
  w.t = 11.5 * HOUR;
  w.lanterns = [];
  Object.assign(me.ship, { x, y, heading, u: 2 * KNOT, v: 0 });
  Object.assign(w.reckoned!, { x: x - 300, y, doubt: { t: w.t, base: 700, run: 0, by: { kind: "lead" } } });
  delete w.keepOff;
  issueOrder(w, { kind: "steer", heading });
  return w;
}

describe("taken by the master to where she has room", () => {
  it.each([[3016, 236, 202], [2759, 239, 204]])("from %i, %i: a yes to every danger, and she does not run to sea; what is kept is the captain's own order, and not the master's turn", (x, y, heading) => {
    const w = amongTheRocks(x, y, heading), s = ours(w).ship;
    for (let i = 0; i < 2 * HOUR * 2; i++) {
      stepWorld(w);
      if (w.turnedOff) expect(w.turnedOff.was).toEqual({ kind: "steer", heading });
      const q = w.officers.inquiry, spec = q && answerInquiry(w, q.nature === "danger" || q.kind === "course-again" ? "yes" : "no");
      if (spec) issueOrders(w, [spec]);
    }
    expect(s.aground).toBeFalsy();
    expect(Math.hypot(s.x - x, s.y - y)).toBeLessThan(4 * NAUTICAL_MILE);
    expect(ours(w).crew.manoeuvre).toMatchObject({ kind: "heave-to", done: true });
  });
  it("hove to because the captain agreed to lie, she is where he put her, and nothing is asked", () => {
    const w = landingLevel(4, 29), v = ours(w);
    Object.assign(v.ship, { x: 0, y: 4600, heading: 180, u: 4 * KNOT });
    Object.assign(w.reckoned!, { x: 0, y: 4600 });
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    w.officers.inquiry = { kind: "shoal-water", role: "master", nature: "danger", facts: {}, proposal: { kind: "heave-to" }, at: w.t, matter: "shoal-water|the ground" };
    yes(w);
    expect(untilAgain(w, HOUR)).toBeUndefined();
  });
  it("come to the room he asked for and lying to there, he says so and asks to go on", () => {
    const w = landingLevel(4, 29);
    Object.assign(ours(w).ship, { x: 0, y: 4600, heading: 0, u: 3 * KNOT });
    Object.assign(w.reckoned!, { x: 0, y: 4600 });
    issueOrder(w, { kind: "heave-to" });
    w.turnedOff = { was: { kind: "make-for", target: "cove", name: "the cove" }, bound: { target: "cove", name: "the cove" }, by: "master", why: "shoal-water", at: w.t, from: { ...reckonedOf(w) },
      turn: { kind: "make-for", target: "cove", name: "two miles and a half north of the cove", off: { bearing: 0, nm: 2.5 } } };
    expect(describeEvent(untilAgain(w, HOUR)!, w)).toMatch(/^Master: We're clear of the shoal water, sir, and lying to\. Shall we make for the cove, sir\?$/);
  });
});

describe("turned from a course of the captain's", () => {
  it("a course that led to the cove: the lead turned her from it, and he asks to make for the cove", () => {
    expect(untilAgain(stoodBack(180), HOUR)?.data!.proposal).toMatchObject({ kind: "make-for", target: "cove" });
  });
  it("a buoy ahead, altered for a point: once past it he asks to come back to the course, and a yes brings her", () => {
    const w = frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 8 }), me = ours(w);
    issueOrder(w, { kind: "steer", heading: 180 });
    w.objects.push(createObject("can", { id: "7", name: "the Mewstone buoy", x: me.ship.x, y: me.ship.y - 1600 }));
    const hit = untilAgain(w, 900, "yes")!;
    expect(describeEvent(hit, w)).toMatch(/^Master: We're clear of the Mewstone buoy, sir, and she's standing south by (east|west)\. Shall we come back to south, sir\?$/);
    yes(w);
    for (let i = 0; i < 240; i++) stepWorld(w);
    expect(Math.abs(norm180(me.ship.heading - 180))).toBeLessThan(4);
    expect(untilAgain(w, 900, "yes")).toBeUndefined();
  });
});
