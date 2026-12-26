import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { tideHeight, type Coast } from "../../src/coast/coast.ts";
import { streamAt, type StreamZone } from "../../src/coast/streams.ts";
import type { TideConstants } from "../../src/coast/tide.ts";
import { TEST_ORIGIN, testCoast } from "./support.ts";

/** A plain semi-diurnal tide of the Saint-Malo kind (an estimate's size; phases invented). */
const TIDE: TideConstants = { z0: 6.5, terms: { M2: { H: 3.4, g: 170 }, S2: { H: 1.3, g: 220 } } };

const OPEN: StreamZone = { name: "the open bay", flood: 90, springsKn: 1, lagMinutes: 0, turn: 0, source: "test" };
const RACE: StreamZone = { name: "a race", x: 0, y: 900, reach: 300, flood: 90, springsKn: 4, lagMinutes: 0, turn: 0, source: "test" };

/** 08:00 on the day of March 1796 with the greatest range: springs. */
function springsDay(): number {
  let best = 0, day = 0;
  for (let d = 1; d <= 15; d++) {
    const w = { origin: TEST_ORIGIN, coast: { ...testCoast(), tide: { port: "test", constants: TIDE, minutes: 0, ratio: 1, z0: TIDE.z0 } }, t: 0, epoch: Date.UTC(1796, 2, d, 8) };
    let hi = -Infinity, lo = Infinity;
    for (let t = 0; t < 25 * 3600; t += 900) { const z = tideHeight(w, t, { x: 0, y: 0 }); hi = Math.max(hi, z); lo = Math.min(lo, z); }
    if (hi - lo > best) { best = hi - lo; day = d; }
  }
  return Date.UTC(1796, 2, day, 8);
}
const SPRINGS = springsDay();

function bay(zones: StreamZone[], current = { east: 0, north: 0 }) {
  const coast: Coast = { ...testCoast(), tide: { port: "test", constants: TIDE, minutes: 0, ratio: 1, z0: TIDE.z0 }, streams: zones };
  return { origin: TEST_ORIGIN, coast, t: 0, epoch: SPRINGS, current };
}

const speedKn = (c: { east: number; north: number }) => Math.hypot(c.east, c.north) / KNOT;
const toward = (c: { east: number; north: number }) => ((Math.atan2(c.east, c.north) * 180) / Math.PI + 360) % 360;

/** The game times (s) of the fastest rise and of high water in the first tide of a world's day. */
function moments(w: ReturnType<typeof bay>): { rising: number; high: number; falling: number } {
  let rising = 0, falling = 0, high = 0, best = -Infinity, worst = Infinity, top = -Infinity;
  for (let t = 0; t < 13 * 3600; t += 60) {
    const rate = tideHeight(w, t + 30, { x: 0, y: 0 }) - tideHeight(w, t - 30, { x: 0, y: 0 });
    if (rate > best) { best = rate; rising = t; }
    if (rate < worst) { worst = rate; falling = t; }
    const z = tideHeight(w, t, { x: 0, y: 0 });
    if (z > top) { top = z; high = t; }
  }
  return { rising, high, falling };
}

describe("a tide that never moves", () => {
  it("runs no stream, not one that is no number at all", () => {
    const w = bay([OPEN]);
    w.coast.tide = { port: "test", constants: { z0: 7.9, terms: {} }, minutes: 0, ratio: 1, z0: 7.9 };
    expect(streamAt(w, { x: 0, y: 5000 })).toEqual({ east: 0, north: 0 });
  });
});

