/**
 * The gun captain's table (docs/design/fall-of-shot.md, F1): where his shot first grazes at each
 * elevation, worked out from the flight itself, so that a gun laid by it grazes where it was laid for.
 */
import { describe, expect, it } from "vitest";
import { grazeOf } from "../../src/ballistics/flight.ts";
import { gunnersElevation, gunnersGraze } from "../../src/ballistics/table.ts";
import { GUN_KINDS, SHOT_KINDS, type ShotKind } from "../../src/ship/guns.ts";

const YD = 0.9144;
const k = (id: string) => GUN_KINDS[id]!;

describe("the gun captain's table", () => {
  it("says where the shot grazes at an elevation, as the flight has it, within 1%", () => {
    for (const [id, h] of [["long-18", 2.6], ["carronade-32", 4.3], ["long-9", 4.1]] as const) {
      for (const e of [-2, 0, 1.3, 4, 8.6]) {
        expect(Math.abs(gunnersGraze(k(id), "round", e, h) / grazeOf(k(id), "round", e, h) - 1)).toBeLessThan(0.01);
      }
    }
  });

  it("lays every gun and shot so that it grazes within 2% of the range laid for", () => {
    for (const id of Object.keys(GUN_KINDS)) {
      for (const shot of SHOT_KINDS) {
        for (const yd of [150, 300, 500, 800]) {
          const r = yd * YD, top = gunnersGraze(k(id), shot, 12, 3);
          if (r > top) continue; // beyond its reach
          const e = gunnersElevation(k(id), shot, r, 3);
          expect(Math.abs(grazeOf(k(id), shot as ShotKind, e, 3) / r - 1), `${id} ${shot} ${yd} yd`).toBeLessThan(0.02);
        }
      }
    }
  });

  it("lays a 24-pounder carronade for 300 yards so that it grazes near 300, not short at about 220 as by the printed table", () => {
    const e = gunnersElevation(k("carronade-24"), "round", 300 * YD, 4.3);
    expect(e).toBeGreaterThan(0.5);
    expect(grazeOf(k("carronade-24"), "round", e, 4.3) / YD).toBeGreaterThan(290);
  });

  it("reads close under her side as a gun depressed, and beyond the gun's reach as its highest elevation", () => {
    expect(gunnersElevation(k("long-18"), "round", 30, 2.6)).toBeLessThan(-4);
    expect(gunnersElevation(k("carronade-24"), "round", 5000, 4.3)).toBeGreaterThanOrEqual(19.9);
  });

  it("is higher for a higher gun at the same elevation, and in between for a gun between two heights", () => {
    const g = (h: number) => gunnersGraze(k("long-18"), "round", 1, h);
    expect(g(4)).toBeGreaterThan(g(2));
    expect(g(3.25)).toBeGreaterThan(g(3));
    expect(g(3.25)).toBeLessThan(g(3.5));
  });
});
