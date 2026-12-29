/**
 * Mission 2 played whole by a newcomer on the night of 28 December (docs/review/mission-2-night-of-the-28th.md): what was said that was not so, and what was not said, once
 * she was on the sand or left to run on. Each test is a thing that stopped him.
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { boatsEach } from "../../src/command/plain-service.ts";
import { describeEvent } from "../../src/present/text.ts";
import { closeInquiry } from "../../src/orders/officers.ts";
import { floatsAt } from "../../src/orders/master-asks.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { startTack } from "../../src/crew/manoeuvres.ts";
import { stepWaypoints } from "../../src/orders/waypoints.ts";
import { layOffEntry, layOffPool } from "../../src/orders/channel-entry.ts";
import { ofKind } from "../../src/orders/findings.ts";
import { draughtOf } from "../../src/orders/lighten.ts";
import { envOf, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const finding = (e: GameEvent, kind: string) => (e.type === "Inquiry" || e.type === "Remark") && e.data?.kind === kind;

/** Fast on the bank to leeward, no sail set: the four aboard yet, and she showing her lights. */
function onTheSand(h: number, m = 0): World {
  const w = start(), me = ours(w);
  w.t = at(h, m);
  let off = 40;
  while (depthAt(w, onTheLine(-700, off)) > draughtOf(me) - 0.5 && off < 120) off += 0.5;
  Object.assign(me.ship, onTheLine(-700, off), { heading: PILOTS_LINE, u: 0, v: 0, r: 0 });
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE };
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  delete w.reckoned; delete w.channel!.planning;
  for (let i = 0; i < 4; i++) stepWorld(w);
  if (!me.ship.aground) throw new Error("she is not on the sand");
  return w;
}
const steps = (w: World, minutes: number): GameEvent[] => { const out: GameEvent[] = []; for (let i = 0; i < minutes * 120; i++) out.push(...stepWorld(w)); return out; };

describe("a question left unanswered does not silence the others", () => {
  it("asked whether to darken ship and given no answer, the pilot and the first lieutenant go on about the sand and the friends' light", () => {
    const w = onTheSand(17, 10);
    for (let i = 0; i < 1200 && w.officers.inquiry?.kind !== "lights-showing"; i++) stepWorld(w);
    expect(w.officers.inquiry?.kind).toBe("lights-showing");
    const said = steps(w, 5);
    expect(said.some((e) => finding(e, "on-the-sand"))).toBe(true);
  }, 60_000);
});

describe("the evening lost on the sand", () => {
  it("is told, with the question of our lights still open", () => {
    const w = onTheSand(20, 56);
    expect(w.officers.inquiry?.kind).toBe("lights-showing");
    const said = steps(w, 10);
    expect(said.filter((e) => finding(e, "tide-lost"))).toHaveLength(1);
  }, 60_000);
});

