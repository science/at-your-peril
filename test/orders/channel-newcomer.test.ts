/**
 * The pilot's channel as a newcomer played it (docs/review/pilots-channel-newcomer.md, 2026-12-27): his plain words read, and the officers' answers
 * that misled him put right. Each test is a thing that stopped him.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_ENTRY, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { proposedOrders, stepLevelOrders } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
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
const LOST = /don't understand|Which mark/;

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

describe("the first lieutenant's reminder", () => {
  const boats = (s: Session) => { const f = soldiersOf(s.clock.world)!.ferried; return [!!f?.boat, !!f?.jolly]; };

  it("told in answer to next, is answered yes: he does what he proposed", () => {
    const s = inPool();
    expect(say(s, "next")).toMatch(/Shall we send the boats\?/);
    expect(say(s, "yes")).not.toMatch(LOST);
    expect(boats(s)).toEqual([true, true]);
  });

  it("no lets it go, and a yes after that, or after another order, is no answer to it", () => {
    const s = inPool(); say(s, "next");
    expect(say(s, "no")).toMatch(/Very good, sir/);
    expect(say(s, "yes")).toMatch(LOST);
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
    say(s, "yes");
    expect(w.t).toBeGreaterThan(t);
  });

  it("proposes nothing in this level that the parser does not read", () => {
    const worlds: World[] = [start(), inPool().clock.world, inPool(at(19), false).clock.world];
    const away = inPool(at(19), false).clock.world; tackleOf(ours(away)).forEach((a) => { if (a.where === "down") a.where = "aboard" as never; }); worlds.push(away);
    const dark = start(); Object.assign(ours(dark).ship, onTheLine(-900), { heading: PILOTS_LINE, u: 1.5 }); dark.t = at(17, 30); worlds.push(dark);
    const pool = start(); Object.assign(ours(pool).ship, onTheLine(0), { heading: PILOTS_LINE, u: 1 }); pool.t = at(16, 30); worlds.push(pool);
    const laid = session(); say(laid, "lay off the entry for me"); worlds.push(laid.clock.world);
    for (const w of worlds) {
      const words = /\(([^()]*)\)$/.exec(channelStep(w)!.remind!)![1]!;
      for (const one of words.split("; ")) expect(interpretOffline(one.replace(/^or /, ""), contextFor(w)).unresolved, one).toBeFalsy();
    }
  });
});
