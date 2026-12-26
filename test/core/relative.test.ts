/**
 * Relative geometry between two vessels (docs/design/working-up.md C5, roadmap step 2.3): range
 * and bearing, the bearing on her bow, her aspect, the closing rate, the closest approach, and
 * which of two lies to windward.
 */
import { describe, expect, it } from "vitest";
import { aspect, bearingTo, closestApproach, closingRate, interceptTime, rangeTo, relativeBearing, windwardOf, headingToMake } from "../../src/core/relative.ts";

const close = (a: number, b: number, eps = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe("headingToMake (T224): the heading that makes good a bearing across a stream", () => {
  it("is the bearing itself in still water", () => {
    expect(headingToMake(180, 2, { east: 0, north: 0 })).toBe(180);
  });
  it("points up into the stream, so that she and it together go along the bearing", () => {
    const h = headingToMake(180, 2, { east: 0.7, north: 0 }), r = (h * Math.PI) / 180;
    expect(h).toBeGreaterThan(180);
    expect(2 * Math.sin(r) + 0.7).toBeCloseTo(0, 6);
  });
  it("against a stream stronger than she is, heads mostly up into it and still toward the mark", () => {
    expect(headingToMake(180, 1, { east: 2, north: 0 })).toBeCloseTo(245, 0);
    expect(headingToMake(0, 0, { east: 1, north: 0 })).toBe(0);
  });
});

describe("range and bearing", () => {
  it("gives the true bearing from one point to another, 0 to 360, x east and y north", () => {
    close(bearingTo({ x: 0, y: 0 }, { x: 0, y: 100 }), 0);
    close(bearingTo({ x: 0, y: 0 }, { x: 100, y: 0 }), 90);
    close(bearingTo({ x: 0, y: 0 }, { x: 0, y: -100 }), 180);
    close(bearingTo({ x: 0, y: 0 }, { x: -100, y: 0 }), 270);
    close(bearingTo({ x: 10, y: 10 }, { x: 20, y: 20 }), 45);
  });

  it("gives the range in metres", () => {
    close(rangeTo({ x: 0, y: 0 }, { x: 300, y: 400 }), 500);
  });

  it("gives the bearing on her bow: + to starboard, - to larboard, ±180 right astern", () => {
    const ship = { x: 0, y: 0, heading: 90 };
    close(relativeBearing(ship, { x: 100, y: 0 }), 0); // right ahead
    close(relativeBearing(ship, { x: 0, y: -100 }), 90); // on the starboard beam
    close(relativeBearing(ship, { x: 0, y: 100 }), -90); // on the larboard beam
    close(Math.abs(relativeBearing(ship, { x: -100, y: 0 })), 180);
  });
});

describe("aspect", () => {
  it("is where the observer lies on her bow: 0 she heads straight for him, 180 she shows him her stern", () => {
    const observer = { x: 0, y: 0 };
    close(aspect({ x: 0, y: 1000, heading: 180 }, observer), 0); // north of him, heading south: bows on
    close(Math.abs(aspect({ x: 0, y: 1000, heading: 0 }, observer)), 180); // heading away
    close(aspect({ x: 0, y: 1000, heading: 270 }, observer), -90); // heading west: he is on her larboard beam
    close(aspect({ x: 0, y: 1000, heading: 90 }, observer), 90); // heading east: on her starboard beam
  });
});

describe("closing and the closest approach", () => {
  it("gives the closing rate: + closing, - opening, in m/s", () => {
    const a = { x: 0, y: 0, east: 0, north: 2 };
    close(closingRate(a, { x: 0, y: 1000, east: 0, north: -3 }), 5);
    close(closingRate(a, { x: 0, y: 1000, east: 0, north: 5 }), -3);
    close(closingRate(a, { x: 1000, y: 0, east: 0, north: 2 }), 0); // abreast at the same speed
  });

  it("finds when and how close two vessels pass on their present courses and speeds", () => {
    // A heads north at 2 m/s from the origin; B heads west at 2 m/s from 1000 m east, 600 m north.
    const a = { x: 0, y: 0, east: 0, north: 2 };
    const b = { x: 1000, y: 600, east: -2, north: 0 };
    const cpa = closestApproach(a, b);
    // Relative position (1000, 600) moving at (-2, -2): closest at t = 3200 / 8 = 400 s, at (200, -200).
    close(cpa.t, 400, 1e-6);
    close(cpa.distance, Math.hypot(200, 200), 1e-6);
  });

  it("puts the closest approach now when they are already opening, or when neither moves relative to the other", () => {
    const a = { x: 0, y: 0, east: 0, north: 0 };
    expect(closestApproach(a, { x: 0, y: 500, east: 0, north: 1 })).toEqual({ t: 0, distance: 500 });
    expect(closestApproach(a, { x: 300, y: 400, east: 0, north: 0 })).toEqual({ t: 0, distance: 500 });
  });

  it("looks no further ahead than the horizon given", () => {
    const a = { x: 0, y: 0, east: 0, north: 1 };
    const b = { x: 0, y: 1000, east: 0, north: 0 };
    const cpa = closestApproach(a, b, 300);
    close(cpa.t, 300);
    close(cpa.distance, 700);
  });
});

describe("the weather gauge", () => {
  it("measures how far the first lies to windward of the second, along the wind", () => {
    // Wind from the north: the one farther north is to windward.
    close(windwardOf({ x: 0, y: 500 }, { x: 0, y: 0 }, 0), 500);
    close(windwardOf({ x: 0, y: 0 }, { x: 0, y: 500 }, 0), -500);
    // Wind from the west: abreast north and south, neither holds it.
    close(windwardOf({ x: 0, y: 500 }, { x: 0, y: 0 }, 270), 0);
    close(windwardOf({ x: -200, y: 0 }, { x: 0, y: 0 }, 270), 200);
  });
});

describe("the time to intercept (make-for-and-intercept.md, model 7)", () => {
  it("meets a ship lying still at range over speed", () => {
    close(interceptTime({ x: 0, y: 1000 }, { east: 0, north: 0 }, 5)!, 200, 1e-6);
  });
  it("meets a ship crossing ahead where both arrive together", () => {
    // She lies 1000 m north, sailing east at 3 m/s; we make 5 m/s. Meet where |(3t, 1000)| = 5t: t = 250 s.
    close(interceptTime({ x: 0, y: 1000 }, { east: 3, north: 0 }, 5)!, 250, 1e-6);
  });
  it("cannot catch a faster ship running away, and meets one coming toward her sooner", () => {
    expect(interceptTime({ x: 0, y: 1000 }, { east: 0, north: 6 }, 5)).toBeNull();
    close(interceptTime({ x: 0, y: 1000 }, { east: 0, north: -5 }, 5)!, 100, 1e-6);
  });
  it("can catch a faster ship coming across, before she draws ahead", () => {
    // Nearly head-on at 8.2 m/s: met at about 80 s. Crossing at 45° she passes 700 m off, too far to reach.
    const t = interceptTime({ x: 0, y: 1000 }, { east: 2, north: -8 }, 5)!;
    expect(Math.hypot(2 * t, 1000 - 8 * t)).toBeCloseTo(5 * t, 6);
    expect(interceptTime({ x: 0, y: 1000 }, { east: 6, north: -6 }, 5)).toBeNull();
  });
});
