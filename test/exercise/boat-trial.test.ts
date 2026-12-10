/**
 * Following the cutter as an exercise in the world (docs/design/the-boat-ahead.md, G5): the trial
 * and its start, the master's own run as par, the judging through a whole run, running foul of
 * the boat, the station on the working-up board, and the orders and letters that name it.
 */
import { describe, expect, it } from "vitest";
import { CABLE, knots } from "../../src/core/units.ts";
import { beginStation, createBoard, placeAtStation, trialInHand } from "../../src/exercise/board.ts";
import { trialOrders, boardOrders } from "../../src/exercise/orders.ts";
import { computePar, leadingOrders } from "../../src/exercise/par.ts";
import { allowedFor, createTrial } from "../../src/exercise/trials.ts";
import { dayLetters } from "../../src/exercise/letters.ts";
import { boatVessel, FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

/** The captain's part played as the master plays it, until `done` or the exercise ends. */
function follow(w: World, done: (ev: GameEvent[]) => boolean = () => false, most = 3 * 3600): GameEvent[] {
  const all: GameEvent[] = [];
  leadingOrders(w);
  for (const end = w.t + most; w.t < end;) {
    const ev = stepWorld(w);
    all.push(...ev);
    if (done(ev) || ev.some((e) => e.type === "Finished" || e.type === "ExerciseFailed")) break;
    leadingOrders(w);
  }
  return all;
}
const lead = (w: World) => {
  const ex = w.exercise;
  if (ex?.kind !== "lead") throw new Error("not following the boat");
  return ex;
};
const fromMark = (w: World, id = "boat") => {
  const o = w.objects.find((x) => x.id === id)!;
  return Math.hypot(ours(w).ship.x - o.x, ours(w).ship.y - o.y);
};

describe("the trial: follow the cutter", () => {
  it("opens with the ship hove to under topsails by the mark boat, the cutter on the booms, and no clock running", () => {
    const w = createTrial("boat", 1, { par: false });
    expect(w.t).toBe(0);
    expect(ours(w).crew.manoeuvre).toMatchObject({ kind: "heave-to", phase: "hove to" });
    expect(fromMark(w)).toBeGreaterThan(0.8 * CABLE);
    expect(fromMark(w)).toBeLessThan(2.5 * CABLE);
    expect(ours(w).boats.boats[FIRST_CUTTER]!.stage).toBe("stowed");
    expect(lead(w)).toMatchObject({ trial: "boat", title: "Follow the cutter", leading: { boat: FIRST_CUTTER, mark: "boat" }, progress: { started: false } });
    // Nothing starts it but hoisting her out.
    for (let i = 0; i < 240; i++) stepWorld(w);
    expect(lead(w).progress.started).toBe(false);
  });

  it("the clock starts with the order to hoist her out", () => {
    const w = createTrial("boat", 1, { par: false });
    expect(hoistOut(w).ok).toBe(true);
    const ev = stepWorld(w);
    const begun = ev.find((e) => e.type === "LeadBegun")!;
    expect(begun).toMatchObject({ significance: 1 });
    expect(describeEvent(begun, w)).toBe("Master: I have noted the time, sir: it runs until she is stowed again.");
    expect(lead(w).progress).toMatchObject({ started: true, startT: w.t });
  });

  it("par is the master's own run: about three quarters of an hour, the boat never touched", () => {
    const w = createTrial("boat", 1, { par: false });
    const par = computePar(w);
    expect(par.touches).toBe(0);
    expect(par.time!).toBeGreaterThan(35 * 60);
    expect(par.time!).toBeLessThan(75 * 60);
    // The player's world is untouched by it.
    expect(w.t).toBe(0);
    expect(boatVessel(w)).toBeNull();
    const laid = createTrial("boat", 1);
    expect(laid.exercise!.par).toBe(par.time);
    expect(laid.exercise!.limit).toBe(allowedFor(par.time));
  });

  it("the captain giving the master's orders: every stage is judged, and his time is par's", () => {
    const w = createTrial("boat", 1);
    const ev = follow(w);
    const done = ev.find((e) => e.type === "Finished")!;
    const ex = lead(w), r = ex.result!, m = r.lead!;
    expect(r).toMatchObject({ accomplished: true, touches: 0, reason: null });
    expect(r.total!).toBeCloseTo(ex.par!, 3); // the officers aboard change nothing of the run
    expect(r.grade).toBe("highly creditable");
    expect(r.total!).toBeCloseTo(r.elapsed! + m.offStation, 3);
    // Hoisting out about ten minutes and a half, in about five and a half, for an average crew in this breeze.
    expect(m.out!).toBeGreaterThan(8 * 60);
    expect(m.out!).toBeLessThan(12 * 60);
    expect(m.in!).toBeGreaterThan(4 * 60);
    expect(m.in!).toBeLessThan(7 * 60);
    // Three turns and four signals (the last, number 70), each answered by the signal midshipman.
    expect(m).toMatchObject({ turns: 3, followed: 3, signals: 4, answered: 4, blows: 0 });
    expect(m.answerMean!).toBeGreaterThan(15);
    expect(m.answerMean!).toBeLessThan(75);
    // She led a quarter of an hour or more, and the master was in station for most of it.
    expect(m.led).toBeGreaterThan(12 * 60);
    expect(m.offStation).toBeLessThan(m.led / 2);
    // The report at the finish: the time, what was added and why, and the account of the station.
    const said = describeEvent(done, w)!;
    // (Nothing is added, and nothing said of it, when she was never out of her station.)
    if (m.offStation > 0) expect(said).toMatch(/^Master: Finished, sir! \d+ minutes( \d+ seconds?)?, and (\d+ minutes?( \d+ seconds?)?|\d+ seconds?) for the time out of her station: \d+ minutes( \d+ seconds?)?, inside the /);
    else expect(said).toMatch(/^Master: Finished, sir! \d+ minutes( \d+ seconds?)?, inside the /);
    expect(said).toMatch(/She was in her station \d+ minutes( \d+ seconds?)? of the \d+ minutes( \d+ seconds?)? the boat led us; turned where she turned at each of her three turns; and answered each of her four signals, in \d+ seconds on the average, sir\.$/);
    expect(ev.some((e) => e.type === "ContactStarted")).toBe(false); // hauled in on her line, she touches the side: no collision
  });

  it("running foul of the cutter while she is away: the cry, fifteen minutes, and no highly creditable", () => {
    const w = createTrial("boat", 1);
    follow(w, () => lead(w).progress.led > 60);
    const boat = boatVessel(w)!;
    // The ship is put down 40 m off her beam (her stem some 20 m ahead of that), heading for her with five knots on: a hard blow. (Put down
    // on top of her, the touch is as soft as her way across the boat happens to be, and a touch no harder
    // than firm is taken for meant while the master keeps his station on the boat.)
    const me = ours(w).ship, across = (boat.ship.heading + 90) * (Math.PI / 180);
    me.x = boat.ship.x - 40 * Math.sin(across);
    me.y = boat.ship.y - 40 * Math.cos(across);
    me.heading = (boat.ship.heading + 90) % 360;
    // Each step until they touch, she is held at that speed and the boat still, so that the stem takes
    // the boat square on her beam whatever the master and the boat's officer do meanwhile.
    let ev: GameEvent[] = [];
    for (let i = 0; i < 60 && !ev.some((e) => e.type === "ContactStarted"); i++) {
      me.u = knots(5);
      me.v = 0;
      me.r = 0;
      boat.ship.u = 0;
      boat.ship.v = 0;
      ev = stepWorld(w);
    }
    const foul = ev.find((e) => e.type === "BoatFouled")!;
    expect(foul).toMatchObject({ significance: 3 });
    expect(describeEvent(foul, w)).toBe("Officer of the watch: We have run foul of our own cutter, sir!");
    expect(describeEvent(ev.find((e) => e.type === "PenaltyTaken")!, w)).toBe("Master: Fifteen minutes added for running foul of the cutter, sir.");
    expect(describeEvent(ev.find((e) => e.type === "ContactStarted")!, w)).toMatch(/the cutter/i);
    expect(lead(w).progress).toMatchObject({ blows: 1, touches: 1 });
  });

  it("the Port Admiral's orders name the three parts of it, the clock and what is added", () => {
    const w = createTrial("boat", 1);
    const text = trialOrders(w).join("\n");
    expect(text).toMatch(/is to exercise her people at working with her boats/);
    expect(text).toMatch(/the officer of your cutter has been given a course which is not made known to you/);
    expect(text).toMatch(/1\. lie to by the mark boat, .*, hoist out your cutter and send her away;/);
    expect(text).toMatch(/2\. follow her two cables astern, in her wake, turning where she turns, and answer her signals;/);
    expect(text).toMatch(/3\. and when she signals her course completed, recall her and hoist her in\./);
    expect(text).toMatch(/Your time runs from the order to hoist her out until she is stowed again, and is to be under /);
    expect(text).toMatch(/Every second the ship is out of her station while the boat leads is added to it, and 15 minutes for running foul of her or touching the mark boat\./);
    expect(text).not.toMatch(/You are to sail it under/);
  });
});

describe("following the cutter on the working-up board", () => {
  it("is a station of the second part, beside the hoy, with its own par", () => {
    const w = createBoard(1, { part: 2 });
    expect(w.board!.stations.map((s) => s.id)).toEqual(["hoy", "boat"]);
    const st = w.board!.stations[1]!;
    expect(st).toMatchObject({ title: "Follow the cutter", short: "boat", called: "following the cutter" });
    expect(st.exercise.par!).toBeGreaterThan(35 * 60);
    expect(st.exercise.par!).toBeLessThan(75 * 60);
    expect(st.exercise.limit).toBe(allowedFor(st.exercise.par));
    // Its mark boat keeps half a mile and more from the hoy's buoys and the rendezvous.
    const mark = w.objects.find((o) => o.id === "boat/boat")!;
    for (const o of w.objects) if (o.id !== mark.id) expect(Math.hypot(o.x - mark.x, o.y - mark.y), o.id).toBeGreaterThan(926);
    const orders = boardOrders(w).join("\n");
    expect(orders).toMatch(/and at working with her boats, before she joins the Channel Fleet/);
    expect(orders).toMatch(/2\. Follow the cutter, its start .* of the rendezvous: Lying to by the mark boat, hoist out the cutter/);
  });

  it("placed at the station she lies to by its mark boat; hoisting out the cutter there begins the exercise and its clock", () => {
    const w = createBoard(1, { part: 2, par: false });
    placeAtStation(w, "boat");
    expect(ours(w).crew.manoeuvre).toMatchObject({ kind: "heave-to", phase: "hove to" });
    expect(fromMark(w, "boat/boat")).toBeLessThan(3 * CABLE);
    expect(w.exercise).toBeNull();
    hoistOut(w);
    stepWorld(w);
    expect(trialInHand(w)).toMatchObject({ trial: "boat", kind: "lead", leading: { mark: "boat/boat" }, progress: { started: true } });
  });

  it("hoisted out away from the mark boat, nothing begins; and the exercise cannot be begun with the boat already out", () => {
    const w = createBoard(1, { part: 2, par: false });
    placeAtStation(w, "boat");
    ours(w).ship.x += 1000;
    hoistOut(w);
    stepWorld(w);
    expect(w.exercise).toBeNull();
    expect(beginStation(w, "boat")).toBe("The cutter is to be on the booms when the exercise begins, sir: the time runs from the order to hoist her out.");
    expect(w.exercise).toBeNull();
  });

  it("begun by name with the cutter on the booms, it is laid and waits for the order to hoist her out", () => {
    const w = createBoard(1, { part: 2, par: false });
    expect(beginStation(w, "boat")).toBeNull();
    expect(trialInHand(w)).toMatchObject({ trial: "boat", progress: { started: false } });
  });

  it("the day's letter speaks of the station kept, and of the gravest fault", () => {
    const w = createBoard(1, { part: 2, par: false });
    const base = {
      trial: "boat", title: "Follow the cutter", accomplished: true, grade: "creditable" as const, reason: null, elapsed: 2600, penalties: 200, total: 2800,
      touches: 0, par: 2700, limit: 5400, splits: [],
      lead: { out: 630, in: 330, led: 1100, offStation: 200, turns: 3, followed: 3, signals: 4, answered: 4, answerMean: 40, blows: 0 },
    };
    w.board!.results.push(base);
    w.board!.ended = { t: 9000, how: "dismissed" };
    const letter = dayLetters(w)[0]!.paragraphs.join("\n");
    expect(letter).toMatch(/Following the cutter was performed in 47 minutes, 3 minutes of it for the time she was out of her station astern of the boat, inside the 1½ hours allowed, which I consider creditable\./);
    expect(letter).not.toMatch(/displeasure|not answered|turn where/);

    w.board!.results[0] = { ...base, touches: 1, penalties: 1100, total: 3700, grade: "satisfactory", lead: { ...base.lead, blows: 1, followed: 2, answered: 3 } };
    const hard = dayLetters(w)[0]!.paragraphs.join("\n");
    expect(hard).toMatch(/I observe with the gravest displeasure that the ship ran foul of her own boat, for which nothing can excuse the officer who conned her\./);
    expect(hard).toMatch(/One of the boat's signals was not answered: her signal midshipman is to be kept where he can read them\./);
    expect(hard).toMatch(/In following a leader in succession a ship is to turn where her leader turned, and not when\./);

    w.board!.results[0] = { ...base, accomplished: false, grade: null, reason: "boat stove", elapsed: null, total: null };
    expect(dayLetters(w)[0]!.paragraphs.join("\n")).toMatch(/In following the cutter, your boat was stove in hoisting her out, and the exercise could not be performed\./);
  });
});
