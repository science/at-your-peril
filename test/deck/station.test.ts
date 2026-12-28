/** The station pointer on the chart, and the rule laid over two marks (docs/design/the-pilots-channel.md, B3): the pure part (tools/deck/src/station.ts). */
import { describe, expect, it } from "vitest";
import { pressAction } from "../../tools/deck/src/chart.ts";
import { angleAt, holdAngle, layOver, onLineAt, pointAt } from "../../tools/deck/src/station.ts";
import { onTheLine, PILOTS_MARKS, PILOTS_POOL } from "../../src/coast/pilots-bay.ts";

const p = (px: number, py: number) => ({ px, py });
/** The bay on a sheet of forty metres to the pixel, north up. */
const at = (q: { x: number; y: number }) => p(300 + q.x / 40, 300 - q.y / 40);
const mark = (id: string) => at(PILOTS_MARKS.find((m) => m.id === id)!), spire = mark("spire"), mill = mark("mill"), rock = mark("rock");
const out = at(onTheLine(-2600)), LINE = [mill.px, mill.py, out.px, out.py] as const;

describe("the station pointer", () => {
  it("measures the angle between two marks wherever its point is put", () => {
    expect(angleAt(p(0, 0), p(10, 0), p(0, -10))).toBeCloseTo(90);
    expect(angleAt(p(0, 0), p(0, -10), p(10, 0))).toBeCloseTo(90);
    expect(angleAt(at(PILOTS_POOL), spire, mill)).toBeCloseTo(64, 0);
  });
  it("set to an angle, its point keeps to the places that have it, on the pointer's side of the marks", () => {
    for (const deg of [30, 64, 90, 120]) for (const q of [p(150, 200), p(330, 60), p(500, 500)]) {
      const held = holdAngle(q, spire, mill, deg);
      if (held) expect(angleAt(held, spire, mill)).toBeCloseTo(deg, 5);
    }
    expect(holdAngle(p(200, 250), spire, mill, 64)).not.toBeNull();
    expect(holdAngle(p(200, 250), spire, mill, 0)).toBeNull();
  });
  it("finds the pool where the line in has the pilot's angle, and there only", () => {
    const met = onLineAt(LINE, spire, mill, 64).filter((q) => q.py < rock.py), pool = at(PILOTS_POOL);
    expect(met).toHaveLength(1);
    expect(Math.hypot(met[0]!.px - pool.px, met[0]!.py - pool.py)).toBeLessThan(1);
  });
  it("goes to that place when the pointer comes near it, and on to a ruled line with no angle set", () => {
    const pool = at(PILOTS_POOL), near = pointAt(p(pool.px - 25, pool.py + 12), spire, mill, 64, [LINE])!;
    expect(near.on).toBe(true); expect(Math.hypot(near.px - pool.px, near.py - pool.py)).toBeLessThan(1);
    const free = pointAt(p(pool.px + 6, pool.py - 30), spire, mill, null, [LINE])!;
    expect(free.on).toBe(true); expect(free.px).not.toBe(pool.px + 6);
    expect(pointAt(p(10, 10), spire, mill, null, [LINE])).toEqual({ px: 10, py: 10, on: false });
  });
  it("takes a click of its own, and shift still rules", () => {
    expect(pressAction(0, "station", false)).toBe("station");
    expect(pressAction(0, "station", true)).toBe("rule");
    expect(pressAction(2, "station", false)).toBe("pan");
  });
});

describe("the rule laid from one mark over another", () => {
  it("lies on both when it passes close by the second, and runs on from there", () => {
    const end = layOver(mill, p(out.px + 5, out.py), [{ ...rock, name: "the white rock" }, { ...spire, name: "the ruined spire" }])!;
    expect(end.name).toBe("the white rock");
    expect(Math.hypot(end.px - out.px, end.py - out.py)).toBeLessThan(2);
  });
  it("is left alone short of the second mark, or well to the side of it", () => {
    expect(layOver(mill, p((mill.px + rock.px) / 2, (mill.py + rock.py) / 2), [{ ...rock, name: "the white rock" }])).toBeNull();
    expect(layOver(mill, p(out.px + 60, out.py), [{ ...rock, name: "the white rock" }])).toBeNull();
  });
});
