import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { AVERAGE_CREW, type CrewSkill } from "../../src/ship/types.ts";
import {
  belayBoatWork, boatWorkInHand, createBoats, HOIST_IN, HOIST_OUT, hookOnWhen, queueClearAway, queueHoistOut, SAFE_WAY, secureBoat, startClearAway, startHoistIn, startHoistOut, stepBoats, stoveChance, waiting, waitsFor,
  type BoatEvent, type BoatsState,
} from "../../src/crew/boats.ts";

const DT = 0.5;
const FORCE_KN = { 3: 8.5, 4: 13.5, 5: 19, 6: 24.5, 7: 30 } as const;

interface Run { events: BoatEvent[]; stages: { stage: string; seconds: number }[]; total: number }

/** Work the boats until the evolution in hand ends (or `limit` seconds pass). */
function work(boats: BoatsState, opts: { windKn?: number | ((t: number) => number); wayKn?: number; crew?: CrewSkill; seed?: number; rng?: Rng; limit?: number } = {}): Run {
  const rng = opts.rng ?? new Rng(opts.seed ?? 1);
  const events: BoatEvent[] = [];
  const stages: Run["stages"] = [];
  let t = 0;
  for (; t < (opts.limit ?? 7200) && boats.work; t += DT) {
    const windKn = typeof opts.windKn === "function" ? opts.windKn(t) : opts.windKn ?? FORCE_KN[3];
    const now = boatWorkInHand(boats)!.stage;
    if (stages.at(-1)?.stage === now) stages.at(-1)!.seconds += DT;
    else stages.push({ stage: now, seconds: DT });
    events.push(...stepBoats(boats, { windKn, wayKn: opts.wayKn ?? 0.3, crew: opts.crew ?? AVERAGE_CREW }, DT, rng));
  }
  return { events, stages, total: t };
}

const afloat = (): BoatsState => {
  const boats = createBoats(APOLLO);
  startHoistOut(boats, "first-cutter", FORCE_KN[3]);
  work(boats);
  return boats;
};

describe("the boats a frigate carries", () => {
  it("the Apollo has six on her booms, all stowed: a launch, a barge, a pinnace, two cutters and a jolly boat", () => {
    const boats = createBoats(APOLLO);
    expect(APOLLO.boats!.map((b) => b.name)).toEqual(["launch", "barge", "pinnace", "first cutter", "second cutter", "jolly boat"]);
    expect(Object.values(boats.boats).every((b) => b.stage === "stowed")).toBe(true);
    expect(boats.work).toBeNull();
  });

  it("the sloop has three: a launch, a cutter, who is no first cutter where there is no second, and a jolly boat (T289)", () => {
    expect(ALBATROSS.boats!.map((b) => b.name)).toEqual(["launch", "cutter", "jolly boat"]);
  });

  it("her first cutter is the 25 ft cutter; she, the launch and the jolly boat (sailing as the cutter) are the boats that can be sent away", () => {
    const first = APOLLO.boats!.find((b) => b.id === "first-cutter")!;
    expect(first.lengthFt).toBe(25);
    expect(first.vessel).toBe(CUTTER.id);
    // The launch since anchoring.md, Decided here 23: a real boat everywhere.
    expect(APOLLO.boats!.filter((b) => b.vessel).map((b) => b.id)).toEqual(["launch", "first-cutter", "jolly-boat"]);
  });

  it("a boat carries none", () => {
    expect(Object.keys(createBoats(CUTTER).boats)).toHaveLength(0);
  });
});

