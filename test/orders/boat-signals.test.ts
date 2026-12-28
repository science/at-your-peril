/**
 * The cutter's officer makes his signals, and obeys the ship's recall when he sees it
 * (docs/design/the-boat-ahead.md, G2).
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo } from "../../src/core/relative.ts";
import { Rng } from "../../src/core/rng.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { awayBoat, layCourse, officerOf, recallBoat, signalAt } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatsReport, boatVessel, FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import { answerSignal, GLASS, hoistsFlying, hoistsOf, legible, numberFor, signalFor, signalToAnswer, type Hoist } from "../../src/orders/signals.ts";
import { describeEvent } from "../../src/present/text.ts";
import { answerInquiry, answerQuestion } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { fireSignalGun } from "../../src/orders/signal-gun.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

type Pt = { x: number; y: number };

/** A frigate lying to under bare poles heading east, the wind north, her cutter manned alongside. */
function manned(seed = 1): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90, seed });
  hoistOut(w);
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  return w;
}
/** Sent away and cast off, on a course given or her own. */
function away(seed = 1, course?: Pt[]): World {
  const w = manned(seed);
  expect(awayBoat(w, FIRST_CUTTER, course).ok).toBe(true);
  sail(w, 60, (t) => t.includes("BoatAway"));
  return w;
}
const boat = (w: World) => boatVessel(w)!;
/** Our ship put six miles off, beyond where a glass picks out a boat's flag: nobody reads her signals, and nobody answers. */
const outOfSight = (w: World) => { ours(w).ship.x -= 6 * NAUTICAL_MILE; };
const backInSight = (w: World) => { ours(w).ship.x += 6 * NAUTICAL_MILE; };
const until = (w: World, done: () => boolean, most = 3600): GameEvent[] => {
  const events: GameEvent[] = [], end = w.t + most;
  while (!done() && w.t < end) events.push(...stepWorld(w));
  expect(done(), "it never came about").toBe(true);
  return events;
};
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

describe("the course, laid so that the book has a signal for every turn", () => {
  it("each turn is a whole number of points, two at least and eight at most", () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const side of [1, -1] as const) {
        const from = { x: 0, y: 0 }, course = layCourse(new Rng(seed), from, 30, side);
        for (let k = 0; k < course.length - 1; k++) {
          const turn = norm180(bearingTo(course[k]!, course[k + 1]!) - bearingTo(k ? course[k - 1]! : from, course[k]!));
          const points = Math.abs(turn) / 11.25;
          expect(Math.abs(points - Math.round(points)), `seed ${seed} turn ${k}`).toBeLessThan(1e-6);
          expect(Math.round(points)).toBeGreaterThanOrEqual(2);
          expect(Math.round(points)).toBeLessThanOrEqual(8);
        }
      }
    }
  });

  it("the signal for a turn is its points and its hand; for the last point, that the course is completed", () => {
    const from = { x: 0, y: 0 };
    const course = [{ x: 0, y: 500 }, { x: 500, y: 1000 }, { x: 500, y: 1500 }, { x: 300, y: 1700 }]; // N, NE, N, NW
    expect(signalAt(course, from, 0)).toEqual({ kind: "alter-course", hand: "starboard", points: 4 });
    expect(signalAt(course, from, 1)).toEqual({ kind: "alter-course", hand: "larboard", points: 4 });
    expect(signalAt(course, from, 2)).toEqual({ kind: "alter-course", hand: "larboard", points: 4 });
    expect(signalAt(course, from, 3)).toEqual({ kind: "course-completed" });
  });
});

