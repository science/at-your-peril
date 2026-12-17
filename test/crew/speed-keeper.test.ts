/**
 * The speed keeper (docs/design/keeping-station.md, K3): the master holds a speed by spilling and
 * backing sails, quickly, and by shortening or making sail, slowly, never more than he judges she
 * can carry and never shivering canvas that would split.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { KNOT, knots, toKnots } from "../../src/core/units.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { createCrew, makeSail, stepCrew, type CrewState } from "../../src/crew/master.ts";
import { createKeeper, keepSpeed, MUCH_HELM, STATION_LADDER, type KeepLimits, type SpeedKeeper, type SpillState, type SpillStep } from "../../src/crew/speed-keeper.ts";
import { tabledPlans } from "../../src/orders/judgement.ts";
import { stepShip, type Env, type Telemetry } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip, presetArea, presetSet } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";

const DT = 0.5;
const env = (kn: number): Env => ({ wind: { dir: 0, speed: knots(kn) }, waveHeight: 0, current: { east: 0, north: 0 } });

interface Run { ship: ShipState; crew: CrewState; keeper: SpeedKeeper; events: { t: number; e: CrewEvent }[]; speeds: number[]; rudders: number[]; spills: string[]; tels: Telemetry[]; t: number }

/** A frigate heading east, the wind on her beam, under `preset`, settled; then the master told to keep `wantKn` for `seconds`. */
function keep(preset: string, wantKn: number | null, seconds: number, opts: { windKn?: number; limits?: Partial<KeepLimits>; ladder?: readonly SpillStep[]; heading?: number; steering?: boolean } = {}): Run {
  const windKn = opts.windKn ?? 14, e = env(windKn), rng = new Rng(1), heading = opts.heading ?? 90;
  const ship = createShip(APOLLO, { name: "Test", preset, heading, speed: knots(5) });
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading });
  const keeper = createKeeper(opts.ladder);
  if (opts.steering) keeper.steering = true;
  const limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn, topKn: windKn * 1.1, ...opts.limits };
  const run: Run = { ship, crew, keeper, events: [], speeds: [], rudders: [], spills: [], tels: [], t: 0 };
  const step = (keeping: boolean) => {
    if (keeping && wantKn !== null) for (const x of keepSpeed(keeper, crew, ship, APOLLO, e, wantKn * KNOT, DT, limits)) run.events.push({ t: run.t, e: x });
    for (const x of stepCrew(crew, ship, e, DT, rng)) run.events.push({ t: run.t, e: x });
    const tel = stepShip(ship, APOLLO, e, DT, rng);
    run.t += DT;
    return tel;
  };
  for (let t = 0; t < 240; t += DT) step(false);
  for (let t = 0; t < seconds; t += DT) { const tel = step(true); run.speeds.push(toKnots(ship.u)); run.rudders.push(ship.rudder); run.spills.push(spilled(ship).join()); run.tels.push(tel); }
  return run;
}
const last = (r: Run, seconds: number) => r.speeds.slice(-seconds / DT);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const free = (preset: string, windKn = 14) => mean(last(keep(preset, null, 120, { windKn }), 60));

describe("the master keeps a speed by spilling and backing sails", () => {
  it("a knot below what her sail gives: he spills, and holds it within a few tenths, the sail plan unchanged", () => {
    const want = free("topsails") - 1;
    const r = keep("topsails", want, 600);
    expect(Math.abs(mean(last(r, 120)) - want)).toBeLessThan(0.3);
    expect(presetSet(r.ship, APOLLO)).toBe("topsails");
    expect(Object.values(r.ship.trim).some((t) => t.mode === "luff" || t.mode === "aback")).toBe(true);
  });

  it("he does not hunt: once settled, her speed stays within half a knot either way", () => {
    const want = free("topsails") - 1;
    const r = keep("topsails", want, 900);
    const s = last(r, 300);
    expect(Math.max(...s) - want).toBeLessThan(0.5);
    expect(want - Math.min(...s)).toBeLessThan(0.5);
  });

  it("a few tenths off is the mizzen topsail's work, not the main's", () => {
    const want = free("topsails") - 0.3;
    const r = keep("topsails", want, 480);
    expect(r.ship.trim.main.mode).toBe("auto");
    expect(r.ship.trim.fore.mode).toBe("auto");
    expect(["luff", "aback"]).toContain(r.ship.trim.mizzen.mode);
  });

  it("the braces are manned before a yard comes round: nothing changes in the first seconds", () => {
    const want = free("topsails") - 1;
    const r = keep("topsails", want, 8);
    expect(Object.values(r.ship.trim).every((t) => t.mode === "auto")).toBe(true);
  });
});

