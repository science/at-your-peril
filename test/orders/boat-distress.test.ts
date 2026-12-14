/**
 * T44: a boat in a dangerous sea, and her officer's judgement (the user, 2026-12-14: "Making for the ship might be
 * equally dangerous. First he would hoist a flag 'vessel in distress' and then would likely take the less dangerous
 * of two options ... with the worst strategic option being 'run down with the wind' but if all other options are
 * too dangerous, then that's the one he has to choose").
 *
 * His choice is a coded rule (`seaRoute`), the same for the same situation: each route is weighed by the chance of
 * her swamping on it, from how long she is at risk and her heading to the sea. Beating into it is not taken; the
 * ship, or a prize to lie under, is taken if it is not too dangerous; else he runs before the sea.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { awayBoat, officerOf, routeDanger, seaRoute, signalBoat, TOO_DANGEROUS, type Shelter } from "../../src/orders/boat-officer.ts";
import { boatsReport, boatVessel, FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { hoistsOf, numberFor } from "../../src/orders/signals.ts";
import { addVessel, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

const N = NAUTICAL_MILE;
/** A north wind of force 7; the boat at the origin (x east, y north). */
const SEA = { windKn: 30, windDir: 0 };
const at = (id: string, kind: Shelter["kind"], x: number, y: number): Shelter => ({ id, kind, at: { x: x * N, y: y * N } });

describe("the danger of a route (T44)", () => {
  it("beating into the sea is not taken; running before it is the least dangerous, a reach between", () => {
    expect(routeDanger(SEA, 30, 1)).toBeNull(); // the ship a mile to windward, nearly
    const reach = routeDanger(SEA, 90, 1)!, run = routeDanger(SEA, 180, 1)!;
    expect(run).toBeLessThan(reach);
    expect(routeDanger(SEA, 90, 2)!).toBeGreaterThan(reach); // longer at risk
  });
});

describe("his choice of route (T44)", () => {
  it("the ship a mile to leeward: back to the ship", () => {
    expect(seaRoute(SEA, { x: 0, y: 0 }, [at("us", "ship", 0, -1)])).toMatchObject({ route: "ship", vessel: "us" });
  });

  it("the ship a mile on the beam: back to the ship", () => {
    expect(seaRoute(SEA, { x: 0, y: 0 }, [at("us", "ship", 1, 0)])).toMatchObject({ route: "ship", vessel: "us" });
  });

  it("the ship to windward and a prize a mile on the beam: to the prize, to lie under her lee", () => {
    expect(seaRoute(SEA, { x: 0, y: 0 }, [at("us", "ship", 0, 1), at("mj", "prize", 1, 0)])).toMatchObject({ route: "prize", vessel: "mj" });
  });

  it("the ship and a prize both on the beam: the nearer, the less dangerous", () => {
    expect(seaRoute(SEA, { x: 0, y: 0 }, [at("us", "ship", 1.5, 0), at("mj", "prize", -0.5, 0)])).toMatchObject({ route: "prize", vessel: "mj" });
    expect(seaRoute(SEA, { x: 0, y: 0 }, [at("us", "ship", 0.5, 0), at("mj", "prize", -1.5, 0)])).toMatchObject({ route: "ship", vessel: "us" });
  });

  it("the ship to windward and no prize: he runs before the sea", () => {
    expect(seaRoute(SEA, { x: 0, y: 0 }, [at("us", "ship", 0, 1)])).toMatchObject({ route: "run" });
  });

  it("the ship four miles on the beam: too dangerous, and he runs", () => {
    const r = seaRoute(SEA, { x: 0, y: 0 }, [at("us", "ship", 4, 0)]);
    expect(r).toMatchObject({ route: "run" });
    expect(routeDanger(SEA, 90, 4)!).toBeGreaterThan(TOO_DANGEROUS);
  });

  it("the same situation, the same choice", () => {
    const s = [at("us", "ship", 1.2, 0.3), at("mj", "prize", -1.1, -0.4)];
    expect(seaRoute(SEA, { x: 0, y: 0 }, s)).toEqual(seaRoute(SEA, { x: 0, y: 0 }, s));
  });
});

function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}

/**
 * The cutter away on her course from the frigate, in a north wind; then the ship put `ship` miles from her (x east,
 * y north), a prize of ours `prize` miles from her if given, and the wind risen to force 7.
 */