describe("hoisting a boat out", () => {
  it("goes through six stages in order, about eight minutes for an average crew in force 3", () => {
    const boats = createBoats(APOLLO);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 485 });
    expect(boats.boats["first-cutter"]!.stage).toBe("hoisting out");
    const run = work(boats);
    expect(run.stages).toEqual([
      { stage: "clear away", seconds: 180 }, { stage: "hook on", seconds: 40 }, { stage: "sway up", seconds: 40 },
      { stage: "sway out", seconds: 60 }, { stage: "lower", seconds: 45 }, { stage: "man the boat", seconds: 120 },
    ]);
    expect(run.total).toBe(485);
    expect(HOIST_OUT.map((s) => s.stage)).toEqual(run.stages.map((s) => s.stage));
  });

  it("reports each stage as it begins, and at the end that she is manned", () => {
    const boats = createBoats(APOLLO);
    startHoistOut(boats, "first-cutter", FORCE_KN[3]);
    const { events } = work(boats);
    expect(events.filter((e) => e.type === "BoatStage").map((e) => e.type === "BoatStage" && e.stage)).toEqual(HOIST_OUT.map((s) => s.stage));
    expect(events.at(-1)).toEqual({ type: "BoatManned", boat: "first-cutter" });
    expect(boats.boats["first-cutter"]!.stage).toBe("afloat");
    expect(boats.work).toBeNull();
  });

  it("she takes the water when she is lowered, before she is manned", () => {
    const boats = createBoats(APOLLO);
    startHoistOut(boats, "first-cutter", FORCE_KN[3]);
    const { events } = work(boats);
    const kinds = events.map((e) => (e.type === "BoatStage" ? e.stage : e.type));
    expect(kinds.indexOf("BoatInWater")).toBe(kinds.indexOf("man the boat") - 1);
  });

  it("a smart crew takes about two thirds of the time and a poor one nearly twice", () => {
    const time = (training: number) => {
      const boats = createBoats(APOLLO);
      startHoistOut(boats, "first-cutter", FORCE_KN[3], { ...AVERAGE_CREW, training });
      return work(boats, { crew: { ...AVERAGE_CREW, training } }).total;
    };
    expect(time(1) / 485).toBeGreaterThan(0.6);
    expect(time(1) / 485).toBeLessThan(0.75);
    expect(time(0) / 485).toBeGreaterThan(1.6);
    expect(time(0) / 485).toBeLessThan(2.05);
  });

  it("takes 1.3 times as long in force 4, 1.7 in force 5 and 2.5 in force 6", () => {
    for (const [force, factor] of [[4, 1.3], [5, 1.7], [6, 2.5]] as const) {
      const boats = createBoats(APOLLO);
      const answer = startHoistOut(boats, "first-cutter", FORCE_KN[force]);
      expect(answer.ok && answer.seconds, `force ${force}`).toBeCloseTo(485 * factor, 6);
      // A seed with which she is not stove (force 5 and 6 carry the risk).
      const run = work(boats, { windKn: FORCE_KN[force], seed: 2 });
      expect(run.events.some((e) => e.type === "BoatStove"), `force ${force}`).toBe(false);
      expect(run.total / 485, `force ${force}`).toBeCloseTo(factor, 1);
    }
  });

  it("the work still to do stretches when the wind rises during it", () => {
    const boats = createBoats(APOLLO);
    startHoistOut(boats, "first-cutter", FORCE_KN[3]);
    const run = work(boats, { windKn: (t) => (t < 180 ? FORCE_KN[3] : FORCE_KN[4]) });
    expect(run.stages[0]).toEqual({ stage: "clear away", seconds: 180 });
    expect(run.stages[1]!.seconds).toBe(52); // 40 s × 1.3
  });

  it("is refused in force 7", () => {
    const boats = createBoats(APOLLO);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[7])).toEqual({ ok: false, why: "blowing too hard" });
    expect(boats.boats["first-cutter"]!.stage).toBe("stowed");
    expect(boats.work).toBeNull();
  });

  it("is refused for a boat she does not carry, one not in use, one not stowed, and while another is in the tackles", () => {
    const boats = createBoats(APOLLO);
    expect(startHoistOut(boats, "gig", FORCE_KN[3])).toEqual({ ok: false, why: "no such boat" });
    expect(startHoistOut(boats, "barge", FORCE_KN[3])).toEqual({ ok: false, why: "not in use" });
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3]).ok).toBe(true);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "in hand" });
    work(boats);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "not stowed" });
  });

  it("status: the boat, the evolution, its stage and the time it has still to run", () => {
    const boats = createBoats(APOLLO);
    expect(boatWorkInHand(boats)).toBeNull();
    startHoistOut(boats, "first-cutter", FORCE_KN[3]);
    work(boats, { limit: 200 });
    expect(boatWorkInHand(boats)).toEqual({ boat: "first-cutter", kind: "hoist-out", stage: "hook on", left: 285 });
  });
});

