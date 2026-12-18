/**
 * The imperfect captain, step 3 (the-imperfect-captain.md): now and then a French captain's hands mishandle a tack.
 * The spanker boom is left trimmed for the old tack as the helm goes down; it is taken on its wrong face as her head
 * comes to the wind, and a brig hangs in stays (Luce, "Tacking"). Tried again, the spanker is seen to.
 */
import { describe, expect, it } from "vitest";
import type { CrewEvent } from "../../src/crew/events.ts";
import { startTack } from "../../src/crew/manoeuvres.ts";
import { judgeHands, STAYS_MISHANDLED } from "../../src/orders/captain.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { CLOSE_HAULED, closeHauled, envOf, runScenario } from "../crew/support.ts";
import { shamFight } from "./support.ts";

const has = (events: CrewEvent[], type: string) => events.some((e) => e.type === type);

describe("a tack mishandled", () => {
  it("with the spanker left for the old tack, the gun-brig misses stays, and is got round after; seen to, she stays", () => {
    for (const left of [false, true]) {
      const s = closeHauled({ cls: GUN_BRIG, preset: "plain sail", windKn: 13.5, seed: 1 });
      const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
      if (left) m.spankerLeft = true;
      const { events } = runScenario(s, 1200, { manoeuvre: m, until: (ev) => has(ev, "ManoeuvreCompleted") });
      expect(has(events, "MissedStays"), `left ${left}`).toBe(left);
      expect(has(events, "ManoeuvreCompleted"), `left ${left}`).toBe(true);
    }
  }, 120_000);

  it("a French captain's hands mishandle about one tack in seven, judged once a tack, as they go to their stations", () => {
    const { w, circe } = shamFight({ seed: 3 });
    const env = { wind: w.wind, sea: w.sea } as never;
    let left = 0;
    const N = 300;
    for (let i = 0; i < N; i++) {
      circe.crew.manoeuvre = startTack(circe.ship, env, CLOSE_HAULED);
      judgeHands(w, circe);
      const first = !!circe.crew.manoeuvre.spankerLeft;
      judgeHands(w, circe); // judged once: a second look draws nothing
      expect(!!circe.crew.manoeuvre.spankerLeft).toBe(first);
      if (first) left++;
    }
    expect(left / N).toBeGreaterThan(STAYS_MISHANDLED - 0.06);
    expect(left / N).toBeLessThan(STAYS_MISHANDLED + 0.06);
  });

  it("is not judged in a forecast, nor once the helm is down", () => {
    const { w, circe } = shamFight({ seed: 3 });
    const env = { wind: w.wind, sea: w.sea } as never;
    for (let i = 0; i < 50; i++) {
      circe.crew.manoeuvre = startTack(circe.ship, env, CLOSE_HAULED);
      circe.crew.manoeuvre.phase = "helm's a-lee";
      judgeHands(w, circe);
      expect(circe.crew.manoeuvre.spankerLeft).toBeUndefined();
    }
    w.forecast = true;
    circe.crew.manoeuvre = startTack(circe.ship, env, CLOSE_HAULED);
    judgeHands(w, circe);
    expect(circe.crew.manoeuvre.handsJudged).toBeUndefined();
  });
});
