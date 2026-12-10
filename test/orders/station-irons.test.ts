/**
 * Out of irons while keeping station (the user's UAT, 2026-12-10: "the warships began to prepare to
 * attack, but they just sat in irons until I approached closer"). The French captains fight by keeping
 * a station on the sloop (routines.ts). Replayed, the gun-brig lay head to wind going astern at 0.8 kn
 * for a quarter of an hour under "keep station on Pelican's starboard beam": her master boxed her off
 * only when sailing a route or beating to a mark. Keeping a station, he boxes her off as well.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE, KNOT, toKnots } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { currentWind } from "../../src/weather/wind.ts";

const offWind = (w: World, id: string) => {
  const v = w.ships.find((x) => x.id === id)!;
  return Math.abs(norm180(v.ship.heading - currentWind(w.wind).dir));
};

describe("keeping station, in irons", () => {
  it("the gun-brig put head to wind going astern, keeping station on the sloop's beam, is boxed off and sails within five minutes", () => {
    for (const seed of [1, 2, 3]) {
      const w = createFirstCommand(seed);
      const v = w.ships.find((x) => x.id === "vigilante")!;
      v.crew.manoeuvre = null;
      v.ship.heading = currentWind(w.wind).dir;
      v.ship.u = -0.8 * KNOT;
      v.ship.v = 0;
      v.ship.r = 0;
      issueOrder(w, { kind: "make-sail", preset: "plain sail" }, v);
      issueOrder(w, { kind: "keep-station", target: ours(w).id, name: ours(w).ship.name, mode: "station", at: { bearing: 90, range: 4.25 * CABLE } }, v);
      const off: number[] = [];
      for (let i = 0; i < 600; i++) { stepWorld(w); if (i % 60 === 59) off.push(Math.round(offWind(w, "vigilante"))); }
      const label = `seed ${seed}: off the wind each half minute ${off.join(" ")}; way now ${toKnots(v.ship.u).toFixed(1)} kn`;
      expect(offWind(w, "vigilante"), label).toBeGreaterThan(45);
      expect(toKnots(v.ship.u), label).toBeGreaterThan(0.5);
    }
  }, 120_000);
});