describe("hoisting a boat in", () => {
  it("takes four stages and about four and a half minutes once she is alongside", () => {
    const boats = afloat();
    expect(startHoistIn(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 255 });
    expect(boats.boats["first-cutter"]!.stage).toBe("hoisting in");
    const run = work(boats);
    expect(run.stages).toEqual([
      { stage: "hook on", seconds: 60 }, { stage: "sway up", seconds: 45 }, { stage: "sway in", seconds: 60 }, { stage: "lower into the chocks", seconds: 90 },
    ]);
    expect(HOIST_IN.map((s) => s.stage)).toEqual(run.stages.map((s) => s.stage));
    expect(run.events.at(-1)).toEqual({ type: "BoatStowed", boat: "first-cutter" });
    expect(boats.boats["first-cutter"]!.stage).toBe("stowed");
  });

  it("she leaves the water when she is swayed up", () => {
    const boats = afloat();
    startHoistIn(boats, "first-cutter", FORCE_KN[3]);
    const kinds = work(boats).events.map((e) => (e.type === "BoatStage" ? e.stage : e.type));
    expect(kinds.indexOf("BoatOutOfWater")).toBe(kinds.indexOf("sway up") - 1);
  });

  it("is refused for a boat that is not afloat, and in force 7", () => {
    const boats = createBoats(APOLLO);
    expect(startHoistIn(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "not afloat" });
    expect(startHoistIn(afloat(), "first-cutter", FORCE_KN[7])).toEqual({ ok: false, why: "blowing too hard" });
  });

  it("stowed again, she can be hoisted out again", () => {
    const boats = afloat();
    startHoistIn(boats, "first-cutter", FORCE_KN[3]);
    work(boats);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3]).ok).toBe(true);
  });
});

describe("hooking on when the way is off her (recovering-the-boat.md)", () => {
  it("told to wait, the hands hook on only under a knot and a half: it is said once, no dice are thrown, and she is stowed when the way comes off", () => {
    const boats = afloat(), rng = new Rng(7), untouched = new Rng(7);
    startHoistIn(boats, "first-cutter", FORCE_KN[3]);
    hookOnWhen(boats, "way-off");
    const held = work(boats, { wayKn: 3, rng, limit: 600 });
    expect(boatWorkInHand(boats)!.stage).toBe("hook on");
    expect(held.events.filter((e) => e.type === "BoatHeld")).toEqual([{ type: "BoatHeld", boat: "first-cutter" }]);
    expect(held.events.some((e) => e.type === "BoatStove" || e.type === "BoatOutOfWater")).toBe(false);
    const sternway = work(boats, { wayKn: -2, rng, limit: 60 }); // sternway is way too
    expect(boatWorkInHand(boats)!.stage).toBe("hook on");
    expect(sternway.events).toEqual([]);
    const done = work(boats, { wayKn: 1.2, rng });
    expect(done.events[0]).toEqual({ type: "BoatOutOfWater", boat: "first-cutter" });
    expect(done.events.at(-1)).toEqual({ type: "BoatStowed", boat: "first-cutter" });
    expect(rng.next()).toBe(untouched.next());
  });

  it("told to hook on at once after all, they do, and she takes her chance", () => {
    const boats = afloat();
    startHoistIn(boats, "first-cutter", FORCE_KN[3]);
    hookOnWhen(boats, "way-off");
    work(boats, { wayKn: 4, limit: 120 });
    hookOnWhen(boats, "now");
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const again = structuredClone(boats);
      kinds.add(work(again, { wayKn: 2, seed }).events.at(-1)!.type); // a chance of one in four
    }
    expect([...kinds].sort()).toEqual(["BoatStove", "BoatStowed"]);
  });

  it("with the way off her already, waiting changes nothing", () => {
    const boats = afloat();
    startHoistIn(boats, "first-cutter", FORCE_KN[3]);
    hookOnWhen(boats, "way-off");
    const run = work(boats, { wayKn: 1 });
    expect(run.total).toBe(255);
    expect(run.events.some((e) => e.type === "BoatHeld")).toBe(false);
  });
});

