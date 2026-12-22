import { describe, expect, it } from "vitest";
import { clewed, Handing } from "../../tools/deck/src/fine/handing.ts";

const all = ["main-course", "main-topsail", "spanker"], none: string[] = [];

describe("another ship's sail coming in, in the new view", () => {
  it("hangs in its gear a while when the frame says it is no longer set, each sail its own time, and then is furled", () => {
    const h = new Handing(); expect(h.inGear(all, 10)).toEqual([]);
    expect(h.inGear(none, 10.5).sort()).toEqual([...all].sort());
    const left = [14, 20, 26, 32, 38, 60].map((t) => h.inGear(none, t).length);
    expect(left[0]).toBe(3); expect(left.at(-1)).toBe(0); expect(new Set(left).size).toBeGreaterThan(2);
  });
  it("says nothing of a ship first seen with her sail furled, nor of a sail set again", () => {
    const h = new Handing(); expect(h.inGear(none, 10)).toEqual([]);
    h.inGear(all, 11); h.inGear(["spanker"], 12); expect(h.inGear(["spanker"], 13)).not.toContain("spanker"); expect(h.inGear(all, 14)).toEqual([]);
  });
  it("forgets when the time leaps, forward or back", () => {
    const h = new Handing(); h.inGear(all, 10); expect(h.inGear(none, 200)).toEqual([]);
    h.inGear(all, 201); h.inGear(none, 202); expect(h.inGear(none, 50)).toEqual([]);
  });
});

describe("a square sail clewed up, in the new view", () => {
  const sail: [number, number, number][] = [[0, -5, 20], [0, 5, 20], [0, 7, 10], [0, -7, 10]];
  it("hangs from its own yard, its clews hauled up and in to the quarters", () => {
    const c = clewed(sail, "square"); expect(c.slice(0, 2)).toEqual(sail.slice(0, 2));
    for (const [i, side] of [[2, 1], [3, -1]] as const) { expect(c[i]![2]).toBeGreaterThan(15); expect(c[i]![2]).toBeLessThan(19); expect(c[i]![1] * side).toBeGreaterThan(1); expect(c[i]![1] * side).toBeLessThan(5); }
  });
  it("is brailed in to its mast if it is a fore-and-aft sail with a gaff, and comes down its stay if it is a jib", () => {
    const gaff: [number, number, number][] = [[-10, 0, 16], [-16, 0, 20], [-20, 0, 6], [-10, 0, 5]], b = clewed(gaff, "fore-aft");
    expect(b.map((p) => p[2])).toEqual(gaff.map((p) => p[2])); expect(Math.min(...b.map((p) => p[0]))).toBeGreaterThan(-14);
    const jib: [number, number, number][] = [[20, 0, 4], [6, 0, 18], [8, 0, 5]], j = clewed(jib, "fore-aft"); expect(Math.max(...j.map((p) => p[2]))).toBeLessThan(9);
  });
  it("a jib run down lies in a heap at the foot of its stay: its tack where it was, its head still on the stay, its clew under the bowsprit and not out in the air", () => {
    const jib: [number, number, number][] = [[20, 0, 4], [6, 0, 18], [8, 0, 5]], [tack, head, clew] = clewed(jib, "fore-aft") as [[number, number, number], [number, number, number], [number, number, number]];
    expect(tack).toEqual(jib[0]); expect((head[2] - 4) / (20 - head[0])).toBeCloseTo(1, 5); expect(20 - head[0]).toBeLessThan(5); expect(20 - clew[0]).toBeLessThan(5); expect(clew[2]).toBeLessThan(4); expect(clew[2]).toBeGreaterThan(2);
    const steep = clewed(jib, "fore-aft", 0.6)[2]!; expect((4 - steep[2]) / (20 - steep[0])).toBeCloseTo(0.6, 1); // along the bowsprit she has
  });
});
