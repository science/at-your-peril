/** The council held on the chart, what the page works out for it (docs/design/the-council.md, "On the chart"; T321): what is pencilled on the sheet, where the glass is laid, and how each face is cut from its painting. */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Jot } from "../../src/exercise/lightbox.ts";
import { FACES, faceOf } from "../../tools/scene/src/lightbox/faces.ts";
import { leaderEnd, type LabelBox } from "../../tools/deck/src/chart.ts";
import { blocksFor, crosses, handleFor, leansTo, lensFor, MOST, NEARER, readInFull, written, type Geometry, type Lens } from "../../tools/scene/src/lightbox/on-chart.ts";

const note = (id: string, of: Jot["of"], by: string, words: string, at: Jot["at"] = "brehat"): Jot => ({ id, of, by, words, at });
const ROCKS = note("ground-brehat#0", "landing", "Mr Penhallow", "Rocks for a league round it."), MILES = note("orders-brehat#0", "for", "Mr Ashby", "Twenty-four miles from the cove."), RAID = note("plan-order-raid-brehat", "for", "Mr Ashby", "Would go in."), BAD = note("against-shoal-water-raid-brehat", "against", "Mr Penhallow", "It is bad water.");

describe("what is pencilled on the sheet", () => {
  it("stands at its place in the order in which it was heard, in few words", () => {
    expect(written([ROCKS, MILES]).brehat!.map((l) => l.words)).toEqual(["rocks for a league, hard tide", "twenty-four miles from the cove"]); expect(written([ROCKS]).erquy).toBeUndefined();
    expect(written([{ id: "orders", of: "there", by: "Mr Ashby", words: "Make a noise." }])).toEqual({});
  });
  it("is not written twice, and a later word of the same matter takes the place of the earlier", () => { expect(written([ROCKS, MILES, ROCKS]).brehat).toHaveLength(2); expect(written([note("stands", "for", "Mr Ashby", "What was settled still stands."), ROCKS, note("stands", "landing", "Mr Penhallow", "What was settled must wait.")]).brehat!.map((l) => l.words)).toEqual(["must wait for the weather", "rocks for a league, hard tide"]); });
  it("is never more than there is room for: one more of a kind is written in the place of the oldest of that kind", () => {
    const five = [ROCKS, MILES, note("pilot-brehat#0", "there", "Renouf", "Pilots."), RAID, BAD], more = note("against-long-way-look-brehat", "against", "Mr Penhallow", "A long way.");
    const was = written(five).brehat!, now = written([...five, more]).brehat!; expect(was).toHaveLength(MOST); expect(now).toHaveLength(MOST); expect(now[4]!.words).toBe("Penhallow: a long way to go"); expect(now.slice(0, 4)).toEqual(was.slice(0, 4));
  });
  it("and is read in full by its place: every note, by kinds, with who said it", () => expect(readInFull([BAD, ROCKS, MILES, RAID], "brehat")).toEqual([{ title: "The landing and the hours", said: [{ by: "Mr Penhallow", words: "Rocks for a league round it." }] }, { title: "For it", said: [{ by: "Mr Ashby", words: "Twenty-four miles from the cove. Would go in." }] }, { title: "Against it", said: [{ by: "Mr Penhallow", words: "It is bad water." }] }]));
});

const box = (x0: number, y0: number, w: number, h: number) => ({ x0, y0, x1: x0 + w, y1: y0 + h });
const G: Geometry = { size: { w: 800, h: 700 }, r: 70, ring: 12, rest: { px: 120, py: 620 }, numbers: { erquy: { px: 485, py: 478 }, "saint-quay": { px: 302, py: 488 }, "saint-brieuc": { px: 350, py: 571 } },
  spots: { "cap-erquy": { px: 493, py: 525 }, erquy: { px: 503, py: 537 }, "saint-quay": { px: 256, py: 516 }, binic: { px: 258, py: 569 }, "le-legue": { px: 322, py: 645 }, cove: { px: 488, py: 531 } },
  names: { binic: box(215, 540, 35, 26), "saint-quay": box(178, 486, 72, 26), "le-legue": box(265, 615, 48, 26), cove: box(419, 500, 62, 16), "the place erquy": box(421, 448, 47, 26), "the place saint-quay": box(319, 459, 80, 26), "the place saint-brieuc": box(366, 541, 94, 26) } };