describe("a boat stove against the side", () => {
  it("there is no chance of it under a knot and a half of way in force 4 or less, and no dice are thrown", () => {
    // A frigate hove to fore-reaches at a knot or more: that must be way enough off her (recovering-the-boat.md).
    expect(SAFE_WAY).toBe(1.5);
    expect(stoveChance(FORCE_KN[4], 1.4)).toBe(0);
    expect(stoveChance(FORCE_KN[4], -1.4)).toBe(0);
    for (let seed = 1; seed <= 20; seed++) {
      const boats = createBoats(APOLLO), rng = new Rng(seed), untouched = new Rng(seed);
      startHoistOut(boats, "first-cutter", FORCE_KN[4]);
      const { events } = work(boats, { windKn: FORCE_KN[4], wayKn: 1.4, rng });
      expect(events.some((e) => e.type === "BoatStove")).toBe(false);
      expect(rng.next()).toBe(untouched.next());
    }
  });

  it("the chance rises with her way and with the sea", () => {
    expect(stoveChance(FORCE_KN[3], 1.8)).toBeGreaterThan(0);
    expect(stoveChance(FORCE_KN[3], 2)).toBeCloseTo(0.25, 6);
    expect(stoveChance(FORCE_KN[3], 3)).toBeGreaterThan(stoveChance(FORCE_KN[3], 1.8));
    expect(stoveChance(FORCE_KN[3], 6)).toBeLessThan(1);
    expect(stoveChance(FORCE_KN[5], 0)).toBeGreaterThan(0);
    expect(stoveChance(FORCE_KN[6], 0)).toBeGreaterThan(stoveChance(FORCE_KN[5], 0));
    expect(stoveChance(FORCE_KN[6], 3)).toBeGreaterThan(stoveChance(FORCE_KN[6], 0));
    expect(stoveChance(FORCE_KN[3], -3)).toBe(stoveChance(FORCE_KN[3], 3)); // sternway counts as way
  });

  it("hoisted out with three knots of way on, she is stove as she takes the water about as often as the chance says", () => {
    let stove = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const boats = createBoats(APOLLO);
      startHoistOut(boats, "first-cutter", FORCE_KN[3]);
      const { events, stages } = work(boats, { wayKn: 3, seed });
      if (!events.some((e) => e.type === "BoatStove")) continue;
      stove++;
      expect(events.at(-1)).toEqual({ type: "BoatStove", boat: "first-cutter", cause: "way" });
      expect(stages.at(-1)!.stage).toBe("lower"); // the work ends there: she is never manned
      expect(boats.boats["first-cutter"]!.stage).toBe("stove");
      expect(boats.work).toBeNull();
    }
    const p = stoveChance(FORCE_KN[3], 3);
    expect(stove / 200).toBeGreaterThan(p - 0.1);
    expect(stove / 200).toBeLessThan(p + 0.1);
  });

  it("the same seed gives the same end", () => {
    const end = (seed: number) => {
      const boats = createBoats(APOLLO);
      startHoistOut(boats, "first-cutter", FORCE_KN[3]);
      return work(boats, { wayKn: 3, seed }).events.at(-1)!.type;
    };
    for (let seed = 1; seed <= 10; seed++) expect(end(seed)).toBe(end(seed));
  });

  it("only her way as she takes the water counts: way on while clearing away does no harm", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const boats = createBoats(APOLLO), rng = new Rng(seed);
      startHoistOut(boats, "first-cutter", FORCE_KN[3]);
      work(boats, { wayKn: 5, rng, limit: 300 }); // clear away, hook on, sway up, part of sway out
      expect(boats.boats["first-cutter"]!.stage).toBe("hoisting out");
      const { events } = work(boats, { wayKn: 0.2, rng });
      expect(events.some((e) => e.type === "BoatStove")).toBe(false);
    }
  });

  it("in force 6 it is the sea that stoves her, hove to", () => {
    let stove = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const boats = createBoats(APOLLO);
      startHoistOut(boats, "first-cutter", FORCE_KN[6]);
      const { events } = work(boats, { windKn: FORCE_KN[6], wayKn: 0.2, seed });
      const last = events.at(-1)!;
      if (last.type === "BoatStove") { stove++; expect(last.cause).toBe("sea"); }
    }
    expect(stove).toBeGreaterThan(30);
    expect(stove).toBeLessThan(120);
  });

  it("hoisting in, the danger is as she hooks on alongside", () => {
    let stove = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const boats = afloat();
      startHoistIn(boats, "first-cutter", FORCE_KN[3]);
      const { events, stages } = work(boats, { wayKn: 3, seed });
      if (!events.some((e) => e.type === "BoatStove")) continue;
      stove++;
      expect(stages.at(-1)!.stage).toBe("hook on");
      expect(boats.boats["first-cutter"]!.stage).toBe("stove");
    }
    expect(stove).toBeGreaterThan(20);
  });

  it("a stove boat is lost for the day: she can be neither hoisted out nor in", () => {
    const boats = createBoats(APOLLO);
    boats.boats["first-cutter"]!.stage = "stove";
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "stove" });
    expect(startHoistIn(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "stove" });
  });
});

