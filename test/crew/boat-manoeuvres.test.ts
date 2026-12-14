import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { toKnots } from "../../src/core/units.ts";
import { startTack, startWear } from "../../src/crew/manoeuvres.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { BOAT_CLOSE_HAULED, boatCloseHauled, envOf, runScenario, type Scenario } from "./support.ts";

const completed = (events: CrewEvent[]) => events.some((e) => e.type === "ManoeuvreCompleted");
const missed = (events: CrewEvent[]) => events.some((e) => e.type === "MissedStays");
const twaOf = (s: Scenario) => norm180(envOf(s).wind.dir - s.ship.heading);
const phases = (events: CrewEvent[]) => events.flatMap((e) => (e.type === "ManoeuvrePhase" ? [e.phase] : []));

const tack = (s: Scenario, limit = 300) =>
  runScenario(s, limit, { manoeuvre: startTack(s.ship, envOf(s), BOAT_CLOSE_HAULED, true), until: completed });
const wear = (s: Scenario, limit = 300) =>
  runScenario(s, limit, { manoeuvre: startWear(s.ship, envOf(s), BOAT_CLOSE_HAULED, true), until: completed });

describe("the cutter under her coxswain", () => {
  it("holds her course close-hauled within a few degrees, making about four knots in force 4", () => {
    const s = boatCloseHauled({ windKn: 13.5 });
    let worst = 0;
    runScenario(s, 120, { until: () => { worst = Math.max(worst, Math.abs(twaOf(s) - BOAT_CLOSE_HAULED)); return false; } });
    expect(worst).toBeLessThan(6);
    expect(toKnots(s.ship.u)).toBeGreaterThan(3.2);
    expect(toKnots(s.ship.u)).toBeLessThan(5);
  });
});

describe("tacking a boat", () => {
  it("goes about in well under a minute, with a boat's calls", () => {
    const s = boatCloseHauled({ windKn: 13.5 });
    const { events, elapsed } = tack(s);
    expect(completed(events)).toBe(true);
    expect(missed(events)).toBe(false);
    expect(phases(events)).toEqual(["ready about", "helm's a-lee", "let draw"]);
    expect(elapsed).toBeGreaterThan(12);
    expect(elapsed).toBeLessThan(45);
    expect(twaOf(s)).toBeLessThan(-BOAT_CLOSE_HAULED + 12); // on the larboard tack now
    expect(twaOf(s)).toBeGreaterThan(-BOAT_CLOSE_HAULED - 12);
  });

  it("has both lugs drawing on the new tack, sheeted to the new lee side", () => {
    const s = boatCloseHauled({ windKn: 13.5 });
    tack(s);
    const { tel } = runScenario(s, 30);
    expect(s.ship.trim.head.brace).toBeLessThan(0);
    expect(s.ship.trim.spanker.brace).toBeLessThan(0);
    expect(s.ship.trim.head.mode).toBe("auto");
    expect(s.ship.trim.spanker.mode).toBe("auto");
    expect(tel.sailForces["fore-lug"]!.x).toBeGreaterThan(0);
    expect(tel.sailForces["main-lug"]!.x).toBeGreaterThan(0);
    expect(toKnots(s.ship.u)).toBeGreaterThan(3);
  });

  it("does not miss stays in force 3 to 5 in the sea that goes with the wind", () => {
    for (const [windKn, preset] of [[8.5, "both lugs"], [13.5, "both lugs"], [19, "reefed main lug"]] as const) {
      for (let seed = 1; seed <= 4; seed++) {
        const { events } = tack(boatCloseHauled({ windKn, preset, seed, gusts: true }));
        expect(missed(events), `${windKn} knots, seed ${seed}`).toBe(false);
        expect(completed(events), `${windKn} knots, seed ${seed}`).toBe(true);
      }
    }
  });

  // T42: these three missed stays and wore round until her oars helped her through the wind (the user, 2026-12-13:
  // "you can always rotate out of irons"). She now goes about as a boat's crew would take her round.
  it("in force 6 and its sea, under double-reefed lugs, her oars take her through the wind", () => {
    const s = boatCloseHauled({ windKn: 24, preset: "double-reefed lugs" });
    const { events, elapsed } = tack(s);
    expect(missed(events)).toBe(false);
    expect(completed(events)).toBe(true);
    expect(elapsed).toBeLessThan(45);
    expect(twaOf(s)).toBeLessThan(0);
  });

  it("under the fore lug alone her oars take her head through the wind, and the fore lug fills on the new tack", () => {
    for (const windKn of [13.5, 24]) {
      const s = boatCloseHauled({ windKn, preset: "double-reefed fore lug" });
      const { events, elapsed } = tack(s);
      expect(missed(events), `${windKn} knots`).toBe(false);
      expect(completed(events), `${windKn} knots`).toBe(true);
      expect(elapsed, `${windKn} knots`).toBeLessThan(90);
      expect(twaOf(s)).toBeLessThan(0);
    }
  });

  it("missing stays, she is never driven far astern while her head pays off", () => {
    const s = boatCloseHauled({ windKn: 24, preset: "double-reefed lugs" });
    let sternway = 0;
    runScenario(s, 300, {
      manoeuvre: startTack(s.ship, envOf(s), BOAT_CLOSE_HAULED, true),
      until: (events) => { sternway = Math.max(sternway, -toKnots(s.ship.u)); return completed(events); },
    });
    expect(sternway).toBeLessThan(2.5);
  });

  it("a smart crew is quicker about it than a poor one", () => {
    const smart = tack(boatCloseHauled({ windKn: 13.5, training: 0.9 })).elapsed;
    const poor = tack(boatCloseHauled({ windKn: 13.5, training: 0.1 })).elapsed;
    expect(smart).toBeLessThan(poor);
  });

  it("with no way on her, her oars take her head round onto the new tack", () => {
    const s = boatCloseHauled({ windKn: 5, waveHeight: 1.2 });
    s.ship.u = 0.2;
    const { events, elapsed } = tack(s, 600);
    expect(missed(events)).toBe(false);
    expect(completed(events)).toBe(true);
    expect(elapsed).toBeLessThan(60);
    expect(twaOf(s)).toBeLessThan(0);
  });
});