describe("when spilling is not enough, he shortens or makes sail, in the hands' time", () => {
  it("well below what spilling gives: he takes in sail, after the spilling has been tried for a while", () => {
    // With the topsails and spanker spilled and the fore-and-aft sheets fast, under topsails she makes about 1.7 knots.
    // (Letting fly the staysails' and headsails' sheets as well, the whole ladder, she can be held under half a knot.)
    const r = keep("topsails", 1, 1800, { ladder: STATION_LADDER.slice(0, 5) });
    const planned = r.events.find((x) => x.e.type === "SailPlanSet");
    expect(planned).toBeDefined();
    expect(planned!.t - 240).toBeGreaterThan(120); // not at once
    expect(presetSet(r.ship, APOLLO)).not.toBe("topsails");
    expect(Math.abs(mean(last(r, 120)) - 1)).toBeLessThan(0.5);
  });

  it("wanting more than her sail gives: he makes more sail, but no more than he judges she can carry", () => {
    const r = keep("close-reefed topsails", 9, 1800, { limits: { ceiling: "reefed topsails" } });
    expect(r.events.some((x) => x.e.type === "SailPlanSet")).toBe(true);
    const ladder = APOLLO.sailLadder;
    expect(ladder.indexOf(presetSet(r.ship, APOLLO)!)).toBeGreaterThanOrEqual(ladder.indexOf("reefed topsails"));
  });

  it("she cannot go as fast as wanted under what she can carry: he says so, once", () => {
    const r = keep("topsails", 12, 1800, { limits: { ceiling: "topsails" } });
    const said = r.events.filter((x) => x.e.type === "SpeedBeyond");
    expect(said.length).toBe(1);
    expect(said[0]!.e).toMatchObject({ why: "heels" });
  });

  it("slower than the least sail he will carry with every sail spilled: he says he will overrun", () => {
    const r = keep("close-reefed topsails", 0.3, 1800, { limits: { floor: "close-reefed topsails" } });
    expect(r.events.filter((x) => x.e.type === "SpeedBeyond").map((x) => x.e)).toEqual([{ type: "SpeedBeyond", why: "overrun" }]);
  });
});

describe("he never shivers canvas that would split", () => {
  it("in a near gale he holds a slower speed without shivering a topsail past its limit", () => {
    const want = free("close-reefed topsails", 31) - 1;
    const r = keep("close-reefed topsails", want, 900, { windKn: 31, limits: { topKn: 33 } });
    for (const tel of r.tels) for (const c of Object.values(tel.canvas)) if (c.flogging === "shivering") expect(c.ratio).toBeLessThan(1);
  });
});

/**
 * The master's table for this wind and course (alongside-by-hand.md, A1): the speed each plan he may
 * carry gives her, here with a 14 knot wind on the beam (from `src/trials/sail-tables/`, between the
 * tops of forces 3 and 4).
 */
const TABLE = [
  { preset: "all plain sail", speedKn: 8.4 }, { preset: "plain sail", speedKn: 7.6 }, { preset: "reefed topsails and topgallants", speedKn: 7.5 },
  { preset: "reefed topsails", speedKn: 7.0 }, { preset: "double-reefed topsails", speedKn: 6.7 }, { preset: "topsails", speedKn: 6.4 },
  { preset: "courses and close-reefed topsails", speedKn: 5.6 }, { preset: "close-reefed topsails", speedKn: 4.5 },
];
const byTable = (preset: string, wantKn: number, seconds: number, limits: Partial<KeepLimits> = {}) => keep(preset, wantKn, seconds, { limits: { plans: TABLE, ...limits } });
const chosen = (r: Run) => r.events.filter((x) => x.e.type === "SailForSpeed").map((x) => ({ ...x.e, after: x.t - 240 }));