describe("the cutter's signals as she leads", () => {
  it("a cable short of the turn he makes its signal with the preparative above; unanswered, he stands on a minute past the point, then hauls the preparative down and turns", () => {
    const w = away();
    outOfSight(w);
    const o = officerOf(w)!;
    expect(hoistsOf(boat(w))).toEqual([]);
    until(w, () => hoistsOf(boat(w)).length === 1);
    const h = hoistsOf(boat(w))[0]!, planned = o.course.map((p) => ({ ...p }));
    const short = dist(boat(w).ship, planned[0]!);
    expect(short).toBeLessThan(CABLE + 15);
    expect(short).toBeGreaterThan(CABLE - 5);
    expect(h).toMatchObject({ kind: "signal", preparative: true, place: "masthead", number: numberFor(signalAt(planned, o.from!, 0)) });
    expect(signalFor(h.number!)!.kind).toBe("alter-course");
    expect(hoistsFlying(boat(w), w.t)).toEqual([]); // the hands are still bending it on
    // At the point: no answer, so he stands on.
    until(w, () => o.reached !== undefined);
    const reached = o.reached!, heading = boat(w).ship.heading;
    expect(dist(boat(w).ship, planned[0]!)).toBeLessThan(30);
    expect(h.up).toBeLessThanOrEqual(w.t); // it has been flying since before he came to the point
    sail(w, 55);
    expect(o.leg).toBe(0);
    expect(h.preparative).toBe(true);
    expect(Math.abs(norm180(boat(w).ship.heading - heading))).toBeLessThan(8);
    // A minute on, he turns anyway: the preparative comes down, and the rest of his course moves with him.
    until(w, () => h.executed !== undefined, 20);
    expect(h.executed! - reached).toBeGreaterThanOrEqual(60);
    expect(h.executed! - reached).toBeLessThan(62);
    expect(h.preparative).toBe(false);
    expect(o.leg).toBe(1);
    const turnedAt = { x: boat(w).ship.x, y: boat(w).ship.y };
    expect(dist(turnedAt, planned[0]!)).toBeGreaterThan(60); // a minute's run past it
    expect(dist(o.course[0]!, turnedAt)).toBeLessThan(2);
    for (let j = 1; j < planned.length; j++) {
      expect(o.course[j]!.x - planned[j]!.x).toBeCloseTo(o.course[0]!.x - planned[0]!.x, 6);
      expect(o.course[j]!.y - planned[j]!.y).toBeCloseTo(o.course[0]!.y - planned[0]!.y, 6);
    }
    // The signal carried out comes down half a minute later.
    until(w, () => h.down !== undefined, 40);
    expect(h.down! - h.executed!).toBeGreaterThanOrEqual(30);
    expect(h.down! - h.executed!).toBeLessThan(31);
    // And she is on her new course, the alteration signalled.
    sail(w, 30);
    const s = signalFor(h.number!)!;
    if (s.kind !== "alter-course") throw new Error("a turn");
    const turned = norm180(boat(w).ship.heading - heading);
    expect(Math.sign(turned)).toBe(s.hand === "starboard" ? 1 : -1);
    expect(Math.abs(Math.abs(turned) - s.points * 11.25)).toBeLessThan(15);
  });

  it("answered, he turns at the point; the ship's answering pendant comes down when his signal does", () => {
    const w = away();
    const o = officerOf(w)!;
    expect(signalToAnswer(w)).toBeNull();
    expect(answerSignal(w)).toBeNull(); // nothing flying to answer
    until(w, () => hoistsFlying(boat(w), w.t).length === 1);
    const h = hoistsOf(boat(w))[0]!, planned = { ...o.course[0]! };
    expect(signalToAnswer(w)).toBe(h);
    const a = answerSignal(w)!;
    expect(a).toMatchObject({ kind: "answer", place: "mizzen-topgallant", answers: { vessel: FIRST_CUTTER, serial: h.serial } });
    expect(answerSignal(w)).toBeNull(); // answered already
    until(w, () => o.leg === 1);
    expect(w.t - h.executed!).toBeLessThanOrEqual(0.5);
    expect(dist(boat(w).ship, planned)).toBeLessThan(30);
    until(w, () => h.down !== undefined, 40);
    sail(w, 1);
    expect(a.down).toBeDefined();
    expect(a.down! - h.down!).toBeLessThanOrEqual(1);
    expect(hoistsFlying(ours(w), w.t)).toEqual([]);
  });

  it("she signals every turn of her course, and at the last point that it is completed; that signal flies until it is answered", () => {
    const w = away();
    outOfSight(w);
    const o = officerOf(w)!;
    const events = until(w, () => o.duty === "lying-to", 2 * 3600);
    expect(events.filter((e) => e.type === "BoatLyingTo")).toHaveLength(1);
    const made = hoistsOf(boat(w));
    expect(made.map((h) => signalFor(h.number!)!.kind)).toEqual(["alter-course", "alter-course", "alter-course", "course-completed"]);
    expect(made.map((h) => h.serial)).toEqual([1, 2, 3, 4]);
    for (const h of made.slice(0, 3)) expect(h.down).toBeDefined();
    const last = made[3]!;
    expect(last.number).toBe(70);
    expect(w.t - last.executed!).toBeLessThanOrEqual(0.5); // the executive is the lowering of his sails
    sail(w, 180);
    expect(last.down).toBeUndefined();
    backInSight(w);
    answerSignal(w);
    sail(w, 30);
    expect(last.down).toBeDefined();
  });

  it("headed by the wind on a leg, he sails as near it as she will lie and never tacks; the leg is run when he is as far along it as its length", () => {
    // The wind is north: a first leg north-east by north is 34 degrees off it, well inside what a lugger lies.
    const w = manned();
    const start = { x: boat(w).ship.x, y: boat(w).ship.y };
    const leg = (bearing: number, m: number, from: Pt) => ({ x: from.x + m * Math.sin((bearing * Math.PI) / 180), y: from.y + m * Math.cos((bearing * Math.PI) / 180) });
    const p1 = leg(146, 300, start), p2 = leg(34, 500, p1), p3 = leg(110, 400, p2);
    awayBoat(w, FIRST_CUTTER, [p1, p2, p3]);
    sail(w, 60, (t) => t.includes("BoatAway")); // she is on her boat rope until she casts off
    outOfSight(w);
    const o = officerOf(w)!;
    until(w, () => o.leg === 1, 1200);
    const from = { ...o.course[0]! }, to = { ...o.course[1]! };
    let tacked = false;
    until(w, () => { tacked ||= !!boat(w).crew.manoeuvre; return o.reached !== undefined; }, 1800);
    expect(tacked).toBe(false);
    const along = ((boat(w).ship.x - from.x) * (to.x - from.x) + (boat(w).ship.y - from.y) * (to.y - from.y)) / dist(from, to);
    expect(along).toBeGreaterThanOrEqual(dist(from, to) - 21);
    expect(along).toBeLessThan(dist(from, to) + 5);
    expect(hoistsOf(boat(w)).map((h) => h.serial)).toEqual([1, 2]); // and his signal for the turn was made, a cable short
    expect(dist(boat(w).ship, to)).toBeGreaterThan(100); // she passed well to leeward of the point
    expect(Math.abs(norm180(w.wind.meanDir - boat(w).ship.heading))).toBeGreaterThan(55);
  });
});

