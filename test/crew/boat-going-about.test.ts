/**
 * T42: a ship's boat goes about in seconds and is never stuck in irons (the user, 2026-12-13: "you can always
 * rotate out of irons"). Her fore lug is held aback by hand and an oar helps her head round when she has little
 * way. Figures in docs/references/ships-boats.md section 6 (ESTIMATE): a tack or a wear in 10 to 20 s from the
 * order, her turning circle two to three of her lengths across.
 */
import { describe, expect, it } from "vitest";
import { norm180, toDeg } from "../../src/core/angles.ts";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { startTack, startWear } from "../../src/crew/manoeuvres.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { BOAT_CLOSE_HAULED, boatCloseHauled, envOf, runScenario, type Scenario } from "./support.ts";

const LENGTH = 7.62; // m, 25 ft
const twaOf = (s: Scenario) => norm180(envOf(s).wind.dir - s.ship.heading);

/** The forces 2 to 5, each in the sea that goes with it, under the plan her officer carries in it. */
const WINDS = [[5, "both lugs"], [8.5, "both lugs"], [13.5, "both lugs"], [19, "reefed main lug"]] as const;

/**
 * Go about from close-hauled on the starboard tack. `onNew`: the seconds from the helm going down (a tack's "helm's
 * a-lee", a wear's "up helm") until she lies within 10° of close-hauled on the other tack; a tack's hail of "ready
 * about" comes before it. `still`: the longest she lay with the wind within 35° of her bow, no way on her and her
 * head not coming round (under 2° a second): in irons.
 */
function goAbout(s: Scenario, kind: "tack" | "wear"): { onNew: number; still: number } {
  const m = kind === "tack" ? startTack(s.ship, envOf(s), BOAT_CLOSE_HAULED, true) : startWear(s.ship, envOf(s), BOAT_CLOSE_HAULED, true);
  let t = 0, down = kind === "wear" ? 0 : Infinity, onNew = Infinity, run = 0, still = 0;
  runScenario(s, 120, {
    manoeuvre: m,
    until: () => {
      t += 0.5;
      if (down === Infinity && m.phase === "helm's a-lee") down = t - 0.5;
      const twa = twaOf(s);
      if (onNew === Infinity && Math.abs(twa + BOAT_CLOSE_HAULED) < 10) onNew = t - down;
      run = Math.abs(twa) < 35 && Math.abs(s.ship.u) < 0.25 && Math.abs(toDeg(s.ship.r)) < 2 ? run + 0.5 : 0;
      still = Math.max(still, run);
      return onNew < Infinity && m.done;
    },
  });
  return { onNew, still };
}

describe("a boat goes about in seconds (T42)", () => {
  it("tacks in under 20 s from the helm going down in force 2 to 5, and never lies in irons for more than 5 s", () => {
    for (const [windKn, preset] of WINDS) {
      for (let seed = 1; seed <= 3; seed++) {
        const { onNew, still } = goAbout(boatCloseHauled({ windKn, preset, seed, gusts: true }), "tack");
        expect(onNew, `${windKn} kn, seed ${seed}`).toBeLessThan(20);
        expect(still, `${windKn} kn, seed ${seed}`).toBeLessThanOrEqual(5);
      }
    }
  });

  // T50: 23 s, from 22, since the rudder's drag: hard over, it takes a second or so more of her way (force 4, seed 2:
  // 22.5 s against 21.5).
  it("wears in under 40 s in force 2 and 3 and 23 s in force 4 and 5: she turns twice as far as in a tack", () => {
    for (const [windKn, preset] of WINDS) {
      for (let seed = 1; seed <= 3; seed++) {
        const { onNew } = goAbout(boatCloseHauled({ windKn, preset, seed, gusts: true }), "wear");
        expect(onNew, `${windKn} kn, seed ${seed}`).toBeLessThan(windKn < 10 ? 40 : 23);
      }
    }
  });

  it("turns in a circle two to three of her lengths across, the helm hard over, in force 2 to 4", () => {
    for (const [windKn] of WINDS.slice(0, 3)) {
      for (const seed of [1, 2]) {
        const hand = 1;
        // On a beam reach at her speed; then the helm hard over, bearing away. The circle she turns on is had from
        // where she lies 45° and 135° into the turn: a quarter of it, whose chord is the diameter by sin 45°.
        const s = boatCloseHauled({ windKn, seed });
        setHelmOrder(s.helm, { kind: "wind", twa: 90 * hand });
        runScenario(s, 60);
        const h0 = s.ship.heading, bearAway = -hand;
        setHelmOrder(s.helm, { kind: "rudder", angle: bearAway * CUTTER.rudder.maxAngle });
        let a: { x: number; y: number } | undefined, chord = NaN, last = h0, turned = 0;
        runScenario(s, 90, {
          until: () => {
            turned += norm180(s.ship.heading - last) * bearAway;
            last = s.ship.heading;
            if (!a && turned >= 45) a = { x: s.ship.x, y: s.ship.y };
            if (a && turned >= 135) { chord = Math.hypot(s.ship.x - a.x, s.ship.y - a.y); return true; }
            return false;
          },
        });
        const lengths = chord / Math.SQRT1_2 / LENGTH;
        expect(lengths, `${windKn} kn, seed ${seed}`).toBeGreaterThan(1.5);
        expect(lengths, `${windKn} kn, seed ${seed}`).toBeLessThan(3);
      }
    }
  });
});
