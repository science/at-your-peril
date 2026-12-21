/**
 * Shot holes seen in a hull (T17): the page keeps each strike on a hull that the captain's frame shows
 * him, in that ship's own axes, and draws it where it struck. Nothing the frame does not carry.
 */
import { describe, expect, it } from "vitest";
import { HoleBook, holeAt } from "../../tools/deck/src/holes.ts";

const SHIP = { dx: 0, dy: 0, heading: 0, lwl: 40, beam: 11 };
const OWN = { heading: 0, lwl: 40, beam: 11, east: 0, north: 0 };

describe("shot holes in a hull (T17)", () => {
  it("puts a strike in the ship's own axes: along her, which side, and how high", () => {
    // She heads north: a strike 5 m east of her centre, 3 m forward, 2 m up is on her starboard side.
    expect(holeAt({ dx: 5, dy: 3, z: 2 }, SHIP)).toEqual({ x: 3, side: 1, z: 2 });
    // Heading east, the same kind of strike on her larboard side is to the north of her.
    const h = holeAt({ dx: 3, dy: 5, z: 1.5 }, { ...SHIP, heading: 90 })!;
    expect(h.side).toBe(-1);
    expect(h.x).toBeCloseTo(3, 6);
    // Too far from her side or beyond her ends to be in her hull.
    expect(holeAt({ dx: 20, dy: 0, z: 2 }, SHIP)).toBeNull();
    expect(holeAt({ dx: 0, dy: 30, z: 2 }, SHIP)).toBeNull();
  });

  it("keeps each strike once though it is in several frames, on the ship it struck; our own among them", () => {
    const book = new HoleBook();
    const others = [{ id: "circe", ...SHIP, dx: 600, dy: 0 }];
    const fall = { dx: 605, dy: 1, age: 0.5, kind: "strike" as const, part: "hull" as const, z: 2, mark: "hole" as const };
    book.see(100, [fall], OWN, others);
    book.see(100.5, [{ ...fall, age: 1 }], OWN, others);
    expect(book.of("circe")).toHaveLength(1);
    // One in our own side.
    book.see(101, [{ dx: -5.4, dy: -10, age: 0.2, kind: "strike", part: "hull", z: 3, mark: "hole" }], OWN, others);
    expect(book.of("own")).toEqual([{ x: -10, side: -1, z: 3 }]);
    // A splash, a strike in the rigging, and a hull strike the frame gives no mark (beyond what the glass shows, T163),
    // are not holes.
    book.see(102, [{ dx: 610, dy: 0, age: 0, kind: "splash" }, { dx: 601, dy: 0, age: 0, kind: "strike", part: "rigging", z: 12 }], OWN, others);
    const far = [{ id: "far", ...SHIP, dx: 1500, dy: 0 }];
    book.see(103, [{ dx: 1505, dy: 0, age: 0, kind: "strike", part: "hull", z: 2 }], OWN, far);
    expect(book.of("circe")).toHaveLength(1);
    expect(book.of("far")).toEqual([]);
  });

  it("keeps a ball that glanced off as a scar, not a hole (T163)", () => {
    const book = new HoleBook();
    const others = [{ id: "circe", ...SHIP, dx: 600, dy: 0 }];
    book.see(100, [{ dx: 605, dy: 1, age: 0, kind: "strike", part: "hull", z: 2, mark: "scar" }], OWN, others);
    expect(book.of("circe")).toEqual([{ x: 1, side: 1, z: 2, scar: true }]);
  });

  it("forgets a ship's holes when told to, and holds no more than it can draw", () => {
    const book = new HoleBook();
    const others = [{ id: "circe", ...SHIP, dx: 600, dy: 0 }];
    for (let i = 0; i < 200; i++) book.see(i, [{ dx: 605, dy: (i % 30) - 15, age: 0, kind: "strike", part: "hull", z: 1 + (i % 3), mark: "hole" }], OWN, others);
    expect(book.of("circe").length).toBeLessThanOrEqual(HoleBook.MAX);
    book.clear();
    expect(book.of("circe")).toEqual([]);
  });
});
