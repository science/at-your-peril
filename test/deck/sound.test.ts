/**
 * The deck's sounds (first-person-view.md, P10): how loud and when. The noise itself is the browser's.
 */
import { describe, expect, it } from "vitest";
import { bellsAt, seaLevel, soundDelay, soundsWanted, windLevel } from "../../tools/deck/src/sound.ts";

describe("the deck's sounds", () => {
  it("hears a gun a cable off a fifth of a second late, and one two miles off eleven seconds late", () => {
    expect(soundDelay(185)).toBeCloseTo(0.54, 2);
    expect(soundDelay(3704)).toBeCloseTo(10.8, 1);
    expect(soundDelay(-5)).toBe(0);
  });

  it("strikes one bell more at each half hour, eight at the end of the watch, and starts again", () => {
    expect(bellsAt(0, 1799)).toBe(0);
    expect(bellsAt(1799, 1801)).toBe(1);
    expect(bellsAt(1801, 1900)).toBe(0);
    expect(bellsAt(3599, 3600)).toBe(2);
    expect(bellsAt(14_399, 14_400)).toBe(8);
    expect(bellsAt(16_199, 16_200)).toBe(1);
    // A jump in time strikes the bells of the half hour arrived at, once.
    expect(bellsAt(100, 5500)).toBe(3);
    expect(bellsAt(5500, 100)).toBe(0);
  });

  it("raises the wind's roar with its speed and brings in the rigging's whistle in a fresh breeze", () => {
    expect(windLevel(0)).toEqual({ roar: 0, whistle: 0 });
    expect(windLevel(5).whistle).toBe(0);
    expect(windLevel(8).roar).toBeGreaterThan(windLevel(4).roar);
    expect(windLevel(14).whistle).toBeGreaterThan(0.2);
    expect(windLevel(40)).toEqual({ roar: 1, whistle: 1 });
  });

  it("washes louder along her side the faster she goes, with a hiss only under way", () => {
    expect(seaLevel(0, 1).hiss).toBe(0);
    expect(seaLevel(5, 1).wash).toBeGreaterThan(seaLevel(1, 1).wash);
    expect(seaLevel(5, 1).hiss).toBeGreaterThan(0.3);
  });

  it("holds back the flogging canvas, a chugging beat, unless the address asks for every sound (the user's UAT, 2026-12-17)", () => {
    expect(soundsWanted("")).toEqual({ flogging: false });
    expect(soundsWanted("?bench")).toEqual({ flogging: false });
    expect(soundsWanted("?sounds=all")).toEqual({ flogging: true });
    expect(soundsWanted("?bench&sounds=all")).toEqual({ flogging: true });
  });
});
