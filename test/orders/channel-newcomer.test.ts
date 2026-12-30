/**
 * The pilot's channel as a newcomer played it (docs/review/pilots-channel-newcomer.md, 2026-12-27): his plain words read, and the officers' answers
 * that misled him put right. Each test is a thing that stopped him.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_ENTRY, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { readWait } from "../../src/command/service-words.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { channelStage, paceChecks } from "../../src/orders/channel.ts";
import { pilotChecks } from "../../src/orders/pilot-counsel.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { proposedOrders, stepLevelOrders } from "../../src/orders/level-orders.ts";
import { norm180 } from "../../src/core/angles.ts";
import { doubtOf } from "../../src/orders/dead-reckoning.ts";
import { issueOrders } from "../../src/orders/orders.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const session = (w: World = start()): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
/** At anchor in the pool in the evening, the four ashore: `men`, the soldiers still on the beach. */
function inPool(t = at(18, 30), men = true): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  w.service!.ended = "landed";
  Object.assign(soldiersOf(w)!, men ? { place: "cove" } : { where: "aboard" });
  const s = session(w);
  say(s, "let go the anchor"); say(s, "wait 12");
  w.officers.inquiry = null; // the master's question of turning her head, let go
  return s;
}
/** Not understood, or (a yes or a no) told that nobody had asked him anything: neither does what the line was meant to do. */
const LOST = /don't understand|Which mark|no question waiting/;

describe("his plain words", () => {
  it.each(["what's our situation?", "what is the situation?", "how do we stand?"])("%s is answered with what is to be done", (line) => {
    const said = say(session(), line);
    expect(said).not.toMatch(LOST);
    expect(said).toBe(say(session(), "what do we do now?"));
  });

  it("what should we do now? is the master's advice, as without the now", () => expect(say(session(), "what should we do now?")).toBe(say(session(), "what should we do?")));

  it.each([["a mile north of the entry", 0, 1852], ["at a mile to the north of the entry", 0, 1852]])("mark a waypoint %s", (where, dx, dy) => {
    const s = session();
    expect(say(s, `mark a waypoint ${where}`)).toMatch(/The entry's on no chart, sir/);
    say(s, "lay off the entry for me");
    expect(say(s, `mark a waypoint ${where}`)).toMatch(/Marked on the chart as waypoint P/);
    const p = s.clock.world.waypoints![0]!;
    expect(Math.hypot(p.x - PILOTS_ENTRY.x - dx, p.y - PILOTS_ENTRY.y - dy)).toBeLessThan(150);
  });

  it("mark a waypoint three cables west of the spire, called the turn", () => {
    const s = session(), spire = s.clock.world.channel!.marks.find((m) => m.id === "spire")!;
    say(s, "mark a waypoint three cables west of the spire called the turn");
    expect(s.clock.world.waypoints).toMatchObject([{ name: "the turn" }]);
    const p = s.clock.world.waypoints![0]!;
    expect(p.x).toBeCloseTo(spire.x - 555.6, -1); expect(p.y).toBeCloseTo(spire.y, -1);
  });

  it.each([["wait 3 minutes", 180], ["wait for three minutes", 180], ["wait a quarter of an hour", 900], ["wait half a minute", 30]])("%s", (line, s_) => {
    const s = session(), t = s.clock.world.t;
    say(s, line);
    expect(s.clock.world.t - t).toBe(s_);
  });

  it("send the jolly boat to the bar with the pilot; send both boats for the soldiers", () => {
    const s = session();
    expect(say(s, "send the jolly boat to the bar with the pilot")).toBe(say(session(), "send the jolly boat to the bar with a lantern"));
    const both = say(session(), "send both boats for the soldiers");
    expect(both).not.toMatch(LOST);
    expect(both).toBe(say(session(), "send the cutter for the soldiers and send the jolly boat for the soldiers"));
  });

  it("are we at the entry, and how do we get to it, are answered of the entry marked", () => {
    const s = session(); say(s, "where is the entry?");
    expect(say(s, "are we at the entry?")).toBe(say(s, "where is the entry?"));
    expect(say(s, "how do we get to the entry?")).toMatch(/must lay it off/);
    say(s, "lay off the entry for me");
    expect(say(s, "are we at the entry?")).toBe(say(s, "where is the entry?"));
    expect(say(s, "how do we get to the entry?")).toBe(say(s, "how do we beat up to the entry?"));
  });

  it("get her off the sand is answered with what the master would do", () => {
    const aground = () => { const s = session(); ours(s.clock.world).ship.aground = { since: 0, at: "midships", lacking: 0.3, borne: 0.1, bottom: "sand" }; return s; };
    for (const line of ["get her off", "get us off", "how do we get off the sand?", "how do we get her off?", "press her off"]) expect(say(aground(), line), line).toBe(say(aground(), "what would you advise?"));
  });
});

describe("called when the light shows", () => {
  // With auto-pause off he promised it, and lay there from half past five till a quarter to nine (the evening played on the page, 2026-12-28).
  it.each(["off", "normal"] as const)("he is called at it, auto-pause %s", (autoPause) => {
    const w = start(), me = ours(w); delete w.reckoned; delete w.channel!.planning;
    Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 }); for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    w.t = at(17, 10); me.lights = "darkened";
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause });
    w.lanterns![0]!.from = at(17, 30); w.t = at(17, 25); say(s, "let go the anchor"); say(s, "wait 0.2"); w.lanterns![0]!.from = Math.max(w.lanterns![0]!.from, w.t + 60); w.officers.inquiry = null;
    let said = "";
    for (let i = 0; i < 5 && w.t < at(17, 29); i++) said += say(s, "call me when the light shows");
    expect(said).toMatch(/A light on the shore/); expect(w.t).toBeLessThan(at(17, 33));
  });
});

