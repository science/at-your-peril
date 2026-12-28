/**
 * Officers notice threats to the course and the objectives (docs/design/first-lieutenant.md): from
 * the reckoning the master sees danger minutes ahead and asks (the 1808 Regulations make warning of
 * dangers on the course his duty), and the first lieutenant minds the captain's aims; the officer of the watch cries out at
 * close quarters whatever anyone has said.
 */
import { describe, expect, it } from "vitest";
import { createTrial, TRIALS } from "../../src/exercise/trials.ts";
import { createObject } from "../../src/objects/objects.ts";
import { answerInquiry, type FindingKind } from "../../src/orders/officers.ts";
import { COURSE_KINDS } from "../../src/orders/lieutenant.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { stepWorld, type GameEvent, type World, ours } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";
import { keptWorld } from "../support/kept.ts";
import { boardingOrders, engageOrders, leadingOrders, markOrders } from "../../src/exercise/par.ts";

/** The master's own run of following the cutter, to the end: hoist her out, send her away, keep station, recall her, hoist her in. */
function followHer(w: World): GameEvent[] {
  const ev: GameEvent[] = [];
  leadingOrders(w);
  for (const end = w.t + 3 * 3600; w.t < end && !ev.some((e) => e.type === "Finished");) {
    ev.push(...stepWorld(w));
    leadingOrders(w);
  }
  return ev;
}

/** The master's own boarding of the hoy, to the end: lay her aboard, grapple, boarders away. */
function boardHer(w: World): GameEvent[] {
  const ev: GameEvent[] = [];
  for (const end = w.t + 3 * 3600; w.t < end && !ev.some((e) => e.type === "Finished");) {
    ev.push(...stepWorld(w));
    boardingOrders(w);
  }
  return ev;
}

/** The master and gunner's own run at the mark, to the end: quarters, the lee guns run out, firing as they bear when she lies to. */
function fireAtTheMark(w: World): GameEvent[] {
  const ev: GameEvent[] = [];
  markOrders(w);
  for (const end = w.t + 3 * 3600; w.t < end && !ev.some((e) => e.type === "Finished");) {
    ev.push(...stepWorld(w));
    markOrders(w);
  }
  return ev;
}

/** The sham fight as the master and first lieutenant fight it (par.ts): across the start, then by the coded captain's rules. */
function fightHer(w: World): GameEvent[] {
  const ev: GameEvent[] = [];
  engageOrders(w);
  for (const end = w.t + 3 * 3600; w.t < end && !ev.some((e) => e.type === "Finished");) {
    ev.push(...stepWorld(w));
    engageOrders(w);
  }
  return ev;
}

/** Running south before a moderate breeze, a buoy dead ahead `m` metres off, under a course the captain gave. */
function runningAt(m: number): World {
  const w = frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 8 }); // the sail the master would carry
  issueOrder(w, { kind: "steer", heading: 180 });
  w.objects.push(createObject("can", { id: "7", name: "the Mewstone buoy", x: ours(w).ship.x, y: ours(w).ship.y - m }));
  return w;
}

/** Sail until the event comes (an `Inquiry` about the course and the objectives only, not the sail). */
const until = (w: World, type: string, seconds = 900) => {
  const his = (e: GameEvent) => e.type === type && (type !== "Inquiry" || COURSE_KINDS.includes(e.data?.kind as FindingKind));
  const ev: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end && !ev.some(his);) ev.push(...sail(w, 0.5));
  return { all: ev, hit: ev.find(his) };
};

