/** The new view's sound, by its numbers (tools/deck/src/fine/voices.ts; docs/design/the-naval-view.md, "The sound"). Nobody can hear a test: a person must judge it. */
import { describe, expect, it } from "vitest";
import * as v from "../../tools/deck/src/fine/voices.ts";

const RATE = 24000;
/** The middle of a sound's weight in pitch (Hz), over its first third of a second or so. */
function middle(x: Float32Array): number {
  const n = 4096; let top = 0, all = 0;
  for (let k = 1; k < 400; k++) { const f = k * 7.3 * (1 + k / 100), w = (2 * Math.PI * f) / RATE; if (f > RATE / 2) break; let re = 0, im = 0; for (let i = 0; i < n && i < x.length; i++) { re += x[i]! * Math.cos(w * i); im += x[i]! * Math.sin(w * i); } const p = (re * re + im * im) * (1 + k / 50); top += p * f; all += p; }
  return top / all;
}
const peak = (x: Float32Array) => x.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
/** When half of its strength has gone by (s). */
const half = (x: Float32Array) => { const e = x.reduce((s, y) => s + y * y, 0); let s = 0; for (let i = 0; i < x.length; i++) if ((s += x[i]! ** 2) > e / 2) return i / RATE; return 0; };

describe("the sound of the new view", () => {
  it("makes a gun a crack close to, and a low roll far off", () => {
    const near = v.gunshot(RATE, 15, v.chanceFrom(1)), far = v.gunshot(RATE, 1800, v.chanceFrom(1));
    expect(middle(near)).toBeGreaterThan(2 * middle(far)); expect(middle(far)).toBeLessThan(200);
    expect(half(near)).toBeLessThan(0.14); expect(half(far)).toBeGreaterThan(0.35);
  });
  it("loses the high part of a sound, and some of its strength, with distance", () => {
    expect(v.airOf(20)).toBeGreaterThan(8000); expect(v.airOf(3000)).toBeLessThan(800); expect(v.carry(10)).toBe(1); expect(v.carry(1852)).toBeLessThan(0.1); expect(v.carry(1852)).toBeGreaterThan(0.03);
  });
  it("keeps every voice whole numbers of nothing wrong: finite, no louder than full, and ending in silence", () => {
    const r = v.chanceFrom(7);
    for (const x of [v.gunshot(RATE, 300, r), v.creak(RATE, r), v.knock(RATE, r), v.breaking(RATE, 0, r), v.breaking(RATE, 1, r), v.clap(RATE, r), v.crash(RATE, r), v.bell(RATE)]) { expect(x.every(Number.isFinite)).toBe(true); expect(peak(x)).toBeLessThanOrEqual(1); expect(peak(x)).toBeGreaterThan(0.5); expect(Math.abs(x.at(-1)!)).toBeLessThan(0.001); }
  });
  it("makes a ball passing swell and die in a third of a second, its pitch falling as it goes by", () => {
    const x = v.passing(RATE, v.chanceFrom(5)), n = x.length, a = x.slice(0, n * 0.42), b = x.slice(n * 0.58); expect(n / RATE).toBeLessThan(0.7);
    const top = x.reduce((m, s, i) => (Math.abs(s) > Math.abs(x[m]!) ? i : m), 0) / n; expect(top).toBeGreaterThan(0.35); expect(top).toBeLessThan(0.65);
    const across = (y: Float32Array) => { let k = 0; for (let i = 1; i < y.length; i++) if (y[i]! * y[i - 1]! < 0) k++; return k / y.length; }; expect(across(a)).toBeGreaterThan(1.5 * across(b));
  });
  it("has as much in each octave of its pink noise: 3 dB an octave less for each pitch, and straight all the way down", () => {
    // What the filter does to one single click holds all that it does to any noise. From 20 Hz, where hearing begins (11¼ octaves below 48,000), to 17,000.
    const n = 1 << 17, f = v.pinkened(), x = Float64Array.from({ length: n }, (_, i) => f(i ? 0 : 1)), at: [number, number][] = [];
    for (let octave = -11.25; octave <= -1.5; octave += 0.25) { const w = 2 * Math.PI * 2 ** octave; let re = 0, im = 0; for (let i = 0; i < n; i++) { re += x[i]! * Math.cos(w * i); im += x[i]! * Math.sin(w * i); } at.push([octave, 10 * Math.log10(re * re + im * im)]); }
    const mx = at.reduce((s, p) => s + p[0], 0) / at.length, my = at.reduce((s, p) => s + p[1], 0) / at.length, slope = at.reduce((s, [a, b]) => s + (a - mx) * (b - my), 0) / at.reduce((s, [a]) => s + (a - mx) ** 2, 0);
    expect(slope).toBeCloseTo(-10 * Math.log10(2), 1);
    for (const [a, b] of at) expect(Math.abs(b - my - slope * (a - mx)), `${a} octaves from the rate`).toBeLessThan(0.6);
  });
  it("runs a noise's end into its beginning without a step", () => {
    for (const k of ["white", "pink", "brown"] as const) { const x = v.noise(20000, v.chanceFrom(3), k); let step = 0; for (let i = 1; i < 2000; i++) step = Math.max(step, Math.abs(x[i]! - x[i - 1]!)); expect(Math.abs(x[0]! - x.at(-1)!)).toBeLessThanOrEqual(step * 1.2); }
  });
  it("puts the bow's plunge lower than a crest breaking", () => { expect(middle(v.breaking(RATE, 1, v.chanceFrom(2)))).toBeLessThan(middle(v.breaking(RATE, 0, v.chanceFrom(2)))); });
  it("falls off at the top in a breaking crest, so that it is water and not steam", () => {
    const x = v.breaking(48000, 0, v.chanceFrom(2)), over = (lo: number, hi: number) => { let all = 0; for (let f = lo; f < hi; f += 97) { let re = 0, im = 0; const w = (2 * Math.PI * f) / 48000; for (let i = 24000; i < 32192; i++) { re += x[i]! * Math.cos(w * i); im += x[i]! * Math.sin(w * i); } all += re * re + im * im; } return 10 * Math.log10(all); };
    expect(over(1000, 4000) - over(8000, 12000)).toBeGreaterThan(14);
  });
  it("sings lower in a shroud than in a halyard, and higher as it freshens", () => { expect(v.sings(10, 0.042)).toBeCloseTo(47.6, 1); expect(v.sings(10, 0.008)).toBeCloseTo(250, 0); expect(v.sings(15, 0.042)).toBeGreaterThan(v.sings(10, 0.042)); });
  it("is louder with more wind, and with more way on her", () => {
    const a = v.layers(5, 2, 1), b = v.layers(14, 2, 1), c = v.layers(5, 5, 1); expect(b.air).toBeGreaterThan(3 * a.air); expect(b.hum).toBeGreaterThan(a.hum); expect(c.side).toBeGreaterThan(a.side); expect(v.layers(0, 0, 0).air).toBe(0);
    expect(v.crests(2)).toBe(0); expect(v.crests(6)).toBeGreaterThan(v.crests(4));
  });
});
