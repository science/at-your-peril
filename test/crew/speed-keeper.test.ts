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
import { createKeeper, keepSpeed, STATION_LADDER, type KeepLimits, type SpeedKeeper, type SpillStep } from "../../src/crew/speed-keeper.ts";
import { stepShip, type Env, type Telemetry } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip, presetSet } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";

const DT = 0.5;
const env = (kn: number): Env => ({ wind: { dir: 0, speed: knots(kn) }, waveHeight: 0, current: { east: 0, north: 0 } });

interface Run { ship: ShipState; crew: CrewState; keeper: SpeedKeeper; events: { t: number; e: CrewEvent }[]; speeds: number[]; tels: Telemetry[]; t: number }

/** A frigate heading east, the wind on her beam, under `preset`, settled; then the master told to keep `wantKn` for `seconds`. */
function keep(preset: string, wantKn: number | null, seconds: number, opts: { windKn?: number; limits?: Partial<KeepLimits>; ladder?: readonly SpillStep[] } = {}): Run {
  const windKn = opts.windKn ?? 14, e = env(windKn), rng = new Rng(1);
  const ship = createShip(APOLLO, { name: "Test", preset, heading: 90, speed: knots(5) });
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: 90 });
  const keeper = createKeeper(opts.ladder);
  const limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn, topKn: windKn * 1.1, ...opts.limits };
  const run: Run = { ship, crew, keeper, events: [], speeds: [], tels: [], t: 0 };
  const step = (keeping: boolean) => {
    if (keeping && wantKn !== null) for (const x of keepSpeed(keeper, crew, ship, APOLLO, e, wantKn * KNOT, DT, limits)) run.events.push({ t: run.t, e: x });
    for (const x of stepCrew(crew, ship, e, DT, rng)) run.events.push({ t: run.t, e: x });
    const tel = stepShip(ship, APOLLO, e, DT, rng);
    run.t += DT;
    return tel;
  };
  for (let t = 0; t < 240; t += DT) step(false);
  for (let t = 0; t < seconds; t += DT) { const tel = step(true); run.speeds.push(toKnots(ship.u)); run.tels.push(tel); }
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