const ends = (b: LabelBox) => [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].map(([px, py]) => ({ px: px!, py: py! }));
/** Seen whole through it: what is under it is seen larger, so its edge shows less than lies under its rim. */
const seenIn = (l: Lens, p: { px: number; py: number }) => Math.hypot(l.px - p.px, l.py - p.py) <= l.r / NEARER;
describe("where the glass is laid", () => {
  it("on the very spot that the line names, with the whole of its name under it", () => { for (const spot of ["binic", "saint-quay", "le-legue"]) { const l = lensFor({ spot }, G)!; for (const p of [G.spots[spot]!, ...ends(G.names[spot]!)]) expect(seenIn(l, p), spot).toBe(true); } });
  it("and clear of the ring of the place that it is at", () => { for (const [place, spot] of [["saint-quay", "binic"], ["saint-brieuc", "le-legue"], ["saint-quay", "saint-quay"]] as const) { const l = lensFor({ place, spot }, G)!, n = G.numbers[place]!; expect(Math.hypot(l.px - n.px, l.py - n.py), spot).toBeGreaterThan(l.r * 1.085 + G.ring); } });
  it("and the mark itself before all, where its ring is too near for both: the ring is then seen whole through the glass, and not cut by the rim", () => { const l = lensFor({ place: "erquy", spot: "cove" }, G)!, n = G.numbers.erquy!, far = Math.hypot(l.px - n.px, l.py - n.py); expect(seenIn(l, G.spots.cove!)).toBe(true); expect(far > l.r * 1.085 + G.ring || far + G.ring <= l.r / NEARER + 1, `${far} of ${l.r}`).toBe(true); });
  it("near the middle of it, for what has no name on the sheet", () => { const l = lensFor({ place: "saint-brieuc", spot: "town" }, { ...G, spots: { ...G.spots, town: { px: 300, py: 610 } } })!; expect(Math.hypot(l.px - 300, l.py - 610)).toBeLessThan(l.r * 0.5); });
  it("and if it names no spot, on the stretch of coast: its ring and its name, both whole", () => { for (const place of ["erquy", "saint-quay", "saint-brieuc"]) { const l = lensFor({ place }, G)!; for (const p of ends(G.names[`the place ${place}`]!)) expect(seenIn(l, p), place).toBe(true); const n = G.numbers[place]!; expect(Math.hypot(l.px - n.px, l.py - n.py) + G.ring).toBeLessThanOrEqual(l.r / NEARER + 1); } });
  it("much of one size, and wholly upon the paper", () => { const low = { ...G, spots: { ...G.spots, low: { px: 330, py: 680 } } }; for (const on of [{ spot: "low" }, { spot: "cove" }, { place: "erquy" }, { spot: "binic" }]) { const l = lensFor(on, low)!; expect(l.r).toBeGreaterThan(50); expect(l.r).toBeLessThan(95); expect(l.py + l.r * 1.085).toBeLessThan(700); } });
  it("nowhere that is not on the sheet", () => { expect(lensFor({ place: "nowhere" }, G)).toBeUndefined(); expect(lensFor(undefined, G)).toBeUndefined(); });
  it("with its handle to whichever side hides the least, and within the sheet", () => {
    const sheet = { x0: 0, y0: 0, x1: 800, y1: 700 }, a = handleFor({ px: 400, py: 300 }, 70, [{ x0: 430, y0: 330, x1: 600, y1: 420 }], sheet); const tip = { x: 400 + 150 * Math.cos(a), y: 300 + 150 * Math.sin(a) }; expect(tip.x > 430 && tip.y > 330 && tip.y < 420 && tip.x < 600).toBe(false);
    const low = handleFor({ px: 400, py: 640 }, 70, [], sheet); expect(640 + 150 * Math.sin(low)).toBeLessThan(700);
  });
});

describe("what a line does with the glass", () => {
  it("one about a place has it there; one by a man about no place, laid aside; and what is only told leaves it", () => {
    expect(leansTo({ words: "", by: "Mr Ashby", on: { place: "erquy" } })).toEqual({ place: "erquy" }); expect(leansTo({ words: "", by: "Mr Ashby" })).toBe("aside"); expect(leansTo({ words: "The steward comes round." })).toBe("stays");
  });
});

