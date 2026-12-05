import { describe, expect, it } from "vitest";
import { createProgress, stepCourse, type Course, type CourseEvent } from "../../src/exercise/course.ts";
import { createObject, type SeaObject } from "../../src/objects/objects.ts";

const objects: SeaObject[] = [
  createObject("mark-boat", { id: "boat", name: "the mark boat", x: -100, y: 0 }),
  createObject("can", { id: "pin", name: "the pin buoy", x: 100, y: 0 }),
  createObject("can", { id: "1", name: "No. 1", x: 0, y: 1000 }),
  createObject("nun", { id: "g1", name: "the west gate buoy", x: -60, y: 300 }),
  createObject("nun", { id: "g2", name: "the east gate buoy", x: 60, y: 300 }),
];
const course: Course = {
  start: ["boat", "pin"],
  legs: [{ kind: "mark", mark: "1", side: "larboard" }, { kind: "gate", ends: ["g1", "g2"] }],
  finish: ["boat", "pin"],
  clearance: 150,
};

/** Sail a track of corners, in 5 m steps, one step per second; returns the events. */
function sailTrack(progress: ReturnType<typeof createProgress>, corners: [number, number][], t0 = 0): CourseEvent[] {
  const out: CourseEvent[] = [];
  let t = t0;
  for (let i = 1; i < corners.length; i++) {
    const [ax, ay] = corners[i - 1]!, [bx, by] = corners[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 5));
    for (let k = 0; k < n; k++) {
      const p0 = { x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n };
      const p1 = { x: ax + ((bx - ax) * (k + 1)) / n, y: ay + ((by - ay) * (k + 1)) / n };
      out.push(...stepCourse(course, objects, progress, p0, p1, ++t));
    }
  }
  return out;
}
const types = (ev: CourseEvent[]) => ev.map((e) => e.type);

describe("sailing a course", () => {
  it("a clean lap: start, round No. 1 to larboard, through the gate, finish", () => {
    const p = createProgress();
    const ev = sailTrack(p, [[0, -50], [0, 50], [150, 900], [150, 1000], [100, 1100], [0, 1150], [-100, 1100], [-150, 1000], [0, 320], [0, 280], [0, -50]]);
    expect(types(ev)).toEqual(["StartCrossed", "MarkRounded", "GatePassed", "Finished"]);
    expect(p.finished).toBe(true);
    expect(p.splits.map((s) => s.leg)).toEqual([0, 1]);
    const fin = ev.at(-1) as Extract<CourseEvent, { type: "Finished" }>;
    expect(fin.elapsed).toBe(p.finishT! - p.startT!);
  });

  it("nothing counts before the start", () => {
    const p = createProgress();
    expect(sailTrack(p, [[150, 900], [150, 1000], [0, 1150], [-150, 1000]])).toEqual([]);
  });

  it("left on the wrong side, she is told, and must unwind and go round properly", () => {
    const p = createProgress();
    let ev = sailTrack(p, [[0, -50], [0, 50], [-150, 900], [-150, 1000], [-100, 1100], [0, 1150], [100, 1100]]);
    expect(types(ev)).toEqual(["StartCrossed", "WrongSide"]);
    expect(ev[1]).toMatchObject({ mark: "1", side: "larboard" });
    // Unwind: back the way she came, round the south of the mark, up the east side and over the top.
    ev = sailTrack(p, [[100, 1100], [0, 1150], [-100, 1100], [-150, 1000], [-150, 900], [0, 850], [150, 900], [150, 1000], [0, 1150], [-150, 1050]], 1000);
    expect(types(ev)).toEqual(["MarkRounded"]);
    expect(p.leg).toBe(1);
  });

  it("crossing the finish with a mark still to round does not finish", () => {
    const p = createProgress();
    const ev = sailTrack(p, [[0, -50], [0, 50], [0, -50]]);
    expect(types(ev)).toEqual(["StartCrossed", "FinishEarly"]);
    expect(ev[1]).toMatchObject({ next: "1" });
    expect(p.finished).toBe(false);
    expect(p.missed).toBe("1");
    sailTrack(p, [[0, -50], [0, 50], [150, 900], [150, 1000], [100, 1100], [0, 1150], [-100, 1100], [-150, 1000]], 100);
    expect(p.leg).toBe(1);
    expect(p.missed).toBeUndefined();
  });

  it("passing outside the gate, or through it the wrong way, does not count", () => {
    const p = createProgress();
    sailTrack(p, [[0, -50], [0, 50], [150, 900], [150, 1000], [0, 1150], [-150, 1000]]);
    expect(p.leg).toBe(1);
    expect(types(sailTrack(p, [[-150, 1000], [-200, 320], [-200, 280]], 2000))).toEqual([]); // outside the west end
    expect(types(sailTrack(p, [[-200, 280], [0, 280], [0, 320]], 3000))).toEqual([]); // northward: the wrong way
    expect(types(sailTrack(p, [[0, 320], [0, 280]], 4000))).toEqual(["GatePassed"]);
  });
});
