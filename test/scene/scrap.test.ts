/** The scrap of paper that a man's sketch lies on, and the sketch on it (docs/design/the-council.md, "On the chart"; T321). */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FACES, faceOf, manOf, SKETCHED, sketchOf } from "../../tools/scene/src/lightbox/faces.ts";
import { DRAWN, paperOf, scrapOf, TALL } from "../../tools/scene/src/lightbox/scrap.ts";

const MEN = [...new Set(Object.keys(FACES).map(manOf))], W = 210, H = Math.round(W * TALL);
/** What there is at a place on it, given in shares of its width and height: [r, g, b, a]. */
const at = (m: string, k = 1) => { const wide = W * k, high = Math.round(H * k), px = paperOf(scrapOf(m), wide, high, k); return (x: number, y: number) => { const i = 4 * (Math.min(high - 1, Math.floor(y * high)) * wide + Math.min(wide - 1, Math.floor(x * wide))); return [...px.slice(i, i + 4)] as [number, number, number, number]; }; };
const light = (c: readonly number[]) => (c[0]! + c[1]! + c[2]!) / 3, STEPS = Array.from({ length: 101 }, (_, i) => i / 100);
describe("a man's scrap", () => {
  it("is his own and always the same one: no two are alike", () => {
    expect(MEN).toHaveLength(7); for (const m of MEN) expect(scrapOf(m)).toEqual(scrapOf(m));
    expect(new Set(MEN.map((m) => scrapOf(m).sides.map((s) => s.face.map((v) => v.toFixed(4)).join()).join())).size).toBe(7); expect(new Set(MEN.map((m) => scrapOf(m).tilt.toFixed(4))).size).toBe(7);
  });
  it("lies a little askew, and not so far that it looks thrown there", () => { for (const m of MEN) { const d = Math.abs((scrapOf(m).tilt * 180) / Math.PI); expect(d, m).toBeGreaterThan(1); expect(d, m).toBeLessThan(4); } });
  it("is torn on every side, and the paper under its face stands out beyond the face in flaps, broad in one place and not to be seen in another", () => {
    for (const m of MEN) for (const [i, s] of scrapOf(m).sides.entries()) { const shows = s.face.map((v, k) => v - s.under[k]!); expect(Math.min(...shows), `${m} ${i}`).toBeGreaterThanOrEqual(0); expect(Math.min(...shows), `${m} ${i}`).toBeLessThan(0.004); expect(Math.max(...shows), `${m} ${i}`).toBeGreaterThan(0.015); expect(Math.max(...s.face), `${m} ${i}`).toBeLessThan(DRAWN.x0); expect(Math.min(...s.under), `${m} ${i}`).toBeGreaterThan(0.002); }
  });
  it("is whole where the man is drawn on it, and nothing of it is at its very corners", () => {
    for (const m of MEN) { const c = at(m); for (const x of STEPS) for (const y of STEPS) if (x > DRAWN.x0 && x < DRAWN.x1 && y > DRAWN.y0 && y < DRAWN.y1) expect(c(x, y)[3], `${m} ${x} ${y}`).toBe(255); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) expect(c(x, y)[3], `${m} ${x} ${y}`).toBe(0); }
  });
  it("has a grain that takes the light, and so little of it that the pencil is not lost in it", () => {
    for (const m of MEN) { const c = at(m), l = STEPS.flatMap((x) => STEPS.filter((y) => x > 0.2 && x < 0.8 && y > 0.2 && y < 0.8).map((y) => light(c(x, y)))), mean = l.reduce((a, b) => a + b, 0) / l.length, off = Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / l.length); expect(mean, m).toBeGreaterThan(225); expect(off, m).toBeGreaterThan(1); expect(off, m).toBeLessThan(6); }
  });
  it("is the same scrap on a finer screen", () => { const a = at("ashby"), b = at("ashby", 2); let other = 0; for (const x of STEPS) for (const y of STEPS) if ((a(x, y)[3] > 127) !== (b(x, y)[3] > 127)) other++; expect(other).toBeLessThan(STEPS.length ** 2 / 100); });
});

interface Sketches { sketches: Record<string, { of: string; title: string; size: string }>; pictures: Record<string, unknown> }
describe("the sketches", () => {
  const cards = JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as Sketches, there = (f: string) => existsSync(`tools/scene/public/stills/${f}`);
  it("are named by the pictures that they stand for, so that a whole set is brought in by its files alone", () => { expect(sketchOf("breakfast-ashby-plain")).toBe("sketch-ashby-plain.webp"); for (const [name, c] of Object.entries(cards.sketches)) { expect(there(`${name}.webp`), name).toBe(true); expect(`${name}.webp`).toBe(sketchOf(c.of)); expect(cards.pictures[c.of], name).toBeDefined(); } });
  it("are shown of every man or of none: no scene has one man drawn and another in oils", () => { if (SKETCHED) for (const n of Object.keys(FACES)) expect(there(sketchOf(n)), n).toBe(true); const is = Object.keys(FACES).map((n) => !!faceOf([n])!.cut); expect(new Set(is).size).toBe(1); expect(is[0]).toBe(!SKETCHED); });
  it("and a man's sketch in another mood is on the same scrap", () => { expect(faceOf(["breakfast-lisle-eager"], true)).toMatchObject({ file: "sketch-lisle-eager.webp", man: "lisle" }); expect(faceOf(["breakfast-lisle-telling"], true)!.man).toBe("lisle"); });
});
