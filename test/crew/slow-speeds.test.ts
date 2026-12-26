/**
 * Slow speeds (T222, the user's UAT, 2026-12-25: "I have ordered 4 knots, 3 knots, 2 knots and the speed doesn't seem to
 * go down as expected"). The master held a speed by shivering or backing whole sails, and in a brig with two masts that
 * took away the balance of the rest: her head went from her course with the wheel hard over, she came up into the wind
 * and gathered sternway, or bore away and gathered speed. Now he eases every sail alike.
 *
 * The bounds, and why: no sternway at all, for a ship making way on her course has none to make. Not more than a point
 * (11¼°) from her course, what a good helmsman allows her in a seaway. Within half a knot of the speed in four minutes
 * (a frigate in six, three times the brig's mass), and within three quarters of it from then on: the gusts of force 5
 * alone move her half a knot. The helm not hard over.
 */
import { describe, expect, it } from "vitest";
import { norm180, POINT } from "../../src/core/angles.ts";
import { toKnots } from "../../src/core/units.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { createWorld, ours, stepWorld, type GameEvent } from "../../src/orders/world.ts";
import { easedBrace } from "../../src/sailing/trim.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShipClass } from "../../src/ship/types.ts";

const FROM = 45, WIND = 16, FRESH = 21;
const NAMES = ["", "one", "two", "three", "four", "five"];

/** Plain sail (or `preset`) in the game's own gusty wind, settled five minutes, `off` degrees off the wind (+: it is on her starboard side); then each speed asked, ten minutes apart. */
function slowDown(cls: ShipClass, off: number, speeds: number[], kn = WIND, seed = 1, preset = "plain sail") {
  const course = (FROM - off + 360) % 360;
  const s = createSession(createWorld({ cls, name: "Test", preset, heading: course, speedKn: 5, wind: { from: FROM, kn }, seed, weatherliness: estimateWeatherliness(cls, "plain sail", kn) }), { autoPause: "off", seed });
  const w = s.clock.world, v = ours(w);
  const run = (seconds: number, each: (t: number, events: GameEvent[]) => void) => { const t0 = w.t; while (w.t - t0 < seconds) { const e = stepWorld(w) ?? []; each(w.t - t0, e); } };
  execute(s, `set course ${course}`);
  run(300, () => {});
  return speeds.map((kn) => {
    const reply = execute(s, `make ${NAMES[kn]} knots`).join(" ");
    const r = { kn, reply, from: toKnots(v.ship.u), least: Infinity, offCourse: 0, near: Infinity, later: [] as number[], hardOver: 0, events: [] as GameEvent[] };
    run(600, (t, e) => {
      const u = toKnots(v.ship.u);
      r.least = Math.min(r.least, u);
      r.offCourse = Math.max(r.offCourse, Math.abs(norm180(v.ship.heading - course)));
      if (Math.abs(u - kn) <= 0.5) r.near = Math.min(r.near, t);
      if (t > 360) r.later.push(u);
      if (Math.abs(v.ship.rudder) > 30) r.hardOver += 0.5;
      r.events.push(...e);
    });
    return r;
  });
}
const rms = (xs: number[], kn: number) => Math.sqrt(xs.reduce((a, x) => a + (x - kn) ** 2, 0) / xs.length);

describe("asked four knots, three and two from plain sail in sixteen knots of wind, she comes down to each and is held there", () => {
  for (const [cls, off, within] of [[ALBATROSS, 68, 240], [ALBATROSS, -68, 240], [ALBATROSS, 90, 240], [ALBATROSS, -90, 240], [ALBATROSS, 113, 240], [ALBATROSS, -113, 240], [APOLLO, 90, 360], [APOLLO, -90, 360]] as const) {
    it(`the ${cls.id}, the wind ${Math.abs(off)} degrees off her ${off > 0 ? "starboard" : "larboard"} bow`, () => {
      for (const r of slowDown(cls, off, [4, 3, 2])) {
        const what = `${r.kn} knots from ${r.from.toFixed(1)}`;
        expect(r.least, `${what}: sternway`).toBeGreaterThan(0.5);
        expect(r.offCourse, `${what}: off her course`).toBeLessThan(POINT);
        expect(r.near, `${what}: seconds to come to it`).toBeLessThan(within);
        expect(Math.max(...r.later.map((u) => Math.abs(u - r.kn))), `${what}: held`).toBeLessThan(0.85);
        expect(rms(r.later, r.kn), `${what}: held, on the whole`).toBeLessThan(0.5);
        expect(r.hardOver, `${what}: seconds with the wheel hard over`).toBeLessThan(20);
      }
    });
  }
});