describe("he chooses the sail by his table, not one step at a time", () => {
  it("under bare poles, far below the speed: at once he makes the least whole-sail plan that gives it and a knot over", () => {
    const r = byTable("bare poles", 4, 60);
    // Close-reefed topsails would give the speed, but reefing a furled topsail takes the topmen a quarter of an hour.
    expect(chosen(r)).toEqual([{ type: "SailForSpeed", preset: "topsails", more: true, after: expect.any(Number) }]);
    expect(chosen(r)[0]!.after).toBeLessThan(5);
    expect(r.crew.sails.target).toBe("topsails");
  });

  it("under all plain sail, more above the speed than spilling can take off: he shortens at once to the plan the speed needs", () => {
    const r = byTable("all plain sail", 4, 60);
    expect(chosen(r)).toEqual([{ type: "SailForSpeed", preset: "topsails", more: false, after: expect.any(Number) }]);
    expect(chosen(r)[0]!.after).toBeLessThan(5);
  });

  it("the sail she has gives the speed with something to spill: he leaves it, and spills", () => {
    const r = byTable("topsails", 4.5, 600);
    expect(chosen(r)).toEqual([]);
    expect(presetSet(r.ship, APOLLO)).toBe("topsails");
    expect(Math.abs(mean(last(r, 120)) - 4.5)).toBeLessThan(0.4);
  });

  it("sail work in hand is taken over: the plan being made is replaced by his", () => {
    const windKn = 14, e = env(windKn), rng = new Rng(1);
    const ship = createShip(APOLLO, { name: "Test", preset: "bare poles", heading: 90, speed: knots(2.3) });
    const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: 90 });
    makeSail(crew, ship, APOLLO, "plain sail", windKn);
    for (let t = 0; t < 30; t += DT) { stepCrew(crew, ship, e, DT, rng); stepShip(ship, APOLLO, e, DT, rng); }
    expect(crew.sails.target).toBe("plain sail");
    const keeper = createKeeper();
    const events = keepSpeed(keeper, crew, ship, APOLLO, e, 4 * KNOT, DT, { ceiling: "all plain sail", floor: "close-reefed topsails", windKn, topKn: 16, plans: TABLE });
    expect(events).toEqual([{ type: "SailForSpeed", preset: "topsails", more: false }]);
    expect(crew.sails.target).toBe("topsails");
  });

  it("the most he may carry gives less than the speed by his table: he says she has the heels of us at once, and makes that sail", () => {
    const r = byTable("topsails", 9.5, 60);
    expect(r.events.filter((x) => x.e.type === "SpeedBeyond").map((x) => ({ ...x.e, soon: x.t - 240 < 5 }))).toEqual([{ type: "SpeedBeyond", why: "heels", soon: true }]);
    expect(r.crew.sails.target).toBe("all plain sail");
  });

  it("the most that draws on this course is less than the most she may carry: he says she has the heels of us on this course (T83)", () => {
    // Close-hauled, studding sails would not draw: "all sail" is not in his table for the course, so all plain sail is the most
    // he will make; off the wind he may make more, so he does not say "under all the sail she'll bear" (career-peer-1 09:08).
    const r = byTable("topsails", 9.5, 60, { ceiling: "all sail" });
    expect(r.events.filter((x) => x.e.type === "SpeedBeyond").map((x) => x.e)).toEqual([{ type: "SpeedBeyond", why: "heels", course: true }]);
    expect(r.crew.sails.target).toBe("all plain sail");
  });

  it("half his canvas shaking for some minutes: he shortens sail by the table, whether or not her speed is right", () => {
    // Under plain sail she makes about seven and a half knots; five and a quarter is four or five rungs of spilling,
    // and her speed passes through the right figure again and again as he works them.
    const r = byTable("plain sail", 5.2, 600);
    const cut = chosen(r);
    expect(cut).toEqual([{ type: "SailForSpeed", preset: "topsails", more: false, after: expect.any(Number) }]);
    expect(cut[0]!.after).toBeGreaterThan(60); // not at once: it is within what spilling can do
    expect(cut[0]!.after).toBeLessThan(240);
  });

  it("two rungs spilled is not too much: he holds the speed so, and leaves the sail", () => {
    const r = byTable("topsails", free("topsails") - 1, 900);
    expect(chosen(r)).toEqual([]);
  });

  it("at the end of his spilling and more than a knot off: he waits half a minute, not two and a half", () => {
    // Under topsails wanting 8 knots, with no first choice to make (she has been keeping a speed already).
    const windKn = 14;
    const r = keep("topsails", 6.2, 400, { limits: { plans: TABLE } });
    expect(chosen(r)).toEqual([]);
    const t0 = r.t;
    const e = env(windKn), rng = new Rng(2);
    const limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn, topKn: 16, plans: TABLE };
    let at: number | null = null;
    for (let t = 0; t < 200 && at === null; t += DT) {
      if (keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, 8.5 * KNOT, DT, limits).some((x) => x.type === "SailForSpeed")) at = r.t + t - t0;
      stepCrew(r.crew, r.ship, e, DT, rng);
      stepShip(r.ship, APOLLO, e, DT, rng);
    }
    expect(at).not.toBeNull();
    expect(at!).toBeLessThan(90);
  });

  it("without a table he steps the ladder as before", () => {
    const r = keep("bare poles", 4, 400);
    expect(chosen(r)).toEqual([]);
    expect(["storm staysails", "close-reefed topsails"]).toContain(r.crew.sails.target ?? presetSet(r.ship, APOLLO));
  });
});

/**
 * By his table's ladders (docs/design/the-con.md, K3 and K4): the table read as the world reads it
 * for him, for a 14 knot wind on the beam, each plan with its ladder of spilled sails.
 */
const carried = (preset: string) => presetArea(APOLLO, preset) >= presetArea(APOLLO, "close-reefed topsails");
const LADDERS = tabledPlans(APOLLO, 14, 90, carried)!;
const ladderOf = (preset: string) => LADDERS.find((p) => p.preset === preset)!.states!;
const tabled = (preset: string, wantKn: number, seconds: number, limits: Partial<KeepLimits> = {}) => keep(preset, wantKn, seconds, { limits: { plans: LADDERS, ...limits } });
const spilled = (ship: ShipState) => Object.entries(ship.trim).filter(([, t]) => t.mode === "luff" || t.mode === "aback").map(([g, t]) => `${g} ${t.mode}`).sort();
const stepSpilled = (st: SpillState) => Object.entries(st.trim).map(([g, m]) => `${g} ${m}`).sort();

