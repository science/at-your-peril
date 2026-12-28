/**
 * The land as the quarterdeck sees it (the-coast.md, section 8; CS11): the coast's heights sent once in a plane of
 * their own, with no place on the earth, and in each captain's frame where that plane lies from her and the tide.
 */
import { describe, expect, it } from "vitest";
import { landOf, LAND_CELL } from "../../src/present/land.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { pilotsTrees, TREE_KINDS } from "../../src/coast/pilots-woods.ts";
import { coastGrid } from "../../src/inspect/coast-grid.ts";
import { tideHeight } from "../../src/coast/coast.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea } from "../orders/support.ts";

describe("the land sent to the quarterdeck (CS11)", () => {
  it("is none on the open sea, and no land in the captain's frame there", () => {
    expect(landOf(frigateAtSea())).toBeNull();
    expect(captainFrame(frigateAtSea()).land).toBeUndefined();
  });

  it("is the coast's heights in blocks of 200 m, each block its highest point, in decimetres above datum", () => {
    const w = landingLevel(1), sheet = landOf(w)!, c = w.coast!;
    const k = Math.max(1, Math.round(LAND_CELL / c.cell));
    expect(sheet.cell).toBe(c.cell * k);
    expect(sheet.cols).toBe(Math.ceil(c.cols / k));
    expect(sheet.rows).toBe(Math.ceil(c.rows / k));
    expect(sheet.height).toHaveLength(sheet.cols * sheet.rows);
    // The block at the south-west corner: the highest of its cells (the least depth), as height.
    let least = Infinity;
    for (let j = 0; j < k && j < c.rows; j++) for (let i = 0; i < k && i < c.cols; i++) least = Math.min(least, c.depth[j * c.cols + i]!);
    expect(sheet.height[0]).toBe(-least);
  });

  it("sends wild land closer, with its trees, four figures to each, and no other coast has any (T255)", () => {
    const w = pilotsLevel(1), sheet = landOf(w)!, c = w.coast!, trees = pilotsTrees(c);
    expect(sheet.cell).toBe(50);
    expect(sheet.trees).toHaveLength(trees.length * 4);
    const t = trees[7]!;
    expect(sheet.trees!.slice(28, 32)).toEqual([t.x - c.x0, t.y - c.y0, Math.round(t.tall * 10), TREE_KINDS.indexOf(t.kind)]);
    expect(JSON.stringify(sheet).length).toBeLessThan(500_000);
    expect(landOf(raidLevel(1))!.trees).toBeUndefined();
  });

  it("carries the rocks that may show, each in the sheet's own plane, and no place on the earth", () => {
    const w = raidLevel(1), sheet = landOf(w)!, c = w.coast!;
    expect(sheet.cols * sheet.rows).toBeLessThan(80_000);
    const shown = c.dangers.filter((d) => d.least < 1);
    expect(sheet.rocks.length).toBe(shown.length);
    for (const r of sheet.rocks) {
      expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x).toBeLessThanOrEqual(sheet.cols * sheet.cell);
      expect(r.y).toBeGreaterThanOrEqual(0); expect(r.y).toBeLessThanOrEqual(sheet.rows * sheet.cell);
    }
    expect(JSON.stringify(sheet)).not.toMatch(/"origin"|"x0"|"y0"|"lat"|"lon"/);
  });

  it("is placed by the captain's frame: the sheet's south-west corner from her (m east, m north), and the tide's height", () => {
    const w = raidLevel(1), me = ours(w).ship, grid = coastGrid(w)!;
    const f = captainFrame(w);
    expect(f.land!.dx).toBeCloseTo(grid.x0 - me.x, 0);
    expect(f.land!.dy).toBeCloseTo(grid.y0 - me.y, 0);
    expect(f.land!.tide).toBeCloseTo(tideHeight(w, w.t, me), 1);
  });
});
