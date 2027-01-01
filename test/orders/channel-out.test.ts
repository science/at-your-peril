/**
 * Out of the pilot's pool (docs/design/the-pilots-channel.md, "Out of the pool under sail"): a course ordered while the anchor comes up
 * is steered under the sweeps, and no sail is set that nobody ordered; and sail ordered with no way on her waits, if the captain will, till she is pulled
 * up to the line (to-the-line.ts).
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { sailsSet } from "../../src/orders/channel.ts";
import { aimAbout } from "../../src/orders/kept.ts";
import { LINE } from "../../src/orders/to-the-line.ts";
import { shoalOn } from "../../src/orders/round-up.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { aimsInHand } from "../../src/present/aims-in-hand.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** At anchor in the pool in the dark, `off` metres east of the line, no sail on her, the sweeps out and her head turned to the way out. */
function turned(off = 0): Session {
  const w: World = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, off), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = at(18, 19);
  me.lights = "darkened";
  delete w.reckoned;
  delete w.channel!.planning;
  for (const p of w.shoreParties!) p.where = "ship";
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  for (const line of ["let go the anchor", "out sweeps", "wait 4", "steer north by west", "wait 2"]) say(s, line);
  return s;
}
const until = (s: Session, done: () => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(); i++) said += `\n${say(s, "wait 1")}`; return said; };

