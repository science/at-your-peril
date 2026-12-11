import { describe, expect, it } from "vitest";
import { env, frigate, run, toKnots } from "./support.ts";

describe("a pull from outside her, a tow line's (towing.md, model 1)", () => {
  // Wind from the north, force 4; she reaches west, the wind on her starboard beam.
  const e = env(0, 13);

  it("leaves her as she was with no pull", () => {
    const a = frigate("topsails", 270, 6), b = frigate("topsails", 270, 6);
    b.pulled = { fx: 0, fy: 0, x: -20, y: 0 };
    run(a, e, 60);
    run(b, e, 60);
    expect(b.u).toBe(a.u);
    expect(b.heading).toBe(a.heading);
  });

  it("a pull astern, at her stern, slows her; a pull to the south at her stern swings her stern south", () => {
    const clear = frigate("topsails", 270, 6), towing = frigate("topsails", 270, 6);
    towing.pulled = { fx: 60_000, fy: 0, x: -20, y: 0 }; // east, dead astern of her heading west
    run(clear, e, 60, { holdHeading: true });
    run(towing, e, 60, { holdHeading: true });
    expect(toKnots(towing.u)).toBeLessThan(toKnots(clear.u) - 0.5);
    // Free to turn, pulled south at her stern: her stern goes south, her head north, to starboard.
    const a = frigate("topsails", 270, 6), b = frigate("topsails", 270, 6);
    b.pulled = { fx: 0, fy: -40_000, x: -20, y: 0 };
    run(a, e, 20);
    run(b, e, 20);
    const turn = (h: number) => ((h - 270 + 540) % 360) - 180;
    expect(turn(b.heading) - turn(a.heading)).toBeGreaterThan(3);
  });
});