describe("he holds a speed by his table's ladders", () => {
  it("his table has a ladder for every plan he may carry in this wind, the first step with every sail drawing", () => {
    for (const p of LADDERS) {
      expect(p.states?.length, p.preset).toBeGreaterThan(1);
      expect(p.states![0]!.trim).toEqual({});
      expect(p.states![0]!.speedKn).toBeCloseTo(p.speedKn, 5);
    }
  });

  it("asked a speed two knots under what her sail gives, his first word to the braces is the whole step: several sails at once", () => {
    const want = ladderOf("topsails")[0]!.speedKn - 2;
    const r = tabled("topsails", want, 14);
    // Far off the speed he overdoes it: the step he goes to gives less than the speed, by his table.
    const at = ladderOf("topsails").find((st) => stepSpilled(st).join() === spilled(r.ship).join());
    expect(at, spilled(r.ship).join()).toBeDefined();
    expect(at!.speedKn).toBeLessThan(want);
    expect(spilled(r.ship).length).toBeGreaterThan(1);
    expect(r.keeper.state).toBe(at);
  });

  it("she comes to the speed in three minutes (a frigate carries her way) and is held within a quarter knot", () => {
    const want = ladderOf("topsails")[0]!.speedKn - 2;
    const r = tabled("topsails", want, 720);
    const at = r.speeds.findIndex((u) => Math.abs(u - want) <= 0.25) * DT;
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(180);
    const s = last(r, 420);
    expect(Math.max(...s.map((u) => Math.abs(u - want)))).toBeLessThan(0.4);
    expect(Math.abs(mean(s) - want)).toBeLessThan(0.25);
    expect(presetSet(r.ship, APOLLO)).toBe("topsails");
  });

  it("holding it, the helm stays in balance", () => {
    const want = ladderOf("topsails")[0]!.speedKn - 2;
    const r = tabled("topsails", want, 720, {});
    expect(Math.abs(r.ship.rudder)).toBeLessThan(MUCH_HELM);
    expect(r.keeper.state!.helm).toBeLessThanOrEqual(10);
  });

  it("canvas shaking is no reason to shorten sail: within the ladder's reach he keeps the plan", () => {
    // Under plain sail, a speed four or five steps down its ladder: before, three rungs spilled for three minutes made him shorten.
    const ladder = ladderOf("plain sail"), want = ladder[Math.min(4, ladder.length - 1)]!.speedKn;
    const r = tabled("plain sail", want, 900);
    expect(chosen(r)).toEqual([]);
    expect(presetSet(r.ship, APOLLO)).toBe("plain sail");
    expect(Math.abs(mean(last(r, 300)) - want)).toBeLessThan(0.3);
  });

  it("a speed under the ladder's reach: at once he shortens to a plan that gives it", () => {
    const ladder = ladderOf("all plain sail"), want = ladder[ladder.length - 1]!.speedKn - 1.5;
    const r = tabled("all plain sail", want, 60);
    expect(chosen(r).length).toBe(1);
    expect(chosen(r)[0]).toMatchObject({ type: "SailForSpeed", more: false });
    expect(chosen(r)[0]!.after).toBeLessThan(5);
  });

  it("a turn does not enter his judgement: his number and his sails are as they were when she steadies", () => {
    const want = ladderOf("topsails")[0]!.speedKn - 1.5;
    const r = tabled("topsails", want, 600);
    const before = spilled(r.ship).join();
    let rho: number | null = null;
    // Hard over for half a minute: she loses way in the turn.
    const e = env(14), rng = new Rng(3), limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans: LADDERS };
    const words: string[] = [];
    r.crew.helm.order = { kind: "course", heading: 130 };
    let most = 0;
    for (let t = 0; t < 45; t += DT) {
      keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, want * KNOT, DT, limits);
      stepCrew(r.crew, r.ship, e, DT, rng);
      stepShip(r.ship, APOLLO, e, DT, rng);
      most = Math.max(most, Math.abs(r.ship.rudder));
      if (Math.abs(r.ship.rudder) < MUCH_HELM) rho = null;
      else { rho ??= r.keeper.rho; expect(r.keeper.rho).toBe(rho); }
      if (r.keeper.pending) words.push(`${t}`);
    }
    expect(most).toBeGreaterThan(MUCH_HELM); // the fixture did turn her
    expect(spilled(r.ship).join()).toBe(before);
    expect(words).toEqual([]);
  });

  it("asked a knot more with sails spilled, he fills to the set his table gives in one change", () => {
    const want = ladderOf("topsails")[0]!.speedKn - 2;
    const r = tabled("topsails", want, 600);
    const before = spilled(r.ship);
    expect(before.length).toBeGreaterThan(1);
    const e = env(14), rng = new Rng(4), limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans: LADDERS };
    const sets = [before.join()];
    for (let t = 0; t < 60; t += DT) {
      keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, (want + 1) * KNOT, DT, limits);
      stepCrew(r.crew, r.ship, e, DT, rng);
      stepShip(r.ship, APOLLO, e, DT, rng);
      if (spilled(r.ship).join() !== sets[sets.length - 1]) sets.push(spilled(r.ship).join());
      if (t === 12) expect(sets.length, "at the braces in the hands' ten seconds").toBe(2);
    }
    // His first word is the whole change, to a step of his table that gives at least the new speed (he overdoes it a
    // little, and may ease back once as she comes up to it).
    expect(sets.length).toBeLessThanOrEqual(3);
    const to = ladderOf("topsails").find((st) => stepSpilled(st).join() === sets[1]);
    expect(to).toBeDefined();
    expect(to!.speedKn * r.keeper.rho).toBeGreaterThan(want + 1 - 0.3);
  });

  it("sail being made does not move his number", () => {
    const r = tabled("topsails", ladderOf("topsails")[0]!.speedKn - 1, 400);
    const rho = r.keeper.rho;
    const e = env(14), rng = new Rng(5), limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans: LADDERS };
    makeSail(r.crew, r.ship, APOLLO, "plain sail", 14);
    let worked = 0;
    for (let t = 0; t < 600 && r.crew.sails.plan; t += DT) {
      keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, 7 * KNOT, DT, limits);
      stepCrew(r.crew, r.ship, e, DT, rng);
      stepShip(r.ship, APOLLO, e, DT, rng);
      if (r.crew.sails.plan) { worked += DT; expect(r.keeper.rho).toBe(rho); }
    }
    expect(worked).toBeGreaterThan(30); // the fixture did set sail
  });

  it("holding four knots under topsails with the wind on the quarter: no change of sail plan, though several sails are spilled", () => {
    const plans = tabledPlans(APOLLO, 14, 135, carried)!;
    const r = keep("topsails", 4, 900, { heading: 135, limits: { plans } });
    expect(chosen(r)).toEqual([]);
    expect(presetSet(r.ship, APOLLO)).toBe("topsails");
    expect(spilled(r.ship).length).toBeGreaterThan(1);
    expect(Math.abs(mean(last(r, 300)) - 4)).toBeLessThan(0.3);
  });

  it("at the slow end of the ladder and still too fast, with less sail to be had by taking in whole sails: he shortens, in half a minute or so", () => {
    // She has been keeping a speed under plain sail (so his first look at the sail is past); then a speed under its
    // ladder, which whole topsails have a step for. (Plain sail's ladder is cut short here to make the case.)
    const full = ladderOf("plain sail"), plans = LADDERS.map((p) => (p.preset === "plain sail" ? { ...p, states: full.slice(0, 5) } : p));
    const r = tabled("plain sail", full[2]!.speedKn, 300, { plans });
    expect(chosen(r)).toEqual([]);
    const e = env(14), rng = new Rng(6), limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans };
    const want = 4;
    let at: number | null = null;
    for (let t = 0; t < 300 && at === null; t += DT) {
      const said = keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, want * KNOT, DT, limits);
      if (said.some((x) => x.type === "SailForSpeed" && !x.more && x.preset === "topsails")) at = t;
      stepCrew(r.crew, r.ship, e, DT, rng);
      stepShip(r.ship, APOLLO, e, DT, rng);
    }
    expect(at).not.toBeNull();
    expect(at!).toBeLessThan(120);
  });

  it("a speed in a wide gap of the ladder is not a speed the plan suits: at his first look he shortens to a plan that has a step for it", () => {
    // Under plain sail the ladder goes from five knots to three and three quarters at one step: there is no balanced
    // set of sails between. Four and a third knots is in the gap, and topsails have a step for it.
    const ladder = ladderOf("plain sail");
    const gap = ladder.findIndex((st, i) => i > 0 && ladder[i - 1]!.speedKn - st.speedKn > 1);
    expect(gap).toBeGreaterThan(0);
    const want = (ladder[gap - 1]!.speedKn + ladder[gap]!.speedKn) / 2;
    const r = tabled("plain sail", want, 60);
    expect(chosen(r).map((x) => ({ more: (x as { more?: boolean }).more, soon: x.after < 5 }))).toEqual([{ more: false, soon: true }]);
    const to = ladderOf(r.crew.sails.target!);
    expect(Math.min(...to.map((st) => Math.abs(st.speedKn - want)))).toBeLessThan(0.4);
  });

  it("holding a speed, then asked one in a gap of the ladder: after a minute between two steps he shortens sail", () => {
    const ladder = ladderOf("plain sail");
    const gap = ladder.findIndex((st, i) => i > 0 && ladder[i - 1]!.speedKn - st.speedKn > 1);
    const r = tabled("plain sail", ladder[2]!.speedKn, 300);
    expect(chosen(r)).toEqual([]);
    const e = env(14), rng = new Rng(7), limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans: LADDERS };
    const want = (ladder[gap - 1]!.speedKn + ladder[gap]!.speedKn) / 2;
    let at: number | null = null;
    for (let t = 0; t < 400 && at === null; t += DT) {
      // The keeper is asked the same speed each step, as an order standing: his first look at the sail was for the last speed.
      const said = keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, want * KNOT, DT, limits);
      if (said.some((x) => x.type === "SailForSpeed" && !x.more)) at = t;
      stepCrew(r.crew, r.ship, e, DT, rng);
      stepShip(r.ship, APOLLO, e, DT, rng);
    }
    expect(at).not.toBeNull();
    expect(at!).toBeGreaterThan(45);
    expect(at!).toBeLessThan(240);
  });

  it("in a wind that is never still his number still finds a table that reads a tenth high", () => {
    // The sea's wind is off its mean by an eighth as often as not. Found in play: a rule that stopped his number in
    // every gust and lull, and for a minute and a half after, stopped it for good. Here the wind swings an eighth
    // either side of its mean every minute and a half, and his table (made a tenth fast for the test) is found out all the same.
    const high = LADDERS.map((p) => ({ ...p, speedKn: p.speedKn * 1.1, states: p.states!.map((st) => ({ ...st, speedKn: st.speedKn * 1.1 })) }));
    const want = ladderOf("topsails")[3]!.speedKn;
    const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: 90, speed: knots(5) });
    const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: 90 });
    const keeper = createKeeper(), rng = new Rng(4);
    const limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans: high };
    const speeds: number[] = [];
    for (let t = 0; t < 600; t += DT) {
      const e = env(14 * (1 + Math.sin((2 * Math.PI * t) / 90) / 8));
      keepSpeed(keeper, crew, ship, APOLLO, e, want * KNOT, DT, limits);
      stepCrew(crew, ship, e, DT, rng);
      stepShip(ship, APOLLO, e, DT, rng);
      if (t >= 360) speeds.push(toKnots(ship.u));
    }
    expect(keeper.rho).toBeGreaterThan(0.86);
    expect(keeper.rho).toBeLessThan(0.96);
    expect(Math.abs(speeds.reduce((a, b) => a + b, 0) / speeds.length - want)).toBeLessThan(0.25);
  });

  it("a gust is no news of his table: for a minute of wind a third stronger his number hardly moves, and he does not shorten sail for it", () => {
    // Found in a game: on the slowest step of whole topsails, at the speed, a gust of four or five knots held her
    // three quarters of a knot fast for fifty seconds. His number went from 1.0 to 1.22 and he took in sail for it.
    const ladder = ladderOf("topsails"), want = ladder[ladder.length - 1]!.speedKn + 0.1;
    const r = tabled("topsails", want, 420);
    expect(Math.abs(r.speeds[r.speeds.length - 1]! - want)).toBeLessThan(0.3);
    const before = r.keeper.rho;
    const gust = env(18.5), rng = new Rng(9), limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans: LADDERS };
    const said: CrewEvent[] = [];
    for (let t = 0; t < 60; t += DT) {
      said.push(...keepSpeed(r.keeper, r.crew, r.ship, APOLLO, gust, want * KNOT, DT, limits));
      stepCrew(r.crew, r.ship, gust, DT, rng);
      stepShip(r.ship, APOLLO, gust, DT, rng);
    }
    expect(toKnots(r.ship.u)).toBeGreaterThan(want + 0.4); // the gust does drive her
    expect(Math.abs(r.keeper.rho - before)).toBeLessThan(0.08); // it went from 1.0 to 1.22 before he allowed for the wind he felt
    expect(said.filter((x) => x.type === "SailForSpeed")).toEqual([]);
  });

  it("a little under the ladder's slow end, and only a reef would go slower: he says how slow he can hold her handy, goes on by his fixed ladder, and takes no reef", () => {
    // Under whole topsails with the wind abeam the ladder stops near three and a half knots. Three knots is under it
    // by half a knot. A reef is a quarter of an hour's work, and the hands can do nothing else meanwhile. Found in
    // games: he reefed half a minute after closing on a vessel that then got under way, and was left a mile astern;
    // and close-hauled in the sham fight, where the ladders have one step or two, he close-reefed the topsails as the
    // enemy came up. So past his table he spills what his table does not list, at the cost of helm, as he did before
    // he had a table.
    const ladder = ladderOf("topsails"), want = ladder[ladder.length - 1]!.speedKn - 0.5;
    const r = tabled("topsails", ladder[2]!.speedKn, 300);
    expect(chosen(r)).toEqual([]);
    const e = env(14), rng = new Rng(8), limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, plans: LADDERS };
    const said: { t: number; e: CrewEvent }[] = [], speeds: number[] = [];
    const run = (wantKn: number, seconds: number) => {
      for (let t = 0; t < seconds; t += DT) {
        for (const x of keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, wantKn * KNOT, DT, limits)) said.push({ t, e: x });
        stepCrew(r.crew, r.ship, e, DT, rng);
        stepShip(r.ship, APOLLO, e, DT, rng);
        speeds.push(toKnots(r.ship.u));
      }
    };
    run(want, 360);
    expect(said.filter((x) => x.e.type === "SailForSpeed")).toEqual([]);
    expect(r.crew.sails.plan).toBeNull();
    const beyond = said.filter((x) => x.e.type === "SpeedBeyond");
    expect(beyond.length).toBe(1);
    expect(beyond[0]!.e).toMatchObject({ why: "handy" });
    expect(beyond[0]!.t).toBeLessThan(90);
    expect(r.keeper.state, "on his fixed ladder, past his table").toBeNull();
    expect(Math.abs(mean(speeds.slice(-120)) - want)).toBeLessThan(0.4);
    // Asked a speed his table has a step for, he is back on his table.
    run(ladder[1]!.speedKn, 120);
    expect(r.keeper.state).not.toBeNull();
    expect(ladder.map((st) => stepSpilled(st).join())).toContain(spilled(r.ship).join());
  });

  it("slower than the last step under the least sail he may carry: he says how slow he can hold her and keep her handy, once", () => {
    const ladder = ladderOf("close-reefed topsails"), least = ladder[ladder.length - 1]!.speedKn;
    const r = tabled("close-reefed topsails", least - 1.2, 1500);
    const said = r.events.filter((x) => x.e.type === "SpeedBeyond").map((x) => x.e);
    expect(said.filter((x) => (x as { why: string }).why === "handy").length).toBe(1);
    expect(r.events.find((x) => x.e.type === "SpeedBeyond")!.t - 240, "said within two minutes, not after walking the sail plans").toBeLessThan(120);
    expect(said[0]).toMatchObject({ type: "SpeedBeyond", why: "handy" });
    expect(Math.abs((said[0] as { leastKn: number }).leastKn - least)).toBeLessThan(0.8);
    // Then his fixed ladder, and no less sail than the least he may carry.
    expect(r.keeper.state).toBeNull();
    expect(r.events.filter((x) => x.e.type === "SailForSpeed")).toEqual([]);
    expect(r.crew.sails.plan).toBeNull();
  });

  it("no step that would shiver canvas past its limit: in a near gale the topsails are not shivered", () => {
    const plans = tabledPlans(APOLLO, 31, 90, carried)!;
    const ladder = plans.find((p) => p.preset === "close-reefed topsails")!.states!;
    const r = keep("close-reefed topsails", ladder[0]!.speedKn - 1, 600, { windKn: 31, limits: { topKn: 33, plans } });
    for (const tel of r.tels) for (const c of Object.values(tel.canvas)) if (c.flogging === "shivering") expect(c.ratio).toBeLessThan(1);
  });
});

