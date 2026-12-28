/**
 * The pilot's channel, its ground (docs/design/the-pilots-channel.md, PC1): sands that dry, a straight channel through them
 * that no chart has, a pool at its inner end, and four marks on the land that fix it.
 */
import { describe, expect, it } from "vitest";
import { chartedDepth, chartSays, depthAt, bottomAt } from "../../src/coast/coast.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { KNOT } from "../../src/core/units.ts";
import { norm360 } from "../../src/core/angles.ts";
import { PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS, PILOTS_ORIGIN, PILOTS_POOL, pilotsBay, onTheLine } from "../../src/coast/pilots-bay.ts";

const EPOCH = Date.UTC(1796, 10, 29, 8, 10), DRAUGHT = 3.3;
const w = { origin: PILOTS_ORIGIN, coast: pilotsBay(), t: 0, epoch: EPOCH, current: { east: 0, north: 0 } };
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const bearing = (a: { x: number; y: number }, b: { x: number; y: number }) => norm360((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI);
const mark = (id: string) => PILOTS_MARKS.find((m) => m.id === id)!;
/** The least water on the line from the bar's sea side to the pool at a time, `off` metres to one side of it. */
const least = (t: number, off = 0) => Math.min(...Array.from({ length: 90 }, (_, i) => depthAt(w, onTheLine(-2100 + i * 24, off), t)));

describe("the channel by the tide of the 29th of November", () => {
  it("has water for her from about a quarter past four to about eight, and not before or after", () => {
    expect(least(at(16))).toBeLessThan(DRAUGHT);
    expect(least(at(16, 20))).toBeGreaterThan(DRAUGHT);
    expect(least(at(18, 5))).toBeGreaterThan(DRAUGHT + 1.5);
    expect(least(at(19, 30))).toBeGreaterThan(DRAUGHT);
    expect(least(at(20, 15))).toBeLessThan(DRAUGHT);
  });

  it("is narrow: water for her fifty metres off the line, and none at ninety, even at the top of the tide", () => {
    for (const side of [-1, 1]) {
      expect(least(at(16, 30), 50 * side)).toBeGreaterThan(DRAUGHT);
      const abreast = depthAt(w, onTheLine(-800, 100 * side), at(18, 5));
      expect(abreast).toBeLessThan(DRAUGHT);
      expect(abreast).toBeGreaterThan(1.5); // a boat goes over the sands
    }
  });

  it("is sand, and its pool has more water than its channel", () => {
    expect(bottomAt(w, onTheLine(-800, 0))).toBe("sand");
    expect(chartedDepth(w, PILOTS_POOL)).toBeGreaterThan(chartedDepth(w, onTheLine(-800, 0)));
  });

  it("is not on the captain's chart, which has sands that dry there", () => {
    expect(chartSays(w, onTheLine(-800, 0))).toBeLessThan(-7);
    expect(chartSays(w, PILOTS_POOL)).toBeLessThan(-7);
  });

  it("lies with deep water off it at the entry", () => {
    expect(depthAt(w, PILOTS_ENTRY, at(16))).toBeGreaterThan(8);
  });
});

describe("the marks", () => {
  it("the white rock and the mill are in one, on the line, S by E", () => {
    for (const m of [-2100, -1000, 0]) {
      expect(bearing(onTheLine(m, 0), mark("rock"))).toBeCloseTo(PILOTS_LINE, 1);
      expect(bearing(onTheLine(m, 0), mark("mill"))).toBeCloseTo(PILOTS_LINE, 1);
    }
  });

  it("follow the nearer: to the east of the line the rock stands to the right of the mill, and west is to the right", () => {
    const east = onTheLine(-1000, 40); // to larboard of the line going in
    expect(east.x).toBeGreaterThan(onTheLine(-1000, 0).x);
    expect(bearing(east, mark("rock"))).toBeGreaterThan(bearing(east, mark("mill")));
  });

  it("the spire and the tree cross at the entry at a good angle, one a sextant can measure", () => {
    const angle = bearing(PILOTS_ENTRY, mark("tree")) - bearing(PILOTS_ENTRY, mark("spire"));
    expect(angle).toBeGreaterThan(60);
    expect(angle).toBeLessThan(100);
  });

  it("the angle from the line to the spire opens all the way in", () => {
    const open = (m: number) => PILOTS_LINE - bearing(onTheLine(m, 0), mark("spire"));
    const at0 = [-2100, -1500, -1000, -500, 0].map(open);
    for (let i = 1; i < at0.length; i++) expect(at0[i]!).toBeGreaterThan(at0[i - 1]!);
    expect(at0.at(-1)!).toBeGreaterThan(55);
    expect(at0.at(-1)!).toBeLessThan(110);
  });

  it("stand on dry land", () => {
    for (const m of PILOTS_MARKS) expect(chartedDepth(w, m)).toBeLessThan(-12);
  });
});

describe("the stream in it", () => {
  const east = (m: number, t: number) => streamAt(w, onTheLine(m, 0), t).east / KNOT;
  it("sets across the mouth at rather better than half a knot on the flood as she goes in, less as she goes up, and hardly at all in the pool", () => {
    expect(east(-2100, at(16, 25))).toBeGreaterThan(0.5);
    expect(east(-1500, at(16, 25))).toBeGreaterThan(0.35);
    expect(east(-1000, at(16, 25))).toBeLessThan(east(-1500, at(16, 25)));
    expect(east(0, at(16, 40))).toBeLessThan(0.3);
  });
  it("is slack when she comes out", () => {
    for (const m of [0, -1000, -1500]) expect(Math.abs(east(m, at(18, 45)))).toBeLessThan(0.3);
  });
});
