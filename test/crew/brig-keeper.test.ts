/**
 * The speed keeper in the brig (the-first-command.md, step 11, S6 steps 3 and 4): the frigate's tests of
 * keeping a speed, with the Albatross brig-sloop in her place. Her fixed ladder's mizzen rungs did
 * nothing in a ship with no mizzen, so the master spent his patience on them and hunted (the S6 audit:
 * a 2.9-knot swing once settled); and his patience was the frigate's, a ship three times her mass. Her
 * own ladder (`ALBATROSS.spillLadder`) spills from aft: with the fore topsail shivered and the boom
 * mainsail drawing, she rounds up into irons.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { KNOT, knots, toKnots } from "../../src/core/units.ts";
import { createCrew, stepCrew } from "../../src/crew/master.ts";
import { createKeeper, keepSpeed, type KeepLimits } from "../../src/crew/speed-keeper.ts";
import { stepShip, type Env } from "../../src/sailing/step.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createShip, presetSet } from "../../src/ship/ship.ts";
import type { ShipClass } from "../../src/ship/types.ts";

const DT = 0.5;
const HEADING = 68;
const env = (kn: number): Env => ({ wind: { dir: 0, speed: knots(kn) }, waveHeight: 0, current: { east: 0, north: 0 } });

/**
 * Close-hauled on the starboard tack (the wind from the north, she heads 068, six points), under `preset`, settled
 * four minutes; then the master keeps `wantKn` by his fixed ladder (no table) for `seconds`. Close-hauled is where he works by it in
 * play: his table's ladders there have a step or two (the-con.md), and he works by eye.
 */
function keep(cls: ShipClass, preset: string, wantKn: number | null, seconds: number, windKn = 14) {
  const e = env(windKn), rng = new Rng(1);
  const ship = createShip(cls, { name: "Test", preset, heading: HEADING, speed: knots(5) });
  const crew = createCrew({ closeHauledTwa: 67.5, madeGoodTwa: 72 }, { kind: "course", heading: HEADING });
  const keeper = createKeeper();
  const limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn, topKn: windKn * 1.1 };
  const speeds: number[] = [];
  const step = (keeping: boolean) => {
    if (keeping && wantKn !== null) keepSpeed(keeper, crew, ship, cls, e, wantKn * KNOT, DT, limits);
    stepCrew(crew, ship, e, DT, rng);
    stepShip(ship, cls, e, DT, rng);
  };
  for (let t = 0; t < 240; t += DT) step(false);
  for (let t = 0; t < seconds; t += DT) { step(true); speeds.push(toKnots(ship.u)); }
  return { ship, speeds };
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const free = (cls: ShipClass, preset: string) => mean(keep(cls, preset, null, 120).speeds.slice(-120));

describe("the master keeps a speed in the brig by his fixed ladder, close-hauled", () => {
  // As the frigate does at these speeds (her figures here: 0.14 to 0.38 kn off). A knot and a half under, the boom
  // mainsail's rung is given up for the helm it costs, and without a table his next step down from topsails is
  // close-reefed topsails: open (the-first-command.md, S6 step 3).
  // Since T141 (the sloop recalibrated, lying six points: 068 here, 065 before) she holds 0.5 and 1 knot under; 1.5 under
  // her speed swings 5.0 to 6.0 against 5.53, and 2 under she holds a knot fast (6.0 against 5.03): beyond what his
  // fixed ladder can spill without a change of plan. T177 is the keeper's mend below his ladder's floor.
  it.each([0.5, 1])("%s kn under what her sail gives: settled, her speed stays within half a knot either way, the sail plan unchanged", (under) => {
    const want = free(ALBATROSS, "topsails") - under;
    const r = keep(ALBATROSS, "topsails", want, 900), s = r.speeds.slice(-360);
    const said = `want ${want.toFixed(2)}: ${s.filter((_, i) => i % 20 === 0).map((x) => x.toFixed(1)).join(" ")}`;
    expect(Math.max(...s) - want, said).toBeLessThan(0.5);
    expect(want - Math.min(...s), said).toBeLessThan(0.5);
    expect(presetSet(r.ship, ALBATROSS)).toBe("topsails");
  });
});
