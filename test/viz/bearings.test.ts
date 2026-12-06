/** The god view's bearing marks: click a point for its bearing and range from the ship; q, then a click, for a bearing between points; x takes back the last of those; c clears; a click on a point's circle deletes it. */
import { describe, expect, it } from "vitest";
import { armLeg, bearingLabel, clearMarks, clickMark, createMarks, deleteMark, markAt, shipLabel, undoLeg } from "../../tools/viz/src/bearings.ts";

describe("bearing marks", () => {
  it("a click marks a point, measured from the ship", () => {
    const m = createMarks();
    clickMark(m, { x: 100, y: 100 });
    clickMark(m, { x: -50, y: 0 });
    expect(m.pins).toEqual([{ x: 100, y: 100 }, { x: -50, y: 0 }]);
    expect(m.legs).toEqual([]);
  });

  it("q, then a click: a bearing from the last point to the new one, which can be chained", () => {
    const m = createMarks();
    clickMark(m, { x: 0, y: 0 });
    armLeg(m);
    expect(m.armed).toBe(true);
    clickMark(m, { x: 0, y: 500 });
    expect(m.legs).toEqual([{ a: { x: 0, y: 0 }, b: { x: 0, y: 500 } }]);
    expect(m.armed).toBe(false);
    expect(m.pins).toHaveLength(1); // the far end of a leg is not measured from the ship
    armLeg(m);
    clickMark(m, { x: 500, y: 500 });
    expect(m.legs[1]).toEqual({ a: { x: 0, y: 500 }, b: { x: 500, y: 500 } });
    clickMark(m, { x: 9, y: 9 }); // not armed: a new point from the ship
    expect(m.pins).toHaveLength(2);
  });

  it("q with no point yet does nothing; c clears everything", () => {
    const m = createMarks();
    armLeg(m);
    expect(m.armed).toBe(false);
    clickMark(m, { x: 1, y: 1 });
    armLeg(m);
    clearMarks(m);
    expect(m).toEqual(createMarks());
  });

  it("x deletes the last leg and arms q again from its start, so the next click replaces it", () => {
    const m = createMarks();
    clickMark(m, { x: 0, y: 0 });
    armLeg(m);
    clickMark(m, { x: 0, y: 500 });
    armLeg(m);
    clickMark(m, { x: 500, y: 500 });
    undoLeg(m);
    expect(m.legs).toEqual([{ a: { x: 0, y: 0 }, b: { x: 0, y: 500 } }]);
    expect(m.last).toEqual({ x: 0, y: 500 });
    expect(m.armed).toBe(true);
    clickMark(m, { x: -500, y: 500 });
    expect(m.legs[1]).toEqual({ a: { x: 0, y: 500 }, b: { x: -500, y: 500 } });
    undoLeg(m);
    undoLeg(m); // back down the chain
    expect(m.legs).toEqual([]);
    expect(m.last).toEqual({ x: 0, y: 0 });
    expect(m.armed).toBe(true);
    expect(m.pins).toEqual([{ x: 0, y: 0 }]); // the points measured from the ship stay
    undoLeg(m); // no legs left: nothing changes
    expect(m.pins).toEqual([{ x: 0, y: 0 }]);
    expect(m.armed).toBe(true);
  });

  it("labels give the true bearing with its compass point, the range, and from the ship the angle off her head", () => {
    expect(bearingLabel({ x: 0, y: 0 }, { x: 0, y: 1852 })).toBe("000° N, 1.00 mi");
    expect(bearingLabel({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe("090° E, 109 yd");
    const ship = { x: 0, y: 0, heading: 45 };
    expect(shipLabel(ship, { x: 1000, y: 0 })).toBe("090° E, 5.4 cables, 45° to starboard");
    expect(shipLabel(ship, { x: -1000, y: 0 })).toBe("270° W, 5.4 cables, 135° to larboard");
    expect(shipLabel(ship, { x: 1000, y: 1000 })).toBe("045° NE, 7.6 cables, dead ahead");
  });
  it("a click near a point's circle finds that point, the nearest within the radius", () => {
    const m = createMarks();
    clickMark(m, { x: 0, y: 0 });
    armLeg(m);
    clickMark(m, { x: 100, y: 0 }); // only the far end of a leg
    const screen = (p: { x: number; y: number }) => ({ x: p.x / 2, y: -p.y / 2 }); // half a pixel to the metre
    expect(markAt(m, { x: 3, y: 4 }, screen, 8)).toEqual({ x: 0, y: 0 });
    expect(markAt(m, { x: 48, y: 1 }, screen, 8)).toEqual({ x: 100, y: 0 });
    expect(markAt(m, { x: 25, y: 0 }, screen, 8)).toBeNull(); // the open water between
  });

  it("deleting a point measured from the ship removes it", () => {
    const m = createMarks();
    clickMark(m, { x: 1, y: 1 });
    clickMark(m, { x: 2, y: 2 });
    deleteMark(m, { x: 1, y: 1 });
    expect(m.pins).toEqual([{ x: 2, y: 2 }]);
    expect(m.last).toEqual({ x: 2, y: 2 });
  });

  it("deleting a point in the middle of a chain joins the legs either side of it", () => {
    const m = createMarks();
    clickMark(m, { x: 0, y: 0 });
    armLeg(m);
    clickMark(m, { x: 0, y: 500 });
    armLeg(m);
    clickMark(m, { x: 500, y: 500 });
    deleteMark(m, { x: 0, y: 500 });
    expect(m.legs).toEqual([{ a: { x: 0, y: 0 }, b: { x: 500, y: 500 } }]);
    expect(m.last).toEqual({ x: 500, y: 500 });
  });

  it("deleting the end of a chain takes its leg away, and q then starts from the point before", () => {
    const m = createMarks();
    clickMark(m, { x: 0, y: 0 });
    armLeg(m);
    clickMark(m, { x: 0, y: 500 });
    armLeg(m);
    expect(m.armed).toBe(true);
    deleteMark(m, { x: 0, y: 500 });
    expect(m.legs).toEqual([]);
    expect(m.last).toEqual({ x: 0, y: 0 });
    expect(m.armed).toBe(false); // the q was aimed from the point deleted
    expect(m.pins).toEqual([{ x: 0, y: 0 }]);
  });

  it("deleting the start of a chain takes its first leg away and leaves the rest", () => {
    const m = createMarks();
    clickMark(m, { x: 0, y: 0 });
    armLeg(m);
    clickMark(m, { x: 0, y: 500 });
    armLeg(m);
    clickMark(m, { x: 500, y: 500 });
    deleteMark(m, { x: 0, y: 0 });
    expect(m.pins).toEqual([]);
    expect(m.legs).toEqual([{ a: { x: 0, y: 500 }, b: { x: 500, y: 500 } }]);
    expect(m.last).toEqual({ x: 500, y: 500 });
  });

  it("deleting the only point of a lone pin leaves nothing to chain from", () => {
    const m = createMarks();
    clickMark(m, { x: 7, y: 7 });
    deleteMark(m, { x: 7, y: 7 });
    expect(m).toEqual(createMarks());
  });
});