describe("the last of the lines he found unread (2026-12-28)", () => {
  const same = (line: string, as: string, from: () => Session = () => session()) => { const said = say(from(), line); expect(said, line).not.toMatch(LOST); expect(said, line).toBe(say(from(), as)); };
  it.each([["send the boats", "send the cutter and send the jolly boat"], ["send both boats in", "send the cutter and send the jolly boat"], ["send the cutter in again", "send the cutter in"], ["recall the boats", "recall the cutter"], ["call both boats back", "recall the cutter"]])("%s", (line, as) => same(line, as, () => inPool()));
  it.each([["send in the four", "send in the passengers"], ["land the four", "land the passengers"], ["send the four in", "send in the passengers"], ["take a fix", "where are we?"], ["take a fix of our position", "where are we?"],
    ["how long have we till the light goes?", "how long until dark?"], ["how long will the light last?", "how long until dark?"], ["how much daylight have we left?", "how long until dark?"],
    ["can we go in tonight?", "is it too late to go in?"], ["can we go in by night?", "is it too late to go in?"], ["can we go in after dark?", "is it too late to go in?"]])("%s", (line, as) => same(line, as));
  it("send the cutter in is our boat to the beach, and no signal to a prize to go into port", () => {
    for (const [line, as] of [["send the cutter in", "send in the cutter"], ["send the jolly boat in", "send in the jolly boat"]] as const) for (const from of [() => session(), () => inPool()]) {
      same(line, as, from);
      expect(say(from(), line)).not.toMatch(/Signal midshipman/);
    }
  });
  it.each([["call me when the light shows", "light"], ["wake me as soon as they show their light", "light"], ["let me know when the boat's back", "boat"], ["call me when the cutter returns", "boat"], ["tell me when it's dark", "dark"]])("%s", (line, what) => {
    expect(readWait(line)).toMatchObject({ kind: "wait-for", what });
  });
  it("press her off with sail is answered with what the master would do", () => {
    const aground = () => { const s = session(); ours(s.clock.world).ship.aground = { since: 0, at: "midships", lacking: 0.3, borne: 0.1, bottom: "sand" }; return s; };
    same("press her off with sail", "what would you advise?", aground); same("how do we get her off under sail?", "what would you advise?", aground);
  });
  it("the pilot tells the light with the water, short of the bar: it goes before the tide does", () => {
    const w = start(); Object.assign(ours(w).ship, onTheLine(-2100, 0)); delete w.reckoned; delete w.channel!.planning;
    w.t = at(16, 35); expect(say(session(w), "is there water on the bar?")).toMatch(/there will be for .* yet.*light enough for the marks for about/s);
    w.t = at(15, 30); expect(say(session(w), "is there water on the bar?")).toMatch(/Not yet, Captain.*light enough for the marks until (?:about )?a quarter to five/s);
    w.t = at(17, 5); expect(say(session(w), "is there water on the bar?")).toMatch(/no light for the marks.*would not take her in/s);
  });
});

