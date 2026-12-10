/**
 * The decked lug vessels in stays (the-first-command.md, S5 and the S6 audit): the lugger and the
 * chasse-marée tack by the ship's tack, not the boat's. Their lugs are standing lugs, which stay on one
 * side of the mast, so nothing is braced round; the lugs are trimmed by the head, stay and spanker groups,
 * and the mizzen lug is hauled amidships as the helm goes down, as a spanker is.
 */
import { describe, expect, it } from "vitest";
import type { CrewEvent } from "../../src/crew/events.ts";
import { startTack } from "../../src/crew/manoeuvres.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { CLOSE_HAULED, closeHauled, envOf, runScenario } from "./support.ts";

const completed = (events: CrewEvent[]) => events.some((e) => e.type === "ManoeuvreCompleted");

describe("the lugger and the chasse-marée in stays", () => {
  for (const cls of [LUGGER, CHASSE_MAREE]) {
    it(`the ${cls.id} stays every time from a light air to a fresh breeze, and comes round in about a minute and a half in force 4`, () => {
      for (const [preset, windKn] of [["plain sail", 5], ["plain sail", 8.5], ["plain sail", 13.5], ["lugs", 19]] as const) {
        for (let seed = 1; seed <= 4; seed++) {
          const s = closeHauled({ cls, preset, windKn, seed });
          const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
          const { events, elapsed } = runScenario(s, 600, { manoeuvre: m, until: completed });
          const label = `${preset}, ${windKn} kn, seed ${seed}`;
          expect(events.some((e) => e.type === "MissedStays"), label).toBe(false);
          expect(completed(events), label).toBe(true);
          if (windKn === 13.5) expect(elapsed, label).toBeLessThan(120);
        }
      }
    }, 120_000);
  }
});
