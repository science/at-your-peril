import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { MAX_PITCH, pitchAt, pitchAmplitude } from "../../src/sailing/pitch.ts";
import { rollAt } from "../../src/sailing/roll.ts";
import { seaYawSpectrum } from "../../src/sea/effects.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { env, frigate } from "./support.ts";

/** Her pitch sampled every half second for `seconds` (the wind, and so the sea, from the north). */
function samples(opts: { waveHeight: number; heading?: number; id?: string; cls?: ShipClass; seconds?: number }): number[] {
  const ship = frigate("topsails", opts.heading ?? 0);
  const e = env(0, 12, opts.waveHeight);
  const out: number[] = [];
  for (let t = 0; t < (opts.seconds ?? 600); t += 0.5) out.push(pitchAt(t, opts.cls ?? APOLLO, ship, e, opts.id ?? "apollo").angle);
  return out;
}
const biggest = (xs: number[]): number => Math.max(...xs.map(Math.abs));

describe("the pitch (pitch.md)", () => {
  it("in a smooth sea she does not pitch", () => {
    const ship = frigate("topsails");
    for (let t = 0; t < 60; t += 0.5) {
      const p = pitchAt(t, APOLLO, ship, env(0, 12, 0), "apollo");
      expect(p.angle).toBe(0);
      expect(p.rate).toBe(0);
      expect(p.amplitude).toBe(0);
    }
  });

  it("pitches more in a bigger sea, a frigate some degrees either way in a two-metre sea head on", () => {
    const small = biggest(samples({ waveHeight: 1 }));
    const two = biggest(samples({ waveHeight: 2 }));
    expect(small).toBeGreaterThan(0.5);
    expect(two).toBeGreaterThan(small);
    expect(two).toBeGreaterThan(3);
    expect(two).toBeLessThan(8);
  });

  it("pitches most head or stern to the sea, least with it on the beam", () => {
    const head = biggest(samples({ waveHeight: 2, heading: 0 }));
    const stern = biggest(samples({ waveHeight: 2, heading: 180 }));
    const beam = biggest(samples({ waveHeight: 2, heading: 90 }));
    expect(beam).toBeLessThan(0.5 * head);
    expect(Math.abs(stern - head)).toBeLessThan(0.1 * head);
  });

  it("a boat rides the wave's slope; a frigate, longer than it, pitches less", () => {
    expect(pitchAmplitude(2, 0, 0, CUTTER)).toBeGreaterThan(pitchAmplitude(2, 0, 0, APOLLO));
  });

  it("never pitches more than the most, in any sea", () => {
    expect(biggest(samples({ waveHeight: 12, cls: CUTTER }))).toBeLessThanOrEqual(MAX_PITCH + 1e-9);
  });

  it("pitches at the sea's period", () => {
    const ship = frigate("topsails");
    expect(pitchAt(10, APOLLO, ship, env(0, 12, 2), "apollo").period).toBeCloseTo(seaYawSpectrum(2).period, 9);
  });

  it("gives the rate the angle changes at", () => {
    const ship = frigate("topsails");
    const e = env(0, 12, 2), h = 1e-3;
    for (const t of [3, 17.5, 101]) {
      const p = pitchAt(t, APOLLO, ship, e, "apollo");
      const slope = (pitchAt(t + h, APOLLO, ship, e, "apollo").angle - pitchAt(t - h, APOLLO, ship, e, "apollo").angle) / (2 * h);
      expect(p.rate).toBeCloseTo(slope, 3);
    }
  });

  it("each ship pitches in her own time, and out of step with her roll", () => {
    const a = samples({ waveHeight: 2, id: "apollo", seconds: 30 });
    const b = samples({ waveHeight: 2, id: "circe", seconds: 30 });
    expect(a.some((x, i) => Math.abs(x - b[i]!) > 1)).toBe(true);
    const ship = frigate("topsails", 45);
    const e = env(0, 12, 2);
    const p = [0, 1, 2, 3].map((t) => Math.sign(pitchAt(t, APOLLO, ship, e, "apollo").angle));
    const r = [0, 1, 2, 3].map((t) => Math.sign(rollAt(t, APOLLO, ship, e, "apollo").angle));
    expect(p).not.toEqual(r);
  });
});