describe("standing into danger", () => {
  it("a buoy dead ahead on the captain's course: the master asks about three minutes out", () => {
    const w = runningAt(1600); // about seven minutes off
    const { hit } = until(w, "Inquiry");
    expect(hit?.data).toMatchObject({ role: "master", kind: "standing-into-danger" });
    const passAt = w.officers.lieutenant.reckoning!.closest[0]!.t; // as he reckons it
    expect(passAt - hit!.t).toBeGreaterThan(170);
    expect(passAt - hit!.t).toBeLessThanOrEqual(181);
    expect(hit!.significance).toBe(2);
    const words = describeEvent(hit!, w)!;
    expect(words).toMatch(/^Master: The Mewstone buoy is right ahead, sir\. As she lies, I fear we shall (run on board of it|pass very close aboard of it, and may touch it)\./);
    expect(words).toMatch(/Shall we alter course a point to (larboard|starboard), sir\?$/);
    expect(w.officers.inquiry?.proposal).toMatchObject({ kind: "steer" });
  });

  it("yes: she alters a point and passes clear, with no touch and no cry", () => {
    const w = runningAt(1600);
    until(w, "Inquiry");
    issueOrders(w, [answerInquiry(w, true)!]);
    const after = sail(w, 400);
    expect(after.some((e) => e.type === "ContactStarted")).toBe(false);
    expect(after.some((e) => e.type === "CloseQuarters")).toBe(false);
  });

  it("no: he warns once more inside two minutes of it, then the officer of the watch cries out under a minute from it, at significance 3", () => {
    const w = runningAt(1600);
    until(w, "Inquiry");
    answerInquiry(w, false);
    const again = until(w, "Inquiry");
    const passAt = w.officers.lieutenant.reckoning!.closest[0]!.t;
    expect(passAt - again.hit!.t).toBeLessThanOrEqual(120.5);
    expect(passAt - again.hit!.t).toBeGreaterThan(110);
    answerInquiry(w, false);
    const { all, hit } = until(w, "CloseQuarters");
    expect(all.some((e) => e.type === "Inquiry")).toBe(false); // nobody asks a third time
    expect(hit?.significance).toBe(3);
    expect(hit?.data).toMatchObject({ object: "7" });
    expect(Number(hit!.data!.inSeconds)).toBeLessThan(50);
    expect(describeEvent(hit!, w)).toMatch(/^Officer of the watch: The Mewstone buoy close aboard, right ahead, sir!/);
  });

  it("'I know it, I mean to pass close': he does not warn again; the officer of the watch still cries out", () => {
    const w = runningAt(1600);
    until(w, "Inquiry");
    answerInquiry(w, "noted");
    const { all, hit } = until(w, "CloseQuarters");
    expect(all.some((e) => e.type === "Inquiry")).toBe(false); // a level worse is not enough after "I know it"
    expect(hit?.significance).toBe(3);
  });

  it("'say no more': silence about it, but the officer of the watch still cries out", () => {
    const w = runningAt(1600);
    until(w, "Inquiry");
    answerInquiry(w, "silence");
    const { all, hit } = until(w, "CloseQuarters");
    expect(all.some((e) => e.type === "Inquiry")).toBe(false);
    expect(hit?.significance).toBe(3);
  });

  it("told no about one buoy, he still warns of the next one she stands into", () => {
    // Regression: what he had raised was remembered by kind alone, so a no about No. 1 silenced him about No. 2.
    const w = createTrial("narrows");
    issueOrder(w, { kind: "steer", heading: 132 });
    const warned: string[] = [];
    while (w.t < 700) {
      const ev = stepWorld(w);
      for (const e of ev) if (e.type === "Inquiry" && e.data?.kind === "standing-into-danger") warned.push(String((e.data.facts as Record<string, string>).object));
      if (w.officers.inquiry) answerInquiry(w, false);
    }
    expect([...new Set(warned)].slice(0, 2)).toEqual(["1", "2"]); // and on down the line of buoys
    for (const id of new Set(warned)) expect(warned.filter((x) => x === id).length).toBeLessThanOrEqual(2); // once, and once more as it nears
  });

  it("the next mark of a trial: the master proposes taking her round it on its proper side", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" }); // what the master would carry: he stays quiet
    // The captain cons her straight at No. 1, allowing for her leeway, twice as she closes it.
    const no1 = w.objects.find((o) => o.id === "1")!;
    const aim = () => {
      const drift = (Math.atan2(ours(w).ship.v, ours(w).ship.u) * 180) / Math.PI; // leeway, to starboard positive
      const bearing = (Math.atan2(no1.x - ours(w).ship.x, no1.y - ours(w).ship.y) * 180) / Math.PI;
      issueOrder(w, { kind: "steer", heading: (bearing - drift + 720) % 360 });
    };
    aim();
    sail(w, 120);
    aim();
    sail(w, 180);
    aim();
    const { hit } = until(w, "Inquiry", 900);
    expect(hit?.data).toMatchObject({ role: "master", kind: "standing-into-danger" });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "round", mark: "1", name: "No. 1", side: "starboard" });
    expect(describeEvent(hit!, w)).toMatch(/Shall we take her round it, leaving it to starboard, sir\?$/);
  });

  it("while the master is conning her round the course, he leaves the pilotage to him", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "sail-course" });
    const ev = sail(w, 1800, (types) => types.includes("Finished"));
    expect(ev.some((e) => e.type === "Finished")).toBe(true);
    expect(ev.filter((e) => (e.type === "Inquiry" && COURSE_KINDS.includes(e.data?.kind as FindingKind)) || e.type === "CloseQuarters")).toEqual([]);
  });
});