describe("boats at davits (T35)", () => {
  it("each boat says where she is stowed: the Apollo's all on the booms; the Albatross's launch on the booms, her cutters at the quarter davits, her jolly boat at a stern davit", () => {
    expect(Object.values(createBoats(APOLLO).boats).every((b) => b.stowage === "booms")).toBe(true);
    const a = createBoats(ALBATROSS).boats;
    expect(Object.fromEntries(Object.entries(a).map(([id, b]) => [id, b.stowage]))).toEqual({
      launch: "booms", "first-cutter": "quarter-davits", "jolly-boat": "stern-davit",
    });
  });

  it("a davit boat is lowered and manned: two stages, about three minutes for an average crew in force 3", () => {
    const boats = createBoats(ALBATROSS);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 195 });
    const run = work(boats);
    expect(run.stages).toEqual([{ stage: "lower", seconds: 75 }, { stage: "man the boat", seconds: 120 }]);
    expect(run.total).toBe(195);
    const kinds = run.events.map((e) => (e.type === "BoatStage" ? e.stage : e.type));
    expect(kinds).toEqual(["lower", "BoatInWater", "man the boat", "BoatManned"]);
    expect(boats.boats["first-cutter"]!.stage).toBe("afloat");
  });

  it("the first stage announced of an evolution says it begins, whatever the stage", () => {
    const boats = createBoats(ALBATROSS);
    startHoistOut(boats, "jolly-boat", FORCE_KN[3]);
    const stages = work(boats).events.filter((e) => e.type === "BoatStage");
    expect(stages.map((e) => e.type === "BoatStage" && !!e.begins)).toEqual([true, false]);
  });

  it("hoisted in to her davits: hooked on, hoisted up and secured, about two and a half minutes", () => {
    const boats = createBoats(ALBATROSS);
    startHoistOut(boats, "first-cutter", FORCE_KN[3]);
    work(boats);
    expect(startHoistIn(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 150 });
    const run = work(boats);
    expect(run.stages.map((s) => s.stage)).toEqual(["hook on", "hoist up", "secure at the davits"]);
    expect(run.total).toBe(150);
    expect(boats.boats["first-cutter"]!.stage).toBe("stowed");
  });

  it("lowered with way on, she may be stove as from the booms: the dice at the lower stage", () => {
    let stove = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const boats = createBoats(ALBATROSS);
      startHoistOut(boats, "first-cutter", FORCE_KN[3]);
      if (work(boats, { wayKn: 4, seed }).events.some((e) => e.type === "BoatStove")) stove++;
    }
    expect(stove).toBeGreaterThan(10);
  });
});

