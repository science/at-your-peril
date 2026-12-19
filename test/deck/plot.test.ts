/**
 * The glass study's plot (tools/deck/src/plot.ts; T118, the user's UAT and interview, 2026-12-19): how she and we
 * stand when a study comes in, bow up as the wind dial is: both ships with course arrows by speed, where we come
 * nearest on present courses, and the course to meet her at our present speed. From the captain's knowledge only:
 * her course and speed as studied, her bearing and judged range, ours by the compass and the log.
 */
import { describe, expect, it } from "vitest";
import { distanceWords, studyPlot, type PlotInput } from "../../tools/deck/src/plot.ts";

const R = 40;
const len = (p: { x: number; y: number }) => Math.hypot(p.x, p.y);
const base: PlotInput = { ourHeading: 0, ourKn: 4, bearing: 0, rangeNm: 1, herCourse: 180, herKn: 4 };

describe("the study's plot", () => {
  it("meets her head on: nearest under a cable when the mile between is run at eight knots, the meeting dead ahead", () => {
    const p = studyPlot(base, R);
    expect(p.her.x).toBeCloseTo(0); expect(p.her.y).toBeLessThan(0);
    expect(p.nearest.minutes).toBeCloseTo(7.5, 1);
    expect(p.nearest.metres).toBeLessThan(1);
    expect(p.meet!.course).toBeCloseTo(0);
    expect(p.meet!.minutes).toBeCloseTo(7.5, 1);
    expect(p.words).toEqual(["nearest under a cable in 8 min", "meet her steering N in 8 min"]);
  });

  it("is drawn bow up: steering east, a ship bearing east is at the top, one bearing south on the starboard hand", () => {
    const ahead = studyPlot({ ...base, ourHeading: 90, bearing: 90 }, R);
    expect(ahead.her.x).toBeCloseTo(0); expect(ahead.her.y).toBeLessThan(0);
    const beam = studyPlot({ ...base, ourHeading: 90, bearing: 180 }, R);
    expect(beam.her.x).toBeGreaterThan(0); expect(beam.her.y).toBeCloseTo(0);
  });

  it("draws each course arrow by her speed, along her course on the dial", () => {
    const p = studyPlot({ ...base, ourKn: 6, herCourse: 90, herKn: 3 }, R);
    // Hers is drawn from her place.
    const hers = { x: p.herArrow!.x - p.her.x, y: p.herArrow!.y - p.her.y };
    expect(len(p.ourArrow!) / len(hers)).toBeCloseTo(2);
    expect(p.ourArrow!.x).toBeCloseTo(0); expect(p.ourArrow!.y).toBeLessThan(0);
    expect(hers.x).toBeGreaterThan(0); expect(hers.y).toBeCloseTo(0);
  });

  it("keeps her and the nearest points inside the dial, at any range", () => {
    for (const rangeNm of [0.2, 1, 6]) {
      const p = studyPlot({ ...base, rangeNm, bearing: 45, herCourse: 270 }, R);
      for (const q of [p.her, p.nearest.us, p.nearest.her]) expect(len(q)).toBeLessThanOrEqual(R * 0.9 + 1e-9);
    }
  });

  it("a ship lying still is a dot with no arrow, and still has her nearest and her meeting", () => {
    const p = studyPlot({ ...base, bearing: 22.5, herKn: 0 }, R);
    expect(p.still).toBe(true);
    expect(p.herArrow).toBeNull();
    expect(p.meet!.course).toBeCloseTo(22.5);
    expect(p.words[1]).toBe("meet her steering NNE in 15 min");
  });

  it("opening: the nearest is now; faster and going away, she is not to be met", () => {
    const p = studyPlot({ ourHeading: 0, ourKn: 3, bearing: 0, rangeNm: 0.5, herCourse: 0, herKn: 6 }, R);
    expect(p.nearest.minutes).toBe(0);
    expect(p.meet).toBeNull();
    expect(p.words).toEqual(["opening, 5 cables now", "not to be met at 3 kn"]);
  });

  it("under a knot and a half of our own way, no meeting course: 'we have no way on to meet her'; the nearest stays (T127, the agent's UAT: hove to, 'meet her steering NE in 7 h')", () => {
    const p = studyPlot({ ourHeading: 45, ourKn: 0.5, bearing: 45, rangeNm: 3.5, herCourse: 0, herKn: 0 }, R);
    expect(p.meet).toBeNull();
    expect(p.words[1]).toBe("(we have no way on to meet her)");
    expect(p.nearest.metres).toBeGreaterThan(0);
    expect(p.words[0]).toMatch(/^nearest|^opening|^still closing/);
    // At a knot and a half she has.
    expect(studyPlot({ ourHeading: 45, ourKn: 1.5, bearing: 45, rangeNm: 3.5, herCourse: 0, herKn: 0 }, R).meet).not.toBeNull();
  });

  it("says a distance in cables under a mile, in miles to the half beyond", () => {
    expect(distanceWords(50)).toBe("under a cable");
    expect(distanceWords(185.2)).toBe("1 cable");
    expect(distanceWords(4 * 185.2)).toBe("4 cables");
    expect(distanceWords(1852 * 2.6)).toBe("2½ miles");
    expect(distanceWords(1852)).toBe("1 mile");
  });
});