/** "Recall the cutter quietly" (T247): no gun but by the captain's word. */
const QUIETLY = { quiet: true } as const;

describe("the recall", () => {
  const recallOf = (w: World): Hoist | undefined => hoistsOf(ours(w)).find((h) => h.kind === "recall");
  /** Sail on, the captain answering no to whatever he is asked (an open question would keep an officer's next remark waiting). */
  const sailSayingNo = (w: World, seconds: number, stop: () => boolean = () => false): GameEvent[] => {
    const events: GameEvent[] = [];
    for (const end = w.t + seconds; w.t < end && !stop();) {
      events.push(...stepWorld(w));
      if (w.officers.inquiry) answerInquiry(w, false);
    }
    return events;
  };

  it("is hoisted, and she goes on as she was until it flies; then she answers it and comes back", () => {
    const w = away();
    sail(w, 120);
    expect(recallBoat(w)).toEqual({ ok: true });
    const r = recallOf(w)!;
    expect(r).toMatchObject({ kind: "recall", flags: ["cutter-pendant", "weft"], place: "main-topgallant" });
    expect(officerOf(w)!.duty).toBe("leading");
    expect(recallBoat(w)).toEqual({ ok: false, why: "hoisted" });
    expect(boatsReport(w, () => "")).toBe("The cutter is away, standing on her course; the recall is flying");
    until(w, () => w.t >= r.up, 60);
    expect(officerOf(w)!.duty).toBe("leading");
    // Her officer sees it 5 to 20 s after it flies, and has read it 10 to 30 s after that.
    until(w, () => officerOf(w)!.duty === "returning", 120);
    expect(w.t - r.up).toBeGreaterThanOrEqual(15);
    expect(w.t - r.up).toBeLessThanOrEqual(50.5);
    expect(recallBoat(w)).toEqual({ ok: false, why: "returning" });
    const a = hoistsOf(boat(w)).find((h) => h.kind === "answer")!;
    expect(a).toMatchObject({ place: "masthead", answers: { vessel: ours(w).id, serial: r.serial } });
    expect(a.up - a.ordered).toBeLessThanOrEqual(20);
    // The recall comes down once her answer is close up, and the midshipman reports it; her answer comes down after it.
    const seen = until(w, () => r.down !== undefined, 30);
    expect(r.down!).toBeGreaterThanOrEqual(a.up);
    const reports = seen.filter((e) => e.type === "RecallAnswered");
    expect(reports).toHaveLength(1);
    expect(reports[0]!.significance).toBe(1);
    expect(describeEvent(reports[0]!, w)).toBe("Signal midshipman: The cutter answers our recall, sir.");
    sail(w, 1);
    expect(a.down).toBeDefined();
    sail(w, 1800, (t) => t.includes("BoatAlongside"));
    expect(boatInPlace(w)).toBe(FIRST_CUTTER);
  });

  it("her own signal comes down when she turns back", () => {
    const w = away();
    until(w, () => hoistsFlying(boat(w), w.t).length === 1);
    const h = hoistsOf(boat(w))[0]!;
    recallBoat(w);
    until(w, () => officerOf(w)!.duty === "returning", 120);
    // Within a second: at some seeds she hauls it down at her turn in the step before she sees the recall.
    expect(w.t - h.down!).toBeLessThanOrEqual(1);
    expect(hoistsFlying(boat(w), w.t).some((x) => x.kind === "signal")).toBe(false);
    expect(officerOf(w)!.signal).toBeUndefined();
  });

  it("not answered in a minute and a half, a gun is fired with it unasked, and said; she comes (the user, 2026-12-27)", () => {
    const w = away();
    w.officers.captainSailAt = 1e9;
    sail(w, 60);
    boat(w).ship.x += 2 * NAUTICAL_MILE;
    recallBoat(w);
    const r = recallOf(w)!, said = sailSayingNo(w, 300, () => officerOf(w)!.duty === "returning");
    const told = said.find((e) => e.type === "NextMeans")!;
    expect(told.t - r.up).toBeGreaterThanOrEqual(90);
    expect(told.t - r.up).toBeLessThan(92);
    expect(describeEvent(told, w)).toBe("Signal midshipman: The cutter hasn't answered our recall, sir: I'm firing a gun with it.");
    expect(officerOf(w)!.duty).toBe("returning");
  });

  it("further off than a ship's flags can be made out by eye (about 1.7 miles), she does not see it; the midshipman says she has not answered, and why", () => {
    const w = away();
    w.officers.captainSailAt = 1e9; // bare poles are the captain's choice: the master has nothing to say of the sail
    sail(w, 60);
    boat(w).ship.x += 2 * NAUTICAL_MILE; // far off on the ship's beam, where her flags show broadside
    recallBoat(w, FIRST_CUTTER, QUIETLY);
    const r = recallOf(w)!;
    const said = sailSayingNo(w, 300);
    expect(officerOf(w)!.duty).toBe("leading");
    expect(r.down).toBeUndefined();
    const remarks = said.filter((e) => (e.type === "Remark" || e.type === "Inquiry") && e.data!.kind === "recall-unanswered");
    // A quiet recall: a gun would serve, and he asks; told no, he asks the next thing that would (T247).
    expect(remarks).toHaveLength(2);
    expect(remarks[0]!.t - r.up).toBeGreaterThanOrEqual(90);
    expect(remarks[0]!.t - r.up).toBeLessThan(92);
    expect(describeEvent(remarks[0]!, w)).toBe("Signal midshipman: The cutter has not answered our recall, sir: she is too far off to read it. Shall I fire a gun with the recall, sir? It will be heard for miles.");
    expect(describeEvent(remarks[1]!, w)).toBe("Signal midshipman: The cutter has not answered our recall, sir: she is too far off to read it. Shall we close her, sir?");
    boat(w).ship.x -= 2 * NAUTICAL_MILE - 6 * CABLE;
    sail(w, 55);
    expect(officerOf(w)!.duty).toBe("returning");
  });

  it("dead to leeward of the ship our flags are edge-on to her: she stands on, the midshipman says why, and she obeys once she has sailed out of the line", () => {
    const w = away();
    w.officers.captainSailAt = 1e9;
    sail(w, 60);
    boat(w).ship.x = ours(w).ship.x;
    boat(w).ship.y = ours(w).ship.y - 8 * CABLE; // the wind is north, and the ship lies to: her flags stream south, straight at the boat
    expect(legible(w, ours(w), boat(w), GLASS)).toMatchObject({ ok: false, why: "edge-on" });
    recallBoat(w, FIRST_CUTTER, QUIETLY);
    const r = recallOf(w)!;
    const said = sailSayingNo(w, 600, () => officerOf(w)!.duty === "returning");
    expect(officerOf(w)!.duty).toBe("returning");
    expect(w.t - r.up).toBeGreaterThan(100); // she had to sail out of the line first
    expect(legible(w, ours(w), boat(w), GLASS).ok).toBe(true);
    const remarks = said.filter((e) => (e.type === "Remark" || e.type === "Inquiry") && e.data!.kind === "recall-unanswered");
    expect(remarks).toHaveLength(2);
    expect(remarks[1]!.t - remarks[0]!.t).toBeGreaterThanOrEqual(60); // told no to the gun, he lets a minute go by before the next thing
    expect(describeEvent(remarks[0]!, w)).toBe("Signal midshipman: The cutter has not answered our recall, sir: our flags blow straight toward her. Shall I fire a gun with the recall, sir? It will be heard for miles.");
  });

  // T147, 6 (the user's choice, passed on by the coordinator 2026-12-20): a gun fired with the recall draws the boat's eye to
  // it, and a boat lying in sight of the ship takes it as the recall even with our flags edge-on to her (21's case: the
  // cutter lying to at the end of her course, dead to leeward of the hove-to ship).
  /** The cutter lying to at the end of her course, put dead to leeward of the ship: our flags stream straight at her. */
  const lyingToLeeward = (): World => {
    const w = away();
    w.officers.captainSailAt = 1e9;
    until(w, () => officerOf(w)!.duty === "lying-to", 2 * 3600);
    boat(w).ship.x = ours(w).ship.x;
    boat(w).ship.y = ours(w).ship.y - 8 * CABLE;
    expect(legible(w, ours(w), boat(w), GLASS)).toMatchObject({ ok: false, why: "edge-on" });
    return w;
  };

  it("lying to dead to leeward, with no gun the recall goes unread", () => {
    const w = lyingToLeeward();
    recallBoat(w, FIRST_CUTTER, QUIETLY);
    sailSayingNo(w, 300, () => officerOf(w)!.duty === "returning");
    expect(officerOf(w)!.duty).toBe("lying-to");
  });

  it("the recall unread, edge-on: the midshipman offers a gun to windward; fired, she takes it as the recall within a minute or so", () => {
    const w = lyingToLeeward();
    recallBoat(w, FIRST_CUTTER, QUIETLY);
    const asked: GameEvent[] = [];
    for (const end = w.t + 300; w.t < end && w.officers.inquiry?.kind !== "recall-unanswered";) {
      if (w.officers.inquiry) answerInquiry(w, false); // her own signal, which we cannot read from here
      asked.push(...stepWorld(w));
    }
    const q = asked.find((e) => e.type === "Inquiry" && e.data?.kind === "recall-unanswered");
    expect(q?.data?.proposal).toEqual({ kind: "signal-gun", to: "windward" });
    expect(describeEvent(q!, w)).toBe("Signal midshipman: The cutter has not answered our recall, sir: our flags blow straight toward her. Shall I fire a gun with the recall, sir? It will be heard for miles.");
    const specs = answerQuestion(w, true)!;
    expect(specs).toEqual([{ kind: "signal-gun", to: "windward" }]);
    for (const spec of specs) issueOrder(w, spec);
    const t0 = w.t;
    const fired = until(w, () => !!w.lastGun, 90);
    expect(fired.some((e) => e.type === "SignalGunFired" && e.data?.to === "windward")).toBe(true);
    expect(legible(w, ours(w), boat(w), GLASS).ok).toBe(false); // still edge-on
    until(w, () => officerOf(w)!.duty === "returning", 180);
    expect(officerOf(w)!.duty).toBe("returning");
    expect(w.t - t0).toBeLessThan(150);
  });

  it("a gun fired by order while the recall flies unread does the same", () => {
    const w = lyingToLeeward();
    recallBoat(w, FIRST_CUTTER, QUIETLY);
    sailSayingNo(w, 120);
    expect(officerOf(w)!.duty).toBe("lying-to");
    expect(fireSignalGun(w, "leeward").ok).toBe(true);
    const t0 = w.t;
    sailSayingNo(w, 240, () => officerOf(w)!.duty === "returning");
    expect(officerOf(w)!.duty).toBe("returning");
    expect(w.t - t0).toBeLessThan(150);
  });

  it("lying to at the end of her course she sees it too, makes sail and comes back", () => {
    const w = away();
    until(w, () => officerOf(w)!.duty === "lying-to", 2 * 3600);
    recallBoat(w);
    // He notices the hoist within twenty seconds and reads it within thirty more, once it can be read
    // from where she lies: two minutes allows for the flags swinging as the ship drifts.
    until(w, () => officerOf(w)?.duty === "returning", 120);
    expect(boatsReport(w, () => "")).toBe("The cutter is returning");
  });
});
