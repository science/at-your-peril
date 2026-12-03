import { norm180 } from "../../src/core/angles.ts";
import { describe, expect, it } from "vitest";
import { DT, env, frigate, knots, run, toKnots } from "./support.ts";
import { applyPreset } from "../../src/ship/ship.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";

describe("surge", () => {
  it("gathers way over minutes and settles to a steady speed", () => {
    const ship = frigate("plain sail", 0);
    const speeds: number[] = [];
    run(ship, env(90, 19), 20 * 60, { holdHeading: true, each: (t, tel) => { if (t % 60 === 0) speeds.push(tel.speedKn); } });
    expect(speeds[1]!).toBeLessThan(speeds[10]!); // still accelerating after a minute
    const last = speeds.slice(-3);
    expect(Math.max(...last) - Math.min(...last)).toBeLessThan(0.3);
    expect(last[2]!).toBeGreaterThan(5);
    expect(last[2]!).toBeLessThan(15);
  });

  it("carries her way a long time with sails taken in (quadratic drag)", () => {
    const ship = frigate("bare poles", 0, 10);
    let halfAt = -1;
    run(ship, env(0, 0), 10 * 60, { holdHeading: true, each: (t, tel) => { if (halfAt < 0 && tel.speedKn <= 5) halfAt = t; } });
    // Halving time = m/(k·u0) for quadratic drag; with the calibrated resistance it is ~2 minutes.
    expect(halfAt).toBeGreaterThan(80);
    expect(halfAt).toBeLessThan(300);
  });

  it("is driven astern when the sails are aback", () => {
    const ship = frigate("topsails", 0, 0);
    for (const g of ["fore", "main", "mizzen"] as const) ship.trim[g] = { brace: APOLLO.rig.squareLimit, mode: "hold" };
    // Wind 10° on the starboard bow; yards held braced for a starboard-quarter wind -> aback.
    const tel = run(ship, env(10, 15), 120, { holdHeading: true });
    expect(ship.u).toBeLessThan(-0.2);
    expect(tel.speedKn).toBeLessThan(0);
  });

  it("square yards held past their stops come up against them", () => {
    const ship = frigate("topsails", 0, 4);
    ship.trim.fore = { brace: 250, mode: "hold" };
    run(ship, env(45, 13), DT);
    expect(ship.trim.fore.brace).toBeLessThanOrEqual(180 - APOLLO.rig.squareLimit);
  });
});

describe("leeway and heel", () => {
  const steady = (twa: number, windKn = 19) => {
    const ship = frigate("plain sail", 0, 6);
    return run(ship, env(twa, windKn), 15 * 60, { holdHeading: true });
  };
  it("makes more leeway close-hauled than reaching, and almost none running", () => {
    const close = steady(70), beam = steady(90), run_ = steady(170);
    expect(close.leewayDeg).toBeGreaterThan(beam.leewayDeg);
    expect(beam.leewayDeg).toBeGreaterThan(0.5);
    expect(Math.abs(run_.leewayDeg)).toBeLessThan(1.5);
  });
  it("heels to leeward, more in a stronger wind", () => {
    const f4 = steady(80, 13), f6 = steady(80, 24);
    expect(f4.heelDeg).toBeLessThan(0); // wind from starboard -> heeled to larboard
    expect(Math.abs(f6.heelDeg)).toBeGreaterThan(Math.abs(f4.heelDeg));
  });
});

describe("steering", () => {
  it("has no steerage way at rest", () => {
    const ship = frigate("bare poles", 0, 0);
    ship.rudderCmd = 35;
    run(ship, env(0, 0), 60);
    expect(Math.abs(ship.heading)).toBeLessThan(1);
  });
  it("turns faster with more rudder, and turns to starboard with + rudder", () => {
    const rate = (rudder: number) => {
      const ship = frigate("bare poles", 0, 8);
      ship.rudderCmd = rudder;
      let r = 0;
      run(ship, env(0, 0), 40, { each: (_t, tel) => { r = tel.yawRateDegS; } });
      return r;
    };
    expect(rate(15)).toBeGreaterThan(0);
    expect(rate(35)).toBeGreaterThan(rate(15));
  });
  it("moves the rudder at a finite rate", () => {
    const ship = frigate("bare poles", 0, 5);
    ship.rudderCmd = 30;
    run(ship, env(0, 0), 2);
    expect(ship.rudder).toBeGreaterThan(0);
    expect(ship.rudder).toBeLessThan(30);
  });
});

