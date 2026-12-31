import { describe, expect, it } from "vitest";
import { chanceFrom } from "../../tools/deck/src/fine/voices.ts";
import { heardOf, MOST_A_SECOND, Sparing, fraySounds, smallArm, shout, steel } from "../../tools/deck/src/fray-sound.ts";

const RATE = 24000;
/** How strong it is over a stretch of seconds. */
const strong = (x: Float32Array, from: number, to: number) => { const a = Math.round(from * RATE), b = Math.min(x.length, Math.round(to * RATE)); let s = 0; for (let i = a; i < b; i++) s += x[i]! ** 2; return Math.sqrt(s / Math.max(1, b - a)); };
/** How often it goes through nothing in a second: its pitch, roughly. */
const crossings = (x: Float32Array) => { let n = 0; for (let i = 1; i < x.length; i++) if (x[i - 1]! < 0 !== x[i]! < 0) n++; return n / (x.length / RATE) / 2; };

describe("the noise of a fight on deck (B9)", () => {
  it("gives every sound it makes sound, within what the machine can say, and ended before it stops", () => {
    for (const [name, make] of Object.entries(fraySounds)) for (const seed of [1, 2, 3]) {
      const x = make(RATE, chanceFrom(seed)); let most = 0; for (const v of x) { expect(Number.isFinite(v)).toBe(true); most = Math.max(most, Math.abs(v)); }
      expect(most, name).toBeGreaterThan(0.3); expect(most, name).toBeLessThanOrEqual(1); expect(Math.abs(x[x.length - 1]!), name).toBeLessThan(0.01);
    }
  });
  it("cracks a small arm and has done; steel rings higher than either and lasts longer than the blow", () => {
    const m = smallArm(RATE, 1, chanceFrom(1)), s = steel(RATE, chanceFrom(1));
    expect(strong(m, 0, 0.05)).toBeGreaterThan(4 * strong(m, 0.35, 0.5));
    expect(crossings(s)).toBeGreaterThan(1500); expect(strong(s, 0.1, 0.2)).toBeGreaterThan(0.01);
  });
  it("has many voices in a shout, which swells and dies", () => {
    const x = shout(RATE, chanceFrom(4)), long = x.length / RATE; expect(long).toBeGreaterThan(1.2);
    expect(strong(x, long * 0.3, long * 0.5)).toBeGreaterThan(3 * strong(x, 0, 0.04)); expect(strong(x, long * 0.3, long * 0.5)).toBeGreaterThan(3 * strong(x, long - 0.1, long)); expect(crossings(x)).toBeLessThan(1500);
  });
  it("comes late by its distance, and fainter", () => {
    const near = heardOf("musket", 10, 1), far = heardOf("musket", 200, 1); expect(far.late).toBeCloseTo(200 / 343, 2); expect(near.late).toBeLessThan(0.04); expect(far.loud).toBeLessThan(near.loud); expect(heardOf("musket", 200, 4).late).toBeCloseTo(far.late / 4, 2);
  });
  it("gives out no more of one kind in a second than an ear could part", () => {
    const s = new Sparing(); let n = 0; for (let i = 0; i < 200; i++) if (s.may("steel", i / 200)) n++;
    expect(n).toBeLessThanOrEqual(MOST_A_SECOND.steel + 1); expect(n).toBeGreaterThan(2); expect(s.may("shout", 1)).toBe(true); expect(s.may("steel", 5)).toBe(true);
  });
});
