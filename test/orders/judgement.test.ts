import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { resolvePreset } from "../../src/ship/ship.ts";
import { judgeSail, recommendSail, designWindKn, presetWithin, stationLimits } from "../../src/orders/judgement.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { frigateAtSea, shamFight } from "./support.ts";

const studding = (preset: string) =>
  APOLLO.sails.some((s) => s.studding && resolvePreset(APOLLO, preset)[s.id]!.set);
const topgallants = (preset: string) => resolvePreset(APOLLO, preset)["main-topgallant"]!.set;

describe("the master's judgement of sail", () => {
  it("designs for the top of the present Beaufort force", () => {
    expect(designWindKn(13)).toBe(16); // force 4, moderate breeze: 11 to 16 knots
    expect(designWindKn(19)).toBe(21); // force 5
    expect(designWindKn(30)).toBe(33); // force 7
  });

  it("in a moderate breeze, carries all sail running", () => {
    expect(judgeSail(APOLLO, { windKn: 13, twa: 180 }).preset).toBe("all sail");
  });

  it("carries no studding sails on a beam reach or close-hauled, where they add nothing", () => {
    for (const twa of [90, 62]) {
      const j = judgeSail(APOLLO, { windKn: 13, twa });
      expect(studding(j.preset), `twa ${twa}: ${j.preset}`).toBe(false);
    }
  });

  it("takes the smaller plan when a larger one is no faster", () => {
    // Close-hauled, all sail and all plain sail make the same speed: the studding sails do not draw.
    const j = judgeSail(APOLLO, { windKn: 13, twa: 62 });
    const allSail = j.plans.find((p) => p.preset === "all sail")!;
    const chosen = j.plans.find((p) => p.preset === j.preset)!;
    expect(allSail.speedKn - chosen.speedKn).toBeLessThan(0.1);
    expect(j.preset).not.toBe("all sail");
  });

  for (const force of [4, 5, 6, 7, 8, 9]) {
    it(`at force ${force}, keeps every spar within its rating at the top of the force`, () => {
      const top = designWindKn(force === 4 ? 13 : [0, 0, 0, 0, 0, 19, 24, 30, 37, 44][force]!);
      for (const twa of [62, 90, 135, 180]) {
        const j = judgeSail(APOLLO, { windKn: top, twa });
        expect(j.maxStress, `force ${force} twa ${twa}: ${j.preset}`).toBeLessThanOrEqual(1);
      }
    });
  }

  it("sends down the topgallants in a near gale, close-hauled (Beaufort: double-reefed topsails)", () => {
    expect(topgallants(judgeSail(APOLLO, { windKn: 30, twa: 62 }).preset)).toBe(false);
  });

  it("never sails closer than she will lie: a course inside it is judged close-hauled", () => {
    const a = judgeSail(APOLLO, { windKn: 13, twa: 30, closeHauledTwa: 62 });
    const b = judgeSail(APOLLO, { windKn: 13, twa: 62, closeHauledTwa: 62 });
    expect(a.twa).toBe(b.twa);
  });

  it("keeps within a trial's terms: under topsails he carries topsails or less", () => {
    const w = createTrial("narrows", 1, { par: false });
    const j = recommendSail(w);
    expect(presetWithin(APOLLO, j.preset, "topsails"), j.preset).toBe(true);
  });

  it("judges the world's ship from the mean wind and the course steered, without drawing on its dice", () => {
    const w = frigateAtSea({ heading: 180, windFrom: 0, windKn: 13 });
    const before = w.rng.clone().next();
    const j = recommendSail(w);
    expect(j.preset).toBe("all sail");
    expect(w.rng.clone().next()).toBe(before);
  });

  it("remembers each answer: the same wind band and point of sail is not measured again", () => {
    const a = judgeSail(APOLLO, { windKn: 12, twa: 180 });
    const t0 = performance.now();
    const b = judgeSail(APOLLO, { windKn: 14, twa: 178 }); // the same force, the same half point
    expect(performance.now() - t0).toBeLessThan(20);
    expect(b).toBe(a);
  });
});

describe("what he has judged is remembered for the class it was judged for", () => {
  // A worker keeps its modules from one test file to the next (vitest.config.ts), so what is
  // remembered must never be handed to another class of the same name.
  it("a class altered under the same name is judged for itself", () => {
    const opts = { windKn: 13, twa: 90, allowed: ["topsails"] };
    const hers = judgeSail(APOLLO, opts);
    const finer = { ...APOLLO, rig: { ...APOLLO.rig, efficiency: APOLLO.rig.efficiency * 1.5 } };
    expect(judgeSail(finer, opts).speedKn).toBeGreaterThan(hers.speedKn + 0.3);
    expect(judgeSail(APOLLO, opts)).toBe(hers); // and hers is still remembered
  });
});


describe("whether he may heave to and let her draw ahead (T177)", () => {
  it("our own master, on a vessel that is no armed enemy; no other ship's", () => {
    const { w, circe } = shamFight();
    expect(stationLimits(w, ours(w), undefined, circe).letsDraw).toBeUndefined();
    expect(stationLimits(w, circe, undefined, ours(w)).letsDraw).toBeUndefined();
    circe.prize = {} as NonNullable<typeof circe.prize>;
    expect(stationLimits(w, ours(w), undefined, circe).letsDraw).toBe(true);
    expect(stationLimits(w, circe, undefined, ours(w)).letsDraw).toBeUndefined();
  });

  it("not with an armed enemy in sight within a mile: he keeps way on the ship", () => {
    // Found in the ruse at seeds 7 and 10: he lay hove to ten minutes by the struck merchant, the gun-brig half a mile
    // off, and began the fight from a standstill.
    const w = createFirstCommand(1), of = (id: string) => w.ships.find((x) => x.id === id)!;
    const brig = of("vigilante"), mj = of("marie-jeanne"), us = ours(w).ship;
    const at = (range: number) => { brig.ship.x = us.x + range; brig.ship.y = us.y; for (let i = 0; i < 120; i++) stepWorld(w); return stationLimits(w, ours(w), undefined, mj).letsDraw; };
    of("furet").ship.x = us.x + 9 * NAUTICAL_MILE;
    expect(at(2 * NAUTICAL_MILE)).toBe(true);
    expect(at(0.6 * NAUTICAL_MILE)).toBeUndefined();
    w.convoy!.vessels.find((x) => x.id === "vigilante")!.state = "struck"; // she is no danger then
    expect(stationLimits(w, ours(w), undefined, mj).letsDraw).toBe(true);
  });
});
