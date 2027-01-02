/** The scrap of paper that a man's sketch lies on, and the sketch on it (docs/design/the-council.md, "On the chart"; T321). */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FACES, faceOf, manOf, SKETCHED, sketchOf } from "../../tools/scene/src/lightbox/faces.ts";
import { DRAWN, outline, scrapOf, TALL } from "../../tools/scene/src/lightbox/scrap.ts";

const MEN = [...new Set(Object.keys(FACES).map(manOf))], W = 210, H = W * TALL;
describe("a man's scrap", () => {
  it("is his own and always the same one: no two are alike", () => { expect(MEN).toHaveLength(7); for (const m of MEN) expect(scrapOf(m)).toEqual(scrapOf(m)); expect(new Set(MEN.map((m) => JSON.stringify(scrapOf(m).sides.map((s) => s.in)))).size).toBe(7); expect(new Set(MEN.map((m) => scrapOf(m).tilt.toFixed(4))).size).toBe(7); });
  it("is torn on one side or on two that meet, and cut or folded on the others", () => { for (const m of MEN) { const torn = scrapOf(m).sides.flatMap((s, i) => (s.edge === "torn" ? [i] : [])); expect(torn.length, m).toBeGreaterThan(0); expect(torn.length, m).toBeLessThan(3); if (torn.length === 2) expect((torn[1]! - torn[0]!) % 2, m).toBe(1); } });
  it("lies a little askew, and not so far that it looks thrown there", () => { for (const m of MEN) { const d = Math.abs((scrapOf(m).tilt * 180) / Math.PI); expect(d, m).toBeGreaterThan(1); expect(d, m).toBeLessThan(4); } });
  it("has room on it for the man, clear of the tears and of their pale edge: a tear may take a corner, where nothing of him is", () => {
    // His shoulders come to both sides of the drawing, and his coat runs down to the middle of its foot; his hair keeps within three fifths of the breadth.
    const man = (x: number, y: number) => y > DRAWN.y0 && y < DRAWN.y1 && (y < 0.5 ? x > 0.2 && x < 0.8 : y < 0.86 ? x > DRAWN.x0 && x < DRAWN.x1 : x > 0.2 && x < 0.8);
    for (const m of MEN) for (const p of outline(scrapOf(m), W, H, true)) expect(man(p.x / W, p.y / H), `${m} ${(p.x / W).toFixed(3)} ${(p.y / H).toFixed(3)}`).toBe(false);
  });
  it("has been torn so that it can be seen: the tear comes in by a twentieth of its width and more somewhere", () => { for (const m of MEN) expect(Math.max(...scrapOf(m).sides.filter((s) => s.edge === "torn").flatMap((s) => s.in)), m).toBeGreaterThan(0.05); });
  it("was folded once, if it was, where the fold does not run over his face", () => { for (const m of MEN) { const c = scrapOf(m).crease; if (c !== null) expect(c, m).toBeGreaterThan(0.68); } });
  it("has an outline that goes round once and does not cross itself", () => { for (const m of MEN) { const o = outline(scrapOf(m), W, H); let turned = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]!, a = Math.atan2(p.y - H / 2, p.x - W / 2), b = Math.atan2(q.y - H / 2, q.x - W / 2), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); turned += d; expect(d, m).toBeGreaterThan(-0.02); }); expect(turned).toBeCloseTo(2 * Math.PI, 4); } });
});

interface Sketches { sketches: Record<string, { of: string; title: string; size: string }>; pictures: Record<string, unknown> }
describe("the sketches", () => {
  const cards = JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as Sketches, there = (f: string) => existsSync(`tools/scene/public/stills/${f}`);
  it("are named by the pictures that they stand for, so that a whole set is brought in by its files alone", () => { expect(sketchOf("breakfast-ashby-plain")).toBe("sketch-ashby-plain.webp"); for (const [name, c] of Object.entries(cards.sketches)) { expect(there(`${name}.webp`), name).toBe(true); expect(`${name}.webp`).toBe(sketchOf(c.of)); expect(cards.pictures[c.of], name).toBeDefined(); } });
  it("are shown of every man or of none: no scene has one man drawn and another in oils", () => { if (SKETCHED) for (const n of Object.keys(FACES)) expect(there(sketchOf(n)), n).toBe(true); const is = Object.keys(FACES).map((n) => !!faceOf([n])!.cut); expect(new Set(is).size).toBe(1); expect(is[0]).toBe(!SKETCHED); });
  it("and a man's sketch in another mood is on the same scrap", () => { expect(faceOf(["breakfast-lisle-eager"], true)).toMatchObject({ file: "sketch-lisle-eager.webp", man: "lisle" }); expect(faceOf(["breakfast-lisle-telling"], true)!.man).toBe("lisle"); });
});