describe("on the sand with their light showing", () => {
  it("the first lieutenant asks to send the four in from where she lies", () => {
    const w = onTheSand(17, 25); ours(w).lights = "darkened";
    const said = steps(w, 30).filter((e) => e.type === "LevelReminder").map((e) => String(e.data!.words)).join("\n");
    expect(said).toMatch(/Their light's showing, sir, and the boats can go in from where she lies/);
    expect(said).toMatch(/\(answer with one light, and land the passengers\)/);
  }, 60_000);
  it("and asks it though she took the ground steering for the cove, by an order that stands yet", () => {
    const w = onTheSand(17, 25); ours(w).lights = "darkened";
    w.levelOrders!.steered = PILOTS_LINE; w.levelOrders!.toward = true;
    expect(steps(w, 30).filter((e) => e.type === "LevelReminder").map((e) => String(e.data!.words)).join("\n")).toMatch(/Their light's showing, sir, and the boats can go in/);
  }, 60_000);
  it("and once they have gone up from the beach he does not speak of waiting for their light", () => {
    const w = onTheSand(20, 58); ours(w).lights = "darkened"; steps(w, 4);

    expect(say(session(w), "what do we do now?")).not.toMatch(/when the friends' light shows/);
  }, 60_000);
});

describe("held fast on the ground", () => {
  it("nobody goes about, or lies in irons, or box-hauls her", () => {
    const w = onTheSand(17, 40), me = ours(w);
    me.crew.manoeuvre = startTack(me.ship, envOf(w), me.crew.weatherliness.closeHauledTwa);
    steps(w, 2);
    expect(me.crew.manoeuvre).toBeNull();
  });
  it("the leadsman does not call the same water every five minutes", () => {
    const w = onTheSand(17, 40);
    say(session(w), "keep the lead going");
    const calls = steps(w, 60).filter((e) => e.type === "Sounding");
    expect(calls.length).toBeLessThanOrEqual(5);
  }, 60_000);
});

describe("run far off the land, the pilot's call to go in not answered", () => {
  /** Standing north-westward under plain sail, so many miles out from the entry. */
  const farOff = (h: number, m: number, miles: number): World => {
    const w = start(), me = ours(w), at0 = onTheLine(-2100 - miles * 1852, 0);
    w.t = at(h, m); layOffEntry(w);
    Object.assign(me.ship, at0, { heading: 325, u: 2.5, v: 0, r: 0 });
    me.crew.helm.order = { kind: "course", heading: 325 }; me.lights = "darkened";
    delete w.reckoned; for (let i = 0; i < 4; i++) stepWorld(w);
    return w;
  };
  it("too far off to be at the entry by the light, he is told so, and not asked to stand in for it", () => {
    const s = session(farOff(16, 17, 6));
    expect(say(s, "what do we do now?")).toMatch(/She's too far off to be at the entry by the light, sir\. The boats can do it from outside\. Shall we stand back, and anchor her there\? \(anchor outside the sands\)/);
    expect(say(session(farOff(15, 20, 1.5)), "what do we do now?")).toMatch(/Shall we stand in for it\?/);
  });
  it("ordered to the entry too late for the light, or with it gone, he is told so at once and not after an hour's beating", () => {
    const told = (w: World) => { const s = session(w); say(s, "make for the entry"); expect(ours(w).order?.spec).toMatchObject({ kind: "make-for" }); const e = []; for (let i = 0; i < 240; i++) e.push(...stepWorld(w)); return e.filter((x) => x.type === "LevelReminder").map((x) => String(x.data!.words)); };
    expect(told(farOff(16, 30, 2))).toEqual([expect.stringMatching(/too far off to be at the entry by the light/)]);
    expect(told(farOff(16, 58, 1.5))).toEqual([expect.stringMatching(/The light's gone, sir, and the marks with it/)]);
    expect(told(farOff(15, 20, 1.5))).toEqual([]);
  });
  it("the pilot's question of standing in goes when she could not be there by the light", () => {
    const w = farOff(15, 45, 1.5); for (let i = 0; i < 400 && w.officers.inquiry?.kind !== "bar-water"; i++) stepWorld(w);
    expect(w.officers.inquiry?.proposal).toMatchObject({ kind: "make-for" });
    w.t = at(16, 40); for (let i = 0; i < 40; i++) stepWorld(w);
    expect(w.officers.inquiry?.kind).not.toBe("bar-water");
  });
  it("with the light gone, he is not asked to anchor her where she is, ten miles from the boats' work, but to stand back", () => {
    const w = farOff(17, 5, 10), s = session(w);
    expect(say(s, "what do we do now?")).toMatch(/we're ten miles off the entry, too far for the boats\. Shall we stand back, and anchor her outside the sands\? \(anchor outside the sands\)/);
    expect(say(s, "anchor outside the sands")).toMatch(/I'll take her down toward the entry, and anchor her outside the sands/);
    expect(ours(w).order?.spec).toMatchObject({ kind: "make-for" });
  });
  it("and at the end of the night, with the friends gone, standing out to sea is leaving it, though there is no land near", () => {
    const w = farOff(21, 5, 31), s = session(w);
    say(s, "steer north"); // an order of his own, which closes the first lieutenant's question
    expect(w.officers.inquiry).toBeNull();
    expect(say(s, "stand out to sea")).not.toMatch(/no land near us to stand off from/);
    expect(w.service!.ended).toBeTruthy();
  });
});

describe("the entry and the pool, told once and by the better reckoning", () => {
  /** Where he reckons her, along the line in and at four knots; and what he calls there. */
  const reckonedAt = (w: World, along: number, off = 0): GameEvent[] => {
    Object.assign(w.reckoned!, onTheLine(along, off)); Object.assign(ours(w).ship, onTheLine(along, off), { heading: PILOTS_LINE }); w.reckoned!.log.kn = 4;
    w.t += 1;
    return stepWaypoints(w).filter((e) => e.type === "WaypointPassed");
  };
  const sailing = (): World => { const w = start(); w.t = at(15, 50); say(session(w), "wait 1"); layOffEntry(w); return w; };
  it("come to the entry by his order, the master does not say a second time that she is there", () => {
    const w = sailing(), v = ours(w);
    v.order = { id: 99, status: "active", spec: { kind: "make-for", target: "entry", name: "the entry" }, at: w.t } as never;
    expect(reckonedAt(w, -2400)).toEqual([]);
    v.order = null;
    expect([...reckonedAt(w, -2120), ...reckonedAt(w, -2090)]).toEqual([]);
    // Come up to by a course of the captain's, it is called as it was.
    const own = sailing();
    expect([...reckonedAt(own, -2400), ...reckonedAt(own, -2120), ...reckonedAt(own, -2090)]).toHaveLength(1);
  });
  it("unsure of her place by half a mile, he does not call the pool while the pilot has the marks to tell it by", () => {
    const passed = (doubt: number) => { const w = sailing(); layOffPool(w); Object.assign(w.reckoned!.doubt!, { base: doubt, run: 0, t: w.t }); return [...reckonedAt(w, -300), ...reckonedAt(w, -8), ...reckonedAt(w, 5)].length; };
    expect(passed(100)).toBe(1);
    expect(passed(900)).toBe(0);
  });
});

describe("yes to the pilot", () => {
  it("is carried out and answered by the master, who has the helm", () => {
    const w = start(); w.t = at(15, 17); layOffEntry(w); ours(w).lights = "darkened";
    const s = session(w); say(s, "wait 1");
    w.officers.inquiry = { ...ofKind("bar-water"), facts: {}, proposal: { kind: "make-for", target: "entry", name: "the entry" }, at: w.t, matter: "bar-water|open" };
    expect(say(s, "yes")).toMatch(/(Penhallow|[Mm]aster).*: Make for the entry, aye aye, sir\. I have the helm/);
  });
});

describe("small words put right", () => {
  it("being brought to an anchor by the master is work in hand, and next sees it through", () => {
    const s = createSession(anchorageLevel(1), { autoPause: "normal" }), w = s.clock.world;
    say(s, "bend the cables"); for (let i = 0; i < 40 && !tackleOf(ours(w)).some((a) => a.bent); i++) say(s, "wait 1");
    expect(say(s, "anchor in nine fathoms")).toMatch(/I have the ship now, sir/);
    expect(ours(w).comingTo).toBeTruthy(); closeInquiry(w);
    const t = w.t, said = say(s, "next");
    expect(said).not.toMatch(/no orders in hand to see through/);
    expect(w.t).toBeGreaterThan(t);
  }, 60_000);
  it("both boats, said so, are both hoisted out", () => {
    const ctx = contextFor(start());
    expect(boatsEach("hoist out both boats", ctx)).toEqual(["hoist out the jolly boat and tow her astern", "hoist out the cutter"]);
    expect(boatsEach("hoist out the boats", ctx)).toEqual(["hoist out the cutter"]);
  });
  it("a boat's petty officer begins his sentence with a capital", () => {
    const said = describeEvent({ t: 0, type: "LandingReported", significance: 3, data: { name: "launch", officer: "the boatswain", party: "the passengers", count: 4, how: "land" } } as never, start())!;
    expect(said).toMatch(/The launch's back, sir\. The boatswain reports/);
  });
  it("aground with the flood about to lift her, he does not name the hour that it is now", () => {
    const w = onTheSand(15, 0); const soon = () => { const t = floatsAt(w, ours(w)); return t !== null && t - w.t <= 600; };
    for (let i = 0; i < 120 && !soon(); i++) steps(w, 1);
    expect(ours(w).ship.aground).toBeTruthy(); closeInquiry(w);
    expect(say(session(w), "what would you advise?")).toMatch(/heave her off on the flood, in \w+ minutes or so\./);
  });
});
