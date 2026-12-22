import { describe, expect, it } from "vitest";
import { roundAbout } from "../../tools/deck/src/fine/folk.ts";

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
