/**
 * What is said of the boats, the men and the tide in the pilot's channel is so (docs/review/pilots-channel-newcomer.md, faults 9, 10 and 11, 2026-12-27):
 * a jolly boat at the beach was "aboard", one at the bar was "on the booms", and standing out to sea from the pool ended the night there and then.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { knownGround, knownInPool, OUT } from "../../src/orders/channel.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { lightsLie, outCourse } from "../../src/orders/channel-lead.ts";
import { sandChecks, shutIn } from "../../src/orders/channel-sand.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { stepWaypoints } from "../../src/orders/waypoints.ts";
import { norm180 } from "../../src/core/angles.ts";
import { seawardCourse } from "../../src/orders/pilotage.ts";
import { shiftReckoned } from "../../src/orders/dead-reckoning.ts";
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
  const w = start(), me = ours(w), { along = 0, t = at(17, 55), men = true, anchored = true } = o;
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
const boatGone = (w: World, stage: "lying" | "leading" = "lying", along = -1500): void => { w.channel!.guide = { stage, want: stage === "lying" ? "lie" : "lead", ...onTheLine(along, 0) }; };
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

  it("is not on the booms when she lies at the bar with her light, or is at the beach", () => {
    const s = there(), w = s.clock.world;
    boatGone(w);
    expect(say(s, "hoist in the jolly boat")).toMatch(/A light to the jolly boat.*come back to us, and she'll be hoisted in/);
    delete w.channel!.guide; ferrying(w, "loading", 6);
    expect(say(s, "hoist in the jolly boat")).toMatch(/come off with whom she has.*hoisted in when they're out of her/);
    expect(say(s, "recall the jolly boat")).not.toMatch(/don't understand|booms/);
  });
});

describe("nobody is left without a word", () => {
  it("weighing with the jolly boat at the beach, or men on it still, he is told so", () => {
    const s = there(); ferrying(s.clock.world, "loading", 6);
    expect(say(s, "weigh anchor")).toMatch(/jolly boat's not back yet/);
    const two = there();
    expect(say(two, "weigh anchor")).toMatch(/Ashby.*a hundred and twenty of the .*on the beach yet/s);
  });

  it("with the jolly boat gone ahead with her light and nobody else away, there is nothing to say", () => {
    const s = there({ men: false }); boatGone(s.clock.world);
    expect(say(s, "weigh anchor")).not.toMatch(/not back yet|on the beach/);
  });

  it("stand out to sea, from the pool, does not end the night: there is the channel to go out by, and he is told how", () => {
    const s = there(), said = say(s, "stand out to sea");
    expect(said).not.toMatch(/night is over/); expect(s.dayEnded).toBeFalsy();
    expect(said).toMatch(/channel.*north by west/s); expect(said).toMatch(/\(.*weigh anchor; steer north by west\)/);
    expect(said).toMatch(/on the beach yet/);
  });

  // "S by E", he said, which was in again over the sands: his reckoning had her there yet (the evening played on the page, 2026-12-28).
  it("stand out to sea, over the bar, is by the pilot's line and not by where the chart puts her", () => {
    for (const astray of [0, 1000]) {
      const s = there({ along: OUT - 260, men: false, anchored: false, t: at(17, 2) }), w = s.clock.world;
      delete w.service!.ended; w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ship"; // the night's work not done, and so not over
      say(s, "wait 1"); shiftReckoned(w, onTheLine(astray, 80).x - onTheLine(0, 0).x, onTheLine(astray, 80).y - onTheLine(0, 0).y);
      if (astray) expect(Math.abs(norm180(seawardCourse(w, ours(w))! - (PILOTS_LINE + 180))), "by the chart, where he reckons her").toBeGreaterThan(90);
      expect(say(s, "stand out to sea"), String(astray)).toMatch(/stand her out to sea: (N by W|NNW|North|N\b)/);
    }
  });

  it("next, over the bar and not clear of the sands, with the jolly boat on her way back: there is something to wait for", () => {
    const s = there({ along: OUT - 60, men: false, anchored: false, t: at(19, 0) }), w = s.clock.world; boatGone(w, "leading", OUT + 60); w.channel!.guide!.stage = "coming";
    ours(w).ship.u = 2.8;
    for (let i = 0; i < 3 && w.channel!.guide!.stage === "coming"; i++) expect(say(s, "next")).not.toMatch(/nothing here to wait for/);
  });

  it("and over the bar, with the jolly boat still to be picked up, he is asked first", () => {
    const s = there({ along: OUT - 100, men: false, anchored: false, t: at(19, 5) }); boatGone(s.clock.world, "leading", OUT);
    const said = say(s, "stand out to sea");
    expect(said).not.toMatch(/night is over/); expect(said).toMatch(/jolly boat's pulling after us yet.*Shall we leave/s);
    expect(say(s, "stand out to sea")).toMatch(/night is over/);
  });
});

describe("the night over, told", () => {
  const out = (men: number, o: { pilot?: boolean } = {}) => {
    const s = there({ along: OUT - 100, anchored: false, t: at(18, 35) }), w = s.clock.world, p = soldiersOf(w)!;
    p.ferried!.aboard = men; if (men === p.count) { p.where = "ship"; delete p.place; }
    if (o.pilot) { boatGone(w, "leading", OUT); say(s, "stand out to sea"); }
    return say(s, "stand out to sea");
  };
  it("the men who came off, by their number, the four, and the log to be signed", () => {
    expect(out(120)).toMatch(/The hundred and twenty are between decks.*M\. de Kergoat.*lantern.*ten miles inland.*log to sign.*\(The night is over/s);
    expect(out(104)).toMatch(/A hundred and four of the hundred and twenty are between decks.*names of the sixteen who are still ashore/s);
    expect(out(119)).toMatch(/the name of the one who is still ashore/);
    expect(out(0)).toMatch(/The hundred and twenty waited on the beach.*tell him so to his face/s);
  });
  it("and the jolly boat, if she was left to pull after her", () => {
    expect(out(120)).not.toMatch(/jolly boat/); expect(out(60, { pilot: true })).toMatch(/The jolly boat was still pulling after you/);
  });
});

describe("the aim is so", () => {
  it("does not want the jolly boat back for the bar when she is there", () => {
    const s = there(), w = s.clock.world; soldiersOf(w)!.ferried!.boat = "first-cutter";
    expect(aim(s)).toMatch(/the jolly boat back in time to go down to the bar/);
    boatGone(w); expect(aim(s)).not.toMatch(/back in time to go down/);
  });

  it("gives the bar's shutting by the minutes left, when there is less than an hour", () => {
    const s = there({ men: false, t: at(18, 30) });
    expect(aim(s)).toMatch(/before the bar shuts, about .* minutes from now/); expect(aim(s)).not.toMatch(/eight o'clock/);
    expect(aim(there({ men: false, t: at(17, 10) }))).toMatch(/before the bar shuts at/);
  });

  it("outside the bar is outside it: nothing more of the channel", () => {
    const s = there({ along: -1980, men: false, anchored: false, t: at(19, 5) });
    expect(aim(s)).not.toMatch(/by the channel/);
  });

  it("on the sand for the night, leaves room for the master's sail on the west bank, which the wind blows off, and not on the east", () => {
    const on = (off: number) => { const s = there({ men: false, anchored: false, t: at(18, 25) }); Object.assign(ours(s.clock.world).ship, onTheLine(-900, off), { aground: { since: s.clock.world.t, lacking: 0.5, x: 0, y: 0 } }); return aim(s); };
    expect(on(-80)).toMatch(/till the morning tide, unless the master can press her off with sail/);
    expect(on(80)).toMatch(/till the morning tide\./);
  });
});

describe("what is in hand is not asked for again", () => {
  it("the anchor let go in the pool, he does not ask for it", () => {
    const s = there({ along: 90, t: at(16, 0), men: false, anchored: false }), w = s.clock.world, me = ours(w); // through the middle
    delete w.service!.ended; Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ship" }); delete w.shoreParties!.find((p) => p.kind === "passengers")!.place; me.ship.u = 1;
    expect(channelStep(w)!.remind).toMatch(/let go the anchor/);
    say(s, "let go the anchor"); expect(channelStep(w)!.remind ?? "").not.toMatch(/let go the anchor/);
  });
  it("the course given for when the anchor is up, he does not ask for it", () => {
    const s = there({ along: -1980, men: false, t: at(20, 13) }); say(s, "weigh anchor");
    expect(channelStep(s.clock.world)!.remind).toMatch(/\(steer north by west\)/);
    expect(say(s, "steer north by west")).toMatch(/as soon as the anchor's up/); expect(channelStep(s.clock.world)!.remind).toBeUndefined();
  });
  it("hove to for the jolly boat, he does not ask it again", () => {
    const s = there({ along: OUT - 450, men: false, anchored: false, t: at(18, 48) }), w = s.clock.world; boatGone(w, "leading", OUT);
    expect(channelStep(w)!.remind).toMatch(/Shall we heave to/); say(s, "heave to"); expect(channelStep(w)!.remind).toBeUndefined(); expect(aim(s)).toMatch(/jolly boat/);
  });
});

describe("the tide going, and the jolly boat at the bar", () => {
  /** Under her topsails on the way out, so far along the line. */
  const going = (along: number, t: number) => {
    const s = there({ along, t, men: false, anchored: false }), w = s.clock.world, me = ours(w); boatGone(w, "lying");
    me.ship.u = 2; for (const id of ["fore-topsail", "main-topsail"]) if (me.ship.sails[id]) me.ship.sails[id]!.stage = "set";
    return s;
  };
  const lost = (s: Session) => sandChecks(s.clock.world).filter((f) => f.kind === "tide-lost");
  // Nobody said a word from half past six, and the bar was shut on her (played as told, 2026-12-28).
  it("the first lieutenant asks to weigh while there is time to get her out, and not before, nor with a boat at the beach", () => {
    const asks = (s: Session) => sandChecks(s.clock.world).filter((f) => f.kind === "time-to-weigh");
    const s = there({ t: at(18, 38) }), w = s.clock.world, f = soldiersOf(w)!.ferried!; f.held = "told"; boatGone(w);
    w.t = at(18, 10); expect(asks(s)).toEqual([]);
    w.t = at(18, 40); expect(asks(s)[0]).toMatchObject({ proposal: { kind: "anchor", deck: { kind: "anchor", what: "weigh" } } });
    f.boat = "first-cutter"; expect(asks(s)).toEqual([]); delete f.boat;
    say(s, "weigh anchor"); expect(asks(s)).toEqual([]);
    const played = there({ t: at(18, 30) }); soldiersOf(played.clock.world)!.ferried!.held = "told"; boatGone(played.clock.world);
    expect(say(played, "wait 15")).toMatch(/Ashby.*water on the bar till a quarter past seven.*Shall we weigh/s);
  });
  // "Shall I make her ready for the ground?", he asked, with her under topsails and the bar two cables ahead: yes, and she lay there till morning (seed 1).
  it("the hour gone by with her coming down to the bar, and water on it still, she is not given up", () => {
    const s = going(-1350, at(19, 18)), w = s.clock.world;
    expect(shutIn(w)).toBeNull(); expect(lost(s)).toEqual([]);
    expect(aim(s)).toMatch(/last of the water.*north by west/); expect(aim(s)).not.toMatch(/morning/);
  });
  it("too far from it, or at anchor, she is", () => {
    expect(shutIn(going(-200, at(19, 25)).clock.world)).not.toBeNull(); expect(lost(there({ men: false, t: at(19, 30) }))).toHaveLength(1);
  });
  // "By the log we should be in the pool, Captain", he said, back aboard outside the sands: he had not kept the log while he was away in the boat (seed 2).
  it("come back aboard outside the bar, he does not take her to be in the pool", () => {
    const s = there({ along: OUT - 150, men: false, anchored: false, t: at(19, 25) }), w = s.clock.world;
    w.channel!.lost = { open: 0, on: -20, run: 0, t: at(18, 8) }; w.channel!.guide = { stage: "coming", want: "lie", ...onTheLine(OUT - 150, 5) };
    expect(say(s, "wait 2")).toMatch(/jolly boat's alongside/); expect(w.channel!.lost).toBeUndefined(); expect(knownInPool(w)).toBe(false);
  });
});

