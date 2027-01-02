/** The engraved rose on every chart of the game (T321; the drawing is T286's): one drawing, lighter where it is small, kept and not drawn afresh, with room for its lily. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { drawEngravedRose, Rose, roseBox, roseOnPage } from "../../tools/deck/src/rose.ts";

/** A canvas's pen that keeps what was asked of it, and where its strokes went. */
function pen(scale = 1) {
  const calls: string[] = [], fills: string[] = [], top = { y: 0 }; let y0 = 0;
  const g = new Proxy({} as Record<string, unknown>, {
    get: (t, k: string) => (k === "getTransform" ? () => ({ a: scale }) : k in t ? t[k] : (...a: number[]) => { calls.push(k); if (k === "fill") fills.push(String(t.fillStyle)); if (k === "translate") y0 += a[1]!; if (k === "restore") y0 = 0; if (/To$/.test(k)) top.y = Math.min(top.y, y0 + a.at(-1)!); }),
    set: (t, k: string, v) => { t[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { g, calls, fills, top, count: (k: string) => calls.filter((c) => c === k).length };
}
const shop = (scale = 1) => { const made: ReturnType<typeof pen>[] = []; return { made, rose: new Rose((w, h) => { const p = pen(scale); made.push(p); return { width: w, height: h, getContext: () => p.g } as unknown as HTMLCanvasElement; }) }; };

describe("the rose on the charts", () => {
  it("leaves out the finest lines when it is small, and has them all when it is large or the screen is sharp", () => {
    const at = (r: number, scale: number) => { const { made, rose } = shop(scale); rose.draw(pen(scale).g, 100, 100, r); return made[0]!.count("stroke"); };
    expect(at(54, 1)).toBeLessThan(at(54, 2) / 2); expect(at(54, 2)).toBe(at(120, 1));
  });
  it("is light within the ring, so that the wind and her head are seen over it: no solid ink in the star", () => {
    const dark = (c: string) => parseInt(c.slice(1, 3), 16) < 0x60, big = pen(), { made, rose } = shop(); drawEngravedRose(big.g, 0, 0, 54); rose.draw(pen().g, 0, 0, 54);
    expect(big.fills.filter(dark).length).toBeGreaterThan(made[0]!.fills.filter(dark).length + 15);
  });
  it("is drawn once, and laid down again after that; afresh for another size or another screen", () => {
    const { made, rose } = shop(), page = pen(); for (let i = 0; i < 5; i++) rose.draw(page.g, 10 * i, 100, 54);
    expect(made).toHaveLength(1); expect(page.count("drawImage")).toBe(5); rose.draw(page.g, 0, 0, 60); expect(made).toHaveLength(2); rose.draw(pen(2).g, 0, 0, 60); expect(made).toHaveLength(3);
  });
  it("has its lily within the room that is kept for it", () => { const p = pen(); drawEngravedRose(p.g, 0, 0, 100); const b = roseBox(0, 0, 100); expect(b.y0).toBeLessThanOrEqual(p.top.y); expect(b.y0).toBeGreaterThan(-135); });
  it("stands in the corner of the deck's chart under the clock, larger where there is room, and clear of the sheet's edge", () => {
    for (const w of [1280, 1400, 1920]) { const { x, y, r } = roseOnPage(w), b = roseBox(x, y, r); expect(b.y0).toBeGreaterThan(67); expect(b.x1).toBeLessThanOrEqual(w - 10); expect(b.x0).toBeGreaterThan(w - (w < 1360 ? 131 : 160)); expect(r).toBeGreaterThan(50); }
    expect(roseOnPage(1920).r).toBeGreaterThan(roseOnPage(1280).r);
  });
  it("is the only one: no chart draws a plain one", () => {
    const src = (f: string) => readFileSync(join(import.meta.dirname, "../../tools", f), "utf8"); expect(src("deck/src/chart-paper.ts")).not.toMatch(/function drawRose\(/); expect(existsSync(join(import.meta.dirname, "../../tools/scene/rose.ts"))).toBe(false);
    for (const f of ["deck/src/chart-view.ts", "scene/src/week/sheet.ts"]) expect(src(f)).toMatch(/new Rose\(\)/); expect(src("scene/chartsheet.ts")).toMatch(/deck\/src\/rose\.ts/);
  });
});
