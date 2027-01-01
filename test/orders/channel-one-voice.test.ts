/**
 * The pilot's channel as a third newcomer played it through the whole of mission 2 (docs/review/mission-2-newcomer-2.md, T284, 2026-12-30): two people at odds, or a thing said that
 * was not so. Each test is one of them.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit, tick, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { barWater, channelChecks } from "../../src/orders/channel.ts";
import { marksStand } from "../../src/orders/marks.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { anchorChecks } from "../../src/orders/anchor-watch.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { onSand, runForBar, sandChecks } from "../../src/orders/channel-sand.ts";
import { JOLLY, soldiersOf, tooLateFor } from "../../src/orders/ferry.ts";
import { FIELD_PIECE, placeGun } from "../../src/orders/field-gun.ts";
import { landInSight, nearestLand } from "../../src/orders/land-watch.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { harmLine } from "../../src/present/shut-in-words.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";
import { keptWorld } from "../support/kept.ts";

const laid = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** Standing in under plain sail from there, steering so. */
function standsIn(along: number, off: number, heading: number, kn = 3): { s: Session; w: World; said: string[]; run: (seconds: number, stop?: RegExp) => boolean } {
  const w = laid(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading, u: kn * KNOT, v: 0, r: 0 });
  w.t = at(16, 15); delete w.reckoned; w.landWatch = { lastSeen: w.t, bearing: 185 };
  me.crew.helm.order = { kind: "course", heading };
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), said: string[] = [];
  const run = (seconds: number, stop?: RegExp) => {
    for (const end = w.t + seconds; w.t < end && !me.ship.aground;) { runTo(s.clock, w.t + 1); const got = tick(s, 0); said.push(...got); if (stop && got.some((l) => stop.test(l))) return true; }
    return false;
  };
  return { s, w, said, run };
}
const CALLED = /Pilot\)?: .*[Ss]teer ([a-z -]+?) (?:till|now)/;

