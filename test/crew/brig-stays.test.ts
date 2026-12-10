/**
 * The brig in stays (the-first-command.md, "Missing stays"). Her boom mainsail is the largest sail she
 * has and stands far aft: as her head comes within a few degrees of the wind it is taken on its wrong
 * face and pushes her back, and she hangs in stays. Dana, "Missing Stays": "also ease off spanker
 * sheet, or brail up the spanker, if necessary". The hands ease it as it backs.
 */
import { describe, expect, it } from "vitest";
import type { CrewEvent } from "../../src/crew/events.ts";
import { startTack } from "../../src/crew/manoeuvres.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { CLOSE_HAULED, closeHauled, envOf, runScenario } from "./support.ts";

const completed = (events: CrewEvent[]) => events.some((e) => e.type === "ManoeuvreCompleted");
const missed = (events: CrewEvent[]) => events.some((e) => e.type === "MissedStays");

function tack(windKn: number, seed: number, preset = "plain sail") {
  const s = closeHauled({ cls: ALBATROSS, preset, windKn, seed });
  const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
  return { s, ...runScenario(s, 600, { manoeuvre: m, until: completed }) };
}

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

  it("comes about in a fresh breeze in about two minutes, as the frigate does", () => {
    const { elapsed } = tack(19, 1);
    expect(elapsed).toBeGreaterThan(60);
    expect(elapsed).toBeLessThan(200);
  });

  it("eases the boom mainsail as her head comes to the wind, and sets it again on the new tack", () => {
    const s = closeHauled({ cls: ALBATROSS, preset: "plain sail", windKn: 19, seed: 1 });
    const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
    const modes: string[] = [];
    runScenario(s, 600, { manoeuvre: m, until: (events) => { if (modes.at(-1) !== s.ship.trim.spanker.mode) modes.push(s.ship.trim.spanker.mode); return completed(events); } });
    expect(modes).toContain("luff");
    expect(s.ship.trim.spanker.mode).toBe("auto");
  });
});