describe("where his table's ladder has only a step or two, he works by eye", () => {
  // Close-hauled there is little she can spill and still be steered with the helm in balance: his table's ladders have
  // no step there, or one, or two, and the next half point may have five. Found in the sham fight, standing on
  // close-hauled ahead of the enemy with her head wandering half a point: his sails were rearranged at each change of
  // ladder, his number never settled, and she ran a quarter of a knot fast for forty minutes. Before he had a table
  // he held such a speed well enough by his fixed ladder, at the cost of helm.
  const close = tabledPlans(APOLLO, 14, 67.5, carried)!;
  it("the ladder for topsails with the wind six points on the bow has two steps", () => {
    expect(close.find((p) => p.preset === "topsails")!.states!.length - 1).toBeLessThan(3);
  });

  it("a knot and a quarter under what her sail gives, close-hauled: held within half a knot by his fixed ladder, with no word and no change of sail", () => {
    const freeKn = mean(last(keep("topsails", null, 120, { heading: 67.5 }), 60));
    const r = keep("topsails", freeKn - 1.25, 600, { heading: 67.5, limits: { plans: close, floor: "topsails" } });
    expect(r.keeper.state).toBeNull();
    expect(r.keeper.past).toBeNull();
    expect(r.events.filter((x) => x.e.type === "SpeedBeyond" || x.e.type === "SailForSpeed")).toEqual([]);
    expect(Math.abs(mean(last(r, 180)) - (freeKn - 1.25))).toBeLessThan(0.5);
  });

  it("he keeps to it while her head wanders onto a point of sail with a longer ladder, and takes to his table when the course is a point and more away", () => {
    const freeKn = mean(last(keep("topsails", null, 120, { heading: 67.5 }), 60));
    const r = keep("topsails", freeKn - 1.25, 300, { heading: 67.5, limits: { plans: close, floor: "topsails" } });
    const e = env(14), rng = new Rng(3);
    const run = (plans: typeof close, seconds: number) => {
      const limits: KeepLimits = { ceiling: "all plain sail", floor: "topsails", windKn: 14, topKn: 15.4, plans };
      for (let t = 0; t < seconds; t += DT) {
        keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, (freeKn - 1.25) * KNOT, DT, limits);
        stepCrew(r.crew, r.ship, e, DT, rng);
        stepShip(r.ship, APOLLO, e, DT, rng);
      }
    };
    // Half a point off, his table has a ladder of four steps and more: her head is still within a point of where he took to his eye.
    run(tabledPlans(APOLLO, 14, 73.125, carried)!, 120);
    expect(r.keeper.state).toBeNull();
    expect(r.keeper.byEye).not.toBeNull();
    // Two points free: by his table again.
    r.crew.helm.order = { kind: "course", heading: 90 };
    run(LADDERS, 240);
    expect(r.keeper.state).not.toBeNull();
  });
});

