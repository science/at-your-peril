/**
 * Anchoring to wait for a boat (T178 part 3; the user, 2026-12-21: "sail in, drop and buoy the anchor and then drop the
 * cutter, wait for her return, and leave"). Ordered to heave to near the coast with a boat to wait for, the master offers
 * to let go the anchor; with the wind on the land and no shelter, the first lieutenant would buoy the cable, so that it
 * can be slipped at a moment's warning.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, type LandingNight } from "../../src/cli/landing-level.ts";
import { anchorAnswer } from "../../src/cli/anchor-deck.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { BUOY_S, SLIP_READY_S, SLIP_S, buoyCable, slip, tackleOf } from "../../src/orders/anchors.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { anchorChecks, LAIN_TO } from "../../src/orders/anchor-watch.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { rideFor, riding } from "./support.ts";

const OFFER = /Master: Shall I let go the anchor, sir, while we wait\? (?:\w+(?:-\w+)?|The chart gives \w+(?:-\w+)?) fathoms, (?:sand|mud|gravel)\./;
const BUOY = /First lieutenant: I'd buoy the cable, sir, so we can slip it if she drags\./;

interface Play { s: Session; w: World; say: (line: string) => string; said: () => string }

/** The landing on a night, she put `y` m north of the bay's origin (the ship's handling is not what these test). */
function off(y: number, night: LandingNight = 29, hour?: "middle-watch", opts?: { rough: true }): Play {
  const s = createSession(landingLevel(1, night, hour, opts), { scenario: "landing", seed: 1, autoPause: "normal" });
  const w = s.clock.world, log: string[] = [];
  w.service!.lightAsked = true; // his question of the friends' light (T187, 2) is not what these test
  const say = (line: string) => { const out = execute(s, line); log.push(`> ${line}`, ...out); return out.join("\n"); };
  say("have the cables bent");
  ours(w).ship.x = 0;
  ours(w).ship.y = y;
  return { s, w, say, said: () => log.join("\n") };
}

/** Run on `minutes`, past any report that stops the clock, until a question of `kind` is open. */
function until(p: Play, kind: string, minutes = 12): string {
  const end = p.w.t + minutes * 60, out: string[] = [];
  for (let i = 0; i < 40 && p.w.t < end && p.w.officers.inquiry?.kind !== kind; i++) out.push(p.say("wait 1"));
  return out.join("\n");
}

