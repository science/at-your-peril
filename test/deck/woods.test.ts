/** The trees of a wild shore on the page (docs/design/the-pilots-channel.md, "The land"; T255). */
import { describe, expect, it } from "vitest";
import { pilotsBay } from "../../src/coast/pilots-bay.ts";
import { pilotsTrees } from "../../src/coast/pilots-woods.ts";
import type { LandSheet } from "../../src/present/land.ts";
import { ground } from "../../tools/deck/src/fine/ground.ts";
import { colourOf, meshGround, PLAIN_WITHIN, stood, treesOf } from "../../tools/deck/src/woods.ts";
import { treeShape, WoodsView } from "../../tools/deck/src/woods3d.ts";

/** A slope rising to the south, 50 m to a block, with three trees. */
const sheet: LandSheet = { v: 1, cell: 50, cols: 60, rows: 60, rocks: [], height: Array.from({ length: 3600 }, (_, k) => Math.max(-100, 600 - Math.floor(k / 60) * 14)), trees: [500, 400, 92, 0, 700, 900, 31, 2, 720, 300, 15, 3] };

describe("the trees of a wild shore on the page", () => {
  it("are read from the sheet, each with its height, its kind and a colour of its own", () => {
    const t = treesOf(sheet);
    expect(t.map((x) => [x.x, x.y, x.tall, x.kind])).toEqual([[500, 400, 9.2, "oak"], [700, 900, 3.1, "thorn"], [720, 300, 1.5, "gorse"]]);
    for (const x of t) for (const c of colourOf(x)) { expect(c).toBeGreaterThan(0.08); expect(c).toBeLessThan(0.55); }
    expect(treesOf({ ...sheet, trees: undefined } as unknown as LandSheet)).toEqual([]);
  });
  it("stand on the ground as each view draws it", () => {
    const t = treesOf(sheet), at = { dx: -500, dy: 200, tide: 3 };
    for (const h of [meshGround(sheet), ground(sheet)]) { const { up } = stood(t, h, at); t.forEach((x, k) => expect(up[k]!).toBeCloseTo(h(x.x, x.y), 0)); }
    // The new view roughens wild land a little, and makes no cliff where the coast has none.
    for (const x of t) expect(Math.abs(ground(sheet)(x.x, x.y) - meshGround(sheet)(x.x, x.y))).toBeLessThan(4);
  });
  it("are drawn with a trunk and boughs near at hand, and as one lump farther off", () => {
    const t = treesOf(sheet);
    expect([...stood(t, meshGround(sheet), { dx: -500, dy: -900 - PLAIN_WITHIN[1] - 200, tide: 3 }).plain]).toEqual([2, 2, 2]);
    expect([...stood(t, meshGround(sheet), { dx: -500, dy: -400, tide: 3 }).plain]).toEqual([0, 0, 0]);
    expect([...stood(t, meshGround(sheet), { dx: -500, dy: -2100, tide: 3 }).plain]).toEqual([1, 1, 1]);
    const n = (plain: 0 | 1 | 2) => treeShape("oak", plain).getAttribute("position").count / 3;
    expect(n(2)).toBeLessThan(25); expect(n(1)).toBeLessThan(90); expect(n(0)).toBeGreaterThan(200); expect(n(0)).toBeLessThan(500);
  });
  it("stand on the ground at any distance: a thorn's leaf is all at its head, so it has a trunk however plainly it is drawn", () => {
    for (const kind of ["oak", "holm", "thorn", "gorse"] as const) for (const plain of [0, 1, 2] as const) {
      const p = treeShape(kind, plain).getAttribute("position"), foot = Math.min(...Array.from({ length: p.count }, (_, i) => p.getY(i)));
      expect(foot, `${kind} ${plain}`).toBeLessThan(0.3);
    }
  });
  it("are placed with the land, and taken away on the open sea", () => {
    const v = new WoodsView(meshGround);
    v.place(sheet, { dx: -500, dy: -3000, tide: 3 });
    expect(v.shown).toBe(3);
    expect(v.root.position.toArray()).toEqual([-500, -3, 3000]);
    v.place(sheet, undefined); expect(v.shown).toBe(0);
    v.place(null, undefined); expect(v.root.children).toHaveLength(0);
  });
  it("are no more triangles than a plain card can draw, from the pool, where most are near", () => {
    const c = pilotsBay(), trees = pilotsTrees(c), within = (m: number) => trees.filter((t) => Math.hypot(t.x, t.y - 550) < m).length, near = within(PLAIN_WITHIN[0]), middling = within(PLAIN_WITHIN[1]) - near;
    expect(near).toBeGreaterThan(200);
    expect(near * 420 + middling * 80 + (trees.length - near - middling) * 20).toBeLessThan(800_000);
  });
});