describe("his reckoning", () => {
  it("none with nothing in the sea to forecast against", () => {
    const w = frigateAtSea();
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 120);
    expect(w.officers.lieutenant.reckoning).toBeNull();
  });

  it("made when an order is given, kept while she sails as he reckoned, made again on a new order", () => {
    const w = runningAt(3000);
    sail(w, 1);
    const first = w.officers.lieutenant.reckoning!;
    expect(first.at).toBeLessThanOrEqual(1);
    sail(w, 30);
    expect(w.officers.lieutenant.reckoning!.at).toBe(first.at);
    issueOrder(w, { kind: "steer", heading: 190 });
    sail(w, 1);
    expect(w.officers.lieutenant.reckoning!.at).toBeGreaterThan(first.at);
  });
});

/** A point given relative to the trials' wind (from the north-east): `up` metres to windward, `across` to the right looking upwind. */
function windFrame(across: number, up: number) {
  const u = (45 * Math.PI) / 180, a = (135 * Math.PI) / 180;
  return { x: up * Math.sin(u) + across * Math.sin(a), y: up * Math.cos(u) + across * Math.cos(a) };
}

/** A course trial already started, on leg `leg`, the ship placed and stopped there. */
function trialAt(name: string, leg: number, at: { across: number; up: number }, heading: number, speed = 3): World {
  const w = createTrial(name);
  const p = w.exercise!.progress as { started: boolean; startT: number; leg: number };
  p.started = true;
  p.startT = 0;
  p.leg = leg;
  Object.assign(ours(w).ship, windFrame(at.across, at.up), { heading, u: speed, v: 0 });
  return w;
}

const ofHis = (ev: GameEvent[]) => ev.filter((e) => e.type === "Inquiry" && COURSE_KINDS.includes(e.data?.kind as FindingKind)).map((e) => e.data!.kind);