describe("from a step of his table to his eye", () => {
  it("he keeps about as much canvas spilled as he had: she does not lose her way", () => {
    // Found in the master's own run after the cutter: the number of his table's step was taken for a rung of his fixed
    // ladder, every sail was spilled at once, and she fell from four knots to one as the cutter drew away.
    // All plain sail with the wind three points abaft the beam: a ladder of thirteen steps, and at the eleventh three
    // groups of sails are spilled. (His table is then cut to two steps, as it is of itself close-hauled.)
    const plans = tabledPlans(APOLLO, 14, 123.75, carried)!, ladder = plans.find((p) => p.preset === "all plain sail")!.states!, want = ladder[10]!.speedKn;
    const r = keep("all plain sail", want, 420, { heading: 123.75, limits: { plans } });
    expect(r.keeper.state).not.toBeNull();
    // Three groups of sails or more spilled. (T50: with the tables made since the rudder's drag, he comes to the speed by
    // a smaller plan's ladder, at its eighth of ten steps, the main and head sails shivered and the mizzen aback; on the old
    // tables, by all plain sail's, past its eighth step.)
    expect(Object.keys(r.keeper.state!.trim).length).toBeGreaterThanOrEqual(3);
    const e = env(14), rng = new Rng(5), few = plans.map((p) => ({ ...p, states: p.states!.slice(0, 2) }));
    const limits: KeepLimits = { ceiling: "all plain sail", floor: "topsails", windKn: 14, topKn: 15.4, plans: few };
    let least = Infinity;
    for (let t = 0; t < 240; t += DT) {
      keepSpeed(r.keeper, r.crew, r.ship, APOLLO, e, want * KNOT, DT, limits);
      stepCrew(r.crew, r.ship, e, DT, rng);
      stepShip(r.ship, APOLLO, e, DT, rng);
      least = Math.min(least, toKnots(r.ship.u));
    }
    expect(r.keeper.byEye).not.toBeNull();
    expect(least).toBeGreaterThan(want - 1); // it was a knot and a quarter under
  });
});