describe("going about off the entry", () => {
  it("she is not said to be setting down on the shoal while she is in stays: a yes to it turned her back upon the sand", () => {
    const w = start(), me = ours(w); delete w.reckoned; delete w.channel!.planning; w.officers.enabled = false;
    w.t = at(16, 15); Object.assign(me.ship, onTheLine(-1950, 500), { heading: 190, u: 2.5, v: 0 });
    issueOrders(w, [{ kind: "full-and-by" }]); for (let i = 0; i < 20; i++) stepWorld(w);
    issueOrders(w, [{ kind: "tack" }]);
    let slow = 0;
    for (let i = 0; i < 300; i++) {
      stepWorld(w);
      if (!me.crew.manoeuvre || me.crew.manoeuvre.done) continue;
      if (me.ship.u < 0.5) slow++;
      expect(pilotageChecks(w).map((f) => f.kind)).not.toContain("setting-down");
    }
    expect(slow).toBeGreaterThan(10);
  });

  it("to stand off, short of the bar, is to stand out: never to go about onto the tack that leads in upon the sands", () => {
    const w = start(), me = ours(w); delete w.reckoned; delete w.channel!.planning; w.t = at(15, 37);
    for (const [along, east] of [[-1900, -300], [-1700, -300], [-1700, 300], [-1700, 500]] as const) {
      Object.assign(me.ship, onTheLine(along, east), { heading: 327, u: 0.3, v: 0 });
      const p = pilotageChecks(w).find((f) => f.kind === "setting-down")!.proposal as { heading: number; about?: boolean };
      expect(Math.abs(norm180(p.heading - w.channel!.line)), `${along}, ${east}`).toBeGreaterThan(90);
      expect(p.about).toBeUndefined();
    }
  });
});

