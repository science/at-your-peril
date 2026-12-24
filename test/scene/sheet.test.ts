/** The sheet on the painted desk (tools/scene/src/letter/sheet.ts): what is written lies on the paper that was painted. */
import { describe, expect, it } from "vitest";
import { CORNERS, put, toPainting, turned } from "../../tools/scene/src/letter/sheet.ts";
import { PAPERS } from "../../tools/scene/src/letter/memories.ts";
import { HELD, MOVES } from "../../tools/scene/src/stills.ts";
import { fitting, inWindow } from "../../tools/scene/src/pan.ts";

const near = (a: { x: number; y: number }, b: { x: number; y: number }) => { expect(a.x).toBeCloseTo(b.x, 9); expect(a.y).toBeCloseTo(b.y, 9); };
describe("a sheet in a painting", () => {
  it("has its corners at the corners of the paper, and its way back again", () => {
    for (const n of PAPERS) { const c = CORNERS[n]!, m = toPainting(c), [a, b, d, e] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]; [a, b, d, e].forEach((p, i) => near(put(m, p!), c[i]!)); for (const p of [{ x: 0.2, y: 0.7 }, { x: 0.9, y: 0.1 }]) near(put(turned(m), put(m, p)), p); }
  });
  it("goes further from line to line at its foot, which is nearer to him", () => { const m = toPainting(CORNERS["letter-paper"]!), y = (v: number) => put(m, { x: 0.5, y: v }).y; expect(y(1) - y(0.9)).toBeGreaterThan(y(0.1) - y(0)); });
  it("is held still to be read, all of it in the window and clear of the words", () => {
    for (const n of PAPERS) { expect(MOVES[n]).toBeUndefined(); for (const [w, h] of [[1920, 1080], [1366, 768], [2560, 1080], [1280, 800]] as const) { const s = { w, h, covered: 0.33 }, v = fitting(HELD[n]!, 16 / 9, s), over = w / h > 2 ? 0.06 : 0; for (const c of CORNERS[n]!) { const p = inWindow(v, 16 / 9, s, c.x, c.y); expect(p.x, `${n} ${w}`).toBeGreaterThan(-1); expect(p.x, `${n} ${w}`).toBeLessThan(w * 0.70); expect(p.y).toBeGreaterThan(-h * over - 1); expect(p.y).toBeLessThan(h * (1 + over) + 1); } } }
  });
});
