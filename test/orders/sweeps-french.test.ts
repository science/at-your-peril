/**
 * The French sweep too (docs/design/sweeps.md, S7): a coded captain with sweeps, fighting in a calm, gets them out, and
 * his routine sweeps her where it steers; a breeze filling her sails, he lays them in; tiring, he relieves the men. Never
 * in a breeze.
 */
import { describe, expect, it } from "vitest";
import { CABLE, knots } from "../../src/core/units.ts";
import { norm180 } from "../../src/core/angles.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { FATIGUE_AFTER, sweepsOut, sweepsPulling } from "../../src/orders/sweeps.ts";
import { envOf, ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { desiredHeading } from "../../src/crew/helmsman.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/** The first command with only the escort `id` near, `range` m on our beam, fighting us; the wind `kn`, no sea. */
function facing(id: "vigilante" | "furet", o: { kn?: number; range?: number } = {}): { w: World; her: Vessel } {
  const w = createFirstCommand(1);
  w.wind.meanSpeed = knots(o.kn ?? 0); w.wind.gust = 0; w.sea.waveHeight = 0;
  for (const v of w.ships.slice(1)) if (v.id !== id) v.ship.x += 100_000;
  const us = ours(w), her = ship(w, id);
  const at = bodyToWorld(us.ship, 0, o.range ?? 8 * CABLE);
  Object.assign(her.ship, { x: at.x, y: at.y, heading: us.ship.heading, u: 0, v: 0, r: 0 });
  us.ship.u = 0;
  w.convoy!.vessels.find((x) => x.id === id)!.believes = "enemy";
  captainOf(her)!.fighting = true;
  beatToQuarters(w, her);
  return { w, her };
}

const run = (w: World, seconds: number) => { for (const end = w.t + seconds; w.t < end - 1e-9;) stepWorld(w); };

describe("the French captains sweep in a calm (S7)", () => {
  for (const id of ["vigilante", "furet"] as const) {
    it(`the ${id === "vigilante" ? "Vigilante, a gun-brig" : "Furet, a lugger"}, fighting us becalmed, gets her sweeps out and turns by them to the heading her routine wants`, () => {
      const { w, her } = facing(id);
      run(w, 60);
      expect(sweepsOut(her)).toBe(true);
      run(w, her.cls.sweeps!.outSeconds + 300);
      expect(sweepsPulling(w, her)).toBe(true);
      const want = desiredHeading(her.crew.helm.order, envOf(w, her.ship), her.ship.heading);
      expect(Math.abs(norm180(want - her.ship.heading))).toBeLessThan(30);
    });
  }

  it("not in a breeze", () => {
    const breeze = facing("vigilante", { kn: 10 });
    run(breeze.w, 300);
    expect(breeze.her.sweeps).toBeUndefined();
  });

  it("a breeze filling her sails, he lays them in; the men tiring, he relieves them", () => {
    const { w, her } = facing("vigilante");
    run(w, her.cls.sweeps!.outSeconds + 60);
    her.sweeps!.fresh = w.t - FATIGUE_AFTER;
    run(w, 10);
    expect(w.t - her.sweeps!.fresh).toBeLessThan(15);
    her.ship.u = knots(3.5);
    w.wind.meanSpeed = knots(12);
    run(w, 10);
    expect(sweepsOut(her)).toBe(false);
  });
});
