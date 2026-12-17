import { describe, expect, it } from "vitest";
import { env, frigate, run, toKnots } from "./support.ts";

describe("pulls from outside her, a tow line's or a cable's (towing.md, model 1; anchoring.md, M1)", () => {
  // Wind from the north, force 4; she reaches west, the wind on her starboard beam.
  const e = env(0, 13);

  it("leaves her as she was with no pull", () => {
    const a = frigate("topsails", 270, 6), b = frigate("topsails", 270, 6);
    b.pulls = [{ from: "tow", fx: 0, fy: 0, x: -20, y: 0 }];
    run(a, e, 60);
    run(b, e, 60);
    expect(b.u).toBe(a.u);
    expect(b.heading).toBe(a.heading);
  });

  it("a pull astern, at her stern, slows her; a pull to the south at her stern swings her stern south", () => {
    const clear = frigate("topsails", 270, 6), towing = frigate("topsails", 270, 6);
    towing.pulls = [{ from: "tow", fx: 60_000, fy: 0, x: -20, y: 0 }]; // east, dead astern of her heading west
    run(clear, e, 60, { holdHeading: true });
    run(towing, e, 60, { holdHeading: true });
    expect(toKnots(towing.u)).toBeLessThan(toKnots(clear.u) - 0.5);
    // Free to turn, pulled south at her stern: her stern goes south, her head north, to starboard.
    const a = frigate("topsails", 270, 6), b = frigate("topsails", 270, 6);
    b.pulls = [{ from: "tow", fx: 0, fy: -40_000, x: -20, y: 0 }];
    run(a, e, 20);
    run(b, e, 20);
    const turn = (h: number) => ((h - 270 + 540) % 360) - 180;
    expect(turn(b.heading) - turn(a.heading)).toBeGreaterThan(3);
  });

  it("sums every pull on her: two halves at one point act as the whole, and opposite pulls cancel", () => {
    const whole = frigate("topsails", 270, 6), halves = frigate("topsails", 270, 6);
    whole.pulls = [{ from: "tow", fx: 60_000, fy: -20_000, x: -20, y: 0 }];
    halves.pulls = [{ from: "tow", fx: 30_000, fy: -10_000, x: -20, y: 0 }, { from: "cable", fx: 30_000, fy: -10_000, x: -20, y: 0 }];
    run(whole, e, 60);
    run(halves, e, 60);
    expect(halves.u).toBeCloseTo(whole.u, 6);
    expect(halves.heading).toBeCloseTo(whole.heading, 6);
    const free = frigate("topsails", 270, 6), held = frigate("topsails", 270, 6);
    held.pulls = [{ from: "tow", fx: 50_000, fy: 0, x: 20, y: 0 }, { from: "cable", fx: -50_000, fy: 0, x: 20, y: 0 }];
    run(free, e, 60);
    run(held, e, 60);
    expect(held.u).toBeCloseTo(free.u, 6);
    expect(held.heading).toBeCloseTo(free.heading, 6);
  });
});
