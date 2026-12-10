import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { startHeaveTo, startTack, startWear } from "../../src/crew/manoeuvres.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { CLOSE_HAULED, closeHauled, envOf, runScenario, type Scenario } from "./support.ts";

const completed = (events: CrewEvent[]) => events.some((e) => e.type === "ManoeuvreCompleted");
const twaOf = (s: Scenario) => norm180(envOf(s).wind.dir - s.ship.heading);
const phases = (events: CrewEvent[]) => events.flatMap((e) => (e.type === "ManoeuvrePhase" ? [e.phase] : []));

/** Distance made good to windward (m) since the start position, wind from `windDir`. */
const toWindward = (s: Scenario, x0: number, y0: number) => {
  const a = (envOf(s).wind.dir * Math.PI) / 180;
  return (s.ship.x - x0) * Math.sin(a) + (s.ship.y - y0) * Math.cos(a);
};

function tack(s: Scenario, limit = 600) {
  const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
  return runScenario(s, limit, { manoeuvre: m, until: completed });
}

describe("tacking", () => {
  it("comes about in a fresh breeze in about two minutes, with the period calls in order", () => {
    const s = closeHauled({ preset: "plain sail", windKn: 19 });
    const { events, elapsed } = tack(s);
    expect(completed(events)).toBe(true);
    expect(events.some((e) => e.type === "MissedStays")).toBe(false);
    expect(phases(events)).toEqual(["ready about", "helm's a-lee", "mainsail haul", "let go and haul"]);
    expect(elapsed).toBeGreaterThan(80);
    expect(elapsed).toBeLessThan(200);
    expect(twaOf(s)).toBeLessThan(-CLOSE_HAULED + 12); // now on the larboard tack
    expect(twaOf(s)).toBeGreaterThan(-CLOSE_HAULED - 12);
  });

  it("comes round in a near gale within about five minutes, though she may hang in stays", () => {
    const s = closeHauled({ preset: "double-reefed topsails and topgallants", windKn: 30 });
    const { events, elapsed } = tack(s);
    expect(completed(events)).toBe(true);
    expect(elapsed).toBeGreaterThan(90);
    expect(elapsed).toBeLessThan(330);
    expect(twaOf(s)).toBeLessThan(0);
  });

  it("never misses stays in a fresh breeze and a moderate sea", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { events } = tack(closeHauled({ preset: "plain sail", windKn: 19, seed }));
      expect(events.some((e) => e.type === "MissedStays"), `seed ${seed}`).toBe(false);
    }
  });

  it("misses stays now and then in light air and a lumpy sea, and recovers by wearing or falling round", () => {
    let missed = 0;
    // Sixteen tries: with the spanker boom hauled amidships in stays she misses about one in three.
    for (let seed = 1; seed <= 16; seed++) {
      const s = closeHauled({ preset: "all plain sail", windKn: 5, waveHeight: 3, seed });
      const { events } = tack(s, 1500);
      if (events.some((e) => e.type === "MissedStays")) {
        missed++;
        // Paid off, she falls round onto the new tack after all, or is worn round: filled on her old
        // tack first, or box-hauled when she would not pay off or wear (out-of-irons.md).
        const after = phases(events).slice(phases(events).indexOf("pay off"));
        const fellRound = after.join() === "pay off,let go and haul";
        const wore = after.slice(-2).join() === "gybe,come to" && after.slice(1, -2).every((p) => ["fill away", "box-haul", "up helm"].includes(p));
        expect(fellRound || wore, `seed ${seed}: ${after.join(", ")}`).toBe(true);
        expect(events.at(-1), `seed ${seed}`).toEqual({ type: "ManoeuvreCompleted", kind: wore ? "wear" : "tack" });
      }
      expect(completed(events), `seed ${seed}`).toBe(true);
      expect(twaOf(s), `seed ${seed}`).toBeLessThan(0); // on the new tack either way
    }
    expect(missed).toBeGreaterThanOrEqual(2);
  });
});

describe("light airs and a heavy swell under small sail", () => {
  it("always finishes the manoeuvre, tacking or wearing, though slowly", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const s = closeHauled({ preset: "topsails", windKn: 5, waveHeight: 2.5, seed });
      const { events } = tack(s, 2100); // 35 minutes
      expect(completed(events), `seed ${seed}`).toBe(true);
      expect(twaOf(s), `seed ${seed}`).toBeLessThan(0);
    }
  });
});

describe("wearing", () => {
  it("wears round onto the other tack in a few minutes, losing ground to leeward", () => {
    const s = closeHauled({ preset: "plain sail", windKn: 19 });
    const x0 = s.ship.x, y0 = s.ship.y;
    const m = startWear(s.ship, envOf(s), CLOSE_HAULED);
    const { events, elapsed } = runScenario(s, 600, { manoeuvre: m, until: completed });
    expect(completed(events)).toBe(true);
    expect(elapsed).toBeGreaterThan(90);
    expect(elapsed).toBeLessThan(300);
    expect(twaOf(s)).toBeLessThan(0);
    const wearGround = toWindward(s, x0, y0);

    const t = closeHauled({ preset: "plain sail", windKn: 19 });
    const tx = t.ship.x, ty = t.ship.y;
    tack(t);
    expect(wearGround).toBeLessThan(toWindward(t, tx, ty) - 100);
  });
});

describe("heaving to", () => {
  // Period practice: she lies 5–6 points off. The model lies nearer abeam (known limitation).
  it("backs the main topsail and lies quietly, the wind forward of or about abeam", () => {
    const s = closeHauled({ preset: "reefed topsails", windKn: 24 });
    const m = startHeaveTo(s.ship, envOf(s), CLOSE_HAULED);
    const { events } = runScenario(s, 400, { manoeuvre: m, until: completed });
    expect(completed(events)).toBe(true);
    const { tel } = runScenario(s, 300, { manoeuvre: m });
    expect(Math.abs(tel.speedKn)).toBeLessThan(2.5);
    expect(Math.abs(twaOf(s))).toBeGreaterThan(30);
    expect(Math.abs(twaOf(s))).toBeLessThan(115);
  });
});
