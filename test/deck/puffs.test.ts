/**
 * The guns' smoke (docs/design/the-deck-drawn.md, "As built"): a flash and a puff where a gun fires,
 * decoration only: thin, short-lived, drifting downwind. It hides nothing.
 */
import { describe, expect, it } from "vitest";
import { muzzleOf, puffAt, PUFF_LIFE } from "../../tools/deck/src/puffs.ts";

describe("the guns' smoke", () => {
  it("flashes for an instant, then billows out, rises a little and drifts downwind as it thins", () => {
    expect(puffAt(0.05, 5).flash).toBeGreaterThan(0.5);
    expect(puffAt(0.5, 5).flash).toBe(0);
    expect(puffAt(4, 5).radius).toBeGreaterThan(puffAt(1, 5).radius);
    expect(puffAt(4, 5).drift).toBeGreaterThan(puffAt(1, 5).drift);
    expect(puffAt(4, 8).drift).toBeGreaterThan(puffAt(4, 2).drift);
    expect(puffAt(4, 5).rise).toBeGreaterThan(0);
  });

  it("is never thick enough to hide what is behind it, and is gone by the end of its life", () => {
    for (let a = 0; a < PUFF_LIFE; a += 0.25) expect(puffAt(a, 5).opacity).toBeLessThanOrEqual(0.5);
    expect(puffAt(PUFF_LIFE, 5).opacity).toBe(0);
  });

  it("puts the puff at the side of the ship the ball came from, toward the ball, or where the ball was first seen", () => {
    const ships = [{ dx: 0, dy: 0, half: 6 }, { dx: 500, dy: 0, half: 5 }];
    // A ball first seen 40 m east of our ship: fired from our starboard (east) side.
    const ours = muzzleOf({ dx: 40, dy: 0 }, ships)!;
    expect(ours.dx).toBeCloseTo(6.6, 6);
    expect(ours.dy).toBeCloseTo(0, 6);
    // First seen 30 m west of the other ship: fired from her side facing it.
    const hers = muzzleOf({ dx: 470, dy: 0 }, ships)!;
    expect(hers.dx).toBeCloseTo(500 - 5.5, 6);
    // A ship's length counts when her heading is known: a ball first seen 60 m north of a ship 42 m long
    // heading north came from her bow chasers, at her stem; one seen 60 m south, from her stern.
    const long = [{ dx: 0, dy: 0, half: 6, length: 42, heading: 0 }];
    const bow = muzzleOf({ dx: 0, dy: 60 }, long);
    expect(bow.dy).toBeCloseTo(21 * 1.1, 1);
    expect(muzzleOf({ dx: 0, dy: -60 }, long).dy).toBeCloseTo(-21 * 1.1, 1);
    // Abeam she is as broad as before.
    expect(muzzleOf({ dx: 40, dy: 0 }, long).dx).toBeCloseTo(6.6, 6);
    // Far from any ship: where it was first seen.
    expect(muzzleOf({ dx: 250, dy: 300 }, ships)).toEqual({ dx: 250, dy: 300 });
  });
});