describe("clearing away a boat (T37)", () => {
  it("from the booms: three minutes, and she is left cleared away, still aboard", () => {
    const boats = createBoats(APOLLO);
    expect(startClearAway(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 180 });
    const run = work(boats);
    expect(run.stages).toEqual([{ stage: "clear away", seconds: 180 }]);
    expect(run.events.map((e) => e.type)).toEqual(["BoatStage", "BoatClearedAway"]);
    expect(boats.boats["first-cutter"]!.stage).toBe("cleared away");
  });

  it("hoisting her out, cleared away, starts from the hook on: about five minutes, not eight", () => {
    const boats = createBoats(APOLLO);
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    work(boats);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 305 });
    const run = work(boats);
    expect(run.stages.map((s) => s.stage)).toEqual(["hook on", "sway up", "sway out", "lower", "man the boat"]);
    expect(run.events[0]).toMatchObject({ type: "BoatStage", stage: "hook on", begins: true });
    expect(boats.boats["first-cutter"]!.stage).toBe("afloat");
  });

  it("ordered out while she is being cleared away, the hoisting goes on from where the clearing has got to", () => {
    const boats = createBoats(APOLLO);
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    work(boats, { limit: 100 });
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 385 });
    expect(boatWorkInHand(boats)).toMatchObject({ kind: "hoist-out", stage: "clear away" });
  });

  it("at davits: half a minute, and the lowering is the shorter by it", () => {
    const boats = createBoats(ALBATROSS);
    expect(startClearAway(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 30 });
    work(boats);
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: true, seconds: 165 });
    expect(work(boats).total).toBe(165);
  });

  it("secured, she is stowed again; so too if the clearing away is still in hand", () => {
    const boats = createBoats(APOLLO);
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    work(boats);
    expect(secureBoat(boats, "first-cutter")).toEqual({ ok: true });
    expect(boats.boats["first-cutter"]!.stage).toBe("stowed");
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    work(boats, { limit: 60 });
    expect(secureBoat(boats, "first-cutter")).toEqual({ ok: true });
    expect(boats.work).toBeNull();
    expect(boats.boats["first-cutter"]!.stage).toBe("stowed");
  });

  it("refused: a boat in the water, one already cleared away, securing one not cleared away", () => {
    const boats = afloat();
    expect(startClearAway(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "not stowed" });
    expect(secureBoat(boats, "first-cutter")).toEqual({ ok: false, why: "not cleared away" });
    const b2 = createBoats(APOLLO);
    startClearAway(b2, "first-cutter", FORCE_KN[3]);
    work(b2);
    expect(startClearAway(b2, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "cleared away" });
    expect(secureBoat(createBoats(APOLLO), "first-cutter")).toEqual({ ok: false, why: "not cleared away" });
  });
});

