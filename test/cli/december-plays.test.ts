/**
 * Lines from the user's own plays of 25 to 28 December 1796's night that were still not understood, or were taken for something else, each put in the moment that it was typed in.
 * Nothing is asked of Jev: the lexicon reads them.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, submit, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { awayBoat, officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { layOffEntry } from "../../src/orders/channel-entry.ts";
import { makeHoist } from "../../src/orders/signals.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptGame, keptWorld } from "../support/kept.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const start = keptWorld(() => { const w = pilotsLevel(1); delete w.channel!.planning; return w; });
const play = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
/** By day off the bay, under way. */
const day = () => play(start());
/** At her anchor outside the sands, darkened, at a quarter past five, with their light looked for at half past. */
const outside = keptGame(() => {
  const w = start(), me = ours(w); Object.assign(me.ship, onTheLine(-2350), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 }; me.lights = "darkened"; w.t = at(17, 15); delete w.reckoned; layOffEntry(w); return play(w);
}, (s) => { say(s, "let go the anchor"); say(s, "hoist out the cutter"); return [say(s, "wait 14")]; });
const read = (line: string, w: World = start()) => { const r = interpretOffline(line, contextFor(w)); return r.unresolved ? "unread" : r.reply.kind === "directive" ? r.reply.directive : r.reply; };
/** The cutter a mile off by night, coming back or on her errand, and the ship darkened at her anchor. */
function cutterOff(duty: "returning" | "leading", off = 1850): Session {
  const s = outside().s, w = s.clock.world, me = ours(w);
  for (let i = 0; i < 20 && !awayBoat(w).ok; i++) say(s, "wait 1");
  const b = boatVessel(w)!, o = officerOf(w)!; me.boatRope = null;
  Object.assign(o, { duty, clear: true, from: { x: me.ship.x, y: me.ship.y }, ...(duty === "leading" ? { course: [{ x: me.ship.x, y: me.ship.y + 9000 }] } : {}) });
  Object.assign(b.ship, { x: me.ship.x, y: me.ship.y + off, u: 0, v: 0 });
  return s;
}