describe("the course", () => {
  it("the next mark on the wrong hand: he asks before she passes it, and proposes rounding it properly", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    // A course for a point three cables to leeward of No. 1, which is to be left to starboard: it would pass down her larboard side.
    const no1 = w.objects.find((o) => o.id === "1")!;
    const aimAt = { x: no1.x - 555 * Math.sin(Math.PI / 4), y: no1.y - 555 * Math.cos(Math.PI / 4) };
    issueOrder(w, { kind: "steer", heading: ((Math.atan2(aimAt.x - ours(w).ship.x, aimAt.y - ours(w).ship.y) * 180) / Math.PI + 360) % 360 });
    const { hit } = until(w, "Inquiry", 1200);
    expect(hit?.data).toMatchObject({ role: "master", kind: "wrong-side" });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "round", mark: "1", name: "No. 1", side: "starboard" });
    expect(describeEvent(hit!, w)).toMatch(/As she lies, sir, we shall leave No\. 1 to larboard, and our orders are to leave it to starboard\. Shall we take her round it, leaving it to starboard, sir\?$/);
  });

  it("passing a mark on its proper side, a cable off, raises nothing about the wrong side", () => {
    // Regression: her direction was once taken between her true position and a point of his forecast
    // track, which his guessed gusts set some metres apart: abeam of the mark it swung the wrong way.
    const w = createTrial("out-and-back", 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "steer", heading: 129 }); // passes No. 1 about a hundred metres to windward, leaving it to starboard
    const ev = sail(w, 900);
    expect(ofHis(ev).filter((k) => k === "wrong-side" || k === "standing-into-danger")).toEqual([]);
  });

  it("the finish line with the gate still to pass: he proposes the master sail the rest of the course", () => {
    const w = createTrial("windward-leeward");
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "steer", heading: ours(w).ship.heading });
    until(w, "StartCrossed", 600);
    sail(w, 360); // room to wear round (ticket T1) and still be above the line
    // Back down across the middle of the line, before the gate.
    const [a, b] = ["boat", "pin"].map((id) => w.objects.find((o) => o.id === id)!);
    const mid = { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
    const toMid = () => issueOrder(w, { kind: "steer", heading: ((Math.atan2(mid.x - ours(w).ship.x, mid.y - ours(w).ship.y) * 180) / Math.PI + 360) % 360 });
    toMid();
    // The course lies on the other tack: she is worn round (ticket T1), further to leeward, and aimed again.
    while (ours(w).crew.manoeuvre) stepWorld(w);
    toMid();
    const { hit } = until(w, "Inquiry", 600);
    expect(hit?.data).toMatchObject({ role: "master", kind: "finish-early" });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "sail-course" });
    expect(describeEvent(hit!, w)).toMatch(/As she lies, sir, we shall cross the finish line with the gate still to pass\. Shall we sail the rest of the course, sir\?$/);
  });

  it("overstanding the lay line: two minutes on, he suggests going about", () => {
    // Below No. 1 and far to the left of it on the starboard tack: the other tack would fetch it with room to spare.
    const w = trialAt("windward-leeward", 1, { across: -4000, up: 1852 }, 343);
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "full-and-by", tack: "starboard" });
    const t0 = w.t;
    const { all, hit } = until(w, "Inquiry", 600);
    expect(ofHis(all)).toEqual(["overstood"]);
    expect(hit!.t - t0).toBeGreaterThanOrEqual(120);
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "tack" });
    expect(describeEvent(hit!, w)).toMatch(/I believe we have stood on a little too far, sir\. She would fetch No\. 1 on the other tack now\. Shall we go about, sir\?$/);
  });

  it("overstanding, told no: he speaks again only as she stands on a point further, and not before", () => {
    const w = trialAt("windward-leeward", 1, { across: -900, up: 926 }, 343); // inside the lay line: she crosses it in ten minutes
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "full-and-by", tack: "starboard" });
    const said: { t: number; far: string }[] = [];
    while (w.t < 4200) {
      for (const e of sail(w, 0.5)) if (e.type === "Inquiry" && e.data?.kind === "overstood") said.push({ t: e.t, far: (e.data.facts as Record<string, string>).far! });
      if (w.officers.inquiry) answerInquiry(w, false);
    }
    expect(said.map((x) => x.far)).toEqual(["0", "1", "2"]);
    for (let i = 1; i < said.length; i++) expect(said[i]!.t - said[i - 1]!.t).toBeGreaterThan(120);
  });

  it("standing on toward the mark on a good board raises nothing", () => {
    const w = trialAt("windward-leeward", 1, { across: -600, up: 1852 * 0.8 }, 343);
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "full-and-by", tack: "starboard" });
    const ev = sail(w, 300);
    expect(ofHis(ev)).toEqual([]);
  });

  it("hove to with the clock running: after three minutes, he says she is making no ground", () => {
    const w = trialAt("windward-leeward", 1, { across: 0, up: 700 }, 343);
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "heave-to" });
    const { all, hit } = until(w, "Inquiry", 900);
    expect(ofHis(all)).toEqual(["not-making-ground"]);
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "sail-course" });
    expect(describeEvent(hit!, w)).toMatch(/We gain nothing on No\. 1, sir: she's hove to, and the clock running\. Shall the master sail the rest of the course, sir\?$/);
  });

  it("drifting off her station by the mark boat: he asks to bring her to again", () => {
    const w = createTrial("bring-to");
    const boat = w.objects.find((o) => o.id === "boat")!;
    // Hove to near the leeward edge of her station, two cables about the boat: she will drift out of it.
    Object.assign(ours(w).ship, { x: boat.x - 320 * Math.sin(Math.PI / 4), y: boat.y - 320 * Math.cos(Math.PI / 4), u: 0.5, v: 0, heading: 343 });
    Object.assign(w.exercise!.progress, { started: true, startT: 0 }); // put past the start line, the clock running
    issueOrder(w, { kind: "heave-to" });
    const { all, hit } = until(w, "Inquiry", 900);
    expect(all.some((e) => e.type === "StationTaken")).toBe(true);
    expect(hit?.data).toMatchObject({ role: "master", kind: "losing-station" });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "bring-to", target: "boat", name: "the mark boat" });
  });
});

describe("his findings hold steady", () => {
  // Regression: a finding at its threshold blinked in and out of the list every second or two (the
  // calibration corpus sampled it a dozen times in a minute). Each check now clears only with a margin.
  const appearances = (w: World, kind: string, seconds: number, at?: { t: number; spec: Parameters<typeof issueOrder>[1] }) => {
    let was = false, n = 0;
    while (w.t < seconds) {
      if (at && w.t >= at.t) { issueOrder(w, at.spec); at = undefined; }
      stepWorld(w);
      if (w.officers.inquiry) answerInquiry(w, false);
      const is = w.officers.findings.some((f) => f.kind === kind);
      if (is && !was) n++;
      was = is;
    }
    return n;
  };

  it("overstanding: once he has it in mind, gusts that let her fall off a little do not clear it", () => {
    const w = createTrial("windward-leeward");
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "full-and-by", tack: "starboard" });
    expect(appearances(w, "overstood", 1800)).toBeLessThanOrEqual(2);
  });

  it("the time allowed: an estimate wavering about the limit does not clear it", () => {
    const w = createTrial("windward-leeward");
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "full-and-by", tack: "starboard" });
    expect(appearances(w, "time-at-risk", 4800, { t: 600, spec: { kind: "heave-to" } })).toBeLessThanOrEqual(3);
  });
});

