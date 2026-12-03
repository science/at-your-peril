import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";

describe("seeded RNG", () => {
  it("is reproducible from a seed", () => {
    const a = new Rng(42), b = new Rng(42);
    const seqA = Array.from({ length: 5 }, () => a.next());
    const seqB = Array.from({ length: 5 }, () => b.next());
    expect(seqA).toEqual(seqB);
    expect(new Rng(43).next()).not.toBe(seqA[0]);
  });
  it("produces values in [0, 1)", () => {
    const r = new Rng(1);
    for (let i = 0; i < 1000; i++) {
      const x = r.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
  it("normal() has roughly zero mean and unit variance", () => {
    const r = new Rng(7);
    const xs = Array.from({ length: 20000 }, () => r.normal());
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    const variance = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length;
    expect(Math.abs(mean)).toBeLessThan(0.03);
    expect(variance).toBeGreaterThan(0.95);
    expect(variance).toBeLessThan(1.05);
  });
  it("state can be saved and restored", () => {
    const r = new Rng(9);
    r.next();
    const saved = r.getState();
    const x = r.next();
    const restored = Rng.fromState(saved);
    expect(restored.next()).toBe(x);
  });
  it("records labelled chance draws when a log is attached", () => {
    const r = new Rng(3);
    const log: { label: string; p: number; roll: number; result: boolean }[] = [];
    r.attachLog(log);
    const result = r.chance(0.5, "tack.missStays");
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ label: "tack.missStays", p: 0.5, result });
  });
});

describe("cloning the RNG", () => {
  it("a clone draws the same stream as the original, independently", () => {
    const a = new Rng(42);
    a.next();
    const b = a.clone();
    const fromA = [a.next(), a.normal(), a.range(1, 5)];
    const fromB = [b.next(), b.normal(), b.range(1, 5)];
    expect(fromB).toEqual(fromA);
  });
});
