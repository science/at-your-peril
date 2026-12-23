/** The ships that can be pointed at from the inn's window, and through the glass (T208). */
import { describe, expect, it } from "vitest";
import { shipAt, shipsAt, wayOf } from "../../tools/scene/src/harbour/ships.ts";
import { SLIPS } from "../../tools/scene/src/harbour/timetable.ts";

const EYE = [-0.1, 1.05, 1.55] as const;
const id = (word: "flagship-lying" | "flagship-sailing" | "quiet", t: number) => shipsAt(word, t, EYE).map((s) => s.id).sort();

describe("the ships out of the window", () => {
  it("are the flagship, the sloop and the sheer hulk", () => { expect(id("flagship-lying", 0)).toEqual(["flagship", "hulk", "sloop"]); });
  it("are two when the flagship has gone", () => { expect(id("quiet", 0)).toEqual(["hulk", "sloop"]); expect(id("flagship-sailing", 2000)).toEqual(["hulk", "sloop"]); });
  it("each answer to a finger laid on them, and the open water does not", () => {
    for (const s of shipsAt("flagship-lying", 40, EYE)) expect(shipAt("flagship-lying", 40, EYE, s.way)).toBe(s.id);
    // The young ships in ordinary, a mile of water, and the sky.
    for (const p of [wayOf(-98, 868, 5, EYE), wayOf(-60, 600, 0, EYE), [0, 0.9, 0.43] as const]) expect(shipAt("flagship-lying", 40, EYE, p)).toBeNull();
  });
  it("answers at a ship's end as well as her middle, and not a length beyond it", () => {
    const s = shipsAt("flagship-lying", 0, EYE).find((x) => x.id === "flagship")!;
    const turned = (r: number) => { const [x, y, z] = s.way; return [x * Math.cos(r) + y * Math.sin(r), y * Math.cos(r) - x * Math.sin(r), z] as const; };
    expect(shipAt("flagship-lying", 0, EYE, turned(s.wide * 0.9))).toBe("flagship");
    expect(shipAt("flagship-lying", 0, EYE, turned(-s.wide * 3))).toBeNull();
  });
  it("goes with the flagship as she goes", () => {
    const a = shipsAt("flagship-sailing", SLIPS, EYE).find((x) => x.id === "flagship")!, b = shipsAt("flagship-sailing", SLIPS + 200, EYE).find((x) => x.id === "flagship")!;
    expect(Math.abs(a.way[0] - b.way[0])).toBeGreaterThan(0.1); expect(shipAt("flagship-sailing", SLIPS + 200, EYE, b.way)).toBe("flagship");
  });
});