describe("the time allowed", () => {
  /** The hoy boarded by the master, played once: a copy of the world with her taken, and what happened on the way. */
  const hoyTaken = (() => {
    let ev: GameEvent[] = [];
    const world = keptWorld(() => {
      const w = createTrial("hoy");
      issueOrder(w, { kind: "make-sail", preset: "plain sail" });
      issueOrder(w, { kind: "sail-course" });
      ev = boardHer(w);
      return w;
    });
    return () => ({ w: world(), ev });
  })();
  // The guard against nagging: the master's own run of every trial, from the start to the finish.
  for (const trial of Object.keys(TRIALS)) {
    it(`the master sailing the course at his own pace: the first lieutenant has nothing to say (${trial})`, () => {
      const w = createTrial(trial);
      if (trial !== "boat" && trial !== "sham-fight" && trial !== "hoy") {
        issueOrder(w, { kind: "make-sail", preset: "plain sail" });
        issueOrder(w, trial === "bring-to" ? { kind: "bring-to", target: "boat", name: "the mark boat" } : { kind: "sail-course" });
      }
      const ev = trial === "hoy" ? hoyTaken().ev : trial === "boat" ? followHer(w) : trial === "great-guns" ? fireAtTheMark(w) : trial === "sham-fight" ? fightHer(w) : sail(w, 3 * 3600, (types) => types.includes("Finished"));
      expect(ev.some((e) => e.type === "Finished")).toBe(true);
      expect(ev.filter((e) => COURSE_KINDS.includes(e.data?.kind as FindingKind))).toEqual([]);
    });
  }

  it("the hoy taken and still lashed alongside: the master does not warn that she may touch her", () => {
    const { w, ev } = hoyTaken();
    expect(ev.some((e) => e.type === "Finished")).toBe(true);
    expect(w.grapple?.phase).toBe("taken");
    const after: GameEvent[] = [];
    for (const end = w.t + 600; w.t < end;) after.push(...stepWorld(w));
    expect(after.filter((e) => e.type === "Inquiry" && e.data?.kind === "standing-into-danger" && (e.data?.facts as { object?: string } | undefined)?.object === "hoy")).toEqual([]);
  });

  it("hove to for most of an hour: he warns once the estimate is past the time allowed, and after a no only as it doubles", () => {
    const w = trialAt("windward-leeward", 1, { across: 0, up: 700 }, 343);
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "heave-to" });
    // He says she is making no ground (and again after the wind shifts two points); the captain says no each time.
    let hit: GameEvent | undefined;
    for (let n = 0; n < 10 && hit?.data?.kind !== "time-at-risk"; n++) {
      if (hit) answerInquiry(w, false);
      hit = until(w, "Inquiry", 3 * 3600).hit;
    }
    expect(hit?.data).toMatchObject({ role: "first-lieutenant", kind: "time-at-risk" });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "sail-course" });
    expect(describeEvent(hit!, w)).toMatch(/Time is against us, sir\. At this rate I fear we shall be outside the time allowed by \w+ minutes?\. Shall the master sail the rest of the course, sir\?$/);
    answerInquiry(w, false);
    // Told no, he warns again only as it grows worse: ten minutes over, twenty, forty and so on. His
    // estimate jumps about while she is hove to, so a warning may skip a level, but never repeats one.
    const band = (over: number) => (over < 600 ? 0 : Math.floor(Math.log2(over / 600)) + 1);
    const said = [{ t: hit!.t, band: band(Number((hit!.data!.facts as Record<string, string>).overBy)) }];
    for (let n = 0; n < 3; n++) {
      const next = until(w, "Inquiry", 3 * 3600).hit;
      if (next?.data?.kind === "time-at-risk") said.push({ t: next.t, band: band(Number((next.data.facts as Record<string, string>).overBy)) });
      answerInquiry(w, false);
    }
    expect(said.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < said.length; i++) {
      expect(said[i]!.band).toBeGreaterThan(said[i - 1]!.band);
      expect(said[i]!.t - said[i - 1]!.t).toBeGreaterThanOrEqual(60);
    }
  });

  it("with the master conning and nothing to propose but more sail: he suggests all the sail she'll bear", () => {
    const w = trialAt("windward-leeward", 1, { across: 0, up: 700 }, 343);
    w.t = 8000; // the clock has run long: the time allowed is close
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    issueOrder(w, { kind: "sail-course" });
    const { hit } = until(w, "Inquiry", 900);
    expect(hit?.data).toMatchObject({ role: "first-lieutenant", kind: "time-at-risk" });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "carry-sail" });
  });
});
