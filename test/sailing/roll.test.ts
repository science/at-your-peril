import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { rollAt, rollPeriod } from "../../src/sailing/roll.ts";
import { env, frigate } from "./support.ts";

/** Her roll (about the heel) sampled every half second for `seconds`. */
function samples(opts: { waveHeight: number; heading?: number; heel?: number; id?: string; seconds?: number }): number[] {
  const ship = frigate("topsails", opts.heading ?? 0);
  ship.heel = opts.heel ?? 0;
  const e = env(0, 12, opts.waveHeight); // the wind, and so the sea, from the north
  const out: number[] = [];
  for (let t = 0; t < (opts.seconds ?? 600); t += 0.5) out.push(rollAt(t, APOLLO, ship, e, opts.id ?? "apollo").angle);
  return out;
}
const biggest = (xs: number[]): number => Math.max(...xs.map(Math.abs));

describe("the roll (gunnery.md, model 3; D1)", () => {
  it("a frigate rolls in about eight seconds (Douglas: \"each roll in about four seconds\")", () => {
    const t = rollPeriod(APOLLO);
    expect(t).toBeGreaterThan(7);
    expect(t).toBeLessThan(9.5);
  });

  it("in a smooth sea she does not roll: she lies at her heel", () => {
    const ship = frigate("topsails");
    ship.heel = 7;
    for (let t = 0; t < 60; t += 0.5) {
      const r = rollAt(t, APOLLO, ship, env(0, 12, 0), "apollo");
      expect(r.angle).toBe(0);
      expect(r.list).toBe(7);
      expect(r.rate).toBe(0);
    }
  });

  it("rolls more in a bigger sea", () => {
    const small = biggest(samples({ waveHeight: 1, heading: 90 }));
    const big = biggest(samples({ waveHeight: 3, heading: 90 }));
    expect(small).toBeGreaterThan(1);
    expect(big).toBeGreaterThan(2 * small);
  });

  it("rolls most with the sea on the beam, least head to it", () => {
    const beam = biggest(samples({ waveHeight: 2, heading: 90 }));
    const head = biggest(samples({ waveHeight: 2, heading: 0 }));
    expect(beam).toBeGreaterThan(2 * head);
  });

  it("is a frigate's few degrees in a moderate sea, not a capsize in a gale", () => {
    expect(biggest(samples({ waveHeight: 2, heading: 90 }))).toBeGreaterThan(3);
    expect(biggest(samples({ waveHeight: 2, heading: 90 }))).toBeLessThan(9);
    expect(biggest(samples({ waveHeight: 8, heading: 90 }))).toBeLessThanOrEqual(20);
  });

  it("swings about her heel, so on average she lies at her heel", () => {
    const ship = frigate("topsails", 90);
    ship.heel = 6;
    let sum = 0, n = 0;
    for (let t = 0; t < 1200; t += 0.5, n++) sum += rollAt(t, APOLLO, ship, env(0, 12, 2), "apollo").list;
    expect(sum / n).toBeCloseTo(6, 0);
  });

  it("swings at her own period", () => {
    const xs = samples({ waveHeight: 2, heading: 90, seconds: 1200 });
    let ups = 0;
    for (let i = 1; i < xs.length; i++) if (xs[i - 1]! < 0 && xs[i]! >= 0) ups++;
    expect(1200 / ups).toBeCloseTo(rollPeriod(APOLLO), 0);
  });

  it("gives how fast she is rolling", () => {
    const ship = frigate("topsails", 90);
    const e = env(0, 12, 2);
    for (let t = 10; t < 40; t += 0.5) {
      const r = rollAt(t, APOLLO, ship, e, "apollo");
      const next = rollAt(t + 0.01, APOLLO, ship, e, "apollo");
      expect(r.rate).toBeCloseTo((next.angle - r.angle) / 0.01, 0);
    }
  });

  it("is the same every time for the same ship, and differs between ships", () => {
    expect(samples({ waveHeight: 2, heading: 90 })).toEqual(samples({ waveHeight: 2, heading: 90 }));
    expect(samples({ waveHeight: 2, heading: 90, id: "circe" })).not.toEqual(samples({ waveHeight: 2, heading: 90 }));
  });
});
