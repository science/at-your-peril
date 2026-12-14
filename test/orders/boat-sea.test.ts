/**
 * T42, part 4: the sea is an open boat's danger (the user, 2026-12-13: "The issue with these boats is heavy seas and
 * being swamped: they are open boats"). A boat away is at risk from force 6, or from force 5 running before the sea;
 * an empty boat in tow from force 5 (T36), by the same rule. Her officer makes for the ship before it comes to that,
 * and says so by signal. Swamped, she loses her errand, lies bailing, may lose men, and comes back.
 */
import { describe, expect, it } from "vitest";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { awayBoat, officerOf, seaRisk, swampBoat } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { casualtiesOf } from "../../src/orders/damage.ts";
import { hoistsOf, numberFor } from "../../src/orders/signals.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}

/** The cutter hoisted out from the frigate lying to in force 3, sent away on her course, and clear of the ship. */
function leading(): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90, seed: 1 });
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
  for (let i = 0; i < 2400 && !officerOf(w, "first-cutter")?.clear; i++) stepWorld(w);
  expect(officerOf(w, "first-cutter")?.duty).toBe("leading");
  return w;
}

const RETURNING = numberFor({ kind: "returning" });
const flying = (w: World, n: number) => hoistsOf(boatVessel(w)!).some((h) => h.kind === "signal" && h.number === n && h.down === undefined);

describe("the sea, an open boat's danger (T42)", () => {
  it("a boat away is at risk from force 6, or force 5 running before the sea; an empty boat in tow from force 5; none in force 4", () => {
    expect(seaRisk(30)).toBe(true); // force 7
    expect(seaRisk(24)).toBe(true); // force 6
    expect(seaRisk(19)).toBe(false); // force 5
    expect(seaRisk(19, { running: true })).toBe(true);
    expect(seaRisk(19, { empty: true })).toBe(true);
    expect(seaRisk(13.5)).toBe(false); // force 4
    expect(seaRisk(13.5, { running: true, empty: true })).toBe(false);
  });

  it("in force 7 her officer gives up his errand and makes for the ship, and says so by signal", () => {
    const w = leading();
    w.wind.meanSpeed = 30 * KNOT;
    run(w, 30);
    expect(officerOf(w, "first-cutter")?.duty).toBe("returning");
    expect(flying(w, RETURNING)).toBe(true);
    const es = run(w, 600, (all) => all.some((e) => e.type === "SignalRead"));
    const read = es.find((e) => e.type === "SignalRead");
    expect(read && describeEvent(read, w)).toMatch(/too much sea/);
  });

  it("in force 4 she goes on with her errand", () => {
    const w = leading();
    w.wind.meanSpeed = 13.5 * KNOT;
    run(w, 300);
    expect(officerOf(w, "first-cutter")?.duty).toBe("leading");
    expect(flying(w, RETURNING)).toBe(false);
  });

  it("swamped, she loses her errand, lies bailing for five minutes, may lose men, then comes back", () => {
    const w = leading();
    const before = casualtiesOf(ours(w)).killed;
    const said = swampBoat(w, boatVessel(w)!);
    expect(said).toHaveLength(1);
    const lost = said[0]!.data!.lost as number;
    expect(describeEvent({ ...said[0]!, t: w.t } as GameEvent, w)).toMatch(/^Lookout: The cutter's swamped, sir! Her people are bailing her out\./);
    expect(casualtiesOf(ours(w)).killed - before).toBe(lost);
    const b = boatVessel(w)!;
    expect(officerOf(w, "first-cutter")?.duty).toBe("returning");
    run(w, 240);
    expect(b.cls.sails.some((s) => b.ship.sails[s.id]!.stage === "set")).toBe(false);
    expect(Math.abs(b.ship.u)).toBeLessThan(0.3);
    run(w, 120);
    expect(b.cls.sails.some((s) => b.ship.sails[s.id]!.stage === "set" || b.ship.sails[s.id]!.stage === "flying")).toBe(true);
  });

  it("kept away in force 7 she swamps sooner or later; in force 4 never", () => {
    const rough = leading();
    ours(rough).ship.x += 30 * NAUTICAL_MILE; // too far for her to get back
    rough.wind.meanSpeed = 30 * KNOT;
    expect(run(rough, 3 * 3600, (all) => all.some((e) => e.type === "BoatSwampedAway")).some((e) => e.type === "BoatSwampedAway")).toBe(true);
    const fair = leading();
    ours(fair).ship.x += 30 * NAUTICAL_MILE;
    fair.wind.meanSpeed = 13.5 * KNOT;
    expect(run(fair, 3 * 3600).some((e) => e.type === "BoatSwampedAway")).toBe(false);
  }, 600_000);
});
