/**
 * A vessel among the sea objects that moves (docs/design/the-hoy.md): the dockyard hoy lies
 * moored to her buoy, slips it, bears away onto her course and gathers way to her speed.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { createObject } from "../../src/objects/objects.ts";
import { lashTo, letGo, slip, stepMotion, velocityOf } from "../../src/objects/motion.ts";

const still = { east: 0, north: 0 };
const hoy = () => createObject("hoy", { id: "hoy", name: "the hoy", x: 0, y: 0, heading: 45 });
const run = (o: ReturnType<typeof hoy>, seconds: number, current = still) => { for (let t = 0; t < seconds; t += 0.5) stepMotion(o, 0.5, current); };

describe("the hoy's motion", () => {
  it("moored, she stays where she is, whatever the current", () => {
    const o = hoy();
    expect(o.motion).toMatchObject({ state: "moored", speed: 0 });
    run(o, 600, { east: 0.5, north: 0 });
    expect([o.x, o.y]).toEqual([0, 0]);
    expect(velocityOf(o)).toEqual({ east: 0, north: 0 });
  });

  it("slipped, she lies a minute while her people make sail, then bears away and gathers way to her speed in about three", () => {
    const o = hoy();
    slip(o, 135, 4 * KNOT);
    run(o, 40);
    expect(o.motion!.speed).toBe(0);
    expect([o.x, o.y]).toEqual([0, 0]);
    run(o, 80); // two minutes after slipping: moving, not yet at her speed
    expect(o.motion!.speed).toBeGreaterThan(1 * KNOT);
    expect(o.motion!.speed).toBeLessThan(3 * KNOT);
    run(o, 120);
    expect(o.heading).toBeCloseTo(135, 0);
    expect(o.motion!.speed).toBeCloseTo(4 * KNOT, 3);
    const x0 = o.x, y0 = o.y;
    run(o, 600);
    // Ten minutes at 4 knots, SE: about 1235 m.
    expect(Math.hypot(o.x - x0, o.y - y0)).toBeCloseTo(4 * KNOT * 600, -1);
    expect(o.x - x0).toBeGreaterThan(0);
    expect(o.y - y0).toBeLessThan(0);
    const v = velocityOf(o);
    expect(Math.hypot(v.east, v.north)).toBeCloseTo(4 * KNOT, 3);
  });

  it("she is about 19 m long and 6 m in the beam, her masthead about 18 m above the water", () => {
    const o = hoy();
    expect(2 * (o.footprint.half + o.footprint.radius)).toBeCloseTo(19, 0);
    expect(2 * o.footprint.radius).toBeCloseTo(6, 0);
    expect(o.height).toBe(18);
  });

  it("under way, the current carries her as it carries the ship", () => {
    const a = hoy(), b = hoy();
    for (const o of [a, b]) { slip(o, 90, 4 * KNOT); run(o, 300); }
    run(a, 600);
    run(b, 600, { east: 0, north: 0.5 });
    expect(b.y - a.y).toBeCloseTo(300, 0);
  });

  it("lashed alongside, she goes where she is put; let go, she loses her way and lies to", () => {
    const o = hoy();
    slip(o, 90, 4 * KNOT);
    run(o, 300);
    lashTo(o);
    expect(o.motion!.state).toBe("lashed");
    run(o, 60);
    expect(o.motion!.speed).toBe(0); // the world moves her with the ship
    letGo(o);
    expect(o.motion!.state).toBe("lying to");
    const x = o.x;
    run(o, 300);
    expect(o.x).toBe(x);
  });

  it("buoys and boats have no motion", () => {
    expect(createObject("can", { id: "b", name: "b", x: 0, y: 0 }).motion).toBeUndefined();
  });
});

describe("she keeps her angle to the wind (the user's rule, 2026-12-05)", () => {
  it("slipped to stand 120 degrees off the wind, she follows a shift of the wind and keeps 120 degrees off it", () => {
    const o = hoy();
    slip(o, 165, 4 * KNOT, 120); // the wind from 045: her course 165
    for (let t = 0; t < 300; t += 0.5) stepMotion(o, 0.5, still, 45);
    expect(o.heading).toBeCloseTo(165, 0);
    for (let t = 0; t < 120; t += 0.5) stepMotion(o, 0.5, still, 75); // the wind veers 30 degrees
    expect(o.motion!.course).toBeCloseTo(195, 6);
    expect(o.heading).toBeCloseTo(195, 0);
  });

  it("with no angle to the wind (a vessel met on a set course) she keeps her compass course", () => {
    const o = hoy();
    slip(o, 165, 4 * KNOT);
    for (let t = 0; t < 300; t += 0.5) stepMotion(o, 0.5, still, 75);
    expect(o.heading).toBeCloseTo(165, 0);
  });
});

