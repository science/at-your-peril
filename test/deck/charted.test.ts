/**
 * The coast as the captain knows it, at night (tools/deck/src/charted.ts; the user's UAT, 2026-12-17).
 */
import { describe, expect, it } from "vitest";
import { BAND_ANGLE, BAND_RISE, bandQuads, chartedReach,  bandStrength, chartedOpacity, chartedSegments, chartedWords, doubtWords, lineSharpness, CHARTED_LIFT } from "../../tools/deck/src/charted.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { toLatLon } from "../../src/core/geo.ts";

const origin = { lat: 48.6, lon: -2.5 };
/** A segment between two points given in metres east and north of `origin`. */
const seg = (ax: number, ay: number, bx: number, by: number) => {
  const a = toLatLon(origin, { x: ax, y: ay }), b = toLatLon(origin, { x: bx, y: by });
  return [a.lat, a.lon, b.lat, b.lon];
};

describe("the charted shore laid off from the reckoning", () => {
  it("puts a segment where the chart has it from where the master reckons she is", () => {
    const { points, nearest } = chartedSegments(seg(0, 1000, 500, 1000), origin);
    expect(points).toHaveLength(6);
    expect(points[0]).toBeCloseTo(0, 0);
    expect(points[2]).toBeCloseTo(-1000, 0); // the scene's z is south
    expect(points[3]).toBeCloseTo(500, 0);
    expect(points[1]).toBeLessThan(CHARTED_LIFT); // lowered by the curve of the sea, then lifted
    expect(nearest!.dy).toBeCloseTo(1000, 0);
  });

  it("moves with his reckoning: out by 200 m east, the shore is drawn 200 m west of where it lies", () => {
    const off = toLatLon(origin, { x: 200, y: 0 });
    const { points } = chartedSegments(seg(0, 1000, 500, 1000), off);
    expect(points[0]).toBeCloseTo(-200, 0);
  });

  it("leaves out what is beyond its reach", () => {
    expect(chartedSegments(seg(0, 20_000, 0, 21_000), origin).points).toEqual([]);
  });

  it("is not drawn by day, and faintly in the dark", () => {
    expect(chartedOpacity(0)).toBe(0);
    expect(chartedOpacity(0.2)).toBe(0);
    expect(chartedOpacity(1)).toBeCloseTo(0.45);
    expect(chartedOpacity(0.6)).toBeGreaterThan(0);
    // At dusk already plain enough to be made out on a bright sky (T221), and never plainer than later.
    expect(chartedOpacity(0.36) / chartedOpacity(1)).toBeGreaterThan(0.8);
    for (let d = 0; d < 1; d += 0.01) expect(chartedOpacity(d + 0.01)).toBeGreaterThanOrEqual(chartedOpacity(d) - 1e-12);
  });
});

describe("the master's doubt drawn as a band (finding 14)", () => {
  // One segment along the scene's x axis, 100 m long, on the sea four miles north (the scene's -z).
  const seg = [0, 1.5, -7408, 100, 1.5, -7408];

  // Lying flat, two miles of doubt at four miles off is a few pixels from a deck under three metres up (the
  // browser check, 2026-12-18): so the band stands on the charted line, BAND_RISE of a metre for each metre of doubt.
  it("is hatched up from the line as high as his doubt allows, its foot on the line", () => {
    const { positions, ups } = bandQuads(seg, 1852);
    expect(positions.length).toBe(6 * 3);
    expect(ups.length).toBe(6);
    const ys = positions.filter((_, i) => i % 3 === 1);
    expect(Math.max(...ys)).toBeCloseTo(1.5 + 1852 * BAND_RISE);
    expect(Math.min(...ys)).toBeCloseTo(1.5);
    // 0 at the line and 1 at the top, by which the strokes are ended.
    for (let v = 0; v < ups.length; v++) expect(ups[v]).toBe(Math.abs(ys[v]! - 1.5) < 1e-9 ? 0 : 1);
    // It stands over the line itself: no point off it across the sea.
    expect(new Set(positions.filter((_, i) => i % 3 === 2))).toEqual(new Set([-7408]));
  });

  it("is lower the tighter the fix, and none without his doubt", () => {
    const height = (d: number) => { const y = bandQuads(seg, d).positions.filter((_, i) => i % 3 === 1); return Math.max(...y) - Math.min(...y); };
    expect(height(185)).toBeCloseTo(185 * BAND_RISE);
    expect(height(3704)).toBeCloseTo(3704 * BAND_RISE);
    // A cable's doubt is a sixteenth of a degree high at four miles, a pixel: the line stays sharp.
    expect(Math.atan2(height(185), 4 * 1852) * 180 / Math.PI).toBeLessThan(0.07);
    // Two miles' doubt is over a degree at four miles: plain to see.
    expect(Math.atan2(height(3704), 4 * 1852) * 180 / Math.PI).toBeGreaterThan(1);
    expect(bandQuads(seg, 0).positions).toEqual([]);
  });

  // The night playthrough (2026-12-18): seventy metres off the charted shore, three miles of doubt stood a white
  // wall 117 m high across the picture. Near the line it stands no higher than BAND_ANGLE.
  it("stands no higher than a degree and a half where the charted line is close", () => {
    const near = [0, 1.5, -70, 20, 1.5, -70];
    const ys = bandQuads(near, 4670).positions.filter((_, i) => i % 3 === 1);
    const most = Math.hypot(20, 70) * Math.tan((BAND_ANGLE * Math.PI) / 180);
    expect(Math.max(...ys) - 1.5).toBeLessThanOrEqual(most + 1e-9);
    expect(Math.max(...ys) - 1.5).toBeGreaterThan(0);
    expect(BAND_ANGLE).toBeLessThanOrEqual(2);
  });

  it("keeps the line sharp after a fix and faint when he doubts by miles; the band paler spread wider", () => {
    expect(lineSharpness(undefined)).toBe(1);
    expect(lineSharpness(185)).toBe(1);
    expect(lineSharpness(3704)).toBeCloseTo(0.3);
    expect(lineSharpness(926)).toBeGreaterThan(lineSharpness(1852));
    expect(bandStrength(undefined)).toBe(0);
    expect(bandStrength(185)).toBeGreaterThan(bandStrength(3704));
  });

  // The master's own words for his doubt (withinWords, src/core/words.ts; ce, 2026-12-18): the label says what he says.
  it("labels the shore with his doubt as he would say it", () => {
    expect(chartedWords(undefined)).toBe("by the reckoning");
    expect(chartedWords(3700)).toBe("by the reckoning (± two miles)");
    expect(doubtWords(370)).toBe("a cable or two");
    expect(doubtWords(1110)).toBe("half a mile");
    expect(doubtWords(2220)).toBe("a mile");
    expect(doubtWords(2780)).toBe("a mile and a half");
    expect(doubtWords(4630)).toBe("two and a half miles");
  });
});

// The user's UAT, 2026-12-25 (T221): it was drawn over her shrouds and sails and was taken for fog.
describe("how far off the charted shore is held to be, so that what is nearer hides it", () => {
  it("is beyond all of our own ship, from any of his places in her", () => {
    for (const c of SHIP_CLASSES) expect(chartedReach([])).toBeGreaterThan(4 * shapeOf(c).hull.lwl);
  });
  it("is beyond every vessel in sight, so that it is not drawn across her either", () => {
    expect(chartedReach([300, 2500])).toBeGreaterThan(2500);
    expect(chartedReach([90])).toBe(chartedReach([]));
  });
});