describe("the way in, asked of the master", () => {
  /** Under way off the entry, laid off, at such an hour: so far along the line (m) and to the east of it. */
  const off = (along: number, east: number, t = at(16, 20)): Session => {
    const w = start(); delete w.channel!.planning; const s = session(w); say(s, "lay off the entry for me");
    Object.assign(ours(w).ship, onTheLine(along, east), { heading: 280, u: 2, v: 0 }); delete w.reckoned; w.t = t;
    return s;
  };

  it("what he would advise by daylight is the entry, and never to keep the offing till dark", () => {
    const s = off(-4200, 600, at(15)), said = say(s, "what would you advise?");
    expect(said).not.toMatch(/offing until dark|keep the offing/);
    expect(said).toMatch(/entry/); expect(said).toMatch(/\((?:make for the entry|full and by)/);
  });

  it("at the entry with water on the bar, it is the line, and the course to keep it by", () => {
    for (const order of ["what would you advise?", "take us in", "go in"]) {
      const said = say(off(-2150, 40), order);
      expect(said, order).toMatch(/the rock and the mill in one/); expect(said, order).toMatch(/\(steer south/);
    }
    expect(say(off(-2150, 40, at(15, 30)), "take us in")).toMatch(/no water on the bar.*till.*\(full and by on the larboard tack\)/i); // the tack that stands her out
  });

  it("take us in, from the offing, is to make for the entry; and with none laid off he says so", () => {
    const s = off(-4200, 600, at(15)); say(s, "take us in");
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "make-for", target: "entry" });
    const w = start(); delete w.channel!.planning;
    expect(say(session(w), "take us in")).toMatch(/entry's on no chart/);
  });
});

describe("the marks and the bar, in his words", () => {
  const read = (line: string) => { const r = interpretOffline(line, contextFor(start())).reply; if (r.kind !== "directive") return r.kind; const d = r.directive; return "intent" in d ? d.intent : d; };
  it.each(["tell me when the spire bears southeast half south", "sing out when the spire bears southeast half south", "let me know when the spire is bearing southeast half south", "tell me when the bearing of the spire is southeast half south"])("%s", (line) => {
    expect(read(line)).toEqual({ kind: "measure", what: "wait", of: "spire", deg: 140.625 });
  });
  it.each(["how far is the bar?", "how far are we from the bar?", "can we still go in?", "is it too late to go in?", "can we go in yet?"])("%s is asked of the bar", (line) => { expect(read(line)).toEqual({ kind: "measure", what: "bar" }); });
  it.each(["do the marks stand in line?", "are we on the line?"])("%s is asked of the marks", (line) => { expect(read(line)).toEqual({ kind: "measure", what: "line" }); });

  it.each([["turn her head out", "out"], ["get her head round to the way out", "out"], ["turn her head to north by west", 348.75], ["turn her head north by west", 348.75], ["turn her head to north by west with the sweeps", 348.75]] as const)("%s is the sweeps' work, as the aim has it", (line, turn) => {
    expect(read(line)).toEqual({ kind: "sweeps", work: "out", turn });
  });
  it("and her head is turned, the sweeps got out for it", () => {
    const s = inPool(at(18, 0), false), me = ours(s.clock.world);
    expect(say(s, "turn her head out")).toMatch(/sweeps/i); say(s, "wait 12"); say(s, "wait 8");
    expect(Math.abs(norm180(me.ship.heading - PILOTS_LINE - 180))).toBeLessThan(20); expect(me.crew.moored).toBeTruthy();
  });

  it("the master sings out when the spire comes to the bearing the directions give, whichever way it is going, and once", () => {
    const w = start(), me = ours(w); delete w.channel!.planning; delete w.reckoned; w.t = at(16, 0); w.officers.enabled = false; const s = session(w);
    const lies = (along: number, east: number) => { Object.assign(me.ship, onTheLine(along, east), { u: 0, v: 0 }); return say(s, "wait 0.1"); };
    lies(-3000, 0);
    expect(say(s, "tell me when the spire bears southeast half south")).toMatch(/ruined spire bears .* now, and I'll sing out at southeast half south/);
    expect(lies(-2600, 0)).not.toMatch(/Mark!/);
    expect(lies(-1900, 0)).toMatch(/Mark! The ruined spire bears southeast half south, sir/);
    expect(lies(-2600, 0) + lies(-1900, 0)).not.toMatch(/Mark!/);
  });

  it("the bar is told of with its distance", () => {
    expect(say(session(((): World => { const w = start(); delete w.reckoned; Object.assign(ours(w).ship, onTheLine(-3000, 0)); w.t = at(15, 25); return w; })()), "how far is the bar?")).toMatch(/quarter to four.*cables (?:from us|on)/s);
  });
});

describe("three knots into the channel", () => {
  it("is not asked for while the master is beating up to the entry, which at three knots he would not reach by daylight; it is on the board that fetches it", () => {
    const asks = (along: number, east: number, heading: number, bound = true) => {
      const w = start(), me = ours(w); delete w.channel!.planning; const s = session(w); say(s, "lay off the entry for me"); if (bound) say(s, "make for the entry");
      delete w.reckoned; w.t = at(16, 4); Object.assign(me.ship, onTheLine(along, east), { heading, u: 5 * KNOT, v: 0 });
      return paceChecks(w).length;
    };
    expect(asks(-2620, 345, 190)).toBe(0); // a board of the beat, which passes the entry most of a cable to leeward
    expect(asks(-2742, 138, 181)).toBe(0); // this one points at it, and at three knots the stream would have her most of a cable to leeward (evenings 81, 87 and 105, which lost the light so)
    expect(asks(-2742, -20, 181)).toBe(1); // the last of it
    expect(asks(-2620, 345, 190, false)).toBe(1); // conned by the captain, he is going in
  });
});

describe("standing off till there is water", () => {
  const off = (t: number, o: { along?: number; heading?: number; laid?: boolean; bound?: boolean } = {}) => {
    const w = start(), me = ours(w); delete w.channel!.planning; const s = session(w); if (o.laid ?? true) say(s, "lay off the entry for me"); if (o.bound) say(s, "make for the entry");
    delete w.reckoned; delete w.pilot!.seen; w.t = t; Object.assign(me.ship, onTheLine(o.along ?? -3500, 0), { heading: o.heading ?? 327, u: 2, v: 0 });
    return { s, w, told: pilotChecks(w).find((f) => f.kind === "bar-water" && f.matter === "open") };
  };
  it("the pilot says when to stand in again, in time to be at the entry with the water, and would have her make for it", () => {
    expect(off(at(15, 5)).told).toBeUndefined();
    const { told } = off(at(15, 35));
    expect(told).toMatchObject({ proposal: { kind: "make-for", target: "entry" } });
    // With how long each will be, so that he can judge it (the user's UAT, 2026-12-28: called back while she stood away, he took it for far too early).
    expect(pilotWords("bar-water", told!.facts)).toMatch(/water on the bar for her at a quarter to four.*minutes to work her back to it by the entry.*the light.*Shall we stand in for the entry\?/s);
    expect(Number(told!.facts.back)).toBeGreaterThanOrEqual(Number(told!.facts.wet));
  });
  it("and not to one who is going in, nor before the entry is laid off, nor with the marks gone", () => {
    expect(off(at(16, 10), { bound: true }).told).toBeUndefined();
    expect(off(at(16, 20), { along: -2200, heading: 170 }).told).toBeUndefined();
    expect(off(at(16, 10), { laid: false }).told).toBeUndefined();
    expect(off(at(17, 0)).told).toBeUndefined();
  });
});

describe("a question left unanswered", () => {
  it("does not silence the pilot: his word for the helm is said over it, once, and the question stands", () => {
    const w = start(), me = ours(w); delete w.channel!.planning; const s = session(w); say(s, "lay off the entry for me"); delete w.reckoned; w.t = at(16, 30);
    Object.assign(me.ship, onTheLine(-2300, 60), { heading: 190, u: 2, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: 190 };
    w.officers.inquiry = { kind: "lee-shore", role: "master", nature: "danger", facts: {}, proposal: { kind: "anchor", deck: { kind: "anchor", what: "let-go" } }, at: w.t, matter: "asked", offered: true };
    const out = say(s, "wait 4"); // he comes on to the line in the fourth
    expect(out.match(/Pilot\)?: They're coming in one/g)).toHaveLength(1); expect(w.officers.inquiry?.kind).toBe("lee-shore");
  });
});

describe("the light gone, and she still outside", () => {
  it.each([[true], [false]])("the first lieutenant no longer says that there is light for the entry (laid off: %s), and what he offers may be done", (laid) => {
    const w = start(), me = ours(w); delete w.channel!.planning; const s = session(w); if (laid) say(s, "lay off the entry for me");
    delete w.reckoned; Object.assign(me.ship, onTheLine(-3500, 0), { heading: 327, u: 2, v: 0 });
    w.t = at(16, 20); expect(channelStep(w)!.remind).toMatch(/we've the light till/);
    w.t = at(17, 5); const step = channelStep(w)!;
    expect(step.remind).not.toMatch(/we've the light/); expect(`${step.aim} ${step.remind}`).toMatch(/light's gone.*boats can do it from outside.*\(let go the anchor\)/s);
    expect(say(s, "come back tomorrow")).toMatch(/There's no other night, sir/);
  });
});

describe("the bar before its water, and the pool come to", () => {
  const put = (t: number, along: number, u: number, o: { heading?: number; bare?: boolean; east?: number } = {}) => {
    const w = start(), me = ours(w); delete w.channel!.planning; const s = session(w); say(s, "lay off the entry for me"); delete w.reckoned; w.t = t;
    Object.assign(me.ship, onTheLine(along, o.east ?? 0), { heading: o.heading ?? 170, u, v: 0 }); if (o.bare) for (const x of Object.values(me.ship.sails)) (x as { stage: string }).stage = "furled";
    return { w, s, me, found: (kind: string, matter: string) => pilotChecks(w).find((f) => f.kind === kind && f.matter === matter) };
  };
  it("standing in for a bar that has no water, she is told so in time to turn, and is not conned over it", () => {
    const early = put(at(15, 15), -2100, 2.5);
    const f = early.found("bar-water", "early");
    expect(pilotWords("bar-water", f!.facts)).toMatch(/no water on the bar.*till .*put her about/is);
    expect(put(at(15, 15), -1600, 2.5).found("on-the-bar", "in")).toBeUndefined();
    expect(put(at(15, 55), -1600, 2.5).found("on-the-bar", "in")).toBeDefined();
  });
  it("and not when there will be water by the time she is there, nor on her way out", () => {
    expect(put(at(16, 30), -2100, 2.5).found("bar-water", "early")).toBeUndefined();
    expect(put(at(15, 50), -2100, 2.5, { heading: 350 }).found("bar-water", "early")).toBeUndefined();
  });
  it("called back in by the pilot, she is not then told that she is too early, however well she sails", () => {
    for (const along of [-3000, -3500, -4200]) {
      let t = at(15, 30); while (!put(t, along, 2.5, { heading: 327 }).found("bar-water", "open")) t += 60;
      expect(put(t + (-2400 - along) / 2.6, -2400, 2.6).found("bar-water", "early"), `called at ${t}, ${along}`).toBeUndefined();
    }
  });
  it("in the pool, he says so: to get the sail off her with way on, and else whether to let go", () => {
    expect(put(at(16, 40), -400, 2.5).found("pool-near", "there")).toBeUndefined();
    const fast = put(at(16, 40), -60, 2.5).found("pool-near", "there"); expect(fast!.proposal).toBeNull();
    expect(pilotWords("pool-near", fast!.facts)).toMatch(/in the pool.*sail off her.*let go/is);
    const slow = put(at(16, 40), -60, 0.8, { bare: true }).found("pool-near", "there"); expect(slow).toMatchObject({ proposal: { kind: "anchor", deck: { what: "let-go" } } });
    expect(pilotWords("pool-near", slow!.facts)).toMatch(/in the pool.*Shall we let go/is);
    const other = put(at(16, 40), -60, 0.8, { bare: true });
    other.w.officers.inquiry = { kind: "lights-showing", role: "first-lieutenant", nature: "objective", facts: {}, proposal: { kind: "lights", show: "darkened" }, at: other.w.t, matter: "asked", offered: true } as never;
    const over = other.found("pool-near", "there"); expect(over!.proposal).toBeNull(); // another's question open: a word, which is said over it
    expect(pilotWords("pool-near", over!.facts)).toMatch(/in the pool.*let go/is);
  });
  // Let go thirty metres east of the line at the foot of the pool, she was on the east bank in four minutes (the newcomer's seed 5; 2026-12-28).
  it("at the foot of the pool and to the east of the line he does not have her let go till she has room to swing", () => {
    const at_ = (along: number, east: number, u = 0.8) => put(at(16, 40), along, u, { bare: true, east }).found("pool-near", "there");
    expect(at_(-150, 30)).toBeUndefined();
    expect(at_(-60, 30)).toBeDefined(); expect(at_(-150, 0, 0.2)).toBeDefined(); expect(at_(-150, -30, 0.2)).toBeDefined();
    expect(at_(-150, 30, 0.2), "her way all but off, she will come to no better place").toBeDefined();
  });
  it("at the master's three knots he has nothing to say of her way", () => {
    expect(put(at(16, 30), -600, 1.6).found("pool-near", "in")).toBeUndefined();
    expect(put(at(16, 30), -600, 2.5).found("pool-near", "in")).toBeDefined();
    // The less way she has, the nearer: told at four cables with three knots and a half on, she died at the foot of the pool and swung on to the bank (played as told, 2026-12-28).
    expect(put(at(16, 30), -700, 1.9).found("pool-near", "in")).toBeUndefined(); expect(put(at(16, 30), -500, 1.9).found("pool-near", "in")).toBeDefined();
  });
});

describe("running on in the channel", () => {
  it("next stops at the pilot's word for the helm, and does not run her on to the sand past it", () => {
    const w = start(), me = ours(w); delete w.channel!.planning; const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
    say(s, "lay off the entry for me"); delete w.reckoned; w.t = at(16, 30);
    Object.assign(me.ship, onTheLine(-2300, 60), { heading: 190, u: 2, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: 190 };
    let out = ""; for (let i = 0; i < 6 && !/steer /i.test(out); i++) out = say(s, "next");
    const said = out.split("\n").filter((l) => l.startsWith("["));
    expect(said.at(-1)).toMatch(/Pilot\)?: .*steer /i); // the last thing said before the clock stopped, and she is not aground
    expect(me.ship.aground).toBeFalsy();
  });
});

describe("her place, once she is anchored", () => {
  // "Place: within a mile", in the pool with the pilot's marks in one, all the evening (2026-12-28). A master takes his bearings at an anchor.
  const anchored = (h: number, m: number) => {
    const w = start(), me = ours(w); delete w.lanterns; w.t = at(h, m); delete w.channel!.planning; delete w.reckoned;
    Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    const s = session(w); say(s, "wait 0.1");
    w.reckoned!.x += 900; w.reckoned!.y -= 500; w.reckoned!.doubt = { t: w.t, base: 1500, run: 0, by: { kind: "fix" } };
    const said = say(s, "let go the anchor") + say(s, "wait 5");
    return { w, said, off: Math.hypot(w.reckoned!.x - me.ship.x, w.reckoned!.y - me.ship.y) };
  };
  it("by day the master crosses two of the pilot's marks, and says so", () => {
    const { w, said, off } = anchored(16, 25);
    expect(said).toMatch(/Master\)?: I've the .* and the .* in plain sight, sir, and good bearings of both.*moved her/);
    expect(off).toBeLessThan(120); expect(doubtOf(w)).toBeLessThan(200);
  });
  it("in the dark he cannot, with no light on the shore", () => { const { said, off } = anchored(17, 10); expect(said).not.toMatch(/bearings of both/); expect(off).toBeGreaterThan(900); });
});

describe("the first lieutenant's reminder", () => {
  const boats = (s: Session) => { const f = soldiersOf(s.clock.world)!.ferried; return [!!f?.boat, !!f?.jolly]; };

  /** Hove to half a mile outside the bar with their light showing, seen by the watch. */
  const outside = (along = -2900): Session => {
    const w = start(), me = ours(w); w.t = at(17, 40); me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
    Object.assign(me.ship, onTheLine(along, 0), { heading: 330, u: 0.3, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: 330 };
    const s = session(w);
    for (let i = 0; i < 8 && w.lanterns![0]!.watch?.reported === undefined; i++) say(s, "wait 1");
    w.officers.inquiry = null;
    return s;
  };

  // The tide left on the bar is told in the aim, and began his twenty minutes again every quarter of an hour: he never spoke (2026-12-28).
  it("comes after twenty minutes, though the tide left on the bar is told anew meanwhile", () => {
    const s = inPool(at(18, 20)), w = s.clock.world, aims = new Set<string>(); delete w.levelOrders!.toward;
    let told = 0;
    for (const t0 = w.t; w.t < t0 + 25 * 60; w.t += 30) { told += stepLevelOrders(w).length; aims.add(channelStep(w)!.aim); }
    expect(aims.size).toBeGreaterThan(1); expect(told).toBe(1);
  });

  // From half a mile the cutter was not back from the four till twenty-seven minutes to eight, and lay dry on the bar with the second load (2026-12-28).
  it("from further out there is water for the one trip, and he says so", () => {
    expect(channelStep(outside().clock.world)!.remind).toMatch(/water for this trip, and for no other.*both of them now.*Shall we send them both\?/s);
  });

  it("outside the sands in the dark, their light showing: what may still be done is laid before him, and a yes sends the four in", () => {
    const s = outside(-2350), w = s.clock.world;
    const step = channelStep(w)!;
    expect(step.aim).toMatch(/light is showing.*cutter.*jolly boat.*load of the soldiers.*that trip and no other.*compass and the lead/s);
    expect(step.remind).toMatch(/about twenty of them.*Shall we send them both\?.*\(answer with one light, and land the passengers.*\)/s);
    say(s, "next"); const said = say(s, "yes"); expect(said).toMatch(/One light/); expect(said).toMatch(/Land the passengers at the cove/);
  });

  it("too late in the evening for a load while there is water, he does not promise one", () => {
    const s = outside(), w = s.clock.world; w.t = (19 - 8) * 3600;
    expect(channelStep(w)!.remind).toMatch(/water will have left that beach.*soldiers.*Shall we send them in\?/s); expect(channelStep(w)!.aim).not.toMatch(/bring back a load/);
  });

  it("the four landed from there, he is told that the soldiers are left", () => {
    const s = outside(), w = s.clock.world;
    say(s, "answer with one light"); say(s, "land the passengers"); say(s, "wait 5");
    // Swayed out ready, she waits for the way to come off the ship: he asked four times whether to hoist her out (2026-12-28).
    expect(channelStep(w)!.aim).toMatch(/Heave to.*cutter/); expect(channelStep(w)!.remind).toMatch(/swayed out.*Shall we heave to\? \(heave to\)/);
    say(s, "heave to");
    let said = ""; for (let i = 0; i < 60 && !w.service!.ended; i++) said += say(s, w.officers.inquiry ? "yes" : "wait 5");
    expect(said).toMatch(/passengers are landed, and it counts\. (?:The [a-z-]+ royalists are upon the beach yet, and the water will have left it|[A-Z][a-z-]+ of the royalists are coming off in the boats)/s);
    expect(said).not.toMatch(/night's work is done/);
  }, 120_000);

  it("and with the light answered, he is sending the four in: the landing's own steps", () => {
    const s = outside(), w = s.clock.world; w.lanterns![0]!.answered = w.t;
    expect(channelStep(w)!.aim).toMatch(/passengers/);
  });

  it("told in answer to next, is answered yes: he does what he proposed", () => {
    const s = inPool();
    expect(say(s, "next")).toMatch(/Shall we send the boats\?/);
    expect(say(s, "yes")).not.toMatch(LOST);
    expect(boats(s)).toEqual([true, true]);
  });

  it("no lets it go, and a yes after that, or after another order, is no answer to it", () => {
    const s = inPool(); say(s, "next");
    expect(say(s, "no")).toMatch(/Very good, sir/);
    expect(say(s, "yes")).toMatch(/There's no question waiting on you, sir/); expect(boats(s)).toEqual([false, false]);
    const t = inPool(); say(t, "next"); say(t, "out sweeps"); say(t, "yes");
    expect(boats(t)).toEqual([false, false]);
  });

  it("said of himself, unasked, is answered so too", () => {
    const s = inPool(), w = s.clock.world, lo = w.levelOrders!; stepLevelOrders(w);
    delete lo.toward; delete lo.remindedAt; delete lo.reminded; lo.quietSince = w.t - 21 * 60;
    expect(stepLevelOrders(w)).toHaveLength(1);
    say(s, "yes");
    expect(boats(s)).toEqual([true, true]);
  });

  it("with more than one thing to be done, does the first and says what comes after", () => {
    const s = inPool(at(19), false), w = s.clock.world;
    w.wind.meanDir += 22; // west by north: too near the way out for her to lie it, so that the sweeps come first
    expect(say(s, "next")).toMatch(/Shall we get her out\?/);
    const said = say(s, "yes");
    expect(said).toMatch(/And then, sir\? \(.*steer north by west\)/);
    expect(proposedOrders(w)!.order).not.toBe(undefined);
    const first = proposedOrders(w)!.order; say(s, "yes");
    expect(proposedOrders(w)?.order).not.toBe(first);
  });

  it("told at next after an officer's question that is still open, is what a yes answers, and the question is put again", () => {
    const s = inPool(), w = s.clock.world;
    w.officers.inquiry = { kind: "press-off", role: "master", nature: "danger", facts: { side: "larboard", proposed: "topsails" }, proposal: { kind: "make-sail", preset: "topsails" }, t: w.t } as never;
    expect(say(s, "next")).toMatch(/Shall we send the boats/);
    const said = say(s, "yes");
    expect(boats(s)).toEqual([true, true]);
    expect(said).toMatch(/Shall/);
    expect(w.officers.inquiry).not.toBeNull();
    expect(Object.values(ours(w).ship.sails).every((x) => x.stage === "furled")).toBe(true);
  });

  it("is not told at every next: asked again, he asks whether to run on, and yes runs the clock", () => {
    const s = inPool(at(19), false), w = s.clock.world, t = w.t;
    expect(say(s, "next")).toMatch(/Shall we get her out\?/);
    expect(say(s, "next")).toMatch(/Run on until something turns up/);
    s.clock.autoPause = "normal"; // with it off he runs the four hours out, a minute's work for the machine
    say(s, "yes");
    expect(w.t).toBeGreaterThan(t);
  });

  it("proposes nothing in this level that the parser does not read", () => {
    const worlds: World[] = [start(), inPool().clock.world, inPool(at(19), false).clock.world];
    const away = inPool(at(19), false).clock.world; tackleOf(ours(away)).forEach((a) => { if (a.where === "down") a.where = "aboard" as never; }); worlds.push(away);
    const dark = start(); Object.assign(ours(dark).ship, onTheLine(-900), { heading: PILOTS_LINE, u: 1.5 }); dark.t = at(17, 30); worlds.push(dark);
    const pool = start(); Object.assign(ours(pool).ship, onTheLine(0), { heading: PILOTS_LINE, u: 1 }); pool.t = at(16, 30); worlds.push(pool);
    const laid = session(); say(laid, "lay off the entry for me"); laid.clock.world.t = at(15, 40); worlds.push(laid.clock.world);
    for (const w of worlds) {
      const words = /\(([^()]*)\)$/.exec(channelStep(w)!.remind!)![1]!;
      for (const one of words.split("; ")) expect(interpretOffline(one.replace(/^or /, ""), contextFor(w)).unresolved, one).toBeFalsy();
    }
  });
});

describe("the pilot obeyed", () => {
  // At her own speed, and at the master's three knots: obeyed in both, and lying afloat to her anchor ten minutes after it is let go.
  it.each([[23, "no"], [23, "yes"], [8, "yes"]])("a captain who does what he is told, with nothing but next between, lies at anchor in the pool (seed %i, three knots: %s)", (seed, three) => {
    const w = pilotsLevel(seed), me = ours(w), s = createSession(w, { scenario: "pilots-channel", seed, autoPause: "normal" });
    say(s, "lay off the entry for me"); say(s, "take us in");
    let order = "next";
    for (let i = 0; i < 90 && !me.crew.moored && !me.ship.aground; i++) {
      const told = say(s, order).split("\n").filter((l) => l.startsWith("[")), last = told.at(-1) ?? "", his = told.filter((l) => /Pilot\)?:/.test(l)).at(-1) ?? "";
      const steer = his === last ? /[Ss]teer ([a-z -]+?)(?: now| till|,|\.)/.exec(his) : null;
      order = "next";
      if (/[Gg]et the sail off her|have the sail off her now/.test(his)) say(s, "take in all sail");
      if (/in the pool, Captain|Shall we let go the anchor\?/.test(his)) order = "let go the anchor";
      else if (/Shall we stand in for the entry/.test(last)) order = "yes";
      else if (/Put her about and stand out/.test(his)) order = "full and by on the larboard tack";
      else if (steer) order = `steer ${steer[1]}`;
      else if (/three knots, sir\?/.test(last)) order = three;
      else if (/I'd come .* Shall we|Shall we put her about/.test(last)) order = "no"; // the pilot has the way in, and the master's cautions are let go by
    }
    expect(me.ship.aground).toBeFalsy(); expect(me.crew.moored).toBeTruthy(); expect(channelStage(w)).toBe("pool");
    for (let i = 0; i < 5; i++) say(s, "wait 2");
    expect(me.ship.aground).toBeFalsy();
  });
});

it("at anchor on the heading he last steered, he is not held to be steering for the cove, and is reminded", () => {
  const w = start(), me = ours(w), lo = w.levelOrders!;
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE, u: 0, v: 0, r: 0 }); for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  w.t = at(17); me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning; w.lanterns![0]!.answered = w.t;
  const place = lo.places!.find((p) => p.id === "cove")!, heading = (Math.atan2(place.x - me.ship.x, place.y - me.ship.y) * 180) / Math.PI;
  me.crew.helm.order = { kind: "course", heading }; lo.steered = heading; me.crew.moored = { bower: "best" } as never;
  stepLevelOrders(w); expect(lo.aim).toMatch(/Hoist out the cutter/); w.t += 41 * 60;
  expect(stepLevelOrders(w).map((e) => e.type)).toEqual(["LevelReminder"]);
});