describe("where the places' notes are written", () => {
  const sheet = { x0: 0, y0: 0, x1: 800, y1: 700 }, over = (a: LabelBox, b: LabelBox) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, at = { a: { px: 400, py: 300 } }, put = (o: Partial<Parameters<typeof blocksFor>[1]> = {}) => blocksFor(at, { w: 170, h: 70, placed: [], within: sheet, shore: [], lenses: () => [], ...o });
  const far = (b: LabelBox, p: { px: number; py: number }) => Math.hypot(Math.max(b.x0 - p.px, 0, p.px - b.x1), Math.max(b.y0 - p.py, 0, p.py - b.y1));
  it("as near its ring as there is room, over nothing that is written, and off the shore if it can be", () => {
    const placed = [box(390, 290, 130, 40)], shore = Array.from({ length: 60 }, (_, i) => ({ px: 340 + i, py: 360 })), b = put({ placed, shore }).a!;
    expect(over(b, placed[0]!)).toBe(false); expect(shore.some((p) => p.px > b.x0 && p.px < b.x1 && p.py > b.y0 && p.py < b.y1)).toBe(false); expect(far(b, at.a)).toBeLessThan(60);
  });
  it("and not where the glass will lie when the place is spoken of, if there is room elsewhere", () => { const lens = { px: 440, py: 300, r: 80, cost: 120 }, b = put({ lenses: () => [lens] }).a!; expect(far(b, lens)).toBeGreaterThanOrEqual(80); });
  it("each where the others can have theirs near as well, whichever is asked for first", () => {
    // Between two lines of writing there is room for three abreast: no one of them is to be sent over the other side for having come last.
    const three = { a: { px: 200, py: 300 }, b: { px: 300, py: 300 }, c: { px: 400, py: 300 } }, all = blocksFor(three, { w: 170, h: 70, placed: [box(0, 0, 800, 210), box(0, 310, 800, 390)], within: sheet, shore: [], lenses: () => [] });
    expect(Object.keys(all).sort()).toEqual(["a", "b", "c"]); for (const [k, b] of Object.entries(all)) expect(far(b, three[k as "a"]), k).toBeLessThan(110);
  });
  it("with a line to its ring that runs over no name, if there is room for that", () => {
    const name = box(360, 226, 80, 26), b = put({ placed: [name, box(0, 262, 380, 120), box(420, 262, 380, 120)] }).a!, e = leaderEnd(at.a, b); // a name just above the ring, and land to either side
    expect(crosses(at.a, e, name)).toBe(false); expect(crosses({ px: 0, py: 0 }, { px: 100, py: 100 }, box(40, 40, 20, 20))).toBe(true); expect(crosses({ px: 0, py: 0 }, { px: 30, py: 30 }, box(40, 40, 20, 20))).toBe(false);
  });
  it("and nowhere, if there is none", () => expect(put({ placed: [sheet] })).toEqual({}));
});

describe("the face of whoever speaks", () => {
  const dir = join(import.meta.dirname, "../../tools/scene/public/stills"), OILS = readdirSync(dir).filter((f) => /^breakfast-.+\.webp$/.test(f) && !/-(table|chart|after)\.webp$/.test(f)).map((f) => f.slice(0, -5));
  it("is there for every picture of a man at the breakfast, and is a file that there is", () => { // The doctor's painting reaches main with the landing staged just before this one.
    const there = Object.entries(FACES).filter(([n, f]) => n !== "breakfast-doctor-plain" || existsSync(join(dir, f.file))); expect(there.map(([n]) => n).sort()).toEqual(OILS.sort()); for (const [, f] of there) expect(existsSync(join(dir, f.file)), f.file).toBe(true); });
  it("is cut head and shoulders out of its painting, and does not run off it", () => { for (const [name, { cut }] of Object.entries(FACES)) if (cut) { expect(cut.x, name).toBeGreaterThanOrEqual(0); expect(cut.x + cut.w, name).toBeLessThanOrEqual(1); expect(cut.y + cut.h, name).toBeLessThanOrEqual(1); expect((cut.w * 16) / (cut.h * 9), name).toBeCloseTo(0.9, 1); } });
  it("is none for the table, or for a man who has not been painted", () => { expect(faceOf(["breakfast-table"])).toBeUndefined(); expect(faceOf(["breakfast-ashby-plain"])?.name).toBe("breakfast-ashby-plain"); });
});
