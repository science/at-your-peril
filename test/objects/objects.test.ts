import { describe, expect, it } from "vitest";
import { createObject, findObject, footprintSegment, OBJECT_KINDS } from "../../src/objects/objects.ts";

describe("buoys and mark boats", () => {
  it("each kind has a footprint and a height above the water", () => {
    const can = createObject("can", { id: "1", name: "No. 1", x: 10, y: 20 });
    expect(can).toMatchObject({ kind: "can", x: 10, y: 20, moored: true });
    expect(can.footprint).toEqual(OBJECT_KINDS.can.footprint);
    expect(can.footprint.half).toBe(0); // a buoy is a circle
    const boat = createObject("mark-boat", { id: "boat", name: "the mark boat", x: 0, y: 0, heading: 90 });
    expect(boat.footprint.half).toBeGreaterThan(2); // a boat is a capsule along her length
    expect(boat.height).toBeGreaterThan(can.height);
  });

  it("a capsule's segment lies along its heading", () => {
    const boat = createObject("mark-boat", { id: "boat", name: "the mark boat", x: 0, y: 0, heading: 90 });
    const [a, b] = footprintSegment(boat);
    expect(a.y).toBeCloseTo(0);
    expect(b.x - a.x).toBeCloseTo(2 * boat.footprint.half);
  });

  it("is found by the names a captain would use", () => {
    const objs = [
      createObject("can", { id: "1", name: "No. 1", x: 0, y: 0 }),
      createObject("nun", { id: "2", name: "No. 2", x: 0, y: 0 }),
      createObject("mark-boat", { id: "boat", name: "the mark boat", x: 0, y: 0 }),
    ];
    expect(findObject(objs, "1")?.id).toBe("1");
    expect(findObject(objs, "No. 2")?.id).toBe("2");
    expect(findObject(objs, "no 2")?.id).toBe("2");
    expect(findObject(objs, "the mark boat")?.id).toBe("boat");
    expect(findObject(objs, "mark boat")?.id).toBe("boat");
    expect(findObject(objs, "number 1")?.id).toBe("1");
    expect(findObject(objs, "7")).toBeNull();
  });
});