function inASea(ship: { x: number; y: number }, prize?: { x: number; y: number }): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90, seed: 1 });
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
  for (let i = 0; i < 2400 && !officerOf(w)?.clear; i++) stepWorld(w);
  const b = boatVessel(w)!.ship, me = ours(w).ship;
  me.x = b.x + ship.x * N;
  me.y = b.y + ship.y * N;
  if (prize) {
    const v = addVessel(w, { id: "prize", cls: THAMES, name: "Marie", preset: "bare poles", heading: 90, speedKn: 0, x: b.x + prize.x * N, y: b.y + prize.y * N, weatherliness: F5_WEATHERLINESS });
    takePrize(w, v);
  }
  w.wind.meanSpeed = 30 * KNOT;
  return w;
}

const distress = (w: World) => hoistsOf(boatVessel(w)!).some((h) => h.kind === "distress" && h.down === undefined);
const RETURNING = numberFor({ kind: "returning" });
const flying = (w: World, n: number) => hoistsOf(boatVessel(w)!).some((h) => h.kind === "signal" && h.number === n && h.down === undefined);
const report = (w: World) => boatsReport(w, (s) => `${s / 60} minutes`);

describe("her officer in a dangerous sea (T44)", () => {
  it("first he hoists the signal of distress, her ensign union down, and the signal midshipman reports it", () => {
    const w = inASea({ x: 1, y: 0 }); // on her beam, where her flags show broadside to us
    run(w, 5);
    expect(distress(w)).toBe(true);
    const es = run(w, 600, (all) => all.some((e) => e.type === "DistressRead"));
    const read = es.find((e) => e.type === "DistressRead");
    expect(read && describeEvent(read, w)).toBe("Signal midshipman: The cutter's flying a signal of distress, sir: her ensign union down.");
  });

  it("the ship to leeward: he makes for her, and says so by signal 71", () => {
    const w = inASea({ x: 0, y: -1 });
    run(w, 30);
    expect(officerOf(w)?.duty).toBe("returning");
    expect(flying(w, RETURNING)).toBe(true);
    expect(report(w)).toMatch(/The cutter is returning, flying a signal of distress/);
  });

  it("the ship to windward and a prize on the beam: he makes for the prize, and lies in tow under her lee, his people aboard her", () => {
    const w = inASea({ x: 0, y: 1 }, { x: 0.6, y: 0 });
    run(w, 30);
    expect(officerOf(w)).toMatchObject({ duty: "weathering", weather: { route: "prize", vessel: "prize" } });
    expect(flying(w, RETURNING)).toBe(false);
    expect(report(w)).toMatch(/The cutter is making for the Marie's lee in a heavy sea, flying a signal of distress/);
    run(w, 40 * 60, () => officerOf(w)?.duty === "in-tow");
    expect(officerOf(w)).toMatchObject({ duty: "in-tow", towedBy: "prize" });
    expect(distress(w)).toBe(false);
  }, 600_000);

  it("the ship to windward and no prize: he runs before the sea under his least sail, slowly; when it goes down he comes back", () => {
    const w = inASea({ x: 0, y: 1 });
    run(w, 30);
    expect(officerOf(w)).toMatchObject({ duty: "weathering", weather: { route: "run" } });
    run(w, 5 * 60);
    const b = boatVessel(w)!;
    expect(Math.abs(norm180(b.ship.heading - 180))).toBeLessThan(35);
    expect(officerOf(w)?.plan).toBe("double-reefed fore lug");
    expect(report(w)).toMatch(/The cutter is running before the sea under a double-reefed fore lug, flying a signal of distress/);
    w.wind.meanSpeed = 13.5 * KNOT;
    run(w, 5);
    expect(officerOf(w)?.duty).toBe("returning");
    expect(distress(w)).toBe(false);
  });

  it("running before the sea, he still obeys our signal if he can read it", () => {
    const w = inASea({ x: 0.4, y: 0.4 }); // to windward, but not dead to windward, where our flags blow end-on to her
    run(w, 30);
    expect(officerOf(w)?.weather?.route).toBe("run");
    expect(signalBoat(w, FIRST_CUTTER, [{ kind: "heave-to" }]).ok).toBe(true);
    run(w, 300, (all) => all.some((e) => e.type === "BoatAnswersSignal"));
    expect(officerOf(w)?.signalled).toEqual({ kind: "heave-to" });
  });
});
