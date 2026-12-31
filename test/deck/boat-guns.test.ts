/** The guns in a boat of ours, as both views of the deck draw them (tools/deck/src/boat-guns3d.ts, T292). */
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { boatGunsKit, newRounds } from "../../tools/deck/src/boat-guns3d.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { shapeOf } from "../../src/ship/shape.ts";

const HULL = shapeOf(CUTTER).hull;
/** Everything drawn of them: how far it goes forward and aft, up and down, and to either side (m). */
function extent(guns: { carronade?: true; swivels?: number }): THREE.Box3 {
  const all = new THREE.Box3();
  for (const [, g] of boatGunsKit(HULL, guns).merged()) { g.computeBoundingBox(); all.union(g.boundingBox!); }
  return all;
}

describe("the boats' guns drawn", () => {
  it("nothing where there are none", () => expect([...boatGunsKit(HULL, {}).merged()]).toHaveLength(0));
  it("the carronade lies fore and aft in her bow, looking over the stem, and no wider than she is", () => {
    const b = extent({ carronade: true });
    expect(b.min.x).toBeGreaterThan(HULL.lwl * 0.1);
    expect(b.max.x).toBeGreaterThan(HULL.lwl * 0.4);
    expect(b.max.x).toBeLessThan(HULL.lwl * 0.6);
    expect(b.max.z).toBeLessThan(HULL.beam / 2);
    expect(b.max.z).toBeCloseTo(-b.min.z, 1);
    expect(b.max.y).toBeGreaterThan(HULL.rail);
  });
  it("a swivel stands on each rail, above it", () => {
    const b = extent({ swivels: 2 });
    expect(b.max.z).toBeGreaterThan(HULL.beam * 0.35);
    expect(b.min.z).toBeLessThan(-HULL.beam * 0.35);
    expect(b.max.y).toBeGreaterThan(HULL.rail + 0.2);
  });
  it("the sloop carries them in the launch and the cutter, and none in the jolly boat", () => {
    expect(ALBATROSS.boats!.map((b) => [b.id, !!b.carronade, b.swivels ?? 0])).toEqual([["launch", true, 2], ["first-cutter", false, 2], ["jolly-boat", false, 0]]);
  });
  it("each round is shown and heard once, though it is told of in many frames", () => {
    const told = new Set<string>(), s = { t: 100, gun: "carronade" as const, dx: 900, dy: 0, heading: 180, flash: true };
    expect(newRounds(told, [s])).toEqual([s]);
    expect(newRounds(told, [s, { ...s, t: 101, gun: "swivel" as const }])).toHaveLength(1);
    expect(newRounds(told, undefined)).toEqual([]);
  });
});
