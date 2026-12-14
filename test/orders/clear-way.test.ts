/**
 * Steering round a vessel in the way (src/orders/clear-way.ts): a vessel making way is passed astern,
 * never raced for her bow; ahead of her only a cable or more ahead (tickets.md, T39). One lying still is
 * passed on the side chosen, as before (T23).
 */
import { describe, expect, it } from "vitest";
import { knots } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { PASS_CLEAR, roundVessels, type Clearing } from "../../src/orders/clear-way.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

/**
 * The sloop on 090 at `kn` knots, and the Deux Frères standing in for a boat (she sees the truth) at `ahead`
 * and `out` metres from the sloop's centre in the sloop's frame (out: to starboard), steering at a knot and a
 * half for `aim`, given in the same frame. Everyone else far away.
 */
function scene(kn: number, ahead: number, out: number, aim: [number, number]): { w: World; me: Vessel; boat: Vessel; aim: { x: number; y: number } } {
  const w = createFirstCommand(6);
  const me = ours(w), boat = w.ships.find((v) => v.id === "deux-freres")!;
  for (const v of w.ships) if (v !== me && v !== boat) v.ship.x += 100_000;
  Object.assign(me.ship, { x: 0, y: 0, heading: 90, u: knots(kn), v: 0 });
  const at = bodyToWorld(me.ship, ahead, out);
  Object.assign(boat.ship, { x: at.x, y: at.y, heading: 90, u: knots(1.5), v: 0 });
  boat.known = undefined;
  return { w, me, boat, aim: bodyToWorld(me.ship, aim[0], aim[1]) };
}

/** A point in the sloop's frame: metres ahead of her centre and to starboard. */
function frame(me: Vessel, p: { x: number; y: number }): { ahead: number; out: number } {
  const h = (me.ship.heading * Math.PI) / 180, dx = p.x - me.ship.x, dy = p.y - me.ship.y;
  return { ahead: dx * Math.sin(h) + dy * Math.cos(h), out: dx * Math.cos(h) - dy * Math.sin(h) };
}

describe("passing a vessel in the way (T39)", () => {
  it("bears away out and aft from a ship making way beside her, never for a point that keeps pace with her", () => {
    // The UAT: the cutter on the sloop's larboard bow, the sloop at her own speed, her prize on the sloop's far side.
    const { w, me, boat, aim } = scene(3, 20, -27, [-100, 500]);
    const p = roundVessels(w, boat, aim, [], {});
    expect(p).not.toBeNull();
    const f = frame(me, p!), half = me.cls.hull.lwl / 2;
    expect(f.ahead).toBeLessThan(20); // aft of where she is
    expect(f.out).toBeLessThanOrEqual(-(me.cls.hull.beam / 2 + PASS_CLEAR)); // and out on the side she is on
    expect(f.ahead).toBeGreaterThan(-half - 3 * PASS_CLEAR);
  });

  it("once out on her beam, runs down outside her to her quarter, abaft her stern", () => {
    const { w, me, boat, aim } = scene(3, 0, -60, [-100, 500]);
    const p = roundVessels(w, boat, aim, [], {});
    expect(p).not.toBeNull();
    const f = frame(me, p!);
    expect(f.ahead).toBeLessThanOrEqual(-me.cls.hull.lwl / 2);
    expect(f.out).toBeLessThan(-me.cls.hull.beam / 2 - PASS_CLEAR + 1);
  });

  it("crosses ahead of a ship making way only a cable or more ahead of her", () => {
    // Crossing her track about 500 m ahead of her: the way is clear.
    const far = scene(3, 600, -100, [600, 400]);
    expect(roundVessels(far.w, far.boat, far.aim, [], {})).toBeNull();
    // Crossing it about 20 m ahead of her: she goes under her stern instead.
    const near = scene(3, 120, -100, [120, 400]);
    const p = roundVessels(near.w, near.boat, near.aim, [], {});
    expect(p).not.toBeNull();
    expect(frame(near.me, p!).ahead).toBeLessThan(120);
    expect(frame(near.me, p!).out).toBeLessThan(0);
  });

  it("keeps the side she chose from one step to the next", () => {
    const { w, me, boat, aim } = scene(3, 20, -27, [-100, 500]);
    const memo: Clearing = {};
    roundVessels(w, boat, aim, [], memo);
    expect(memo.clearing).toEqual({ vessel: me.id, side: -1, astern: true });
  });

  it("takes the side of her hull the boat is on by her head, not by her track (T47)", () => {
    // The sloop gathering way with leeway, her track some 30 degrees to starboard of her head; the boat on her
    // starboard bow by her hull, though to larboard of her track. Her prize lies astern of the sloop.
    const { w, me, boat, aim } = scene(1.5, 40, 12, [-300, 0]);
    me.ship.v = knots(0.9);
    const memo: Clearing = {};
    const p = roundVessels(w, boat, aim, [], memo);
    expect(p).not.toBeNull();
    expect(memo.clearing?.side).toBe(1);
    expect(frame(me, p!).out).toBeGreaterThan(12); // out on the starboard side she is on, never across the stem
  });

  it("chooses the side again when the vessel she was passing on his own track's side gathers way (T47)", () => {
    // Kept from when the sloop lay still: larboard of the boat's track. Now she makes way, and the boat is on her
    // starboard bow: she passes astern of her on that side.
    const { w, me, boat, aim } = scene(3, 20, 27, [-100, -500]);
    const memo: Clearing = { clearing: { vessel: me.id, side: -1 } };
    const p = roundVessels(w, boat, aim, [], memo);
    expect(memo.clearing).toEqual({ vessel: me.id, side: 1, astern: true });
    expect(frame(me, p!).out).toBeGreaterThan(27);
  });

  it("passes a vessel lying still on the side chosen, as before", () => {
    const { w, me, boat, aim } = scene(0, 0, -200, [0, 400]);
    const p = roundVessels(w, boat, aim, [], {});
    expect(p).not.toBeNull();
    const need = me.cls.hull.lwl / 2 + boat.cls.hull.beam / 2 + PASS_CLEAR;
    expect(Math.hypot(p!.x - me.ship.x, p!.y - me.ship.y)).toBeCloseTo(need, 0);
  });
});
