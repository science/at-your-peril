/**
 * The sea's waves in the deck view (docs/design/the-deck-drawn.md, model 1): the same Gerstner sum
 * that the water's shader draws, worked in TypeScript for what floats on it.
 */
import { describe, expect, it } from "vitest";
import { displace, heightAt, phasesAt, steepnessSum, waveSet, WAVE_COUNT } from "../../tools/deck/src/waves.ts";

describe("the sea's waves", () => {
  it("makes a fixed set of waves whose heights add up to the sea's significant height", () => {
    const set = waveSet(2, 7, 45);
    expect(set).toHaveLength(WAVE_COUNT);
    // Hs = 4 √m0, and m0 = Σ a²/2.
    const m0 = set.reduce((s, w) => s + (w.amp * w.amp) / 2, 0);
    expect(4 * Math.sqrt(m0)).toBeCloseTo(2, 6);
  });

  it("gives each wave the deep-water speed for its length, the longest near the sea's own period", () => {
    const set = waveSet(1.5, 8, 0);
    for (const w of set) expect(w.omega).toBeCloseTo(Math.sqrt(9.81 * w.k), 9);
    const longest = set.reduce((a, b) => (a.k < b.k ? a : b));
    const period = (2 * Math.PI) / longest.omega;
    expect(period).toBeGreaterThan(7);
    expect(period).toBeLessThan(11);
  });

  it("runs the waves downwind: from the north, toward the south (scene +z)", () => {
    const set = waveSet(1, 6, 0);
    const mean = set.reduce((s, w) => ({ x: s.x + w.dx * w.amp, z: s.z + w.dz * w.amp }), { x: 0, z: 0 });
    expect(mean.z).toBeGreaterThan(0);
    expect(Math.abs(mean.x)).toBeLessThan(0.3 * mean.z);
  });

  it("never folds a crest over: the steepness adds to less than one", () => {
    for (const [h, p] of [[0.3, 3], [1, 5], [3, 8], [6, 10]] as const) expect(steepnessSum(waveSet(h, p, 200))).toBeLessThan(1);
  });

  it("finds the height under a point the waves have pushed sideways", () => {
    const set = waveSet(2.5, 7, 120);
    const ph = phasesAt(set, 314.5, 1234, -5678);
    for (const [x, z] of [[0, 0], [37, -12], [-120, 80], [300, 300]] as const) {
      const p = displace(set, ph, x, z);
      expect(heightAt(set, ph, p.x, p.z)).toBeCloseTo(p.y, 2);
    }
  });

  it("moves the waves on with time, and the same sea is under the same water after the ship has run", () => {
    const set = waveSet(1.2, 6, 90);
    const a = phasesAt(set, 0, 0, 0), b = phasesAt(set, 3, 0, 0);
    expect(heightAt(set, a, 10, 10)).not.toBeCloseTo(heightAt(set, b, 10, 10), 3);
    // The ship has run 500 m east: a point 500 m east of her before is under her now.
    const before = phasesAt(set, 50, 0, 0), after = phasesAt(set, 50, 500, 0);
    expect(heightAt(set, after, 0, 0)).toBeCloseTo(heightAt(set, before, 500, 0), 6);
  });

  it("keeps the phases small whatever the time or the run, so the graphics card's floats stay exact", () => {
    const set = waveSet(1, 6, 30);
    for (const c of phasesAt(set, 86_400 * 3, 250_000, -180_000)) {
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThan(2 * Math.PI);
    }
  });

  it("a flat calm is flat", () => {
    const set = waveSet(0, 4, 0);
    const ph = phasesAt(set, 10, 0, 0);
    expect(heightAt(set, ph, 3, 4)).toBe(0);
  });
});