describe("the tide's streams (the-coast.md, CS4)", () => {
  it("is the world's current where there is no coast", () => {
    const open = { origin: TEST_ORIGIN, t: 0, current: { east: 0.3, north: -0.1 } };
    expect(streamAt(open, { x: 0, y: 0 })).toEqual({ east: 0.3, north: -0.1 });
  });

  it("is the world's current on a coast with no streams written", () => {
    const w = bay([], { east: 0.2, north: 0 });
    w.coast.streams = undefined;
    expect(streamAt(w, { x: 0, y: 900 })).toEqual({ east: 0.2, north: 0 });
  });

  it("floods toward its set while the tide rises, slacks at high water and ebbs as it falls", () => {
    const w = bay([OPEN]);
    const { rising, high, falling } = moments(w);
    const flood = streamAt(w, { x: 0, y: 900 }, rising);
    expect(toward(flood)).toBeCloseTo(90, 0);
    expect(speedKn(flood)).toBeGreaterThan(0.5);
    expect(speedKn(streamAt(w, { x: 0, y: 900 }, high))).toBeLessThan(0.15);
    expect(toward(streamAt(w, { x: 0, y: 900 }, falling))).toBeCloseTo(270, 0);
  });

  it("runs about its springs rate at springs and less at neaps", () => {
    const rates: number[] = [];
    for (let d = 0; d < 15; d++) {
      const w = { ...bay([OPEN]), epoch: Date.UTC(1796, 2, 1 + d, 8) };
      let most = 0;
      for (let t = 0; t < 13 * 3600; t += 300) most = Math.max(most, speedKn(streamAt(w, { x: 0, y: 900 }, t)));
      rates.push(most);
    }
    expect(Math.max(...rates)).toBeGreaterThan(0.9);
    expect(Math.max(...rates)).toBeLessThan(1.4);
    expect(Math.min(...rates)).toBeLessThan(0.6);
  });

  it("runs hardest in a race and blends into the open bay's stream at its edge", () => {
    const w = bay([OPEN, RACE]);
    const { rising } = moments(w);
    const inRace = speedKn(streamAt(w, { x: 0, y: 900 }, rising));
    const edge = speedKn(streamAt(w, { x: 200, y: 900 }, rising));
    const beyond = speedKn(streamAt(w, { x: 600, y: 900 }, rising));
    expect(inRace).toBeGreaterThan(3);
    expect(edge).toBeLessThan(inRace);
    expect(edge).toBeGreaterThan(beyond);
    expect(beyond).toBeCloseTo(speedKn(streamAt(bay([OPEN]), { x: 600, y: 900 }, rising)), 5);
  });

  it("turns clockwise round the compass where it is rotary", () => {
    const w = bay([{ ...OPEN, turn: 0.5 }]);
    const { rising, high } = moments(w);
    expect(toward(streamAt(w, { x: 0, y: 900 }, rising))).toBeCloseTo(90, -1);
    expect(toward(streamAt(w, { x: 0, y: 900 }, high))).toBeCloseTo(180, -1);
  });

  it("slackens in shoal water and is nothing on dry ground", () => {
    const w = bay([OPEN]);
    const { rising } = moments(w);
    const deep = speedKn(streamAt(w, { x: 0, y: 900 }, rising));
    expect(speedKn(streamAt(w, { x: 0, y: -950 }, rising))).toBe(0);
    const shoal = { x: 0, y: -400 }; // dries 2.5 m: under 5 m of water at half tide
    expect(speedKn(streamAt(w, shoal, rising))).toBeLessThan(deep);
  });

  it("runs in a belt along a straight shore where a zone has a line and no place on it", () => {
    const w = bay([OPEN, { ...OPEN, name: "along the shore", y: 900, reach: 400, springsKn: 3 }]);
    const { rising } = moments(w), kn = (x: number, y: number) => speedKn(streamAt(w, { x, y }, rising));
    expect(kn(-800, 900)).toBeCloseTo(kn(800, 900), 5);
    expect(kn(0, 900)).toBeGreaterThan(2 * kn(0, 1400));
    expect(kn(0, 1100)).toBeLessThan(kn(0, 900));
  });

  it("is a sheltered cove's own within its core, whatever runs past it, and the stream's again outside its reach", () => {
    const race = { ...OPEN, name: "along the shore", y: 900, reach: 800, springsKn: 3 };
    const cove = { ...OPEN, name: "the cove", x: 0, y: 900, core: 200, reach: 400, springsKn: 0.2 };
    const without = bay([OPEN, race]), w = bay([OPEN, race, cove]);
    const { rising } = moments(w), kn = (on: typeof w, x: number) => speedKn(streamAt(on, { x, y: 900 }, rising));
    expect(kn(w, 0)).toBeLessThan(0.3);
    expect(kn(w, 200)).toBeCloseTo(kn(w, 0), 5);
    expect(kn(w, 300)).toBeGreaterThan(kn(w, 0));
    expect(kn(w, 300)).toBeLessThan(kn(without, 300));
    expect(kn(w, 400)).toBeCloseTo(kn(without, 400), 5);
  });

  it("adds the world's own current to the tide's", () => {
    const { rising } = moments(bay([OPEN]));
    const a = streamAt(bay([OPEN]), { x: 0, y: 900 }, rising), b = streamAt(bay([OPEN], { east: 0, north: 0.4 }), { x: 0, y: 900 }, rising);
    expect(b.north - a.north).toBeCloseTo(0.4, 6);
  });
});
