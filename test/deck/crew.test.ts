/**
 * The people on deck (docs/design/the-deck-drawn.md, model 8): who stands where, and the user's bonus:
 * when the captain's eye rests on one bearing, the men in his way step aside so he can see the sea.
 */
import { describe, expect, it } from "vitest";
import { shapeOf } from "../../src/ship/shape.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { SIT_ON_DECK, asideOf, clearOfCaptain, crewPosts, crouches, crouchStep, deckAt, dwellStep, offGaze, roomAt, stepsAside, walk, CAPTAIN_ROOM, CROUCH, DWELL, GAZE_HALF, STEP_SPEED } from "../../tools/deck/src/crew.ts";
import { KEPT } from "../../tools/deck/src/melee.ts";
import { stationAt } from "../../tools/deck/src/stations.ts";

describe("the people on deck", () => {
  const frigate = shapeOf(APOLLO), brig = shapeOf(ALBATROSS);

  it("mans the wheel with two helmsmen who keep their places, and puts the officer of the watch on the weather side", () => {
    for (const weather of [1, -1] as const) {
      const posts = crewPosts(frigate, weather, false);
      const helm = posts.filter((p) => p.role === "helmsman");
      expect(helm).toHaveLength(2);
      expect(helm.every((p) => p.fixed)).toBe(true);
      expect(Math.sign(posts.find((p) => p.role === "officer")!.y)).toBe(weather);
    }
  });

  it("has the men brought off a beach sit by the bulwarks between the guns, no more than there is room for, and clears them below at quarters (T252)", () => {
    const sat = (n: number, quarters = false) => crewPosts(brig, 1, quarters, n).filter((p) => p.sits);
    expect(sat(0)).toEqual([]);
    expect(sat(6)).toHaveLength(6);
    const all = sat(60);
    expect(all.length).toBeGreaterThan(9); expect(all.length).toBeLessThanOrEqual(SIT_ON_DECK);
    for (const p of all) {
      expect(Math.min(...brig.guns.filter((g) => Math.sign(g.y) === Math.sign(p.y)).map((g) => Math.abs(g.x - p.x)))).toBeGreaterThan(0.6);
      expect(Math.hypot(p.x - stationAt(brig, 1, 2).x, p.y - stationAt(brig, 1, 2).y)).toBeGreaterThan(CAPTAIN_ROOM);
    }
    // Those already sat down keep their places as more come up the side.
    expect(all.slice(0, 6)).toEqual(sat(6));
    expect(sat(60, true)).toEqual([]);
  });

  it("leaves the deck to a fight on it, but for the helmsmen, the officers and the lookouts, and in the other ship but for her lookouts (B9)", () => {
    expect(new Set(crewPosts(brig, 1, true, 0, "ours").map((p) => p.role))).toEqual(new Set(["helmsman", "master", "officer", "midshipman", "lookout"]));
    expect(crewPosts(brig, 1, true, 0, "ours").filter((p) => p.role !== "lookout")).toHaveLength(KEPT);
    expect(new Set(crewPosts(brig, 1, false, 0, "hers").map((p) => p.role))).toEqual(new Set(["lookout"]));
  });

  it("keeps the captain's room: no man stands within reach of him at any of his places, and none off her deck (T29)", () => {
    for (const shape of [frigate, brig]) for (const station of [0, 1, 2, 3]) {
      const eye = stationAt(shape, station, 2);
      for (const p of crewPosts(shape, station === 1 ? 1 : -1, true)) {
        if (p.fixed) continue;
        const at = clearOfCaptain(shape, p, eye.x, eye.y);
        expect(Math.hypot(at.x - eye.x, at.y - eye.y), `${p.id} at station ${station}`).toBeGreaterThanOrEqual(CAPTAIN_ROOM - 1e-6);
        expect(Math.abs(at.y), p.id).toBeLessThanOrEqual(roomAt(shape, at.x) + 1e-9);
        // A man already clear stays where he is; one moved is not moved off her deck (the outline's ends).
        if (Math.hypot(p.x - eye.x, p.y - eye.y) >= CAPTAIN_ROOM) { expect(at).toEqual({ x: p.x, y: p.y }); continue; }
        const xs = shape.hull.outline.map((q) => q[0]);
        expect(at.x, p.id).toBeGreaterThan(Math.min(...xs));
        expect(at.x, p.id).toBeLessThan(Math.max(...xs));
      }
    }
  });

  it("puts the officer of the watch and the midshipman forward of the captain and inboard of him, not in his gaze ahead (T29)", () => {
    for (const shape of [frigate, brig]) for (const weather of [1, -1] as const) {
      const eye = stationAt(shape, weather > 0 ? 1 : 0, 2), posts = crewPosts(shape, weather, true);
      for (const role of ["officer", "midshipman"] as const) {
        const p = posts.find((x) => x.role === role)!;
        expect(p.x, role).toBeGreaterThan(eye.x + 2);
        expect(offGaze(eye.x, eye.y, 0, p.x, p.y).angle, `${shape.hull.lwl} m ${role}`).toBeGreaterThanOrEqual(15);
      }
    }
  });

  it("stands everyone on a deck inside her bulwarks, and the lookouts aloft", () => {
    for (const shape of [frigate, brig]) {
      for (const p of crewPosts(shape, 1, true)) {
        if (p.role === "lookout") { expect(p.z).toBeGreaterThan(20); continue; }
        expect(Math.abs(p.y), p.id).toBeLessThanOrEqual(roomAt(shape, p.x) + 1e-9);
        expect(p.z, p.id).toBeCloseTo(p.role === "gunner" ? shape.guns[Number(p.id.split("-")[1])]!.deck : deckAt(shape, p.x), 6);
      }
    }
  });

  it("brings the guns' crews to quarters, and carries no one in an open boat", () => {
    expect(crewPosts(frigate, 1, true).filter((p) => p.role === "gunner")).toHaveLength(2 * frigate.guns.length);
    expect(crewPosts(frigate, 1, false).filter((p) => p.role === "gunner")).toHaveLength(0);
    expect(crewPosts(shapeOf(CUTTER), 1, false)).toHaveLength(0);
  });

  it("keeps the guns' crews at their guns when the captain's eye rests on them; the waist, the marines and the officer still step aside (the user's UAT, 2026-12-17)", () => {
    const posts = crewPosts(frigate, 1, true);
    expect(posts.filter((p) => p.role === "gunner").every((p) => !stepsAside(p))).toBe(true);
    expect(posts.filter((p) => p.role === "helmsman").every((p) => !stepsAside(p))).toBe(true);
    for (const role of ["hand", "marine", "officer"] as const) expect(posts.filter((p) => p.role === role).some(stepsAside), role).toBe(true);
    // They still keep the captain's room (T29): that is not the same as stepping out of his gaze.
    expect(posts.filter((p) => p.role === "gunner").every((p) => !p.fixed)).toBe(true);
  });

  it("names each gun crew's gun, by its id in her armament", () => {
    const gunners = crewPosts(brig, 1, true).filter((p) => p.role === "gunner");
    for (const p of gunners) expect(p.gun, p.id).toBe(brig.guns[Number(p.id.split("-")[1])]!.id);
    expect(crewPosts(brig, 1, true).filter((p) => p.role !== "gunner").every((p) => p.gun === undefined)).toBe(true);
  });

  it("crouches a gun crew in the captain's line of sight while his eye rests there, and not while they work the gun (T142)", () => {
    const eye = stationAt(brig, 1, 2), posts = crewPosts(brig, 1, true);
    // Dead ahead from the weather side of her quarterdeck: the weather guns' crews forward of him stand in the line.
    const inLine = posts.filter((p) => p.role === "gunner" && asideOf(brig, p, eye.x, eye.y, 0) !== null);
    expect(inLine.length).toBeGreaterThan(2);
    const p = inLine[0]!;
    expect(crouches(brig, p, eye.x, eye.y, 0, DWELL, false)).toBe(true);
    // Not until the eye has rested; not while the crew work the gun; not a man out of the line, nor one who is no gunner.
    expect(crouches(brig, p, eye.x, eye.y, 0, DWELL / 2, false)).toBe(false);
    expect(crouches(brig, p, eye.x, eye.y, 0, DWELL, true)).toBe(false);
    expect(crouches(brig, p, eye.x, eye.y, 90, DWELL, false)).toBe(false);
    const hand = posts.find((q) => q.role === "hand")!;
    expect(crouches(brig, { ...hand, x: p.x, y: p.y }, eye.x, eye.y, 0, DWELL, false)).toBe(false);
  });

  it("goes down and comes up again in about a third of a second, never past crouched or standing", () => {
    expect(CROUCH).toBeGreaterThan(0.45);
    expect(CROUCH).toBeLessThan(0.65);
    let low = 0;
    for (let i = 0; i < 4; i++) low = crouchStep(low, true, 0.1);
    expect(low).toBe(1);
    expect(crouchStep(0.5, false, 0.1)).toBeLessThan(0.5);
    expect(crouchStep(0.1, false, 1)).toBe(0);
  });

  it("measures a man's angle off the gaze", () => {
    expect(offGaze(0, 0, 0, 10, 0)).toEqual({ angle: 0, dist: 10 });
    expect(offGaze(0, 0, 90, 0, 10).angle).toBeCloseTo(0, 9);
    expect(offGaze(0, 0, 0, 10, 10).angle).toBeCloseTo(45, 9);
  });

  it("moves a man in the captain's way square across his gaze, clear of it, to the nearer side", () => {
    const p = { id: "x", role: "hand" as const, x: 0, y: 0.3, z: frigate.hull.deck, facing: 0, fixed: false };
    const to = asideOf(frigate, p, -15, 0, 0)!;
    expect(to).not.toBeNull();
    expect(to.y).toBeGreaterThan(0.3);
    expect(offGaze(-15, 0, 0, to.x, to.y).angle).toBeGreaterThan(GAZE_HALF);
    expect(Math.abs(to.y)).toBeLessThanOrEqual(roomAt(frigate, to.x));
    // Not in the way: abaft the eye, or well off the gaze.
    expect(asideOf(frigate, { ...p, x: -20 }, -15, 0, 0)).toBeNull();
    expect(asideOf(frigate, { ...p, y: 5 }, -15, 0, 0)).toBeNull();
  });

  it("steps to the far side when the near bulwark leaves no room", () => {
    const room = roomAt(frigate, 0);
    const p = { id: "x", role: "hand" as const, x: 0, y: room - 0.2, z: frigate.hull.deck, facing: 0, fixed: false };
    // Looking along her side from aft, close to it: the man between him and the bow.
    const to = asideOf(frigate, p, -10, room - 0.3, 0)!;
    expect(Math.abs(to.y)).toBeLessThanOrEqual(room + 1e-9);
    expect(to.y).toBeLessThan(p.y);
  });

  it("walks a man at a steady pace, and stops when he is there", () => {
    const a = walk({ x: 0, y: 0 }, { x: 0, y: 3 }, 1);
    expect(a.y).toBeCloseTo(STEP_SPEED, 9);
    expect(a.moving).toBe(true);
    expect(walk({ x: 0, y: 0 }, { x: 0, y: 0.1 }, 1)).toEqual({ x: 0, y: 0.1, moving: false });
  });

  it("counts how long the gaze has rested: a small drift keeps the count, a look elsewhere starts it again", () => {
    let s = { gaze: 10, held: 0 };
    s = dwellStep(s, 11, 1);
    s = dwellStep(s, 9.5, 1);
    expect(s.held).toBe(2);
    expect(s.held).toBeGreaterThan(DWELL);
    s = dwellStep(s, 40, 0.1);
    expect(s).toEqual({ gaze: 40, held: 0 });
  });
});
