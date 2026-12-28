/**
 * Labels laid out on a picture (src/core/labels.ts, T29): each kept whole inside the view, none over
 * another, each as near as it can be to where it was wanted. Used by the deck page and the god view.
 */
import { describe, expect, it } from "vitest";
import { flagLabels, layoutLabels, type Flag, type LabelBox } from "../../src/core/labels.ts";

const VIEW = { left: 0, top: 36, right: 1400, bottom: 860 };
const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("labels laid out (T29)", () => {
  it("leaves a label where it was wanted when nothing is in its way", () => {
    const at = layoutLabels([{ key: "a", x: 500, y: 300, w: 120, h: 20 }], VIEW);
    expect(at.get("a")).toEqual({ x: 500, y: 300 });
  });

  it("keeps a label whole inside the view: not clipped at the right edge, nor above the top", () => {
    const at = layoutLabels([{ key: "a", x: 1350, y: 10, w: 120, h: 20 }], VIEW);
    expect(at.get("a")).toEqual({ x: 1400 - 120, y: 36 });
  });

  it("moves the later of two labels clear of the earlier, by as little as it can", () => {
    const boxes: LabelBox[] = [
      { key: "near", x: 600, y: 300, w: 160, h: 20 },
      { key: "far", x: 640, y: 305, w: 160, h: 20 },
    ];
    const at = layoutLabels(boxes, VIEW, 2);
    expect(at.get("near")).toEqual({ x: 600, y: 300 });
    const far = at.get("far")!;
    expect(far.x).toBe(640);
    expect(overlap({ ...far, w: 160, h: 20 }, { x: 600, y: 300, w: 160, h: 20 })).toBe(false);
    expect(Math.abs(far.y - 305)).toBeLessThanOrEqual(20 + 2 - 5 + 0.001); // below the first: moved 17 px
  });

  it("lays out a pile of labels at one place with none over another, all inside the view", () => {
    const boxes: LabelBox[] = Array.from({ length: 8 }, (_, i) => ({ key: `v${i}`, x: 700, y: 40, w: 150 + i * 10, h: 18 }));
    const at = layoutLabels(boxes, VIEW);
    const placed = boxes.map((b) => ({ ...at.get(b.key)!, w: b.w, h: b.h }));
    for (const p of placed) {
      expect(p.x).toBeGreaterThanOrEqual(VIEW.left);
      expect(p.x + p.w).toBeLessThanOrEqual(VIEW.right);
      expect(p.y).toBeGreaterThanOrEqual(VIEW.top);
      expect(p.y + p.h).toBeLessThanOrEqual(VIEW.bottom);
    }
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) expect(overlap(placed[i]!, placed[j]!)).toBe(false);
  });

  it("keeps clear of boxes already on the picture (the deck's panels), moving up or down past them", () => {
    const panel = { x: 0, y: 100, w: 320, h: 300 };
    const at = layoutLabels([{ key: "a", x: 4, y: 300, w: 180, h: 22 }], VIEW, 2, [panel]);
    const a = { ...at.get("a")!, w: 180, h: 22 };
    expect(overlap(a, panel)).toBe(false);
    expect(a.y).toBe(402);
    expect(at.size).toBe(1);
  });
});

