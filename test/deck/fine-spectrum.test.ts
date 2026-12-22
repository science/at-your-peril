import { describe, expect, it } from "vitest";
import { biggest, N, patches, scatter, shape, slopes, spread, strength, surface } from "../../tools/deck/src/fine/spectrum.ts";

const sea = { height: 2, period: 5.1, from: 255 };

describe("the new view's sea, as a spectrum", () => {
  it("is as high as the game says: four times the root of its area", () => {
    const A = strength(sea), wp = (2 * Math.PI) / sea.period;
    let m0 = 0;
    for (let i = 0; i < 4000; i++) m0 += A * shape((i + 0.5) * 0.005, wp) * 0.005;
    expect(4 * Math.sqrt(m0)).toBeCloseTo(2, 1);
  });
  it("spreads the whole of each wave's strength round the compass, and no more", () => {
    for (const w of [0.9, 1.23, 2.5, 6]) {
      let s = 0;
      for (let i = 0; i < 720; i++) s += spread(((i - 360) / 360) * Math.PI, w, 1.23) * (Math.PI / 360);
      expect(s).toBeCloseTo(1, 1);
    }
  });
  it("shares the waves among the patches with none left out and none twice", () => {
    const p = patches(sea);
    for (let i = 1; i < p.length; i++) expect(p[i]!.from).toBe(p[i - 1]!.to);
    for (const q of p) expect(q.to).toBeLessThanOrEqual((Math.PI * N) / q.size + 1e-9);
  });
  it("is about as rough as Cox and Munk measured in such a wind", () => {
    // Nineteen knots, 9.8 m/s: a mean square slope of about 0.05 with the ripples in it.
    const all = slopes(sea, 0.02, 120);
    expect(all).toBeGreaterThan(0.025);
    expect(all).toBeLessThan(0.09);
  });
  it("gives what floats the same sea: about as high as it should be, and running to leeward", () => {
    const w = biggest(sea, scatter(7, N * N * 2));
    let s2 = 0, n = 0;
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { s2 += surface(w, i * 11.3, j * 9.7, 12, 1).y ** 2; n++; }
    expect(4 * Math.sqrt(s2 / n)).toBeGreaterThan(1.2);
    expect(4 * Math.sqrt(s2 / n)).toBeLessThan(2.4);
    // From W by S, so running a little north of east.
    let east = 0;
    for (const v of w) east += v.kx * (v.re ** 2 + v.im ** 2);
    expect(east).toBeGreaterThan(0);
  });
});