describe("return the signal", () => {
  /** Their light seen, and no answer made to it. */
  const lit = () => { const s = outside().s; let said = ""; for (let i = 0; i < 15 && !/light on the shore/i.test(said); i++) said += say(s, "wait 1"); expect(said).toMatch(/light on the shore/i); return s; };
  it.each(["return the signal", "return the shore signal", "return their signal"])("their light just seen: %s", (l) => expect(say(lit(), l)).toMatch(/One light toward the shore, aye aye, sir/));
  it("and on the page's path", async () => expect((await submit(lit(), "return the signal")).join("\n")).toMatch(/One light toward the shore/));
  it("no light seen, and a signal flying from the cutter: it is hers", () => {
    const s = cutterOff("leading"), w = s.clock.world; w.t = at(12);
    makeHoist(w, boatVessel(w)!, { kind: "signal", number: 5 }); w.t += 120;
    expect(say(s, "return the signal")).toMatch(/Answer it, aye aye, sir: the answering pendant/);
  });
  it("neither: that there is none", () => { expect(say(day(), "return the signal")).toMatch(/no signal flying to answer/); expect(say(day(), "return the shore signal")).toMatch(/We've seen no light to answer/); });
});

describe("slips of the pen for bare poles", () => {
  it.each(["bar poles", "bare pols", "bear poles", "bare pole", "bar pols", "under bar poles"])("%s", (l) => expect(say(day(), l)).toMatch(/bare poles\. All hands to shorten sail/));
  it("the bar is the bar still", () => { for (const l of ["where is the bar?", "how far is the bar?"]) expect(say(day(), l)).not.toMatch(/bare poles/); expect(read("is there water on the bar?")).toMatchObject({ intent: { kind: "measure", what: "bar" } }); });
});

describe("a course and a speed in one breath", () => {
  it.each(["full and by at 1 knot", "full and by at one knot", "full and by and make one knot", "full and by, 1 knot", "full and by making 1 knot"])("%s", (l) => expect(read(l)).toEqual({ intent: { kind: "full-and-by" }, then: { intent: { kind: "keep-speed", kn: 1 } } }));
  it.each(["SSE at 3 knots", "steer SSE at 3 knots", "steer SSE and make 3 knots", "course SSE at three knots"])("%s", (l) => expect(read(l)).toEqual({ intent: { kind: "steer", course: { kind: "absolute", deg: 157.5 } }, then: { intent: { kind: "keep-speed", kn: 3 } } }));
  it("both are told and both are done", () => {
    const s = day(), said = say(s, "full and by at 1 knot"); expect(said).toMatch(/Full and by, sir\. Then make one knot/);
    say(s, "wait 5"); expect(ours(s.clock.world).crew.speed?.kn).toBe(1); expect(ours(s.clock.world).crew.helm.order.kind).toBe("wind");
  });
});

describe("double reefed staysails", () => {
  it.each(["double reefed staysails", "double-reefed staysails", "reef the staysails"])("%s: there is no reef in them, and what he can do", (l) => expect(say(day(), l)).toMatch(/^Mr .*[Mm]aster.*: Our staysails have no reefs in them, sir.*topsails/));
  it("a yes has the topsails reefed, and a no leaves her as she is", () => {
    const s = day(); say(s, "double reefed staysails"); expect(say(s, "yes")).toMatch(/double-reefed topsails\. All hands/);
    const n = day(); say(n, "double reefed staysails"); expect(say(n, "no")).toMatch(/Very good, sir/); expect(ours(n.clock.world).sailOrder?.status).not.toBe("active");
  });
});

describe("retrieve the shore party", () => {
  const level = (id: string) => SCENARIOS[id]!.create(1);
  it("at the pickup they are to be taken off, and at a raid the men ashore called back", () => {
    for (const id of ["pickup", "pickup-bay"]) for (const l of ["retrieve the shore party", "retrieve the party"]) expect(read(l, level(id)), id).toEqual({ intent: { kind: "take-off", boat: "first-cutter", party: "shore party" } });
    expect(read("retrieve the shore party", level("raid"))).toEqual({ intent: { kind: "withdraw" } });
  });
  it("it is the order that he gives a boat for them", () => { const s = createSession(level("pickup"), { autoPause: "off" }), t = createSession(level("pickup"), { autoPause: "off" }); expect(say(s, "retrieve the shore party")).toBe(say(t, "take off the shore party")); });
});

describe("signal the cutter with a light", () => {
  it("coming back to us: she is shown where we lie", () => {
    const s = cutterOff("returning"), w = s.clock.world;
    expect(say(s, "signal the cutter with a light")).toMatch(/One light toward the cutter, aye aye, sir\. If she sees it she'll know where we lie\./);
    expect(officerOf(w)!.duty).toBe("returning"); expect(ours(w).lights).toBe("darkened");
  });
  it("in the middle of her errand: a light by night is her recall, so none is shown, and she goes on with it", () => {
    const s = cutterOff("leading"), w = s.clock.world;
    expect(say(s, "signal the cutter with a light")).toMatch(/By night a light shown to the cutter is her recall, sir.*I've shown her none\. \(recall the cutter\)/);
    say(s, "wait 3"); expect(officerOf(w)!.duty).not.toBe("returning"); expect(officerOf(w)!.recalled).toBeUndefined();
  });
  it.each(["show the cutter a light", "show a light to the cutter", "signal the boat with a lantern", "show the cutter where we lie"])("%s", (l) => expect(say(cutterOff("returning"), l)).toMatch(/One light toward the cutter/));
  it("on the page's path", async () => expect((await submit(cutterOff("leading"), "signal the cutter with a light")).join("\n")).toMatch(/I've shown her none/));
  it("not away, by day, and with the ship's own lights showing, he says so", () => {
    expect(say(day(), "signal the cutter with a light")).toMatch(/The cutter's not away, sir/);
    const s = cutterOff("returning"); ours(s.clock.world).lights = "shown"; expect(say(s, "signal the cutter with a light")).toMatch(/showing our lights already/);
    const d = cutterOff("leading"); d.clock.world.t = at(12); expect(say(d, "signal the cutter with a light")).toMatch(/wouldn't make out a lantern by daylight/);
  });
  it("to recall her with a light is to recall her still", () => expect(say(cutterOff("leading"), "recall the cutter with a light")).toMatch(/Recall the cutter, aye aye, sir.*lantern shown toward her/));
});

describe("yes and no, with nothing asked", () => {
  it.each(["yes", "no", "Yes, sir", "no."])("%s: that nothing was asked, and nothing done", (l) => {
    const s = day(), w = s.clock.world, t = w.t, helm = JSON.stringify(ours(w).crew.helm.order);
    expect(say(s, l)).toMatch(/There's no question waiting on you, sir\./); expect(w.t).toBe(t); expect(JSON.stringify(ours(w).crew.helm.order)).toBe(helm); expect(ours(w).order?.status).not.toBe("active");
  });
  it("on the page's path, and with the clock stopped it stays so", async () => { const s = day(); say(s, "pause"); expect((await submit(s, "no")).join("\n")).toMatch(/no question waiting/); expect(s.clock.paused).toBe(true); });
  it("an officer's question is answered as it was", () => { const s = day(); say(s, "double reefed staysails"); expect(say(s, "yes")).not.toMatch(/no question/); });
});

describe("read already, and held to it", () => {
  it("make all sail she will bear for course SSE: both are told and both done", async () => {
    const s = day(), said = (await submit(s, "make all sail she will bear for course SSE")).join("\n"); expect(said).toMatch(/all the sail she'll bear/); expect(said).toMatch(/steer SSE/);
    say(s, "wait 15"); const h = ours(s.clock.world).crew.helm.order; expect(h.kind === "course" && h.heading).toBe(157.5);
  });
  it("hail the cutter to come aboard: away she is recalled, and alongside she is told to be so", () => {
    expect(say(cutterOff("leading"), "hail the cutter to come aboard")).toMatch(/Recall the cutter, aye aye, sir/);
    expect(say(outside().s, "hail the cutter to come aboard")).not.toMatch(/don't understand|Recall the cutter|Beg pardon/);
  });
  it("bring the cutter on board when she arrives: she is hoisted in when she is here, or now", () => {
    expect(say(cutterOff("returning"), "bring the cutter on board when she arrives")).toMatch(/Hoist her in when she's alongside/);
    expect(say(outside().s, "bring the cutter on board when she arrives")).toMatch(/hoist/i);
  });
});