describe("wearing a boat", () => {
  it("bears away, gybes and comes to on the other tack in under a minute", () => {
    const s = boatCloseHauled({ windKn: 13.5 });
    const { events, elapsed } = wear(s);
    expect(completed(events)).toBe(true);
    expect(phases(events)).toEqual(["up helm", "gybe", "come to"]);
    expect(elapsed).toBeGreaterThan(15);
    expect(elapsed).toBeLessThan(60);
    expect(twaOf(s)).toBeLessThan(-BOAT_CLOSE_HAULED + 12);
    expect(twaOf(s)).toBeGreaterThan(-BOAT_CLOSE_HAULED - 12);
  });

  it("gybes her sails across once, and they draw on the new side", () => {
    const s = boatCloseHauled({ windKn: 13.5 });
    wear(s);
    const { tel } = runScenario(s, 30);
    expect(s.ship.trim.head.brace).toBeLessThan(0);
    expect(s.ship.trim.spanker.brace).toBeLessThan(0);
    expect(tel.sailForces["main-lug"]!.x).toBeGreaterThan(0);
  });

  it("wears under any plan on her ladder, the storm plan included", () => {
    for (const [windKn, preset] of [[13.5, "both lugs"], [19, "reefed main lug"], [19, "reefed lugs"], [24, "double-reefed lugs"], [24, "double-reefed fore lug"], [13.5, "double-reefed fore lug"]] as const) {
      for (let seed = 1; seed <= 3; seed++) {
        const s = boatCloseHauled({ windKn, preset, seed, gusts: true });
        const { events, elapsed } = wear(s);
        expect(completed(events), `${preset} in ${windKn} knots, seed ${seed}`).toBe(true);
        expect(elapsed, `${preset} in ${windKn} knots, seed ${seed}`).toBeLessThan(90);
        expect(twaOf(s)).toBeLessThan(0);
      }
    }
  });

  it("loses ground to leeward that a tack would not", () => {
    const upwind = (s: Scenario, x0: number, y0: number) => {
      const a = (envOf(s).wind.dir * Math.PI) / 180;
      return (s.ship.x - x0) * Math.sin(a) + (s.ship.y - y0) * Math.cos(a);
    };
    const a = boatCloseHauled({ windKn: 13.5 }), b = boatCloseHauled({ windKn: 13.5 });
    const [ax, ay, bx, by] = [a.ship.x, a.ship.y, b.ship.x, b.ship.y];
    tack(a); runScenario(a, 60 - 0);
    wear(b); runScenario(b, 60 - 0);
    expect(upwind(b, bx, by)).toBeLessThan(upwind(a, ax, ay));
  });
});
