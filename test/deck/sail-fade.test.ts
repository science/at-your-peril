/**
 * Seeing past our own sails (T119, the user, 2026-12-19; tools/deck/src/sail-fade.ts): with the glass up our sails
 * inside its round field are drawn about 35% opaque; without it, when the gaze rests about a second on sea our sails
 * hide, they fade to about 40% where they cross it, and come back over about half a second when he looks away.
 * Drawing only: pure, as `dwellStep` is for the crew.
 */
import { describe, expect, it } from "vitest";
import { ALOFT_BELOW, ALOFT_SAILS, BACK_S, FADED, GLASS_SAILS, REST_S, fadeStep, seeThroughHole, wantsFade } from "../../tools/deck/src/sail-fade.ts";

describe("our sails seen through", () => {
  it("wants the fade only when the gaze has rested a second on sails, looking at the sea or the horizon", () => {
    expect(wantsFade({ held: REST_S + 0.01, onSails: true, elevation: -2 })).toBe(true);
    expect(wantsFade({ held: REST_S - 0.1, onSails: true, elevation: -2 })).toBe(false);
    expect(wantsFade({ held: 5, onSails: false, elevation: -2 })).toBe(false);
    // Looking up at the sails against the sky hides no sea.
    expect(wantsFade({ held: 5, onSails: true, elevation: 20 })).toBe(false);
  });

  it("fades in quickly, and comes back over about half a second", () => {
    let a = 0;
    for (let t = 0; t < 0.5; t += 0.05) a = fadeStep(a, true, 0.05);
    expect(a).toBe(1);
    let b = 1, n = 0;
    while (b > 0) { b = fadeStep(b, false, 0.05); n++; }
    expect(n * 0.05).toBeCloseTo(BACK_S, 5);
  });

  it("with the glass up, a hole the size of the glass's round field at its middle, the sails there 35% opaque", () => {
    const h = seeThroughHole({ glass: true, amount: 0, fov: 60, width: 1000, height: 800, dpr: 2 })!;
    expect(h.opacity).toBe(GLASS_SAILS);
    expect(h.x).toBe(1000);
    expect(h.y).toBe(800);
    // The glass's field is clear to 38vh and dark by 40vh.
    expect(h.r).toBeGreaterThanOrEqual(0.38 * 800 * 2);
    expect(h.r).toBeLessThanOrEqual(0.4 * 800 * 2);
  });

  it("is measured in the picture the sails are drawn into, which the new view makes smaller than the window at a low quality", () => {
    const h = seeThroughHole({ glass: true, amount: 0, fov: 60, width: 1000, height: 800, dpr: 2, drawn: 0.6 })!, whole = seeThroughHole({ glass: true, amount: 0, fov: 60, width: 1000, height: 800, dpr: 2 })!;
    expect([h.x, h.y]).toEqual([600, 480]); expect(h.r).toBeCloseTo(whole.r * 0.6, 9);
  });

  it("without it, a hole as wide as the gaze, the sails there faded by the amount, none when there is no fade", () => {
    expect(seeThroughHole({ glass: false, amount: 0, fov: 60, width: 1000, height: 800, dpr: 1 })).toBeNull();
    const full = seeThroughHole({ glass: false, amount: 1, fov: 60, width: 1000, height: 800, dpr: 1 })!;
    expect(full.opacity).toBeCloseTo(FADED);
    // Nine degrees either side of the gaze, on a 60-degree picture 800 high.
    expect(full.r).toBeCloseTo((Math.tan((9 * Math.PI) / 180) / Math.tan((30 * Math.PI) / 180)) * 400, 3);
    expect(seeThroughHole({ glass: false, amount: 0.5, fov: 60, width: 1000, height: 800, dpr: 1 })!.opacity).toBeCloseTo(0.7);
  });

  it("at the crosstrees thins every sail of ours in the picture, whatever his gaze does, and more in the glass (T312)", () => {
    const p = { glass: false, amount: 0, fov: 50, width: 1000, height: 600, dpr: 1 };
    const h = seeThroughHole({ ...p, aloft: 1 })!;
    expect(h.r).toBeGreaterThan(Math.hypot(500, 300) * 1.09);
    expect(h.opacity).toBeCloseTo(ALOFT_SAILS, 9);
    // All but clear at the horizon, and hiding more of the sea well below him.
    expect(h.opacity).toBeLessThan(0.08);
    expect(h.below).toBeCloseTo(ALOFT_BELOW, 9);
    expect(seeThroughHole({ ...p, aloft: 0.5 })!.opacity).toBeCloseTo(1 - 0.5 * (1 - ALOFT_SAILS), 9);
    // In the glass he looks past his own sail: it is not drawn in the glass's field, nor round it.
    const g = seeThroughHole({ ...p, glass: true, aloft: 1 })!; expect(g.opacity).toBe(0); expect(g.r).toBeGreaterThan(Math.hypot(500, 300) * 1.09);
  });
});
