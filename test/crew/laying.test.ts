/**
 * Laying a gun (docs/design/gunnery.md, model 3; D4): the gun's captain lays for the range he judges,
 * within what the carriage allows once the heel has tilted the deck. The low side's reach is cut short;
 * the high side fires over a close target.
 */
import { describe, expect, it } from "vitest";
import { correctionShare, DECK_AIM_M, firingLag, judgedRange, judgingSpread, lay, shotSpread } from "../../src/crew/laying.ts";
import { gunnersElevation as elevationFor, gunnersGraze as grazeRange } from "../../src/ballistics/table.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";

const L18 = GUN_KINDS["long-18"]!;
const H = 3;

describe("laying a gun", () => {
  it("lays a level ship's gun at the table's elevation for the range", () => {
    const l = lay(L18, "round", 1000, 0, H, "hull");
    expect(l.carriage).toBeCloseTo(elevationFor(L18, "round", 1000, H), 6);
    expect(l.elevation).toBeCloseTo(l.carriage, 6);
    expect(l.laid).toBeNull();
  });

  it("makes up the heel with the carriage: the low side raised more, the high side less", () => {
    const low = lay(L18, "round", 1000, -5, H, "hull"), high = lay(L18, "round", 1000, 5, H, "hull");
    expect(low.carriage).toBeCloseTo(high.carriage + 10, 6);
    expect(low.elevation).toBeCloseTo(high.elevation, 6);
  });

  it("cannot reach a far target from the low side when the heel takes more than the carriage gives", () => {
    const l = lay(L18, "round", 2000, -8, H, "hull");
    expect(l.laid).toBe("short");
    expect(l.carriage).toBe(L18.elevation.up);
    expect(grazeRange(L18, "round", l.elevation, H)).toBeLessThan(1200);
    expect(lay(L18, "round", 2000, 8, H, "hull").laid).toBeNull(); // the high side reaches
  });

  it("fires over a close target from the high side, the carriage depressed as far as it goes", () => {
    const l = lay(L18, "round", 150, 8, H, "hull");
    expect(l.laid).toBe("over");
    expect(l.carriage).toBe(-L18.elevation.down);
    expect(grazeRange(L18, "round", l.elevation, H)).toBeGreaterThan(300);
    expect(lay(L18, "round", 150, -8, H, "hull").laid).toBeNull(); // the low side bears on her hull
  });

  it("lays higher for her rigging than for her hull", () => {
    expect(lay(L18, "round", 500, 0, H, "rigging").elevation).toBeGreaterThan(lay(L18, "round", 500, 0, H, "hull").elevation);
  });

  it("judges the range with an error that grows with the range, smaller for a crack crew", () => {
    expect(judgedRange(1000, 0.5, 0)).toBe(1000);
    const spread = (r: number, skill: number) => Math.abs(judgedRange(r, skill, 1) - r) / r;
    expect(spread(2000, 0.5)).toBeGreaterThan(spread(500, 0.5));
    expect(spread(1000, 1)).toBeLessThan(spread(1000, 0.5));
  });

  it("fires early or late in the roll by a fraction of a second, less for a crack crew", () => {
    expect(firingLag(1)).toBeLessThan(firingLag(0.5));
    expect(firingLag(0.5)).toBeLessThan(firingLag(0));
    expect(firingLag(0.5)).toBeGreaterThan(0.2);
    expect(firingLag(0.5)).toBeLessThan(1.5);
  });

  it("lays round shot for the hull between wind and water, and grape and canister at her upper works, where her people are", () => {
    const k = GUN_KINDS["long-18"]!;
    expect(lay(k, "round", 150, 0, 2.6, "hull").wanted).toBeCloseTo(elevationFor(k, "round", 150, 2.6), 9);
    for (const shot of ["grape", "canister"] as const) {
      expect(lay(k, shot, 150, 0, 2.6, "hull").wanted).toBeCloseTo(elevationFor(k, shot, 150, 2.6) + (Math.atan(DECK_AIM_M / 150) * 180) / Math.PI, 9);
    }
  });
});

/**
 * Close aboard, a gun captain's pointing counts (D6, at Broke's mark): part of each shot's spread is
 * the gun's own (the ball loose in its bore), part his pointing, which drill narrows; and he weighs a
 * shot's fall against his own judgement of the range, so that close aboard, where one shot's own
 * scatter is more than his misjudged range, he takes less from it than far off.
 */
describe("pointing, and weighing the fall", () => {
  it("leaves an average crew's spread as it was, and narrows a crack crew's and widens a raw one's", () => {
    expect(shotSpread(0.5).line).toBeCloseTo(0.5, 2);
    expect(shotSpread(0.5).elevation).toBeCloseTo(0.3, 2);
    for (const k of ["line", "elevation"] as const) {
      expect(shotSpread(1)[k]).toBeLessThan(shotSpread(0.5)[k]);
      expect(shotSpread(0)[k]).toBeGreaterThan(shotSpread(0.5)[k]);
    }
  });

  it("measures his misjudgement of the range as judgedRange draws it", () => {
    expect(judgingSpread(1000, 0.5)).toBeCloseTo(judgedRange(1000, 0.5, 1) - 1000, 9);
  });

  it("takes little from one fall where a shot's own scatter outweighs his misjudged range, much where it does not", () => {
    expect(correctionShare(1, 0, 10, 40)).toBeLessThan(0.15);
    expect(correctionShare(1, 0, 120, 40)).toBeGreaterThan(0.8);
  });

  it("takes less as a raw crew, and less with each fall seen, never below 0.15 unless it took less at first", () => {
    expect(correctionShare(0, 0, 120, 40)).toBeLessThan(correctionShare(1, 0, 120, 40));
    expect(correctionShare(1, 3, 120, 40)).toBeLessThan(correctionShare(1, 0, 120, 40));
    expect(correctionShare(1, 50, 120, 40)).toBe(0.15);
    expect(correctionShare(1, 50, 10, 40)).toBeCloseTo(correctionShare(1, 0, 10, 40), 9);
  });
});