describe("do as the pilot says", () => {
  it("steers the course he has just called, and none of the master's, and the first lieutenant says the same", () => {
    const g = standsIn(-1700, -45, 180);
    expect(g.run(120, CALLED)).toBe(true);
    const his = CALLED.exec(g.said.find((l) => CALLED.test(l))!)![1]!;
    expect(say(g.s, "what do I do now?")).toContain(`(steer ${his})`);
    const answer = say(g.s, "do as the pilot says");
    expect(answer).not.toMatch(/the way in is by/i);
    const h = ours(g.w).crew.helm.order;
    expect(h.kind).toBe("course");
    expect(his).toMatch(/south-?southeast|southeast by south/);
    expect(Math.abs(norm180((h as { heading: number }).heading - 157.5))).toBeLessThan(12);
  }, 60_000);

  it("is steered so already, or told that the call is past, or that he has called for nothing: and no course of the master's own is put in its place", () => {
    const g = standsIn(-1700, -45, 180), order = () => JSON.stringify(ours(g.w).crew.helm.order);
    expect(say(g.s, "do as the pilot says")).toMatch(/He has called for no course yet, sir/);
    g.run(120, CALLED);
    say(g.s, "do as the pilot says"); const was = order();
    expect(say(g.s, "do what the pilot says")).toMatch(/She's steered so already, sir, as he called for: south/);
    expect(order()).toBe(was);
    g.w.pilot!.called = { t: g.w.t - 900, kind: "off-the-line", go: "left", heading: 146 }; delete g.w.pilot!.seen; ours(g.w).crew.helm.order = { kind: "course", heading: 169 };
    Object.assign(ours(g.w).ship, onTheLine(-1200, 0)); const now = order();
    const said = say(g.s, "do as the pilot says");
    expect(said).toMatch(/The last he called for was southeast by south, sir, at .*I'd not put her on it now/); expect(said).not.toMatch(/way in is by/);
    expect(order()).toBe(now);
  }, 60_000);

  it("the master, asked for his advice or how the marks stand, has the pilot's course and no other", () => {
    const g = standsIn(-1700, -45, 180);
    g.run(120, CALLED); const his = CALLED.exec(g.said.find((l) => CALLED.test(l))!)![1]!;
    expect(say(g.s, "what do you advise?")).toContain(`(steer ${his})`);
    say(g.s, "do as the pilot says"); g.run(5);
    expect(say(g.s, "how do the marks stand?")).not.toMatch(/that's the side to be on/);
  }, 60_000);

  it("put about, when that is what he says", () => {
    const g = standsIn(-1900, 190, 180);
    expect(g.run(60, /Put her about and stand out/)).toBe(true);
    expect(say(g.s, "do as the pilot says")).toMatch(/larboard tack/);
    expect(ours(g.w).crew.manoeuvre ?? ours(g.w).crew.helm.order.kind === "wind").toBeTruthy();
  }, 60_000);
});

describe("the pilot's course, and what she will lie", () => {
  it("is full and by when he wants her nearer the wind than she goes, and the master has nothing to say against it", () => {
    const g = standsIn(-2300, 75, 169);
    // The wind so far ahead that south by west is inside it.
    g.w.wind.meanDir = 246;
    expect(g.run(90, /rock's out to the right/)).toBe(true);
    const call = g.said.find((l) => /rock's out to the right/.test(l))!;
    expect(call).toMatch(/keep her full and by on the starboard tack till they're in one/i);
    expect(call).not.toMatch(/steer/i);
    expect(say(g.s, "do as the pilot says")).not.toMatch(/not lie/);
    expect(ours(g.w).crew.helm.order.kind).toBe("wind");
  }, 60_000);

  it("the marks open to the pilot off the entry are not in one to the master", () => {
    const g = standsIn(-2500, 22, 180);
    for (let off = 5; off < 60; off += 5) {
      Object.assign(ours(g.w).ship, onTheLine(-2500, off));
      if (channelChecks(g.w).some((f) => f.kind === "off-the-line")) { expect(marksStand(g.w), `${off} m`).not.toMatch(/are in one/); return; }
    }
    throw new Error("he never spoke");
  }, 60_000);
});

describe("fast on the sand near the top of the tide", () => {
  /** Run on to a bank with no sail set, and left there: what is said of it till an hour after the top of the tide. */
  const left = (minute: number, side: "east" | "west", t = at(16, minute)) => {
    const w = laid(), me = ours(w), by = side === "east" ? 1 : -1;
    Object.assign(me.ship, onTheLine(-700, by * (side === "east" ? 55 : 62)), { heading: PILOTS_LINE - by * (side === "east" ? 15 : 50), u: 1, v: 0, r: 0 });
    me.crew.helm.order = { kind: "course", heading: 140 }; me.lights = "darkened"; w.t = t;
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), said: string[] = [], asked: string[] = [];
    for (let k = 0; k < 75; k++) {
      runTo(s.clock, w.t + 60); said.push(...tick(s, 0));
      if (w.officers.inquiry) execute(s, w.officers.inquiry.kind === "leave-aboard" ? "yes" : "no");
      if (k % 12 === 5 && me.ship.aground) asked.push(`${say(s, "what do I do now?")} ${say(s, "when will she float?")} ${say(s, "what do you advise?")}`);
    }
    return { pilot: said.filter((l) => /Pilot\)?: .*(?:lift|not come off|near thing|here till)/.test(l)), asked, floated: said.findIndex((l) => /She floats/.test(l)) };
  };

  it("the pilot says one thing of it, and nobody says another", () => {
    for (const [minute, side] of [[40, "east"], [55, "east"], [68, "east"], [72, "east"], [50, "west"], [70, "west"], [85, "west"]] as const) {
      const g = left(minute, side), where = `${side}, ${minute}`;
      expect(g.pilot.length, `${where}\n${g.pilot.join("\n")}`).toBeLessThanOrEqual(2);
      // Told that it is a near thing, he says when it has gone by: and never that she'll lift and that she will not.
      if (g.pilot.length === 2) { expect(g.pilot[0], where).toMatch(/near thing/); expect(g.pilot[1], where).toMatch(/She hasn't lifted, Captain, and she'll not do it now/); }
      else expect(g.pilot.join(), where).not.toMatch(/hasn't lifted/);
      const no = /not come off|here till the morning\. She'll take/.test(g.pilot[0]!), first = g.asked[0]!;
      if (no) expect(first, where).not.toMatch(/should lift|may lift|we'll lay out the kedge|must lighten/); else expect(first, where).not.toMatch(/won't lift|Not on this tide|must lighten/);
    }
  }); // a minute and a half on a loaded machine: the suite's own five minutes, and no less
});

describe("what is said is so", () => {
  const fresh = (w = laid()) => ({ w, me: ours(w), s: createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }) });
  const furled = (w: World) => { for (const x of Object.values(ours(w).ship.sails)) x.stage = "furled"; };
  /** On the dry sand beside the channel, in the middle of the night. */
  const dry = (t: number) => { const g = fresh(); g.w.t = t; Object.assign(g.me.ship, onTheLine(-700, 70), { heading: 140, u: 0, v: 0, r: 0 }); furled(g.w); runTo(g.s.clock, g.w.t + 1); expect(g.me.ship.aground).toBeTruthy(); return g; };

  it("at the chart, with all of it laid off, he advises on what comes next and does not teach it again", () => {
    const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    expect(say(s, "what do you advise?")).toMatch(/lay off the entry for me/);
    say(s, "lay off the entry for me"); say(s, "lay off the pool for me");
    const said = say(s, "what do you advise?");
    expect(said).not.toMatch(/lay off|Protractor|Station pointer|rule/i); expect(said).toMatch(/make for the entry/);
  });

  it("told to see to her a few minutes before the top of the tide, he does, and asks no more", () => {
    const w = laid(), me = ours(w);
    Object.assign(me.ship, onTheLine(-700, 55), { heading: PILOTS_LINE - 15, u: 1, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: 140 }; me.lights = "darkened"; w.t = at(17, 12); furled(w); w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore";
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); let asked = 0;
    for (let k = 0; k < 40; k++) { runTo(s.clock, w.t + 60); tick(s, 0); const q = w.officers.inquiry?.kind; if (q === "tide-lost") asked++; if (q) execute(s, q === "tide-lost" || q === "leave-aboard" ? "yes" : "no"); }
    expect(asked).toBe(1); expect(w.channel!.night?.readied).toBeTruthy();
    expect(say(s, "what do you advise?")).toMatch(/has it in hand/);
  });

  it("aground she has no point of sailing, and the leadsman says once that there is no water", () => {
    const g = dry(at(22)), said: string[] = []; say(g.s, "keep the lead going");
    for (let k = 0; k < 90; k++) { runTo(g.s.clock, g.w.t + 60); said.push(...tick(g.s, 0)); if (g.w.officers.inquiry) execute(g.s, g.w.officers.inquiry.kind === "leave-aboard" ? "yes" : "no"); }
    expect(said.filter((l) => /No water/.test(l)).length).toBeLessThanOrEqual(1); expect(said.join("\n")).not.toMatch(/to spare under the keel/);
    expect(said.join("\n") + say(g.s, "status")).not.toMatch(/close-hauled|tack\b|sailing large|before the wind/); expect(say(g.s, "status")).toMatch(/\| aground \|/);
  });

  it("no boat is kept back for a ship that is on the sand till morning", () => {
    const g = dry(at(18, 45)); g.w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore";
    expect(onSand(g.w)?.lifts).toBe(false); expect(tooLateFor(g.w, soldiersOf(g.w)!, JOLLY)).toBe(false);
  });

  it("a sand that the tide has left is not the land", () => {
    const g = fresh(); g.w.t = at(22); Object.assign(g.me.ship, onTheLine(-1200, 0));
    const land = landInSight(g.w); if (land) expect(Math.abs(norm180(land.nearest - PILOTS_LINE))).toBeLessThan(90);
    const near = nearestLand(g.w, g.me.ship)!; expect(Math.abs(norm180(near.deg - PILOTS_LINE))).toBeLessThan(90);
  });

  it("the boat that is at the ferrying is named, and the one that lies idle", () => {
    const g = fresh(); g.w.t = at(17, 45); Object.assign(g.me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 }); furled(g.w); say(g.s, "let go the anchor"); runTo(g.s.clock, g.w.t + 180);
    Object.assign(g.w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    const f = soldiersOf(g.w)!; f.place = "cove"; f.where = "ashore"; Object.assign(f.ferried!, { jolly: { stage: "in", x: g.me.ship.x, y: g.me.ship.y } });
    expect(levelStep(g.w)!.aim).toMatch(/^The cutter lies idle, and could be sent for the soldiers too\. The jolly boat is bringing off/);
    f.ferried!.boat = "first-cutter"; expect(levelStep(g.w)!.aim).toMatch(/^The boats are bringing off/);
  });

  it("an anchor cut away is not in use", () => {
    const g = fresh(); tackleOf(g.me); const a = g.me.anchors!.find((x) => x.id === "stream")!; a.bent = true; a.where = "slipped"; a.buoy = { x: g.me.ship.x, y: g.me.ship.y };
    expect(say(g.s, "carry out the stream anchor astern")).toMatch(/on the ground where we left it, sir/);
    a.where = "lost"; delete a.buoy; expect(say(g.s, "carry out the stream anchor astern")).toMatch(/The stream anchor is gone, sir/);
  });

  it("a gun that has cut her rigging has touched her", () => {
    const g = fresh(); g.w.batteries = [{ id: FIELD_PIECE.id, opened: at(27), hits: 0 } as never];
    expect(harmLine(g.w)).toMatch(/never touched her/);
    (g.me.rulings ??= {} as never).told = [{ t: at(28), items: [{ what: "stay", mast: "fore" }] }] as never;
    expect(harmLine(g.w)).toBe(" The field-piece never put a ball into her, though it cut her rigging.");
  });
});

describe("a newcomer's words for orders that there are", () => {
  const outside = () => { const w = laid(); Object.assign(ours(w).ship, onTheLine(-2600, 100), { heading: 180, u: 1.5 }); w.t = at(15, 30); return w; };
  const pool = keptWorld(() => {
    const w = laid(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); w.t = at(18);
    Object.assign(ours(w).ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 }); execute(s, "let go the anchor"); runTo(s.clock, w.t + 200); return w;
  });
  const said = (w: World, line: string) => say(createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), line);
  it.each<[string, RegExp]>([
    ["what bearing is the spire?", /The ruined spire bears /], ["keep her as close to the wind as she'll go", /Full and by/], ["tack the ship and steer for the entry", /Ready about, sir\. Aye aye\. Then make for the entry/],
    ["bring her to anchor in the pool", /The pool's/], ["which way does the tide run?", /The tide sets to the eastward/], ["which side is the deeper water?", /by the chart, from where I put us/],
    ["how long to reach the entry?", /about twenty minutes/], ["how many men did we lose?", /We've lost no men/], ["stop the clock", /^Paused\.$/], ["should we tack?", /She'll stay/], ["what light have we left?", /It will be dark in/],
    ["get the boats ready for hoisting out", /Clear away the cutter/], ["stand in now, keeping the white rock in line with the mill", /Make for the entry/], ["heave to and wait for her", /Heave to, aye aye, sir\.$/],
  ])("outside, by day: %s", (line, is) => expect(said(outside(), line)).toMatch(is));
  it.each<[string, RegExp]>([
    ["what bearing is the spire?", /too dark to take a bearing/], ["give them one light in answer", /One light toward the shore/], ["how long would it take to weigh?", /^Mr Robert Ashby, first lieutenant: About six minutes, sir/],
    ["heave short on the anchor", /heaving in to a short stay/], ["turn her head to the north by west, ready to go out", /bring her head round to north by west/], ["turn her round with the sweeps till she heads south by east", /round to south by east/],
    // The four are aboard yet, and the line says nothing of them: he asks (four-asked.test.ts).
    ["send the cutter back for as many soldiers as she'll hold", /Are they to go in the cutter\?/], ["send the cutter back for as many soldiers as she'll hold, without the passengers", /for the soldiers/],
    ["slip the best bower", /Slip the cable/], ["row astern with the sweeps", /The sweeps are in/],
  ])("in the pool, in the dark: %s", (line, is) => expect(said(pool(), line)).toMatch(is));
  it("a yes or a no with more after it is a yes or a no", () => {
    for (const [line, is] of [["yes, give him the men", "yes"], ["no, a little further yet", "no"], ["no, keep them below out of the shot", "no"]] as const) {
      const w = pool(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
      w.officers.inquiry = { kind: "boats-to-come", role: "first-lieutenant", at: w.t, facts: { boats: "the cutter" }, proposal: { kind: "heave-to" } } as never;
      const got = say(s, line); expect(w.officers.inquiry, `${line}\n${got}`).toBeFalsy(); expect(is === "no" ? /Very good|Aye/.test(got) : !/^Officer of the watch: I don't/.test(got), got).toBe(true);
    }
  });
});

it("the morning's tide failing her is told, though he had said the evening before that she stayed", () => {
  const w = laid(), me = ours(w);
  Object.assign(me.ship, onTheLine(-700, 55), { heading: 140, u: 0, v: 0, r: 0 }); me.lights = "darkened"; for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; w.t = at(17, 32);
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), said: string[] = [];
  const run = (minutes: number) => { for (let k = 0; k < minutes && !s.dayEnded; k++) { runTo(s.clock, w.t + 60); said.push(...tick(s, 0)); if (w.officers.inquiry) execute(s, w.officers.inquiry.kind === "leave-aboard" ? "yes" : "no"); } };
  run(8); w.t = at(22, 50); run(65); w.t = at(27, 40); run(150);
  const pilot = said.filter((l) => /Pilot\)?: /.test(l)).join("\n");
  expect(pilot).toMatch(/not come off this tide[^]*she'll lift at about[^]*(?:I was out in it|She hasn't lifted)/);
}, 120_000);

describe("at anchor just past the pool, her stern swung on to the bank", () => {
  const swung = () => {
    const w = laid(), me = ours(w), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), said: string[] = [];
    w.t = at(16, 39); Object.assign(me.ship, onTheLine(100, 40), { heading: 170, u: 0.5, v: 0, r: 0 });
    for (const x of Object.values(me.ship.sails)) x.stage = "furled";
    w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore";
    const run = (minutes: number, until?: () => boolean) => { for (let k = 0; k < minutes && !until?.(); k++) { runTo(s.clock, w.t + 60); said.push(...tick(s, 0)); if (w.officers.inquiry) say(s, w.officers.inquiry.kind === "leave-aboard" ? "yes" : "no"); } };
    say(s, "let go the anchor"); run(4); say(s, "darken ship"); say(s, "turn her head to north by west"); run(100, () => w.t > at(17, 27) && !!me.ship.aground);
    return { w, me, s, said, run };
  };
  it("the pilot has her hove in on the cable at once, and she comes off; nobody says that the bar's shut, with an hour and a half of water on it", () => {
    const g = swung(); expect(g.me.ship.aground).toBeTruthy(); g.said.length = 0; g.run(2);
    const got = g.said.join("\n"); expect(got).toMatch(/Pilot\)?: She's swung her stern on to the bank.*\(heave in to a short stay\)/); expect(got).not.toMatch(/whatever you do|bar's shut/);
    say(g.s, "heave in to a short stay"); g.run(8); expect(g.me.ship.aground).toBeFalsy(); expect(g.said.join("\n")).not.toMatch(/bar's shut/);
  }, 120_000);
  it("and so says the first lieutenant, asked what to do, and not that she is there till the morning (played as told from the page, 2026-12-31: she lay there all night, and was fired into)", () => {
    const g = swung(); const told = say(g.s, "what do I do now?");
    expect(told).toMatch(/\(heave in to a short stay\)/); expect(told).not.toMatch(/morning tide/);
    say(g.s, "heave in to a short stay"); expect(say(g.s, "what do I do now?")).not.toMatch(/morning tide|heave in to a short stay/); g.run(8); expect(g.me.ship.aground).toBeFalsy();
  }, 120_000);
});

describe("shut in, with her anchor up", () => {
  it("the morning's water is not told as if it were tonight's, and a boat that can't be at the bar before it shuts is said to be too late", () => {
    const w = laid(), me = ours(w), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 }); w.t = at(19);
    expect(say(s, "send the jolly boat down to the bar with a light")).toMatch(/the bar shuts at .*, sir, and she'll not be there before it\./);
    w.t = at(19, 35); const now = say(s, "what now?"); expect(now).toMatch(/no water on the bar now, sir, till .* in the morning.*\(let go the anchor\)/); expect(now).not.toMatch(/none after it/);
    expect(say(s, "do as the pilot says")).not.toMatch(/half past four/);
  });
});