describe("a second boat waiting her turn (T58)", () => {
  it("waits only while the hands are at another boat, and is counted from the work in hand", () => {
    const boats = createBoats(ALBATROSS);
    // Nothing in hand: she is hoisted out at once, not queued.
    expect(queueHoistOut(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: false, why: "in hand" });
    expect(startHoistOut(boats, "first-cutter", FORCE_KN[3]).ok).toBe(true);
    const left = boatWorkInHand(boats)!.left;
    const r = queueHoistOut(boats, "jolly-boat", FORCE_KN[3], AVERAGE_CREW, true);
    expect(r.ok && r.seconds).toBeGreaterThan(left);
    expect(boats.next).toEqual({ boat: "jolly-boat", tow: true });
    // She is put down once; the boat in hand is not queued after herself.
    expect(queueHoistOut(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: false, why: "in hand" });
    expect(queueHoistOut(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "in hand" });
  });

  it("to be cleared away after the boat in hand, and counted from it; one already cleared away is not", () => {
    const boats = createBoats(ALBATROSS);
    expect(queueClearAway(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: false, why: "in hand" });
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    expect(queueClearAway(boats, "first-cutter", FORCE_KN[3])).toEqual({ ok: false, why: "in hand" });
    expect(queueClearAway(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: true, seconds: 60 });
    expect(boats.next).toEqual({ boat: "jolly-boat", clear: true });
    expect(queueClearAway(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: false, why: "in hand" });
    boats.next = null;
    boats.boats["jolly-boat"]!.stage = "cleared away";
    expect(queueClearAway(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: false, why: "cleared away" });
  });

  it("waiting to be cleared away and ordered hoisted out, she waits to be hoisted out; to be hoisted out and ordered towed, to be towed", () => {
    const boats = createBoats(ALBATROSS);
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    queueClearAway(boats, "jolly-boat", FORCE_KN[3]);
    expect(queueHoistOut(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: true, seconds: 30 + 195 });
    expect(boats.next).toEqual({ boat: "jolly-boat" });
    expect(queueHoistOut(boats, "jolly-boat", FORCE_KN[3], AVERAGE_CREW, true).ok).toBe(true);
    expect(boats.next).toEqual({ boat: "jolly-boat", tow: true });
  });

  it("cleared away already, her hoisting out is counted from the hook on", () => {
    const boats = createBoats(ALBATROSS);
    boats.boats["jolly-boat"]!.stage = "cleared away";
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    expect(queueHoistOut(boats, "jolly-boat", FORCE_KN[3])).toEqual({ ok: true, seconds: 30 + 165 });
  });

  it("secured while she waits, she is struck off, and the boat in hand goes on", () => {
    const boats = createBoats(ALBATROSS);
    startClearAway(boats, "first-cutter", FORCE_KN[3]);
    queueClearAway(boats, "jolly-boat", FORCE_KN[3]);
    expect(secureBoat(boats, "jolly-boat")).toEqual({ ok: true, waited: true });
    expect(boats.next).toBeNull();
    expect(boats.work?.boat).toBe("first-cutter");
  });

  it("a third waits after the second (T289), and is counted from both; each has her turn, and one struck off leaves the rest", () => {
    const boats = createBoats(ALBATROSS), kn = FORCE_KN[3];
    startClearAway(boats, "first-cutter", kn);
    const second = queueHoistOut(boats, "jolly-boat", kn, AVERAGE_CREW, true), third = queueHoistOut(boats, "launch", kn, AVERAGE_CREW, true);
    expect(third.ok && second.ok && third.seconds - second.seconds).toBe(485);
    expect(waiting(boats)).toEqual([{ boat: "jolly-boat", tow: true }, { boat: "launch", tow: true }]);
    // The greater order for one that waits leaves her in her place.
    expect(queueHoistOut(boats, "launch", kn)).toEqual({ ok: false, why: "in hand" });
    expect(waitsFor(boats, "launch")).toEqual({ boat: "launch", tow: true });
    expect(secureBoat(boats, "jolly-boat")).toEqual({ ok: true, waited: true });
    expect(boats.next).toEqual({ boat: "launch", tow: true });
    expect(boats.after).toBeUndefined();
    queueClearAway(boats, "jolly-boat", kn);
    expect(belayBoatWork(boats)).toEqual({ boat: "first-cutter", how: "griped down", waited: ["launch", "jolly-boat"] });
    expect(waiting(boats)).toEqual([]);
  });
});