describe("a step of his table that proves heavy on the helm is given up", () => {
  it("she carries more than fifteen degrees of helm on it for twenty seconds: he goes to another step, and does not come back to it on that course", () => {
    // His table is made in steady trials; the sea is not steady. Here his table is wrong on purpose: with the wind two
    // points abaft the beam it claims that the fore, main and spanker shivered with the mizzen topsail aback give
    // three knots with two degrees of helm. They leave her nothing forward to balance the staysails.
    const heavy: SpillState = { trim: { fore: "luff", main: "luff", mizzen: "aback", spanker: "luff" }, speedKn: 3, helm: 2 };
    // (Topsails are the least sail he may carry here, so that he does not shorten sail in place of using the step.)
    const plans = tabledPlans(APOLLO, 14, 112.5, (p) => p === "topsails")!.map((p) => ({ ...p, states: [...p.states!.filter((st) => st.speedKn > 3.2), heavy] }));
    const r = keep("topsails", 3, 900, { heading: 112.5, limits: { plans, floor: "topsails" } });
    expect(r.keeper.shunned?.steps).toEqual(["fore luff,main luff,mizzen aback,spanker luff"]);
    expect(spilled(r.ship).join()).not.toBe(stepSpilled(heavy).join());
    // He had those sails so once in the quarter hour, and with much helm for twenty seconds and the time the hands take. (With that step gone the speed is under his ladder, and he goes past his table, where he bears more helm:
    // but not by making the same set of sails again from his fixed ladder.)
    const key = stepSpilled(heavy).join();
    expect(r.spills.filter((x, i) => x === key && r.spills[i - 1] !== key).length).toBe(1);
    const onItWithMuchHelm = r.spills.filter((x, i) => x === key && Math.abs(r.rudders[i]!) > MUCH_HELM).length * DT;
    expect(onItWithMuchHelm).toBeGreaterThan(20);
    expect(onItWithMuchHelm).toBeLessThan(60);
    expect(r.rudders.filter((x) => Math.abs(x) > 25).length * DT).toBeLessThan(60);
  });
});

describe("with no ladder for her sails he works his fixed one, and gives up a rung that costs much helm", () => {
  it("not when he is steering her himself: the helm she carries then is his own manoeuvring", () => {
    const r = keep("topsails", 2, 900, { heading: 110, steering: true });
    expect(r.keeper.barred).toBeNull();
  });


  it("a rung at which she carries more than fifteen degrees of helm for twenty seconds is filled, and not tried again on that course", () => {
    // Under topsails with the wind two points abaft the beam, two knots wanted: his fifth rung (the fore topsail
    // shivered with the main and mizzen) leaves her nothing forward to balance the staysails.
    const r = keep("topsails", 2, 900, { heading: 110 });
    expect(r.keeper.barred).not.toBeNull();
    expect(r.keeper.rung).toBeLessThan(r.keeper.barred!.rung);
    // From then on she is not left carrying it.
    let run = 0, longest = 0;
    for (const rudder of r.rudders.slice(-300 / DT)) { run = Math.abs(rudder) > MUCH_HELM ? run + DT : 0; longest = Math.max(longest, run); }
    expect(longest).toBeLessThan(40);
  });
});
