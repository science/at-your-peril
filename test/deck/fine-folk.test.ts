import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SHOULDERS, righted, roundAbout } from "../../tools/deck/src/fine/folk.ts";

describe("the people of the new view keep out of what stands on her deck", () => {
  it("leaves a man alone who is clear of the capstan", () => {
    expect(roundAbout({ x: 2, y: 0 }, 0, 0.9)).toEqual({ x: 2, y: 0 });
  });
  it("puts a man who would stand in it at its edge, on the side he was", () => {
    const p = roundAbout({ x: 0.3, y: -0.4 }, 0, 0.9);
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(0.9);
    expect(p.y / p.x).toBeCloseTo(-0.4 / 0.3);
  });
  it("gives a man at its very middle a side", () => {
    expect(Math.abs(roundAbout({ x: 5, y: 0 }, 5, 0.9).y)).toBeCloseTo(0.9);
  });
  it("keeps a man an arm's length from the captain's eye, wherever on her deck he stands: he steps aside for the glass faster than a man can clear him", () => {
    const eye = { x: -11.5, y: 2.6 }, p = roundAbout({ x: -11.8, y: 2.2 }, eye.x, 0.9, eye.y);
    expect(Math.hypot(p.x - eye.x, p.y - eye.y)).toBeCloseTo(0.9);
    expect((p.y - eye.y) / (p.x - eye.x)).toBeCloseTo(0.4 / 0.3);
    expect(roundAbout({ x: -9, y: 2.2 }, eye.x, 0.9, eye.y)).toEqual({ x: -9, y: 2.2 });
  });
});

describe("what a man's skin is taken for", () => {
  // A head is modelled with its shoulders, which go under the cloth and take its colour (folk.ts); hands and bare feet never do.
  const made = JSON.parse(readFileSync("tools/deck/public/people/people.json", "utf8")) as { stride: number; pieces: Record<string, [number, number, number, number][]> }, bin = readFileSync("tools/deck/public/people/people.bin");
  const heights = (piece: string, far: number): number[] => { const [o, n] = made.pieces[piece]![far]!; return Array.from({ length: n }, (_, i) => bin.readInt16LE(o + i * made.stride + 2) / 16000); };
  it("has every hand and foot below the height from which it may be cloth, at every distance, and every head's shoulders above", () => {
    for (const far of [0, 1, 2]) {
      for (const p of ["hands", "feet"]) expect(Math.max(...heights(p, far)), p).toBeLessThan(SHOULDERS);
      for (const p of Object.keys(made.pieces).filter((x) => x.startsWith("head-"))) expect(Math.min(...heights(p, far)), p).toBeGreaterThan(SHOULDERS);
    }
  });
});

describe("which way a man's clothes face", () => {
  it("goes by the cloth itself, where a corner says that it faces the other way: it would be lit as its own lining", () => {
    // Two faces of a square that looks up. One corner has its direction from the layer beneath; one leans, as the edge of a fold does, and is let be.
    const at = [0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0], nor = [0, 127, 0, 0, 0, -127, 0, 0, 90, 90, 0, 0, 0, 127, 0, 0];
    expect([...righted(at, new Int8Array(nor), [0, 1, 2, 0, 2, 3])]).toEqual([0, 127, 0, 0, 0, 127, 0, 0, 90, 90, 0, 0, 0, 127, 0, 0]);
  });
});