describe("the master", () => {
  it("calls a mark once as she drifts by it, and not at every turn of her head; and again when she has been away from it and come back", () => {
    const w = start(), me = ours(w); delete w.channel!.planning; w.t = at(15, 25); w.officers.enabled = false;
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); say(s, "lay off the entry for me");
    const e = w.levelOrders!.places!.find((p) => p.pencilled)!; e.id = "a mark of the captain's"; // the entry itself he does not call (2026-12-29)
    // Made to go to and fro past it: the way she makes is by her heading, his reckoning being where she is.
    const past = (m: number, heading: number) => { delete w.reckoned; Object.assign(me.ship, { x: e.x, y: e.y + m, heading, u: 1.5, v: 0 }); w.reckoned = { x: me.ship.x, y: me.ship.y, log: { t: w.t, kn: 3, leeway: 0 }, fix: null } as never; return stepWaypoints(w).length; };
    let calls = 0;
    for (let i = 0; i < 3; i++) calls += past(100, 180) + past(-20, 180) + past(-100, 0) + past(20, 0);
    expect(calls).toBe(1);
    past(1500, 180); expect(past(100, 180) + past(-20, 180)).toBe(1);
  });

  it("keeping a speed, makes no more sail when she takes the ground, and tells of no speed not made", () => {
    const w = start(), me = ours(w); delete w.reckoned; delete w.channel!.planning; w.t = at(15, 35);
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

  it("asks to take in all sail, and not to make sail: bare poles", () => {
    expect(describeOrder({ kind: "make-sail", preset: "bare poles" })).toBe("take in all sail");
    expect(describeOrder({ kind: "make-sail", preset: "topsails" })).toBe("make sail: topsails");
  });
});

describe("the course out, between the two lights", () => {
  const out = PILOTS_LINE + 180;
  const lying = (off: number, helm = out): number => {
    const w = there({ along: -300, t: at(18, 25), men: false }).clock.world, me = ours(w);
    Object.assign(me.ship, onTheLine(-300, off)); me.crew.helm.order = { kind: "course", heading: helm }; boatGone(w); w.t = at(18, 25);
    expect(lightsLie(w)).not.toBeNull();
    return Math.round(norm180(outCourse(w) - out));
  };
  it("pulled a little to windward of the line on purpose, she is not sent back across it", () => {
    expect(lying(-20)).toBe(0);
    expect(lying(-35)).toBeGreaterThan(0); // too far, and the sand is on that side as well
    expect(lying(-20, out + 17)).toBeGreaterThan(0); // on her way back from there, she goes on till they are opposite
  });
  it("to leeward of it she is sent up", () => {
    expect(lying(20)).toBeLessThan(0); expect(lying(5)).toBe(0);
  });
});

describe("the ending's count of the men", () => {
  it.each([[120, /and all the hundred and twenty royalists brought off/], [64, /and sixty-four of the hundred and twenty royalists brought off/], [0, /and none of the royalists brought off/]] as const)("%i of them", (n, words) => {
    const s = there({ along: OUT - 200 }), w = s.clock.world;
    soldiersOf(w)!.ferried!.aboard = n; delete w.channel!.guide;
    expect(say(s, "stand out to sea")).toMatch(words);
  });
});

/** A scripted evening (2026-12-28): anchored on the seaward side of the bar, she was told to hold on, and then that the bar had shut her in till morning. */
describe("at anchor to seaward of the bar", () => {
  it("she is not shut in when the bar shuts: nothing is asked about the morning tide, and she is to weigh and stand out", () => {
    const s = there({ along: -1850, t: at(19, 5), men: false }), w = s.clock.world;
    for (const t of [w.t, at(19, 35)]) {
      w.t = t;
      expect(shutIn(w)).toBeNull();
      expect(sandChecks(w).map((f) => f.kind)).not.toContain("tide-lost");
      expect(channelStep(w)!.aim).toMatch(/lies at anchor outside the bar.*weigh/);
      expect(channelStep(w)!.remind).toMatch(/\(weigh anchor; steer north by west\)/);
    }
  });
  it("and on the bar itself or within it, she is", () => {
    const s = there({ along: -1500, t: at(19, 5), men: false }); s.clock.world.t = at(19, 35);
    expect(shutIn(s.clock.world)).not.toBeNull();
  });
});

/** The same evenings: told only "steer north by west", he went out at a knot and a half under the sweeps with the wind on her beam, and the bar shut before her. */
describe("the way out, the anchor up and the wind serving", () => {
  const away = (o: { along?: number; veer?: number } = {}): Session => {
    const s = there({ along: o.along ?? 0, t: at(18, 25), men: false }), w = s.clock.world;
    say(s, "out sweeps"); say(s, "wait 6"); say(s, "weigh anchor"); say(s, "wait 8"); w.officers.inquiry = null;
    if (o.veer) w.wind.meanDir += o.veer;
    return s;
  };
  it("the first lieutenant asks for the topsails, and a yes to the master pulls her to the line and sets them there", () => {
    const s = away(), w = s.clock.world, me = ours(w), step = channelStep(w)!;
    expect(me.crew.moored).toBeFalsy();
    expect(step.aim).toMatch(/Set the topsails.*north by west/);
    expect(step.remind).toMatch(/\(set the topsails\)/);
    expect(say(s, "what would you advise?")).toMatch(/set the topsails/);
    Object.assign(me.ship, onTheLine(0, 30), { u: 0 }); // to leeward of the line, and no way on her
    expect(say(s, "set the topsails")).toMatch(/line.*Shall I\?/s);
    say(s, "yes");
    expect(aim(s)).toMatch(/pulling her up to the line, and will make sail there/);
    say(s, "wait 9");
    expect(effectiveArea(me)).toBeGreaterThan(0);
    expect(aim(s)).not.toMatch(/Set the topsails/);
  });
  it("the sail ordered and the hands aloft, he does not ask for it again; nor does a shift of the wind's change his mind", () => {
    const s = away(), w = s.clock.world;
    Object.assign(ours(w).ship, onTheLine(0, -40)); w.wind.veer = 9;
    expect(aim(s)).toMatch(/Set the topsails/);
    say(s, "set the topsails"); if (w.officers.inquiry) say(s, "no");
    expect(aim(s)).not.toMatch(/Set the topsails|under the sweeps/);
  });
  it("with the wind too near the way out for her to lie it, the sweeps take her out, as before", () => {
    const s = away({ veer: 34 });
    expect(aim(s)).toMatch(/under the sweeps/); expect(aim(s)).not.toMatch(/topsails/);
  });
});

describe("the whole mission played, 2026-12-28", () => {
  it("the anchor coming up, he is not asked to weigh; and steering the course out, he is not asked to steer it", () => {
    const s = there({ men: false }), w = s.clock.world, step = () => channelStep(w)!;
    ours(w).crew.helm.order = { kind: "rudder", angle: 0 };
    expect(step().remind).toMatch(/weigh anchor.*steer north by west/);
    say(s, "weigh anchor"); expect(step().remind).not.toMatch(/weigh anchor/);
    const q = there({ men: false, anchored: false }), x = q.clock.world; say(q, "out sweeps"); say(q, "wait 6"); ours(x).crew.helm.order = { kind: "course", heading: outCourse(x) };
    expect(channelStep(x)!.remind ?? "").not.toMatch(/steer north by west/); expect(step().remind ?? "").not.toMatch(/\(\)/);
  });
  it("the night over, the aim is not to pick up the jolly boat", () => {
    const s = there({ along: OUT - 450, anchored: false, men: false }), w = s.clock.world;
    boatGone(w); expect(aim(s)).toMatch(/pick up the jolly boat/);
    say(s, "stand out to sea"); say(s, "stand out to sea"); expect(aim(s)).toBe("The night is over.");
  });
  it("darkened in the pool before sunset, their light is looked for as soon as the sun is down, and not at half past five", () => {
    const w = start(), me = ours(w); Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    w.t = at(16, 0); me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning; w.channel!.shortAsked = true; delete w.service!.planTold;
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    say(s, "let go the anchor"); const said = say(s, "wait 8");
    expect(aim(s)).toMatch(/as soon as the sun is down/); expect(said).toMatch(/show us their light as soon as the sun's down/); expect(said).not.toMatch(/half past five/);
    expect(say(s, "when is the light due?")).toMatch(/as soon as the sun's down/);
  });
  it("standing in on the pilot's line, the master does not tell of the lee shore; standing out, he may", () => {
    const w = start(), me = ours(w); Object.assign(me.ship, onTheLine(-1500, 0), { heading: PILOTS_LINE }); w.t = at(16, 25);
    expect(knownGround(w, "lee-shore")).toBe(true); me.ship.heading = PILOTS_LINE + 180; expect(knownGround(w, "lee-shore")).toBe(false);
  });
});

describe("standing out by the captain's own eye", () => {
  // The rock and the mill are kept in one by a little to this side and a little to that (the user, 2026-12-29); he was asked "Shall we get her out?" at every course but north by west.
  const under = (heading: number, u: number) => {
    const s = there({ along: -900, men: false, anchored: false, t: at(18, 40) }), w = s.clock.world, me = ours(w);
    for (const id of ["fore-topsail", "main-topsail"]) me.ship.sails[id]!.stage = "set";
    Object.assign(me.ship, { heading, u }); me.crew.helm.order = { kind: "course", heading }; return channelStep(w)!;
  };
  const out = PILOTS_LINE + 180;
  it("he does not ask to get her out while she is going, whatever course she makes of it", () => {
    for (const off of [-22, -11, 0, 6, 11, 22]) expect(under(out + off, 1.5).remind ?? "", String(off)).not.toMatch(/get her out|steer north by west/);
  });
  it("he does with her stopped, or headed across the channel", () => {
    expect(under(out + 11, 0).remind).toMatch(/steer north by west/); expect(under(out + 80, 1.5).remind).toMatch(/steer north by west/);
  });
});

describe("her head being turned before she is weighed", () => {
  it("the captain is not told to weigh, nor to steer out: given again, the order weighed her before she was round, and she was lost on the bank (the browser's night, 2027-01-01)", () => {
    const s = there({ t: at(18, 20), men: false }), w = s.clock.world; ours(w).ship.heading = 257;
    expect(channelStep(w)!.remind).toMatch(/\(weigh anchor/);
    expect(say(s, "weigh anchor")).toMatch(/turn her head to north by west before I weigh/);
    say(s, "yes");
    const now = channelStep(w)!;
    expect(`${now.aim} ${now.remind ?? ""}`).not.toMatch(/weigh anchor|\(steer/);
    expect(now.aim).toMatch(/The master is turning her head to north by west, and will weigh as soon as she's round/);
    expect(say(s, "what do I do now?")).not.toMatch(/weigh anchor|\(steer/);
  });
});