describe("at the top of force 5, when a jib let shiver would split", () => {
  // The jib is eased only while it is still asleep, and the topsails as far as they will go. (Before, one sail that might
  // not shiver kept them all from it, and she ran on at eight knots, asked for four, and nobody spoke.)
  for (const [cls, off] of [[ALBATROSS, 90], [APOLLO, -113]] as const) {
    it(`the ${cls.id}, the wind ${Math.abs(off)} degrees off her ${off > 0 ? "starboard" : "larboard"} bow, comes down from five knots to three`, () => {
      const all = slowDown(cls, off, [5, 4, 3], FRESH);
      for (const r of all) {
        expect(r.least, `${r.kn} knots: sternway`).toBeGreaterThan(0.5);
        expect(r.offCourse, `${r.kn} knots: off her course`).toBeLessThan(POINT);
        expect(r.hardOver, `${r.kn} knots: seconds with the wheel hard over`).toBeLessThan(20);
        expect(r.near < Infinity || r.events.some((e) => e.type === "SpeedBeyond") || rms(r.later, r.kn) < 1.25, `${r.kn} knots: she is near it, or he says`).toBe(true);
      }
      expect(rms(all[2]!.later, 3), "three knots: held").toBeLessThan(0.5);
      expect(all[2]!.events.some((e) => e.type === "SailSplit")).toBe(false);
    });
  }
});

describe("asked for more again, the sheets let fly to slow her", () => {
  // Let fly, the fore-and-aft sails leave her only two thirds of her speed or so, with every yard full. He kept them flying till
  // nine tenths of it was asked, and she lay between the two, three quarters of a knot too slow, and nobody spoke.
  for (const seed of [1, 2]) {
    it(`the albatross, the wind a point abaft her beam (seed ${seed}): four knots, then five, and she makes five`, () => {
      const five = slowDown(ALBATROSS, 105, [4, 5, 3], 13, seed, "topsails")[1]!;
      expect(five.near).toBeLessThan(240);
      expect(rms(five.later, 5)).toBeLessThan(0.5);
    });
  }
});

describe("what he says of it", () => {
  const [four, three] = slowDown(ALBATROSS, 90, [4, 3]);
  it("told a speed well under hers, he says it will be some minutes and that he will report", () => {
    expect(four!.reply).toContain("She'll be a few minutes losing her way: I'll tell you when she's down to it.");
  });
  it("and reports when she is down to it, once, without stopping the game", () => {
    for (const r of [four!, three!]) {
      const told = r.events.filter((e) => e.type === "SpeedMade");
      expect(told.length).toBe(1);
      expect(told[0]).toMatchObject({ significance: 1, data: { kn: r.kn, down: true } });
    }
  });
});

describe("a sail eased (T222)", () => {
  const rig = ALBATROSS.rig;
  it("goes from where it draws best to where it lifts, by the share", () => {
    expect(easedBrace(rig, "square", 80, 45, 0)).toBe(45);
    expect(easedBrace(rig, "square", 80, 45, 1)).toBe(80);
    expect(easedBrace(rig, "square", 80, 45, 0.5)).toBeCloseTo(62.5, 9);
    expect(easedBrace(rig, "fore-aft", 80, 40, 0.5)).toBeCloseTo(60, 9);
    expect(easedBrace(rig, "fore-aft", -80, -40, 0.5)).toBeCloseTo(-60, 9);
  });
  it("a sheet goes no further than square off, and to leeward only", () => {
    expect(easedBrace(rig, "fore-aft", 130, 70, 1)).toBe(90);
    expect(easedBrace(rig, "fore-aft", -130, -70, 1)).toBe(-90);
  });
});
