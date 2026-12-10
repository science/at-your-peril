/**
 * The brig in stays (the-first-command.md, "Missing stays"). Her boom mainsail is the largest sail she
 * has and stands far aft. Left trimmed for the old tack, it is taken on its wrong face as her head
 * comes within a few degrees of the wind, pushes her back, and she hangs in stays. Luce, "Tacking":
 * "Ease down the helm! Haul the spanker boom amidships", so that it lies edge-on to the wind as she
 * comes head to it; and once her head is past the wind its sheet is eased, so that it does not hold
 * her head up against paying off (Dana: "ease off spanker sheet ... if necessary").
 */
import { describe, expect, it } from "vitest";
import type { CrewEvent } from "../../src/crew/events.ts";
import { startTack } from "../../src/crew/manoeuvres.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { CLOSE_HAULED, closeHauled, envOf, runScenario } from "./support.ts";

const completed = (events: CrewEvent[]) => events.some((e) => e.type === "ManoeuvreCompleted");
const missed = (events: CrewEvent[]) => events.some((e) => e.type === "MissedStays");

function tack(windKn: number, seed: number, preset = "plain sail") {
  const s = closeHauled({ cls: ALBATROSS, preset, windKn, seed });
  const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
  return { s, ...runScenario(s, 600, { manoeuvre: m, until: completed }) };
}

describe("the French gun-brig in stays (the brig-sloop's rig on a crank hull)", () => {
  it("stays in the level's light breeze and in a moderate one, under plain sail", () => {
    for (const windKn of [8.5, 13.5]) {
      for (let seed = 1; seed <= 4; seed++) {
        const s = closeHauled({ cls: GUN_BRIG, preset: "plain sail", windKn, seed });
        const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
        const { events } = runScenario(s, 600, { manoeuvre: m, until: completed });
        expect(missed(events), `${windKn} kn, seed ${seed}`).toBe(false);
        expect(completed(events), `${windKn} kn, seed ${seed}`).toBe(true);
      }
    }
  }, 120_000);
});

describe("the brig in stays", () => {
  it("never misses stays in a moderate or fresh breeze under plain sail", () => {
    for (const windKn of [13.5, 19]) {
      for (let seed = 1; seed <= 8; seed++) {
        const { events } = tack(windKn, seed);
        expect(missed(events), `${windKn} kn, seed ${seed}`).toBe(false);
        expect(completed(events), `${windKn} kn, seed ${seed}`).toBe(true);
      }
    }
  });

  it("under topsails in a light breeze and a swell, she pays off onto the new tack in under five minutes", () => {
    for (let seed = 1; seed <= 4; seed++) {
      const s = closeHauled({ cls: ALBATROSS, preset: "topsails", windKn: 10, waveHeight: 2, seed });
      const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
      const { events, elapsed } = runScenario(s, 900, { manoeuvre: m, until: completed });
      expect(missed(events), `seed ${seed}`).toBe(false);
      expect(elapsed, `seed ${seed}`).toBeLessThan(300);
    }
  });

  it("comes about in a fresh breeze in about two minutes, as the frigate does", () => {
    const { elapsed } = tack(19, 1);
    expect(elapsed).toBeGreaterThan(60);
    expect(elapsed).toBeLessThan(200);
  });

  it("hauls the boom amidships as the helm goes down, eases it once her head is past the wind, and sets it on the new tack", () => {
    const s = closeHauled({ cls: ALBATROSS, preset: "plain sail", windKn: 19, seed: 1 });
    const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
    const modes: string[] = [];
    runScenario(s, 600, { manoeuvre: m, until: (events) => { if (modes.at(-1) !== s.ship.trim.spanker.mode) modes.push(s.ship.trim.spanker.mode); return completed(events); } });
    expect(modes).toEqual(["auto", "amidships", "luff", "auto"]);
    expect(s.ship.trim.spanker.mode).toBe("auto");
  });
});
