/**
 * Keeping a station that lies to windward (the-merchant-masters.md, MM2): a merchant gathering at the
 * gun-brig from leeward must beat up to her. The station code steered for the station by the helm alone,
 * held at close-hauled: it made a knot or so, and when the station passed into the wind's eye the helm
 * turned her head through the wind (ticket T1's fault, at the station). Far to leeward of his station
 * he beats up to it under all her sail, going about as a master does, and keeps station once near.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { currentWind } from "../../src/weather/wind.ts";

/** The Sainte-Anne put `nm` miles from the gun-brig, `off` degrees round from dead to leeward of her; our sloop far away. */
function toLeeward(seed: number, nm: number, off: number): { w: World; m: Vessel; brig: Vessel } {
  const w = createFirstCommand(seed);
  const brig = w.ships.find((v) => v.id === "vigilante")!, m = w.ships.find((v) => v.id === "sainte-anne")!;
  const wd = currentWind(w.wind).dir, down = ((wd + 180 + off) * Math.PI) / 180;
  Object.assign(m.ship, { x: brig.ship.x + Math.sin(down) * nm * NAUTICAL_MILE, y: brig.ship.y + Math.cos(down) * nm * NAUTICAL_MILE, heading: (wd + 90) % 360 });
  w.ships[0]!.ship.x -= 20 * NAUTICAL_MILE;
  w.convoy = undefined; // the masters' own judgement is not under test: only the station
  issueOrder(w, { kind: "make-sail", preset: "lugs" }, m);
  issueOrder(w, { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "station", at: { bearing: 180, range: CABLE } }, m);
  return { w, m, brig };
}

describe("a station to windward", () => {
  for (const [seed, off] of [[1, 0], [2, 30], [3, -40]] as const) {
    it(`a chasse-marée a mile to leeward of the hove-to gun-brig (${off}° round) beats up and comes within a cable and three quarters of the brig within eighty minutes, never luffed through the wind (seed ${seed})`, () => {
      const { w, m, brig } = toLeeward(seed, 1, off);
      let side = Math.sign(norm180(currentWind(w.wind).dir - m.ship.heading));
      const luffed: number[] = [];
      let nearest = Infinity;
      for (let i = 0; i < 80 * 120; i++) {
        stepWorld(w);
        const now = Math.sign(norm180(currentWind(w.wind).dir - m.ship.heading));
        if (now !== side && !m.crew.manoeuvre && Math.abs(norm180(currentWind(w.wind).dir - m.ship.heading)) < 30) luffed.push(Math.round(w.t));
        side = now;
        nearest = Math.min(nearest, Math.hypot(m.ship.x - brig.ship.x, m.ship.y - brig.ship.y));
      }
      // Arrived: hove to by her station, she and the brig may drift apart after (the station is not taken up again once hove to).
      expect(nearest / CABLE, `nearest ${(nearest / CABLE).toFixed(1)} cables`).toBeLessThan(1.75);
      expect(luffed, "her head through the wind with no tack in hand").toEqual([]);
    }, 120_000);
  }
});