it("a captain who types nothing but next is reminded as he runs on: letting the time go by is no order", async () => {
  const w = laid(), me = ours(w), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" }), said: string[] = [];
  w.t = at(16, 54); Object.assign(me.ship, onTheLine(-370, 70), { heading: 72, u: 0, v: 0, r: 0 }); for (const x of Object.values(me.ship.sails)) x.stage = "furled"; me.lights = "darkened";
  while (w.t < at(18, 10)) said.push(...await submit(s, "next 15"));
  expect(said.join("\n")).toMatch(/A light on the shore/); expect(said.join("\n")).toMatch(/Their light's showing, sir, and the boats can go in from where she lies/);
});

describe("what a captain says to two boats, and to a no", () => {
  const riding = keptWorld(() => { const w = laid(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); w.t = at(18); Object.assign(ours(w).ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 }); execute(s, "let go the anchor"); runTo(s.clock, w.t + 200); return w; });
  it.each<[string, RegExp]>([["only the cutter, leave the jolly boat where she is", /Hoist out the cutter, aye aye/], ["set the topsails when the anchor's up", /Shall I weigh first/], ["send them in again", /Land the passengers|royalists/]])("%s", (line, is) =>
    expect(say(createSession(riding(), { scenario: "pilots-channel", seed: 1, autoPause: "off" }), line)).toMatch(is));
  it("\"no, keep her here\" of the jolly boat is a no, and no order to the ship", () => {
    const w = riding(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    w.officers.inquiry = { kind: "jolly-offered", role: "master", at: w.t, facts: {}, proposal: { kind: "guide", want: "lie" } } as never;
    const got = say(s, "no, keep her here"); expect(got).toMatch(/We'll not send the jolly boat/); expect(got).not.toMatch(/weigh|[Hh]eave/); expect(w.officers.inquiry).toBeFalsy();
  });
});

it("the boats recalled are both recalled", () => {
  const w = laid(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; w.t = at(17, 30); Object.assign(ours(w).ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  execute(s, "let go the anchor"); runTo(s.clock, w.t + 200); execute(s, "send both boats for the soldiers"); runTo(s.clock, w.t + 480); tick(s, 0);
  const got = say(s, "recall the boats"); expect(got).toMatch(/[Rr]ecall the cutter/); expect(got).toMatch(/The jolly boat will come off/);
});

it("a boat sent in as the anchor comes up is sent for one load, and is to follow", () => {
  const w = laid(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; w.t = at(17, 50); Object.assign(ours(w).ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  execute(s, "let go the anchor"); runTo(s.clock, w.t + 900); if (w.officers.inquiry) execute(s, w.officers.inquiry.kind === "leave-aboard" ? "yes" : "no"); w.shoreParties!.find((p) => p.ferried)!.place = w.shorePlaces![0]!.id; execute(s, "weigh anchor"); if (w.officers.inquiry) execute(s, w.officers.inquiry.kind === "leave-aboard" ? "yes" : "no");
  const got = say(s, "send the cutter for the soldiers"); expect(got).toMatch(/one load, and she must follow us/); expect(got).not.toMatch(/to and fro/);
  expect(say(s, "send the cutter back in for one more load, and she's to meet us outside")).toMatch(/come out to us over the bar/);
});

describe("shut in over low water, one truth from the first lieutenant (T284, the sixth night)", () => {
  /** Riding in the pool, the four landed, at an hour of the evening or the morning. */
  const lying = (t: number) => {
    const w = laid(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), four = w.shoreParties!.find((p) => p.kind === "passengers")!;
    Object.assign(four, { where: "ashore", place: "cove", met: true }); w.t = at(18); Object.assign(ours(w).ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    execute(s, "let go the anchor"); runTo(s.clock, w.t + 200); w.t = t; w.officers.inquiry = null;
    return { w, s };
  };
  const kinds = (w: World) => sandChecks(w).filter((f) => f.kind === "time-to-weigh");

  it("with a few minutes of the bar's water left he does not ask to weigh for it, and says so", () => {
    const { w, s } = lying(at(18, 20)), until = barWater(w)!.until;
    w.t = until - 1200; expect(kinds(w)[0]?.proposal).not.toBeNull();
    w.t = until - 300; expect(kinds(w)[0]).toMatchObject({ matter: "late", proposal: null });
    soldiersOf(w)!.ferried!.held = "told" as never; // he has been told of the tide, and has sent no more
    expect(say(s, "what now?")).toMatch(/she'd not be down to it by then: lie in the pool/);
  });
  it("in the morning, asked what to do as he asks to weigh, he says to weigh", () => {
    const { w, s } = lying(at(20)), opens = barWater(w)!.from;
    expect(say(s, "what now?")).toMatch(/lie in the pool, and go out on the morning tide/);
    w.t = opens - 600; expect(say(s, "what now?")).toMatch(/by the time that she is down to it: weigh, and stand north by west/);
  });
  it.each(["what can we do about that gun?", "can we get out of range of that gun?", "get us out of range"])("with the field-piece firing into her: %s", (line) => {
    const { w, s } = lying(at(20)), opens = barWater(w)!.from;
    w.t = opens - 3000; placeGun(w, { found: 0, team: 0, opens: w.t } as never); w.officers.inquiry = null;
    expect(say(s, line)).toMatch(/she may weigh, and find water on it when she is down to it. That field-piece will fire into her till she is out of its reach, and (?:none|\w+) of our guns/);
  });
  it("sitting on the sand he does not say that she will sit down", () => {
    const { w, s } = lying(at(19, 35)); while (!ours(w).ship.aground && w.t < at(21)) runTo(s.clock, w.t + 60);
    runTo(s.clock, w.t + 900); expect(sandChecks(w).find((f) => f.kind === "tide-lost")?.facts).toMatchObject({ sits: "yes" });
  });
});

describe("going out in the morning, under the gun (T284, the sixth night)", () => {
  const morning = () => {
    const w = laid(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), four = w.shoreParties!.find((p) => p.kind === "passengers")!;
    Object.assign(four, { where: "ashore", place: "cove", met: true }); w.t = at(18); Object.assign(ours(w).ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    execute(s, "let go the anchor"); runTo(s.clock, w.t + 200); w.t = at(27, 30); w.officers.inquiry = null; w.channel!.night = { low: at(23, 37), high: at(29, 45), sat: true } as never;
    return { w, s };
  };
  it("the pilot does not ask to let go the anchor again", () => {
    const { w } = morning(), me = ours(w);
    me.crew.moored = undefined as never; me.anchors!.forEach((a) => { a.where = "bows" as never; delete a.work; }); me.ship.u = 0.6; w.channel!.lost = { open: 0, on: 0, run: 0, t: w.t } as never;
    expect(channelChecks(w).filter((f) => f.kind === "pool-near")).toEqual([]);
    delete w.channel!.night; expect(channelChecks(w).filter((f) => f.kind === "pool-near")).not.toEqual([]); // and it is the night gone by that makes the difference
  });
  it("the first lieutenant says that a long cable may be slipped", () => {
    const weighs = (long: boolean) => { const { w, s } = morning(); if (long) ours(w).anchors!.find((a) => a.where === "down")!.out = 200; const got = say(s, "weigh anchor"); return w.officers.inquiry ? say(s, "no") : got; };
    expect(weighs(false)).toMatch(/will be a-weigh in about \w+ minutes/); expect(weighs(false)).not.toMatch(/slip it/);
    expect(weighs(true)).toMatch(/I'll slip it, and we leave the anchor\. \(slip the best bower\)/);
  });
});

describe("what the pilot knows of his own channel (T284, the sixth night)", () => {
  it("with him calling her courses by the marks, the master does not stop her for his own reckoning", () => {
    const g = standsIn(-1000, 0, PILOTS_LINE, 7), asked = () => { ours(g.w).ship.u = 7 * KNOT; delete ours(g.w).pilotSeen; return pilotageChecks(g.w).some((f) => f.kind === "sound-in"); };
    runTo(g.s.clock, g.w.t + 2); g.w.reckoned!.doubt!.base = 1800;
    expect(asked()).toBe(false);
    delete g.w.pilot; g.w.channel = undefined as never; expect(asked()).toBe(true); // it is his marks that make the difference
  });
  it("he says when she will sit down in the pool, and she does", () => {
    const w = laid(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); w.t = at(19); Object.assign(ours(w).ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    execute(s, "let go the anchor"); runTo(s.clock, w.t + 400);
    let f = pilotageChecks(w).find((x) => x.kind === "losing-water"); while (!f && w.t < at(21)) { runTo(s.clock, w.t + 120); f = pilotageChecks(w).find((x) => x.kind === "losing-water"); }
    const said = w.t + Number(f!.facts!["seconds"]); while (!ours(w).ship.aground && w.t < at(22)) runTo(s.clock, w.t + 60);
    expect(Math.abs(w.t - said)).toBeLessThan(900);
  }, 60_000);
});

it("lifting and touching on the flood, she is not asked to weigh the anchor that is to haul her off", () => {
  const w = laid(), me = ours(w);
  w.t = at(16, 30); Object.assign(me.ship, onTheLine(0, 0), { u: 0, v: 0, r: 0 });
  Object.assign(tackleOf(me).find((a) => a.id === "stream")!, { where: "down", lead: "stern", hauls: true, at: onTheLine(0, -170), out: 170, bitten: true }); delete me.clearSince;
  const asked = () => anchorChecks(w).some((f) => f.kind === "stream-offered");
  w.channel!.sand = { since: w.t - 600, last: w.t - 30, says: "lifts" }; expect(asked()).toBe(false);
  w.channel!.sand.last = w.t - 400; expect(asked()).toBe(true);
});

describe("under way for the bar, whether she can be there in time (T284)", () => {
  const goes = (kn: number, left: number, wind = 6, sail = true) => {
    const w = laid(), me = ours(w), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), out = PILOTS_LINE + 180;
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.where = "ship";
    w.t = at(18, 30); w.t = barWater(w)!.until - left; Object.assign(me.ship, onTheLine(-100, 0), { heading: out, u: kn * KNOT, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: out };
    w.wind.meanDir = out - 90; w.wind.meanSpeed = wind * KNOT; me.sailOrder = undefined as never; w.officers.inquiry = null;
    for (const [id, x] of Object.entries(me.ship.sails)) x.stage = sail && /topsail/.test(id) ? "set" as never : "furled" as never;
    return { w, s, now: () => say(s, "what do I do now?") };
  };
  it("in good time he says so, with her speed", () => {
    const g = goes(5, 2400, 14); expect(runForBar(g.w)).toMatchObject({ how: "in time" }); expect(g.now()).toMatch(/At five knots she'll be down to the bar in about \w+ minutes, and that's in time/);
  });
  it("too slow, he says what she wants, and what would help", () => {
    const g = goes(1, 1200, 14); expect(runForBar(g.w)).toMatchObject({ how: "late" }); expect(g.now()).toMatch(/she'll not be there before it shuts, sir. She wants about \w+ knots to be over it in time: more sail might do it/);
  });
  it("where no sail will do it, he would lie for the morning tide, and does not ask to get her out", () => {
    const g = goes(0.5, 300, 4, false), said = g.now(); expect(said).toMatch(/nothing we can set will give her that. I'd let go the anchor here, and lie for the morning tide. \(let go the anchor\)/); expect(said).not.toMatch(/get her out|take her out/);
  });
});

it("held by the stream anchor, the pilot calls her no courses, nor the master by the lights", () => {
  const g = standsIn(-1000, -60, 180), calls = () => channelChecks(g.w).map((f) => f.kind).filter((k) => k === "off-the-line" || k === "coming-in-one" || k === "pool-near");
  expect(calls()).toContain("off-the-line");
  Object.assign(tackleOf(ours(g.w)).find((a) => a.id === "stream")!, { where: "down", lead: "stern", hauls: true, at: onTheLine(-1000, -200), out: 150, bitten: true });
  expect(ours(g.w).crew.moored).toBeFalsy(); expect(calls()).toEqual([]);
});