describe("integration", () => {
  it("moves the ship over the ground along her heading", () => {
    const ship = frigate("bare poles", 90, 10);
    run(ship, env(0, 0), 60, { holdHeading: true });
    expect(ship.x).toBeGreaterThan(knots(5) * 60);
    expect(Math.abs(ship.y)).toBeLessThan(5);
  });
  it("is deterministic for a seed, including sea disturbance", () => {
    const a = frigate("plain sail", 0, 6), b = frigate("plain sail", 0, 6);
    run(a, env(80, 20, 2), 300, { seed: 4 });
    run(b, env(80, 20, 2), 300, { seed: 4 });
    expect(a).toEqual(b);
    void DT; void toKnots; void applyPreset;
  });
});

describe("induced drag", () => {
  it("making leeway costs speed close-hauled", async () => {
    const { stepShip } = await import("../../src/sailing/step.ts");
    const { Rng } = await import("../../src/core/rng.ts");
    const { createShip } = await import("../../src/ship/ship.ts");
    const speedWith = (inducedDrag: number) => {
      const cls = { ...APOLLO, hull: { ...APOLLO.hull, inducedDrag, lateralCoeff: 60_000 } };
      const ship = createShip(cls, { name: "t", preset: "plain sail", speed: knots(6) });
      const rng = new Rng(1);
      for (let t = 0; t < 900; t += DT) {
        stepShip(ship, cls, env(70, 19), DT, rng);
        ship.heading = 0; ship.r = 0;
      }
      return ship.u;
    };
    expect(speedWith(1.5)).toBeLessThan(speedWith(0) - knots(0.3));
  });
});

describe("windage", () => {
  it("drives a ship downwind under bare poles in a gale", () => {
    const ship = frigate("bare poles", 0, 0);
    run(ship, env(180, 40), 10 * 60, { holdHeading: true }); // wind from astern
    expect(toKnots(ship.u)).toBeGreaterThan(2);
  });
});

describe("hull lift stalls at large leeway angles", () => {
  it("does not settle into a sideways drift close-hauled in a gale, whatever her starting speed", async () => {
    const { Rng } = await import("../../src/core/rng.ts");
    const { stepShip } = await import("../../src/sailing/step.ts");
    const finalSpeed = (initKn: number) => {
      const ship = frigate("double-reefed topsails", 0, initKn);
      const rng = new Rng(1);
      for (let t = 0; t < 900; t += DT) {
        stepShip(ship, APOLLO, env(67.5, 37), DT, rng);
        ship.heading = 0; ship.r = 0;
      }
      return toKnots(ship.u);
    };
    expect(Math.abs(finalSpeed(2) - finalSpeed(7))).toBeLessThan(0.5);
  });
});

describe("yawing in a seaway", () => {
  it("the sea knocks her head about a few degrees but does not turn her round", () => {
    const ship = frigate("bare poles", 0, 0);
    const headings: number[] = [];
    run(ship, env(0, 0, 2), 900, { each: () => headings.push(norm180(ship.heading)) });
    const mean = headings.reduce((a, b) => a + b, 0) / headings.length;
    const sd = Math.sqrt(headings.reduce((a, b) => a + (b - mean) ** 2, 0) / headings.length);
    expect(Math.max(...headings.map(Math.abs))).toBeLessThan(8);
    expect(sd).toBeGreaterThan(0.3);
  });
});

describe("force breakdown (for the dev visualizer)", () => {
  it("lists every force by source, and they add up to what moves her", () => {
    const ship = frigate("plain sail", 300, 6);
    ship.rudder = 5;
    ship.rudderCmd = 5;
    const e = env(0, 19);
    run(ship, e, 60);
    const u0 = ship.u, v0 = ship.v, r0 = ship.r;
    const tel = run(ship, e, DT);
    const f = tel.forces;
    const sum = (k: "x" | "y" | "n") => Object.entries(f).filter(([s]) => s !== "total").reduce((a, [, c]) => a + c[k], 0);
    for (const k of ["x", "y", "n"] as const) expect(sum(k)).toBeCloseTo(f.total[k], 3);
    expect(f.sails.x + f.windage.x).toBeCloseTo(tel.drive, 3);
    const hull = APOLLO.hull, m = hull.displacement;
    const mx = m * (1 + hull.addedMassSurge), my = m * (1 + hull.addedMassSway);
    expect((ship.u - u0) / DT * mx).toBeCloseTo(f.total.x + my * v0 * r0, 0);
    expect((ship.v - v0) / DT * my).toBeCloseTo(f.total.y - mx * u0 * r0, 0);
    expect(f.rudder.n).toBeGreaterThan(0); // + rudder turns her to starboard
    expect(f.hullLift.y).not.toBe(0);
  });

  it("gives each sail's force vector, centre of effort and all", () => {
    const ship = frigate("plain sail", 300, 6);
    const tel = run(ship, env(0, 19), 30);
    const main = tel.sailForces["main-topsail"]!;
    expect(Math.hypot(main.x, main.y)).toBeGreaterThan(1000);
    expect(tel.sailForces["main-royal"]).toBeUndefined(); // not set
  });
});