describe("names standing over what they name, each with a line down to it (T250)", () => {
  /** The mill on its ridge, and the white rock under it, a little open: as the captain has them coming in. */
  const mill: Flag = { key: "mill", ax: 700, ay: 380, w: 170, h: 22, thing: { x: 692, y: 380, w: 16, h: 24 } };
  const rock: Flag = { key: "rock", ax: 704, ay: 412, w: 190, h: 22, thing: { x: 697, y: 412, w: 14, h: 12 } };
  const crosses = (f: { x: number; y: number; w: number; h: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
    for (let k = 0; k <= 200; k++) { const x = a.x + ((b.x - a.x) * k) / 200, y = a.y + ((b.y - a.y) * k) / 200; if (x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h) return true; }
    return false;
  };

  it("lifts a name clear above its thing, and the line comes down to the top of it", () => {
    const at = flagLabels([mill], VIEW).get("mill")!;
    expect(at.y + mill.h).toBeLessThanOrEqual(mill.ay - 20);
    expect(at.x).toBe(700 - 85);
    expect(at.line).toEqual({ x1: 700, y1: at.y + mill.h, x2: 700, y2: mill.ay });
  });

  it("with two marks in one, neither name lies over either mark, and neither line crosses the other mark or its name", () => {
    for (const flags of [[mill, rock], [rock, mill]]) {
      const at = flagLabels(flags, VIEW), box = (f: Flag) => ({ ...at.get(f.key)!, w: f.w, h: f.h });
      for (const f of flags) for (const o of flags) {
        expect(overlap(box(f), o.thing), `${f.key} over ${o.key}`).toBe(false);
        if (f === o) continue;
        const l = at.get(f.key)!.line!;
        expect(crosses(o.thing, { x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }), `${f.key}'s line over ${o.key}`).toBe(false);
        expect(crosses(box(o), { x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }), `${f.key}'s line over ${o.key}'s name`).toBe(false);
      }
      expect(overlap(box(mill), box(rock))).toBe(false);
    }
  });

  it("with the rock's top over the mill's foot, as they come into one in the glass, the rock's line comes in from the side and the mill is not covered", () => {
    const m: Flag = { ...mill, thing: { x: 670, y: 330, w: 36, h: 45 }, ax: 688, ay: 330 }, k: Flag = { ...rock, thing: { x: 680, y: 362, w: 22, h: 16 }, ax: 691, ay: 362 };
    for (const flags of [[m, k], [k, m]]) {
      const at = flagLabels(flags, VIEW), l = at.get("rock")!;
      for (const f of flags) for (const o of flags) expect(overlap({ ...at.get(f.key)!, w: f.w, h: f.h }, o.thing)).toBe(false);
      expect(l.line).not.toBeNull();
      expect(Math.abs(l.line!.x1 - k.ax)).toBeGreaterThan(40);
    }
  });

  it("finds a place for the second name when the first two are wide and close, and does not lay it over the marks (the mill behind the foresail, 2026-12-28)", () => {
    const view = { left: 4, top: 38, right: 1396, bottom: 856 }, blocked = [{ x: 10, y: 44, w: 300, h: 375 }];
    for (const rx of [695, 700, 703, 706, 710]) for (const mx of [700, 704, 708]) {
      const at = flagLabels([
        { key: "rock", ax: rx, ay: 398, w: 197, h: 22, thing: { x: rx - 4, y: 398, w: 8, h: 4 } },
        { key: "spire", ax: 329, ay: 383, w: 206, h: 22, thing: { x: 325, y: 383, w: 8, h: 10 } },
        { key: "mill", ax: mx, ay: 388, w: 182, h: 40, thing: { x: mx - 4, y: 388, w: 8, h: 10 } },
      ], view, { blocked });
      expect(at.get("mill")!.line, `the rock at ${rx}, the mill at ${mx}`).not.toBeNull();
    }
  });

  it("keeps a name where it stood while that serves, as the ship rolls", () => {
    const kept = new Map<string, { dx: number; up: number }>();
    const first = flagLabels([mill, rock], VIEW, { kept }).get("rock")!, side = Math.sign(first.line!.x1 - rock.ax);
    for (const roll of [-3, 4, -5, 2]) {
      const m = { ...mill, ax: mill.ax + roll, thing: { ...mill.thing, x: mill.thing.x + roll } };
      const l = flagLabels([m, rock], VIEW, { kept }).get("rock")!;
      expect(Math.sign(l.line!.x1 - rock.ax)).toBe(side);
      expect(Math.abs(l.y - first.y)).toBeLessThan(1);
    }
  });

  it("names a mark that lies under a panel beside it, its line running to the mark's height at the panel's edge", () => {
    const view = { left: 4, top: 38, right: 1396, bottom: 856 }, slate = { x: 10, y: 44, w: 300, h: 375 }, words = { x: 1050, y: 80, w: 340, h: 320 };
    const under = (ax: number, ay: number): Flag => ({ key: "spire", ax, ay, w: 206, h: 40, thing: { x: ax - 4, y: ay, w: 8, h: 10 } });
    for (const [f, blocked, edge] of [[under(150, 385), [slate], 310], [under(305, 385), [slate], 310], [under(1200, 385), [words], 1050]] as const) {
      const at = flagLabels([f], view, { blocked }).get("spire")!;
      expect(at.line, `at ${f.ax}`).toMatchObject({ x2: edge, y2: 385 });
      expect(overlap({ ...at, w: f.w, h: f.h }, blocked[0])).toBe(false);
      expect(at.y + f.h).toBeLessThan(385);
    }
    // One clear of the panel is as it was.
    expect(flagLabels([under(330, 385)], view, { blocked: [slate] }).get("spire")!.line).toMatchObject({ x2: 330, y2: 385 });
  });

  it("keeps whole in the window and off the panels; with no room at all it is placed as any label is, and still not lost", () => {
    const panel = { x: 600, y: 300, w: 300, h: 60 };
    const at = flagLabels([mill], VIEW, { blocked: [panel] }).get("mill")!;
    expect(overlap({ ...at, w: mill.w, h: mill.h }, panel)).toBe(false);
    const high: Flag = { key: "ship", ax: 1390, ay: 40, w: 160, h: 22, thing: { x: 900, y: 40, w: 500, h: 800 } };
    const up = flagLabels([high], VIEW).get("ship")!;
    expect(up.y).toBeGreaterThanOrEqual(VIEW.top); expect(up.x + 160).toBeLessThanOrEqual(VIEW.right);
  });
});
