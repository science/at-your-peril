/**
 * What is said of the boats, the men and the tide in the pilot's channel is so (docs/review/pilots-channel-newcomer.md, faults 9, 10 and 11, 2026-12-27):
 * a jolly boat at the beach was "aboard", one at the bar was "on the booms", and standing out to sea from the pool ended the night there and then.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { OUT } from "../../src/orders/channel.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { stepWaypoints } from "../../src/orders/waypoints.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { effectiveSailArea } from "../../src/ship/ship.ts";
import { describeOrder } from "../../src/present/view.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const aim = (s: Session) => channelStep(s.clock.world)!.aim;

/** The four ashore, so far along the line, under bare poles; at anchor, or adrift there. */
function there(o: { along?: number; t?: number; men?: boolean; anchored?: boolean } = {}): Session {
  const w = start(), me = ours(w), { along = 0, t = at(18, 30), men = true, anchored = true } = o;
  Object.assign(me.ship, onTheLine(along, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning; w.channel!.shortAsked = true;
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  w.service!.ended = "landed";
  Object.assign(soldiersOf(w)!, men ? { place: "cove" } : { where: "aboard" });
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  if (anchored) { say(s, "let go the anchor"); say(s, "wait 8"); }
  w.officers.inquiry = null;
  return s;
}
const effectiveArea = (v: Vessel) => v.cls.sails.reduce((a, x) => a + effectiveSailArea(x, v.ship.sails[x.id]!), 0);
const pilotGone = (w: World, stage: "lying" | "leading" = "lying", along = -1500): void => { w.channel!.guide = { stage, want: stage === "lying" ? "lie" : "lead", ...onTheLine(along, 0) }; };
const ferrying = (w: World, stage: "lowering" | "in" | "loading" | "out" | "emptying", load?: number): void => { soldiersOf(w)!.ferried!.jolly = { stage, ...onTheLine(300, 0), ...(load ? { load } : {}) }; };

describe("the jolly boat", () => {
  it("is where she is, gone in for the soldiers", () => {
    const s = there(), w = s.clock.world, where = () => say(s, "where is the jolly boat?");
    ferrying(w, "in"); expect(where()).toMatch(/pulling in to the beach/);
    ferrying(w, "loading", 6); expect(where()).toMatch(/at the beach/);
    ferrying(w, "out", 6); expect(where()).toMatch(/coming off to us, sir, with six of them/);
    ferrying(w, "emptying", 6); expect(where()).toMatch(/alongside/);
    delete soldiersOf(w)!.ferried!.jolly; expect(where()).toMatch(/aboard/);
  });

  it("is not on the booms when she lies at the bar with the pilot, or is at the beach", () => {
    const s = there(), w = s.clock.world;
    pilotGone(w);
    expect(say(s, "hoist in the jolly boat")).toMatch(/lying at the bar.*\(recall the jolly boat\)/);
    delete w.channel!.guide; ferrying(w, "loading", 6);
    expect(say(s, "hoist in the jolly boat")).toMatch(/at the beach.*\(recall the jolly boat\)/);
    expect(say(s, "recall the jolly boat")).not.toMatch(/don't understand|booms/);
  });
});

describe("nobody is left without a word", () => {
  it("weighing with the jolly boat at the beach, or men on it still, he is told so", () => {
    const s = there(); ferrying(s.clock.world, "loading", 6);
    expect(say(s, "weigh anchor")).toMatch(/jolly boat's not back yet/);
    const two = there();
    expect(say(two, "weigh anchor")).toMatch(/Ashby.*sixty of the .*on the beach yet/s);
  });

  it("with the pilot gone ahead in the jolly boat and nobody else away, there is nothing to say", () => {
    const s = there({ men: false }); pilotGone(s.clock.world);
    expect(say(s, "weigh anchor")).not.toMatch(/not back yet|on the beach/);
  });

  it("stand out to sea, from the pool, does not end the night: there is the channel to go out by, and he is told how", () => {
    const s = there(), said = say(s, "stand out to sea");
    expect(said).not.toMatch(/night is over/); expect(s.dayEnded).toBeFalsy();
    expect(said).toMatch(/channel.*north by west/s); expect(said).toMatch(/\(.*weigh anchor; steer north by west\)/);
    expect(said).toMatch(/on the beach yet/);
  });

  it("and over the bar, with the pilot in the jolly boat still, he is asked first", () => {
    const s = there({ along: OUT - 100, men: false, anchored: false, t: at(19, 40) }); pilotGone(s.clock.world, "leading", OUT);
    const said = say(s, "stand out to sea");
    expect(said).not.toMatch(/night is over/); expect(said).toMatch(/pilot.*jolly boat.*Shall we leave/s);
    expect(say(s, "stand out to sea")).toMatch(/night is over/);
  });
});

describe("the aim is so", () => {
  it("does not want the jolly boat back for a pilot who is away in her", () => {
    const s = there(), w = s.clock.world; soldiersOf(w)!.ferried!.boat = "first-cutter";
    expect(aim(s)).toMatch(/the jolly boat back in time for the pilot/);
    pilotGone(w); expect(aim(s)).not.toMatch(/back in time for the pilot/);
  });

  it("gives the bar's shutting by the minutes left, when there is less than an hour", () => {
    const s = there({ men: false, t: at(19, 5) });
    expect(aim(s)).toMatch(/before the bar shuts, about .* minutes from now/); expect(aim(s)).not.toMatch(/eight o'clock/);
    expect(aim(there({ men: false, t: at(17, 45) }))).toMatch(/before the bar shuts at/);
  });

  it("outside the bar is outside it: nothing more of the channel", () => {
    const s = there({ along: -1980, men: false, anchored: false, t: at(19, 40) });
    expect(aim(s)).not.toMatch(/by the channel/);
  });

  it("on the sand for the night, leaves room for the master's sail on the west bank, which the wind blows off, and not on the east", () => {
    const on = (off: number) => { const s = there({ men: false, anchored: false, t: at(19, 0) }); Object.assign(ours(s.clock.world).ship, onTheLine(-900, off), { aground: { since: s.clock.world.t, lacking: 0.5, x: 0, y: 0 } }); return aim(s); };
    expect(on(-80)).toMatch(/till the morning tide, unless the master can press her off with sail/);
    expect(on(80)).toMatch(/till the morning tide\./);
  });
});

describe("the master", () => {
  it("calls the entry once as she drifts by it, and not at every turn of her head; and again when she has been away from it and come back", () => {
    const w = start(), me = ours(w); delete w.channel!.planning; w.t = at(16, 0); w.officers.enabled = false;
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); say(s, "lay off the entry for me");
    const e = w.levelOrders!.places!.find((p) => p.pencilled)!;
    // Made to go to and fro past it: the way she makes is by her heading, his reckoning being where she is.
    const past = (m: number, heading: number) => { delete w.reckoned; Object.assign(me.ship, { x: e.x, y: e.y + m, heading, u: 1.5, v: 0 }); w.reckoned = { x: me.ship.x, y: me.ship.y, log: { t: w.t, kn: 3, leeway: 0 }, fix: null } as never; return stepWaypoints(w).length; };
    let calls = 0;
    for (let i = 0; i < 3; i++) calls += past(100, 180) + past(-20, 180) + past(-100, 0) + past(20, 0);
    expect(calls).toBe(1);
    past(1500, 180); expect(past(100, 180) + past(-20, 180)).toBe(1);
  });

  it("keeping a speed, makes no more sail when she takes the ground, and tells of no speed not made", () => {
    const w = start(), me = ours(w); delete w.reckoned; delete w.channel!.planning; w.t = at(16, 10);
    Object.assign(me.ship, onTheLine(-3200, 0), { heading: 190, u: 2, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: 190 };
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    w.officers.enabled = false;
    say(s, "make three knots"); say(s, "wait 5");
    Object.assign(me.ship, onTheLine(-900, 105), { u: 1.5, v: 0 });
    let said = say(s, "wait 1");
    expect(me.ship.aground).toBeTruthy();
    const drawing = () => effectiveArea(me), then = drawing();
    said += say(s, "wait 12");
    expect(me.ship.aground).toBeTruthy();
    expect(drawing()).toBeLessThanOrEqual(then * 1.02);
    expect(said).not.toMatch(/three knots/);
  });

  it("does not say she'll not lie a course that the men at the sweeps can point her on, with no sail set", () => {
    const s = there({ men: false, along: -400 }), me = ours(s.clock.world), wind = s.clock.world.wind.meanDir;
    say(s, "out sweeps"); say(s, "wait 6"); me.anchors = me.anchors!.map((a) => ({ ...a, where: "stowed" as const })); me.crew.moored = null as never;
    const order = `steer ${Math.round(wind + 25) % 360}`;
    expect(say(s, order)).not.toMatch(/not lie|full and by/i);
    expect(me.crew.helm.order).toMatchObject({ kind: "course", heading: Math.round(wind + 25) % 360 });
  });

  it("asks to take in all sail, and not to make sail: bare poles", () => {
    expect(describeOrder({ kind: "make-sail", preset: "bare poles" })).toBe("take in all sail");
    expect(describeOrder({ kind: "make-sail", preset: "topsails" })).toBe("make sail: topsails");
  });
});
