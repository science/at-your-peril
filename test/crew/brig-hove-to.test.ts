/**
 * The brig hove to (the user's UAT, 2026-12-10: "heaving to in the Pelican appears to put her directly
 * into irons, dead into the wind, and drives back at 0.6 to 0.7 knots"). Hove to, a ship lies some five
 * or six points off the wind, nearly still, the backed topsail balanced against the full one (Lever,
 * "Heaving to": the helm a-lee and one topsail laid aback). The brig's boom mainsail stands far aft and is
 * her largest sail: sheeted flat, it held her head up into the wind until she lay head to it, with
 * sternway. The master spills it when she comes up inside her mark, as he does while her way comes off.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { toKnots } from "../../src/core/units.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { startHeaveTo } from "../../src/crew/manoeuvres.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { currentWind } from "../../src/weather/wind.ts";
import { CLOSE_HAULED, closeHauled, envOf, runScenario } from "./support.ts";

const completed = (events: CrewEvent[]) => events.some((e) => e.type === "ManoeuvreCompleted");

/** Heave her to, let her settle six minutes, then sample where she lies off the wind and her way, every 30 s for six minutes. */
function hoveTo(windKn: number, seed: number, preset: string) {
  const s = closeHauled({ cls: ALBATROSS, preset, windKn, seed });
  const m = startHeaveTo(s.ship, envOf(s), CLOSE_HAULED);
  runScenario(s, 360, { manoeuvre: m });
  const off: number[] = [], way: number[] = [];
  for (let i = 0; i < 12; i++) {
    runScenario(s, 30, { manoeuvre: m });
    off.push(Math.abs(norm180(s.ship.heading - currentWind(s.wind).dir)));
    way.push(toKnots(s.ship.u));
  }
  return { off, way, done: m.done, completed };
}

describe("the brig hove to", () => {
  it("lies four to seven points off the wind, nearly still, not head to wind with sternway", () => {
    for (const [windKn, preset] of [[6, "plain sail"], [9, "plain sail"], [13.5, "topsails"]] as const) {
      for (let seed = 1; seed <= 3; seed++) {
        const { off, way, done } = hoveTo(windKn, seed, preset);
        const label = `${windKn} kn ${preset}, seed ${seed}: off ${off.map((x) => x.toFixed(0)).join(" ")}; way ${way.map((x) => x.toFixed(1)).join(" ")}`;
        expect(done, label).toBe(true);
        expect(Math.min(...off), label).toBeGreaterThan(35);
        expect(Math.max(...off), label).toBeLessThan(90);
        const mean = way.reduce((a, b) => a + b, 0) / way.length;
        expect(mean, label).toBeGreaterThan(-0.3);
        expect(mean, label).toBeLessThan(1.2);
      }
    }
  }, 120_000);
});
