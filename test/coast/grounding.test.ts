import { interrupts } from "../../src/time/controller.ts";
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { borneOf, GROUND_FRICTION } from "../../src/orders/ground.ts";
import { tideHeight, type Coast } from "../../src/coast/coast.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { BANK, PINNACLE, ROCK_CELL, TEST_ORIGIN, testCoast } from "../coast/support.ts";

/** Our frigate under plain sail, the wind on her beam, heading east toward (x, y) from `off` m off. */
function standingFor(x: number, y: number, off = 250, speedKn = 4): World {
  const w = createWorld({
    cls: APOLLO, name: "Apollo", preset: "plain sail", heading: 90, speedKn,
    wind: { from: 0, kn: 12 }, seed: 1, weatherliness: F5_WEATHERLINESS,
    origin: TEST_ORIGIN, coast: testCoast(),
  });
  Object.assign(w.ships[0]!.ship, { x: x - off, y });
  return w;
}

/** The same coast with the tide standing `h` m above datum everywhere. */
function tideAt(coast: Coast, h: number): Coast {
  return { ...coast, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0: h } };
}

describe("aground (the-coast.md, model 3; CS5)", () => {
  it("bears her weight on the ground by the water she lacks, never more than her weight", () => {
    expect(borneOf(APOLLO, 0)).toBe(0);
    expect(borneOf(APOLLO, 0.5)).toBeGreaterThan(0);
    expect(borneOf(APOLLO, 1)).toBeCloseTo(2 * borneOf(APOLLO, 0.5), 0);
    expect(borneOf(APOLLO, 50)).toBeCloseTo(APOLLO.hull.displacement * 9.81, -3);
    expect(GROUND_FRICTION.rock).toBeGreaterThan(GROUND_FRICTION.mud);
  });

  it("bears less of her at the forefoot than amidships, as she trims about her middle", () => {
    // Touching at one end she pivots by the head: the ground takes about a quarter of the lost buoyancy (ESTIMATE of her waterplane's inertia).
    expect(borneOf(APOLLO, 0.3, "forefoot") / borneOf(APOLLO, 0.3, "midships")).toBeCloseTo(0.24, 2);
    expect(borneOf(APOLLO, 0.3, "heel")).toBeCloseTo(borneOf(APOLLO, 0.3, "forefoot"), 6);
  });

  it("lets the sloop's capstan heave her off sand from about 15 cm at the forefoot (anchoring.md: 27 kN)", () => {
    const holds = (lacking: number) => GROUND_FRICTION.sand * borneOf(ALBATROSS, lacking, "forefoot");
    expect(holds(0.13)).toBeLessThan(27_000);
    expect(holds(0.18)).toBeGreaterThan(27_000);
  });

  it("runs onto the bank, stops, and the officer of the watch cries it", () => {
    const w = standingFor(BANK.x, BANK.y);
    const events = sail(w, 180);
    const me = w.ships[0]!.ship;
    const touched = events.find((e) => e.type === "Grounded");
    expect(touched?.data).toMatchObject({ bottom: "sand" });
    expect(me.aground).toMatchObject({ bottom: "sand" });
    expect(Math.hypot(me.u, me.v)).toBeLessThan(0.05);
    expect(rulingsOf(w.ships[0]!).holes ?? []).toHaveLength(0); // sand holes nothing
  });

  it("is held there while her sails cannot drive her over the ground", () => {
    const w = standingFor(BANK.x, BANK.y);
    sail(w, 180);
    const me = w.ships[0]!.ship, before = { x: me.x, y: me.y, heading: me.heading };
    sail(w, 120);
    expect(Math.hypot(me.x - before.x, me.y - before.y)).toBeLessThan(1);
    expect(Math.abs(me.heading - before.heading)).toBeLessThan(1);
  });

  it("is not taken by the master for stalled while she lies aground", () => {
    const w = standingFor(BANK.x, BANK.y);
    const events = sail(w, 600);
    expect(events.filter((e) => e.type === "Inquiry" && e.data?.kind === "stalled")).toEqual([]);
  });

  it("floats when the tide makes up the water she lacks, and sails on", () => {
    const w = standingFor(BANK.x, BANK.y);
    sail(w, 180);
    w.coast = tideAt(w.coast!, APOLLO.hull.draught + 1);
    const events = sail(w, 120);
    const me = w.ships[0]!.ship;
    expect(events.some((e) => e.type === "Floated")).toBe(true);
    expect(me.aground).toBeUndefined();
    expect(Math.hypot(me.u, me.v)).toBeGreaterThan(0.5);
  });

  it("is told afloat only once she has stayed clear a while, so a touch and a float are not both told in a moment (T89)", () => {
    const w = standingFor(BANK.x, BANK.y);
    sail(w, 180);
    const lying = w.coast!;
    const grounding = (events: ReturnType<typeof sail>) => events.filter((e) => e.type === "Floated" || e.type === "Grounded").map((e) => e.type);
    // Clear for two seconds, then on the ground again: nothing told either way.
    w.coast = tideAt(lying, APOLLO.hull.draught + 1);
    const flicker = sail(w, 2);
    w.coast = lying;
    expect(grounding([...flicker, ...sail(w, 30)])).toEqual([]);
    expect(w.ships[0]!.ship.aground).toBeDefined();
    // Clear and staying so: told once.
    w.coast = tideAt(lying, APOLLO.hull.draught + 1);
    expect(grounding(sail(w, 60))).toEqual(["Floated"]);
  });

  it("bumping up a bank, lifting and touching again, she is told afloat less and less readily, until she stays so", () => {
    const w = standingFor(BANK.x, BANK.y);
    sail(w, 180);
    const lying = w.coast!, said: string[] = [];
    const told = (events: ReturnType<typeof sail>) => said.push(...events.filter((e) => e.type === "Floated" || e.type === "Grounded").map((e) => e.type));
    for (let i = 0; i < 8; i++) {
      w.coast = tideAt(lying, APOLLO.hull.draught + 1);
      told(sail(w, 30));
      w.coast = lying;
      told(sail(w, 60));
    }
    expect(said).toEqual(["Floated", "Grounded", "Floated", "Grounded"]);
    // Off at last: told, though later.
    w.coast = tideAt(lying, APOLLO.hull.draught + 1);
    said.length = 0;
    told(sail(w, 200));
    expect(said).toEqual(["Floated"]);
  });

  it("working on a bank as the tide makes, the first touch and the first lift stop the clock, and then nothing till she is off with water under her (T284)", () => {
    const w = standingFor(BANK.x, BANK.y);
    const first = sail(w, 180), lying = w.coast!, stops: string[] = [], told: string[] = [];
    expect(first.filter((e) => e.type === "Grounded" && interrupts(e, 60, "normal"))).toHaveLength(1);
    const me = w.ships[0]!.ship; for (const x of Object.values(me.sails)) x.stage = "furled"; const wants = me.aground!.lacking + tideHeight(w, w.t, me); w.wind.meanSpeed = 0; // her sails in and no wind to blow her off it, she lies where she lies
    const keep = (events: ReturnType<typeof sail>) => { Object.assign(me, { u: 0, v: 0, r: 0 }); for (const e of events) if (e.type === "Floated" || e.type === "Grounded") { told.push(e.type); if (interrupts(e, 60, "normal") || interrupts(e, 1, "normal")) stops.push(e.type); } };
    for (let i = 0; i < 6; i++) { w.coast = tideAt(lying, wants + 0.1); keep(sail(w, 90)); w.coast = lying; keep(sail(w, 40)); }
    expect(stops).toEqual(["Floated"]); expect(told).toContain("Grounded");
    stops.length = 0; w.coast = tideAt(lying, APOLLO.hull.draught + 1); keep(sail(w, 200));
    expect(stops).toEqual(["Floated"]);
  });

  it("takes her full weight on the ground lying level, and needs more than the capstan to get her off (Decided here 7 and 11)", () => {
    // The sloop set down in the bank's flat middle, the tide leaving her 15 cm short along her whole keel.
    const lacking = 0.15, h = ALBATROSS.hull.draught - BANK.depth - lacking;
    const w = createWorld({
      cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: 0,
      wind: { from: 0, kn: 3 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: tideAt(testCoast(), h),
    });
    Object.assign(w.ships[0]!.ship, { x: BANK.x, y: BANK.y });
    sail(w, 10);
    const a = w.ships[0]!.ship.aground!;
    expect(a.at).toBe("midships");
    expect(a.borne).toBeCloseTo(borneOf(ALBATROSS, lacking, "midships"), -3);
    // At the forefoot the capstan's 27 kN frees her from 15 cm; lying level it does not.
    expect(GROUND_FRICTION.sand * a.borne).toBeGreaterThan(3 * 27_000);
  });

  it("is holed below the waterline striking rock with way on her", () => {
    const w = standingFor(PINNACLE.x, PINNACLE.y, 40); // close, so her leeway does not carry her past it
    const events = sail(w, 180);
    expect(events.find((e) => e.type === "Grounded")?.data).toMatchObject({ bottom: "rock" });
    const holes = rulingsOf(w.ships[0]!).holes ?? [];
    expect(holes.length).toBeGreaterThan(0);
    expect(holes[0]!.z).toBeLessThan(0);
  });

  it("bilges once on rock that bears her weight, and the carpenter says so once (at-your-peril-ce's run of the landing level)", () => {
    // The sloop sat on the drying rock with the tide three metres below datum: even at her forefoot alone the rock
    // bears more than half her weight.
    const w = createWorld({
      cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: 0,
      wind: { from: 0, kn: 3 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: tideAt(testCoast(), -3),
    });
    Object.assign(w.ships[0]!.ship, { x: ROCK_CELL.x, y: ROCK_CELL.y });
    const events = sail(w, 120);
    expect(events.filter((e) => e.type === "Bilged")).toHaveLength(1);
    expect(w.ships[0]!.ship.aground?.bilged).toBeDefined();
  });

  it("lifting and coming down on the rock again, she is bilged already: no new hole, and nothing told twice (the pickup, night 7, seed 307)", () => {
    const w = createWorld({
      cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: 0,
      wind: { from: 0, kn: 3 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: tideAt(testCoast(), -3),
    });
    const me = w.ships[0]!, events: ReturnType<typeof sail> = [];
    for (let i = 0; i < 4; i++) {
      Object.assign(me.ship, { x: ROCK_CELL.x, y: ROCK_CELL.y }); events.push(...sail(w, 20));
      Object.assign(me.ship, { x: 600, y: 900 }); events.push(...sail(w, 1));
    }
    expect(events.filter((e) => e.type === "Bilged")).toHaveLength(1);
  });
});
