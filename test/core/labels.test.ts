/**
 * Labels laid out on a picture (src/core/labels.ts, T29): each kept whole inside the view, none over
 * another, each as near as it can be to where it was wanted. Used by the deck page and the god view.
 */
import { describe, expect, it } from "vitest";
import { layoutLabels, type LabelBox } from "../../src/core/labels.ts";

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
