import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { levelsOf, mastAt, standingRigging } from "../../tools/deck/src/rigging.ts";
import { hangingSpars, leftStanding, stands, stumpOf } from "../../tools/deck/src/fine/wreck.ts";

const shape = shapeOf(ALBATROSS), fore = shape.masts.find((m) => m.id === "fore")!, main = shape.masts.find((m) => m.id === "main")!, F = levelsOf(shape, fore), M = levelsOf(shape, main);

describe("a topmast shot away, in the new view", () => {
  it("leaves the lower mast to its cap, and all of the other mast", () => {
    expect(stumpOf(shape, "fore", [])).toBe(Infinity); expect(stumpOf(shape, "fore", ["fore-top", "fore-topgallant"])).toBeCloseTo(fore.tops[0]!); expect(stumpOf(shape, "fore", ["fore-topgallant"])).toBeCloseTo(fore.tops[1]!); expect(stumpOf(shape, "main", ["fore-top"])).toBe(Infinity);
  });
  it("leaves nothing standing on what is gone: not the lookout, nor the crosstrees he stood on", () => {
    const lost = ["fore-top"], at = (m: typeof fore, z: number): [number, number, number] => [mastAt(shape, m, z) - 0.3, 0.6, z];
    expect(stands(shape, lost, at(fore, F.crosstrees!))).toBe(false); expect(stands(shape, lost, at(fore, F.top!))).toBe(true); expect(stands(shape, lost, at(main, M.crosstrees!))).toBe(true);
  });
  it("takes down the rigging made fast to it, and no other", () => {
    const { lines } = standingRigging(shape), left = leftStanding(shape, lines, ["fore-top"]);
    const top = Math.max(...left.filter((p) => Math.abs(p[0] - fore.x) < 2).map((p) => p[2])); expect(top).toBeLessThan(fore.tops[0]! + 0.2);
    expect(left.length).toBeLessThan(lines.length); expect(left.length).toBeGreaterThan(lines.length * 0.5); expect(left.length % 2).toBe(0); expect(leftStanding(shape, lines, [])).toEqual(lines);
    expect(Math.max(...left.map((p) => p[2]))).toBeCloseTo(Math.max(...lines.map((p) => p[2])), 0);
  });
  it("hangs by its rigging to leeward of the stump, over the side, and out of the water", () => {
    for (const side of [1, -1] as const) {
      const g = hangingSpars(shape, "fore", ["fore-top", "fore-topgallant"], side); g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g);
      expect(box.max.y).toBeLessThan(fore.tops[0]! + 1.5); expect(box.min.y).toBeGreaterThan(-2); expect(side * (box.max.z + box.min.z)).toBeGreaterThan(2);
    }
  });
});
