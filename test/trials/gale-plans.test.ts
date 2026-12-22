/** How the two brigs lie under close-reefed topsails, the boom mainsail balance-reefed (T136; docs/design/what-she-can-lie.md). */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { Rng } from "../../src/core/rng.ts";
import { knots, toKnots } from "../../src/core/units.ts";
import { createHelm, steer } from "../../src/crew/helmsman.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { createShip, planSailArea } from "../../src/ship/ship.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { BEAUFORT, probableWaveHeight } from "../../src/weather/beaufort.ts";

/** How far off the wind she lies, and her speed, the helmsman trying for six points for 25 minutes. */
function lies(cls: ShipClass, preset: string, force: number) {
  const kn = BEAUFORT[force]!.maxKn, env = { wind: { dir: 67.5, speed: knots(kn) }, waveHeight: probableWaveHeight(kn), current: { east: 0, north: 0 } };
  const ship = createShip(cls, { name: "t", preset, heading: 0, speed: knots(4) }), helm = createHelm({ kind: "course", heading: 0 }), rng = new Rng(1);
  let n = 0, off = 0, u = 0;
  for (let i = 0; i < 3000; i++) {
    steer(helm, ship, env, 0.5, rng);
    stepShip(ship, cls, env, 0.5, rng);
    if (i >= 1200) { n++; off += 67.5 - norm180(ship.heading); u += toKnots(ship.u); }
  }
  return { off: off / n, kn: u / n };
}

describe("the balance reef in a brig's boom mainsail (Steel, 1794)", () => {
  for (const cls of [ALBATROSS, GUN_BRIG]) it(`${cls.name}: her gale plans set it, about a quarter of the sail, its middle nearer the leech`, () => {
    const boom = cls.sails.find((s) => s.id === "spanker")!;
    for (const plan of ["close-reefed topsails", "courses and close-reefed topsails"]) {
      const ship = createShip(cls, { name: "t", preset: plan, heading: 0, speed: 0 });
      expect(ship.sails.spanker!.stage, plan).toBe("set");
      expect(planSailArea(boom, { set: true, reef: ship.sails.spanker!.reef }) / boom.area, plan).toBeCloseTo(0.267, 2);
      expect(boom.reefCeX![ship.sails.spanker!.reef]).toBeLessThan(-0.5);
    }
    // Under storm staysails it would put her in irons, the wind on her hull and masts being what the game has (T136's second choice).
    expect(createShip(cls, { name: "t", preset: "storm staysails", heading: 0, speed: 0 }).sails.spanker!.stage).toBe("furled");
  });
});

describe("under her gale plans she lies to", () => {
  for (const cls of [ALBATROSS, GUN_BRIG]) for (const force of [6, 7]) for (const plan of ["close-reefed topsails", "courses and close-reefed topsails"])
    it(`${cls.name}, ${plan}, force ${force}: within a point of six points, and never in irons`, () => {
      const { off, kn } = lies(cls, plan, force);
      expect(off).toBeGreaterThan(60);
      expect(off).toBeLessThan(80);
      expect(kn).toBeGreaterThan(0);
    });
});
