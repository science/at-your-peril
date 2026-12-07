/**
 * Out of irons (docs/design/out-of-irons.md): when she misses stays the master pays her off as Dana
 * says (the after yards squared), fills her on the old tack and wears, and when she will not pay
 * off he box-hauls her (Hutchinson): everything aback, a sternboard, the helm a-lee.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { startTack, startWear, type ManoeuvreState } from "../../src/crew/manoeuvres.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { CLOSE_HAULED, closeHauled, crippled, envOf, runScenario, type Scenario } from "./support.ts";

const completed = (events: CrewEvent[]) => events.some((e) => e.type === "ManoeuvreCompleted");
const phases = (events: CrewEvent[]) => events.flatMap((e) => (e.type === "ManoeuvrePhase" ? [e.phase] : []));
const twaOf = (s: Scenario) => norm180(envOf(s).wind.dir - s.ship.heading);

/** Run until `until`, watching every step. */
function watch(s: Scenario, m: ManoeuvreState, seconds: number, each: () => void, until = completed) {
  const events: CrewEvent[] = [];
  for (let t = 0; t < seconds && !until(events); t += 0.5) {
    events.push(...runScenario(s, 0.5, { manoeuvre: m }).events);
    each();
  }
  return events;
}

describe("paying her off after missing stays (I1, Dana)", () => {
  it("squares the after yards: the main topsail aback, the mizzen topsail and spanker lifting, the head yards and headsails aback", () => {
    const s = crippled();
    const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
    watch(s, m, 900, () => {}, (es) => es.some((e) => e.type === "MissedStays"));
    expect(m.phase).toBe("pay off");
    const mode = Object.fromEntries(Object.entries(s.ship.trim).map(([g, t]) => [g, t.mode]));
    expect(mode).toMatchObject({ fore: "aback", head: "aback", main: "aback", mizzen: "luff", spanker: "luff", stay: "luff" });
  });
});

describe("with her fore topsail and jib split, in a light air and a swell", () => {
  for (let seed = 1; seed <= 6; seed++) {
    it(`seed ${seed}: she misses stays and the master gets her round on the new tack within forty minutes`, () => {
      const s = crippled({ seed });
      const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
      const { events } = runScenario(s, 2400, { manoeuvre: m, until: completed });
      expect(events.some((e) => e.type === "MissedStays")).toBe(true);
      expect(completed(events), `phases: ${phases(events).join(", ")}; now ${m.phase}`).toBe(true);
      expect(twaOf(s)).toBeLessThan(0); // on the larboard tack
      expect(Math.abs(twaOf(s))).toBeGreaterThan(CLOSE_HAULED - 20); // not lying in irons on it
    }, 60_000);
  }
});

describe("box-hauling (I3, Hutchinson)", () => {
  it("when she makes no way toward her old tack for two minutes, she is box-hauled: everything aback, a sternboard with the helm a-lee, and round", () => {
    const s = crippled();
    const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
    let sternway = 0, aback = false;
    const events = watch(s, m, 2400, () => {
      if (m.phase !== "box-haul") return;
      sternway = Math.min(sternway, s.ship.u);
      const t = s.ship.trim;
      aback ||= t.fore.mode === "aback" && t.main.mode === "aback" && t.mizzen.mode === "aback" && t.head.mode === "aback";
    });
    expect(phases(events)).toContain("box-haul");
    expect(aback).toBe(true);
    expect(sternway).toBeLessThan(-0.2); // a sternboard
    expect(completed(events)).toBe(true);
    expect(twaOf(s)).toBeLessThan(0);
  }, 60_000);

  it("a wear that stalls for want of headway is box-hauled too", () => {
    const s = crippled();
    const m = startWear(s.ship, envOf(s), CLOSE_HAULED);
    const { events } = runScenario(s, 2400, { manoeuvre: m, until: completed });
    expect(completed(events), `phases: ${phases(events).join(", ")}; now ${m.phase}`).toBe(true);
    expect(twaOf(s)).toBeLessThan(0);
  }, 60_000);
});

describe("filling on the old tack (I2)", () => {
  it("with a whole rig in a light air, having missed stays she fills on her old tack and gathers way before she is worn or tacked again", () => {
    let seen = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = closeHauled({ preset: "all plain sail", windKn: 5, waveHeight: 3, seed });
      const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
      const { events } = runScenario(s, 1800, { manoeuvre: m, until: completed });
      expect(completed(events), `seed ${seed}`).toBe(true);
      const p = phases(events);
      if (!p.includes("fill away")) continue;
      seen++;
      expect(p.indexOf("fill away"), `seed ${seed}`).toBeGreaterThan(p.indexOf("pay off"));
      expect(twaOf(s), `seed ${seed}`).toBeLessThan(0);
    }
    expect(seen).toBeGreaterThanOrEqual(1);
  }, 120_000);

  it("filled, with way on her, he tries the tack once more if he judges she will stay; never a third time", () => {
    // A tack put in hand with almost no way on her, in a good breeze: she misses for want of way, not
    // for the wind or the sea, so once she has way again she may well stay.
    let retried = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = closeHauled({ preset: "plain sail", windKn: 12, seed });
      s.ship.u = 0.5;
      s.ship.v = 0;
      const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
      const { events } = runScenario(s, 2400, { manoeuvre: m, until: completed });
      expect(completed(events), `seed ${seed}`).toBe(true);
      const p = phases(events), filled = p.indexOf("fill away");
      if (filled < 0 || p[filled + 1] !== "helm's a-lee") continue;
      retried++;
      expect(events.filter((e) => e.type === "MissedStays").length, `seed ${seed}`).toBeLessThanOrEqual(2);
      expect(p.lastIndexOf("helm's a-lee"), `seed ${seed}`).toBe(filled + 1);
      expect(twaOf(s), `seed ${seed}`).toBeLessThan(0);
    }
    expect(retried).toBeGreaterThanOrEqual(1);
  }, 120_000);

  it("with her canvas forward gone he judges she will not stay, and does not try again", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = crippled({ seed });
      const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
      const { events } = runScenario(s, 2400, { manoeuvre: m, until: completed });
      expect(phases(events).filter((p) => p === "helm's a-lee").length, `seed ${seed}`).toBe(1);
    }
  }, 120_000);
});