describe("a course ordered while the anchor is coming up, the sweeps manned", () => {
  it("is steered under the sweeps when she is free, and he sets no sail of himself", () => {
    const s = turned(), me = () => ours(s.clock.world);
    say(s, "weigh anchor");
    expect(say(s, "steer north by west")).toMatch(/N by W, as soon as the anchor's up/);
    until(s, () => !me().crew.moored, 15);
    say(s, "wait 2");
    expect(me().crew.moored ?? null).toBeNull();
    expect(me().crew.underWay ?? null).toBeNull();
    expect(me().crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
    expect(sailsSet(me())).toBe(false);
  }, 60_000);
});

describe("sail ordered with no way on her and the lee sand close", () => {
  const aweigh = (off: number) => { const s = turned(off); say(s, "weigh anchor"); until(s, () => !ours(s.clock.world).crew.moored, 15); return s; };

  it("he asks to pull her up to the line first; yes, and the topsails are set there with way on her, and she goes out clear", () => {
    const s = aweigh(50), me = () => ours(s.clock.world);
    expect(say(s, "set the topsails")).toMatch(/to the east of the line.*fall off farther to leeward.*sweeps first.*Shall I\?/s);
    expect(sailsSet(me())).toBe(false);
    expect(say(s, "yes")).toMatch(/pull her up to it under the sweeps, and set the sail/);
    expect(aimsInHand(s.clock.world).map((a) => a.words)).toContain("Sail to be set, once she is on the pilot's line");
    const said = until(s, () => sailsSet(me()), 12);
    expect(said).toMatch(/up to the line, sir, with way on her/);
    expect(byTheLine(me().ship).off).toBeLessThan(5);
    until(s, () => byTheLine(me().ship).along < -1200, 20);
    expect(me().ship.aground ?? false).toBe(false);
    expect(byTheLine(me().ship).along).toBeLessThan(-1200);
  }, 60_000);

  it("nobody asks for the topsails there and then beside him: the first lieutenant's counsel is the master's, asked before sail is ordered and after", () => {
    const FIRST = /the master would have her pulled up to the line with the sweeps, and (?:the topsails|all plain sail) set there\..*\(pull her up to the line; set (?:the topsails|all plain sail)\)/;
    const s = aweigh(50), w = s.clock.world;
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    w.service!.ended = "landed";
    expect(say(s, "what do I do now?")).toMatch(FIRST);
    expect(say(s, "Mr Penhallow, what would you advise?")).toMatch(/I'd have her up to the line under the sweeps first/);
    say(s, "set the topsails");
    expect(say(s, "what do I do now?")).toMatch(FIRST);
    // Yes to it is yes to the master, and the topsails he ordered wait for the line.
    expect(say(s, "yes")).toMatch(/I'll pull her up to it under the sweeps, and set the sail as soon as she's there/);
    expect(say(s, "what do I do now?")).not.toMatch(/Shall (?:I|he)/);
    expect(until(s, () => sailsSet(ours(s.clock.world)), 12)).toMatch(/up to the line, sir, with way on her/);
  }, 60_000);

  // Measured 2026-12-31: from rest the topsails alone let her head fall off 24 degrees with the wind W by S and 45 with it W by N, and she slid 77 metres, on to the sand; all plain sail never let her slide 40.
  it("with the wind farther ahead he would have all plain sail on her and not the topsails alone: yes, and she goes out clear; all plain sail ordered, he asks nothing", () => {
    const ahead = (s: Session) => { s.clock.world.wind.meanDir = 280; s.clock.world.wind.veer = 0; return s; }, s = ahead(aweigh(0)), me = () => ours(s.clock.world);
    expect(say(s, "set the topsails")).toMatch(/fall off under the topsails alone.*All plain sail would hold her.*Shall I set that\?/s); expect(sailsSet(me())).toBe(false);
    expect(say(s, "yes")).toMatch(/all plain sail/); expect(me().sailOrder?.spec).toMatchObject({ kind: "make-sail", preset: "all plain sail" });
    for (let i = 0; i < 20 && byTheLine(me().ship).along > -1200; i++) { ahead(s); say(s, "wait 1"); if (s.clock.world.officers.inquiry) say(s, "no"); }
    expect(me().ship.aground ?? false).toBe(false); expect(byTheLine(me().ship).along).toBeLessThan(-1200);
    expect(say(ahead(aweigh(0)), "set all plain sail")).not.toMatch(/Shall I/);
  }, 60_000);

  it("with the wind as it was in the usual night, the topsails from the line are set at a word", () => {
    const s = aweigh(0); s.clock.world.wind.meanDir = 259; s.clock.world.wind.veer = 0;
    expect(say(s, "set the topsails")).not.toMatch(/Shall I/);
  }, 60_000);

  it("told no, he sets them as ordered, and does not ask again", () => {
    const s = aweigh(50);
    say(s, "set the topsails");
    say(s, "no");
    expect(ours(s.clock.world).sailOrder?.spec).toMatchObject({ kind: "make-sail", preset: "topsails" });
    say(s, "take in all sail");
    expect(say(s, "set the topsails")).not.toMatch(/Shall I\?/);
  }, 60_000);

  it("well up to windward of the line there is nothing to ask", () => {
    expect(say(aweigh(-35), "set the topsails")).not.toMatch(/Shall I\?/);
  }, 60_000);

  it("ordered while she rides, he weighs first, and asks when she is free", () => {
    const s = turned(50);
    expect(say(s, "set the topsails")).toMatch(/weigh/);
    say(s, "yes");
    const said = until(s, () => s.clock.world.officers.inquiry?.kind === "line-first", 20);
    expect(said).toMatch(/I'd pull her up to the line with the sweeps first/);
    expect(sailsSet(ours(s.clock.world))).toBe(false);
  }, 60_000);

  // The user, 2026-12-31: "he won't set a course … until she's up to the line whatever that means".
  it("the way out ordered meanwhile is steered at once, and the sail set with it", () => {
    const s = aweigh(50);
    say(s, "set the topsails"); say(s, "yes");
    expect(say(s, "steer north by west")).toMatch(/Aye aye, sir: N by W\. She'll not come up to the line on that, so I'm setting the sail as she lies\./);
    expect(s.clock.world.kept ?? []).toEqual([]);
    expect(ours(s.clock.world).crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
    expect(ours(s.clock.world).sailOrder?.spec).toMatchObject({ kind: "make-sail", preset: "topsails" });
  }, 60_000);

  it("fifteen metres to windward of the line, or on it, he asks nothing, and she goes out clear", () => {
    for (const off of [-15, 0]) {
      const s = aweigh(off), me = () => ours(s.clock.world); Object.assign(me().ship, onTheLine(-20, off), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
      expect(say(s, "all plain sail"), String(off)).not.toMatch(/Shall I\?/);
      expect(say(s, "steer north by west")).toMatch(/Aye aye, sir/); expect(me().crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
      let lee = -99; for (let i = 0; i < 12 && byTheLine(me().ship).along > -600; i++) { say(s, "wait 1"); lee = Math.max(lee, byTheLine(me().ship).off); }
      expect(me().ship.aground ?? false).toBe(false); expect(lee).toBeLessThan(40); expect(byTheLine(me().ship).along).toBeLessThan(-600);
    }
  }, 120_000);

  it("he says how far she lies from the line, and what the line is", () => {
    expect(say(aweigh(50), "all plain sail")).toMatch(/She lies fifty-five yards to the east of the line of the rock and the mill, sir/);
  }, 60_000);

  it("the way out ordered over his question does not lose the sail: he asks once more, and then does as he is told", () => {
    const s = aweigh(50);
    say(s, "set the topsails");
    expect(say(s, "steer north by west")).toMatch(/as soon as she's moving\. But shall I pull her up to the line/);
    say(s, "steer north by west");
    expect(ours(s.clock.world).sailOrder?.spec).toMatchObject({ kind: "make-sail", preset: "topsails" });
    expect(ours(s.clock.world).crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
  }, 60_000);

  it("pulled and not sailed, she is steered the course ordered, however near the wind", () => {
    const s = aweigh(0);
    expect(say(s, "steer 335")).not.toMatch(/full and by/i);
    expect(ours(s.clock.world).crew.helm.order).toMatchObject({ kind: "course", heading: 335 });
    expect(say(s, "steer south west")).not.toMatch(/She'll not lie/);
  }, 60_000);

  it("the captain may take the helm on the way up, and the sail is set at the line all the same", () => {
    const s = aweigh(50), me = () => ours(s.clock.world);
    say(s, "set the topsails"); say(s, "yes"); say(s, "wait 1");
    expect(say(s, "steer north west by north")).toMatch(/sail's to wait till she's up to the line/);
    expect(say(s, "steer north north west")).not.toMatch(/sail's to wait/);
    expect(until(s, () => sailsSet(me()), 15)).toMatch(/up to the line, sir, with way on her: I'm setting (?:the sail now|all plain sail on her, for she'd fall off under the topsails alone)\./);
    expect(byTheLine(me().ship).off).toBeLessThan(20);
    expect(me().crew.helm.order).toMatchObject({ kind: "course", heading: 337.5 });
  }, 60_000);

  it("the way out ordered with the weighing does not end it when the anchor breaks out: it is for the line, as if it were ordered then", () => {
    const s = turned(50), me = () => ours(s.clock.world);
    say(s, "weigh anchor"); say(s, "steer north by west");
    // Up and down: asked for the topsails, he asks to pull her up first, and the anchor breaks out after the yes.
    for (let i = 0; i < 90 && !me().anchors!.some((a) => a.work?.kind === "heave" && a.work.upAndDown); i++) for (let k = 0; k < 20; k++) stepWorld(s.clock.world);
    say(s, "set the topsails");
    expect(me().afterWeigh).toBeTruthy();
    expect(say(s, "yes")).toMatch(/pull her up to it under the sweeps, and set the sail/);
    const said = until(s, () => sailsSet(me()), 12);
    expect(said).not.toMatch(/left off pulling her up/);
    expect(said).toMatch(/up to the line, sir, with way on her/);
    expect(me().crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
  }, 60_000);

  // The user's own evening, 2026-12-29: "make all the sail she will bear", yes to the question, and then twice more, and "now": put off each time.
  it("sail ordered again while it waits is the captain's word against his: it is set now, whatever comes of it", () => {
    const s = aweigh(50), me = () => ours(s.clock.world);
    say(s, "make all the sail she will bear"); say(s, "yes"); say(s, "wait 1");
    const said = say(s, "make all the sail she will bear");
    expect(said).toMatch(/setting (?:it|the sail) now/i); expect(said).not.toMatch(/as soon as she's up/);
    expect(aimAbout(s.clock.world, LINE)).toBeFalsy();
    expect(me().sailOrder?.spec).toMatchObject({ kind: "carry-sail" });
    expect(me().crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
    expect(s.clock.world.officers.inquiry).toBeNull();
    say(s, "wait 2"); expect(sailsSet(me())).toBe(true);
  }, 60_000);
  it("and so are \"now\", and an order with now in it", () => {
    for (const line of ["now", "do it now", "at once", "set the topsails now", "make sail immediately", "don't wait for the line"]) {
      const s = aweigh(50); say(s, "set the topsails"); say(s, "yes"); say(s, "wait 1");
      expect(say(s, line), line).toMatch(/setting (?:it|the sail) now/i);
      expect(ours(s.clock.world).sailOrder?.spec, line).toMatchObject({ kind: "make-sail" });
    }
    const asked = aweigh(50); say(asked, "set the topsails"); say(asked, "now");
    expect(ours(asked.clock.world).sailOrder?.spec).toMatchObject({ kind: "make-sail", preset: "topsails" });
  }, 300_000);
  it("the sail first ordered while she is pulled up waits, and he says how to have it now", () => {
    const s = aweigh(50); say(s, "pull her up to the line");
    expect(say(s, "set the topsails")).toMatch(/as soon as she's up to the line\. \(set the topsails again, to have (?:it|them) now\)|as soon as she's up to the line.*now/);
  }, 60_000);
  it("the anchor not yet up, it is set the moment it is", () => {
    const s = turned(50), me = () => ours(s.clock.world); say(s, "weigh anchor");
    for (let i = 0; i < 90 && !me().anchors!.some((a) => a.work?.kind === "heave" && a.work.upAndDown); i++) for (let k = 0; k < 20; k++) stepWorld(s.clock.world);
    say(s, "set the topsails"); say(s, "yes");
    expect(say(s, "set the topsails")).toMatch(/as soon as the anchor's up/);
    expect(until(s, () => sailsSet(me()), 12)).not.toMatch(/up to the line/);
    expect(byTheLine(me().ship).off).toBeGreaterThan(20);
  }, 60_000);

  it("another course ordered ends it, and he says the sail is not set", () => {
    const s = aweigh(50);
    say(s, "set the topsails"); say(s, "yes"); say(s, "wait 1");
    const said = say(s, "steer south by east") + say(s, "wait 1");
    expect(said).toMatch(/left off pulling her up to the line, sir\. The sail's not set yet/);
    expect(s.clock.world.kept ?? []).toEqual([]);
  }, 60_000);
});

describe("one counsel on the way out, and it is the master's (docs/review/mission-2-night-of-the-28th.md, \"Left\", 6)", () => {
  const ashore = (off: number) => { const s = turned(off), w = s.clock.world; say(s, "weigh anchor"); until(s, () => !ours(w).crew.moored, 15);
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); w.service!.ended = "landed"; return s; };
  it("being pulled up to the line by the captain's order, the first lieutenant does not ask for that again, and would have the topsails set when she is there, as the master will", () => {
    const s = ashore(50), w = s.clock.world; say(s, "pull her up to the line");
    for (let i = 0; i < 6 && aimAbout(w, LINE); i++) { const step = channelStep(w)!; expect(step.remind).toMatch(/pulling her up to the line.*as soon as she's up to it\? \(set (?:the topsails|all plain sail)\)/); expect(say(s, "what would you advise?")).not.toMatch(/I'd set the topsails/); say(s, "wait 0.5"); }
    expect(say(s, "set the topsails")).toMatch(/as soon as she's up to the line/); expect(channelStep(w)!.remind).toBeUndefined();
    expect(until(s, () => sailsSet(ours(w)), 15)).toMatch(/up to the line, sir, with way on her: I'm setting (?:the sail now|all plain sail)/);
  }, 60_000);
  it("the master's question open, the first lieutenant does not ask for the topsails over it as she gathers way", () => {
    const s = ashore(25), w = s.clock.world, me = ours(w); Object.assign(me.ship, onTheLine(0, 25), { u: 0, v: 0 }); say(s, "set the topsails"); expect(w.officers.inquiry?.kind).toBe("line-first");
    me.ship.u = 0.8; expect(channelStep(w)!.remind).toMatch(/the master would have her pulled up to the line.*\(pull her up to the line; set (?:the topsails|all plain sail)\)/);
  }, 60_000);
});

describe("\"pull her up to the line\": his own words, given as an order (docs/review/pilots-channel-newcomer.md)", () => {
  const off = (s: Session) => byTheLine(ours(s.clock.world).ship).off;
  const aweigh = (at: number) => { const s = turned(at); say(s, "weigh anchor"); until(s, () => !ours(s.clock.world).crew.moored, 15); return s; };

  it("to his question it is a yes", () => {
    const s = aweigh(50), me = () => ours(s.clock.world);
    say(s, "set the topsails");
    expect(say(s, "pull her up to the line")).toMatch(/pull her up to it under the sweeps, and set the sail as soon as she's there/);
    expect(s.clock.world.officers.inquiry).toBeNull();
    expect(until(s, () => sailsSet(me()), 12)).toMatch(/up to the line, sir, with way on her: I'm setting (?:the sail now|all plain sail)/);
  }, 60_000);

  it("of itself, she is pulled up to it and goes on out under the sweeps, and no sail is spoken of as waiting", () => {
    const s = aweigh(50), me = () => ours(s.clock.world);
    expect(say(s, "pull her up to the line")).toMatch(/Aye aye, sir\. I'll pull her up to it under the sweeps\./);
    expect(aimsInHand(s.clock.world).map((a) => a.words)).toContain("To be pulled up to the pilot's line");
    const said = until(s, () => off(s) < -15, 14);
    expect(said + say(s, "wait 1")).toMatch(/up to the line, sir, with way on her, and I'm steering north by west under the sweeps\. Say the word/);
    expect(sailsSet(me())).toBe(false);
    expect(me().ship.aground ?? false).toBe(false);
  }, 60_000);

  it("the sweeps are got out for it", () => {
    const s = aweigh(50);
    say(s, "in sweeps"); say(s, "wait 3");
    expect(say(s, "pull her up to the line")).toMatch(/I'll pull her up to it under the sweeps/);
    expect(until(s, () => off(s) < -15, 20)).not.toMatch(/left off/);
    expect(off(s)).toBeLessThan(0);
  }, 60_000);

  it("he says what is to be done first, or that there is nothing to do", () => {
    const s = turned(50);
    expect(say(s, "pull her up to the line")).toMatch(/off the ground first, sir\. \(weigh anchor/);
    expect(say(turned(-40), "weigh anchor; then pull her up to the line")).not.toMatch(/don't understand/);
    const up = aweigh(-40);
    expect(say(up, "pull her up to the line")).toMatch(/well up to the line already/);
    say(up, "set the topsails"); say(up, "wait 3");
    expect(say(up, "pull her up to the line")).toMatch(/sail on her\. \(take in all sail\)/);
    const outside = createSession(start(), { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    expect(say(outside, "pull her up to the line")).toMatch(/inside the sands, sir/);
  }, 60_000);

  it.each(["pull her up to the line", "pull her to the line", "pull us up to the line first", "bring her up to the line", "sweep her up to the line", "get her to the line with the sweeps", "pull her up on to the pilot's line", "take her up to the line under the sweeps"])("%s", (line) => {
    const r = interpretOffline(line, contextFor(start())).reply;
    expect(r).toMatchObject({ kind: "directive", directive: { intent: { kind: "sweeps", work: "out", to: "line" } } });
  });
});

describe("clear of the bar", () => {
  // 19:03 in the user's game, 2026-12-29: hove to in seven fathoms and deepening, "there's the sand ten yards ahead".
  it("the pilot takes no sand to be ahead where the water deepens", () => {
    const w = start(), me = ours(w); w.t = at(19, 4);
    for (const off of [-300, -125, 0, 200]) { Object.assign(me.ship, onTheLine(-2170, off), { heading: 324, u: 3.1, v: 0 }); expect(shoalOn(w, me, 600), String(off)).toBeNull(); }
    // And beside the channel it is sand yet.
    Object.assign(me.ship, onTheLine(-900, 0), { heading: PILOTS_LINE + 90, u: 1 }); expect(shoalOn(w, me, 300)).not.toBeNull();
  });
});