describe("the master's offer to anchor (T178 part 3)", () => {
  it("is made when she is hove to by order near the coast, with the boat still to go; and yes anchors her with the cable buoyed", () => {
    const p = off(1400);
    until(p, "none", 12);
    ours(p.w).ship.y = 1400;
    expect(p.w.officers.inquiry?.kind, p.said()).not.toBe("anchor-to-wait"); // hove to as the level opened, not by his order
    p.say("steer north");
    const said = p.say("heave to") + "\n" + until(p, "anchor-to-wait");
    expect(said).toMatch(OFFER);
    expect(said).toMatch(BUOY);
    const yes = p.say("yes");
    expect(yes).toMatch(/Master: Aye aye, sir\. I'll bring her to here/);
    expect(yes).toMatch(/First lieutenant: .*buoy/);
    until(p, "none", 25);
    const a = tackleOf(ours(p.w))[0]!;
    expect(a.where, p.said()).toBe("down");
    expect(a.buoyed).toBe(true);
    expect(p.said()).toMatch(/First lieutenant: The cable's buoyed, sir, and ready to slip\./);
  });

  it("is not made while she is coming to, nor till she has lain so for a few minutes: the captain has a boat to get out first (T275)", () => {
    const p = off(1400);
    p.say("steer north"); until(p, "none", 1);
    p.say("heave to");
    const lies = () => { const m = ours(p.w).crew.manoeuvre; return m?.kind === "heave-to" && m.done; };
    let since: number | null = null;
    for (let i = 0; i < 3600 && p.w.officers.inquiry?.kind !== "anchor-to-wait"; i++) { stepWorld(p.w); if (lies()) since ??= p.w.t; }
    expect(p.w.officers.inquiry?.kind).toBe("anchor-to-wait"); expect(p.w.t - since!).toBeGreaterThanOrEqual(LAIN_TO); expect(p.w.t - since!).toBeLessThan(LAIN_TO + 120);
  });

  it("is made too when he heaves her to of himself, at the end of 'make for the cove' (T187, 6)", () => {
    // Measured over eight games on the 29th: he is there in two hours and the water within his cable in two, seeds 2 and 10.
    const s = createSession(landingLevel(10, 29), { scenario: "landing", seed: 10, autoPause: "off" }), w = s.clock.world, log: string[] = [];
    // In still water: the offer is tested here, and not the beat to windward. With the stream along the shore (T224) she
    // makes nothing to the westward till it slackens, and he offers the anchor before then as she loses ground.
    delete w.coast!.streams; delete w.coast!.streamsUncharted;
    execute(s, "have the cables bent");
    execute(s, "make for the cove");
    for (let i = 0; i < 90 && w.officers.inquiry?.kind !== "anchor-to-wait"; i++) {
      if (w.officers.inquiry) execute(s, "no");
      log.push(...execute(s, "wait 1"));
    }
    expect(log.join("\n")).toMatch(/Master: I'll heave her to here, sir/);
    expect(log.join("\n")).toMatch(OFFER);
  });

  it("says whose figure the depth is: the chart's where the lead has found no bottom, or has not been hove (T193, 3)", () => {
    const p = off(1400);
    p.say("steer north");
    p.say("heave to");
    until(p, "anchor-to-wait");
    const q = p.w.officers.inquiry!, words = (facts: Record<string, string>) => inquiryWords({ ...q, facts }, p.w);
    expect(words({ fathoms: "25", ground: "sand", chart: "yes" })).toBe("Shall I let go the anchor, sir, while we wait? The chart gives twenty-five fathoms, sand.");
    expect(words({ fathoms: "12", ground: "sand" })).toBe("Shall I let go the anchor, sir, while we wait? Twelve fathoms, sand.");
    const v = ours(p.w);
    const offered = (fathoms: number | null) => {
      const cast = { t: p.w.t, x: v.ship.x, y: v.ship.y, fathoms };
      v.casts = [cast as NonNullable<typeof v.casts>[number]];
      return anchorChecks(p.w).find((f) => f.kind === "anchor-to-wait")?.facts.chart;
    };
    expect(offered(null)).toBe("yes");
    expect(offered(12)).toBeUndefined();
  });

  it("'buoy the cable' before she is at anchor is kept for the anchor to come (T193, 2)", () => {
    const p = off(1400);
    expect(p.say("buoy the cable")).toMatch(/First lieutenant: Aye aye, sir: we'll buoy it when we let go\./);
    until(p, "none", 12); // the cables bent
    p.say("let go the anchor");
    until(p, "none", 25);
    expect(tackleOf(ours(p.w)).find((a) => a.where === "down")?.buoyed, p.said()).toBe(true);
    expect(p.said()).toMatch(/First lieutenant: The cable's buoyed, sir, and ready to slip\./);
  });

  it("told no, he leaves her hove to, and does not ask again", () => {
    const p = off(1400);
    p.say("steer north");
    p.say("heave to");
    until(p, "anchor-to-wait");
    expect(p.say("no")).toMatch(/Master: .*We'll lie to, then\./);
    until(p, "anchor-to-wait", 20);
    expect(p.said().match(new RegExp(OFFER, "g"))).toHaveLength(1);
    expect(tackleOf(ours(p.w)).every((a) => a.where !== "down")).toBe(true);
  });

  it("is not made in more water than his cable serves, nor on a night too rough before the captain has said whether to risk the boat", () => {
    const deep = off(6400);
    deep.say("steer north");
    deep.say("heave to");
    until(deep, "anchor-to-wait");
    expect(deep.said()).not.toMatch(OFFER);
    const rough = off(1400, 28, undefined, { rough: true });
    until(rough, "surf-counsel");
    rough.say("heave to");
    until(rough, "anchor-to-wait");
    expect(rough.said()).not.toMatch(OFFER);
    rough.say("hoist out the cutter");
    until(rough, "none", 12);
    expect(rough.say("land the passengers at the cove")).toMatch(/Shall we risk it, or come back tomorrow\?/);
    rough.say("risk it");
    ours(rough.w).ship.y = 1400; // she has drifted out of his depth meanwhile
    until(rough, "anchor-to-wait");
    expect(rough.said()).toMatch(OFFER);
  });

  it("the captain anchoring by his own order, the first lieutenant asks to buoy the cable once she is brought up", () => {
    const p = off(1400);
    p.say("come to an anchor");
    const said = until(p, "buoy-offered", 40);
    expect(said).toMatch(/First lieutenant: We're open to the sea here, sir, with the land under our lee\. Shall I buoy the cable, so we can slip it if she drags\?/);
    expect(p.say("yes")).toMatch(/First lieutenant: Buoy the cable, aye aye, sir/);
    until(p, "none", 8);
    expect(tackleOf(ours(p.w))[0]!.buoyed).toBe(true);
  });
});

describe("on the 28th, at night", () => {
  it("he does not offer to anchor before the question of the surf is put and answered", () => {
    const p = off(1700, 28, "middle-watch");
    p.say("heave to");
    until(p, "anchor-to-wait", 3);
    expect(p.w.sky?.dark).toBe(true);
    expect(p.said()).not.toMatch(OFFER);
  });
});

describe("a buoyed cable (T178 part 3)", () => {
  it("slipped, he says she will be free directly, not in a minute", () => {
    const { w, v, a } = riding({ windKn: 14, scope: 7 });
    a.buoyed = true;
    expect(anchorAnswer(w, { kind: "anchor", what: "slip" })).toEqual(["First lieutenant: Slip the cable, aye aye, sir: it's buoyed, and she'll be free of it directly."]);
    expect(tackleOf(v)[0]!.work?.kind).toBe("slip");
  });

  it("takes some minutes to buoy, and then is slipped at a moment's warning", () => {
    const { w, v, a } = riding({ windKn: 14, scope: 7 });
    rideFor(w, 10);
    expect(buoyCable(w, v, "best-bower")).toEqual({ ok: true, seconds: BUOY_S });
    rideFor(w, BUOY_S / 60 - 0.5);
    expect(a.buoyed).toBeUndefined();
    expect(rideFor(w, 1).map((e) => e.type)).toContain("CableBuoyed");
    expect(a.buoyed).toBe(true);
    expect(buoyCable(w, v, "best-bower")).toEqual({ ok: false, why: "already" });
    expect(SLIP_READY_S).toBeLessThan(SLIP_S / 2);
    expect(slip(w, v, "best-bower")).toEqual({ ok: true, seconds: SLIP_READY_S });
    rideFor(w, 0.5);
    expect(a.where).toBe("slipped");
    expect(a.buoyed).toBeUndefined();
  });

  it("by the captain's word: \"buoy the cable\", with the anchor's order or after it", () => {
    const p = off(1400);
    until(p, "none", 12);
    const said = p.say("drop anchor and buoy the cable");
    expect(said).toMatch(/Let go, sir/);
    expect(said).toMatch(/First lieutenant: Buoy the cable, aye aye, sir: a rope and a buoy on its end, within five minutes\./);
    until(p, "none", 7);
    expect(p.say("how is she riding?")).toMatch(/buoyed/);
    expect(p.say("buoy the cable")).toMatch(/First lieutenant: It's buoyed already, sir, and ready to slip\./);
  });
});
