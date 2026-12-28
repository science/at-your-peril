/** What grows about the pilot's bay (docs/design/the-pilots-channel.md, "The land"; T255), and that the pilot's marks can be seen over it. */
import { describe, expect, it } from "vitest";
import { byTheLine, onTheLine, PILOTS_MARKS, pilotsBay } from "../../src/coast/pilots-bay.ts";
import { clearSight, heightOf, LOOKS_FROM, pilotsTrees } from "../../src/coast/pilots-woods.ts";

const c = pilotsBay(), trees = pilotsTrees(c);
/** The tallest tree near a place (m), by squares of 25 m. */
const over = (() => { const m = new Map<string, number>(), key = (x: number, y: number) => `${Math.floor(x / 25)},${Math.floor(y / 25)}`; for (const t of trees) m.set(key(t.x, t.y), Math.max(m.get(key(t.x, t.y)) ?? 0, t.tall)); return (x: number, y: number) => m.get(key(x, y)) ?? 0; })();

describe("the woods about the pilot's bay", () => {
  it("fill the valley behind the cove and come down to the head of its beach, where the friends show their light", () => {
    const near = trees.filter((t) => Math.hypot(t.x, t.y - 40) < 350 && t.kind !== "gorse" && t.tall > 4);
    expect(near.length).toBeGreaterThan(150);
    expect(Math.max(...near.map((t) => t.y))).toBeGreaterThan(30);
    // Nothing is between the light and the sea.
    expect(trees.filter((t) => Math.abs(t.x) < 40 && t.y > 5)).toEqual([]);
  });
  it("stand on the land, and are the same in every game", () => {
    for (const t of trees) expect(heightOf(c, t.x, t.y)).toBeGreaterThan(12);
    expect(pilotsTrees(pilotsBay())).toEqual(trees);
    expect(trees.length).toBeGreaterThan(1500);
    expect(trees.length).toBeLessThan(14000);
  });
  it("leave every mark to be made out from where the pilot uses it, its upper half clear of the hills and the trees", () => {
    const hidden: string[] = [];
    // The spire and the tree from where he begins, for they are what he beats by; the rock and the mill from the entry on.
    for (const m of PILOTS_MARKS) for (const [k, p] of [...(m.id === "spire" || m.id === "tree" ? [LOOKS_FROM[0]!, LOOKS_FROM[1]!] : []), onTheLine(-2100), onTheLine(-1500), onTheLine(-1000), onTheLine(-500), onTheLine(0)].entries()) {
      const foot = heightOf(c, m.x, m.y);
      if (!clearSight(c, p, { x: m.x, y: m.y, up: foot + (m.top - foot) * 0.5 }, over)) hidden.push(`${m.id} from ${k}`);
    }
    expect(hidden).toEqual([]);
  });
  it("leave the lone tree alone on its hill, with others about the shore that may be taken for it", () => {
    const lone = PILOTS_MARKS.find((m) => m.id === "tree")!;
    expect(trees.filter((t) => Math.hypot(t.x - lone.x, t.y - lone.y) < 300)).toEqual([]);
    expect(trees.filter((t) => t.kind === "thorn" && t.tall > 6).length).toBeGreaterThan(8);
    // Against the sky from the entry: none beside it stands higher than its foot.
    const from = onTheLine(-2100), way = (q: { x: number; y: number }) => (Math.atan2(q.x - from.x, q.y - from.y) * 180) / Math.PI, high = (q: { x: number; y: number }, up: number) => (up - 11) / Math.hypot(q.x - from.x, q.y - from.y);
    expect(trees.filter((t) => Math.abs(way(t) - way(lone)) < 2 && high(t, heightOf(c, t.x, t.y) + t.tall) > high(lone, heightOf(c, lone.x, lone.y) + 2))).toEqual([]);
    expect(Math.min(...trees.filter((t) => t.tall > 2.2).map((t) => { const l = byTheLine(t); return l.along > 0 && l.along < 2300 ? Math.abs(l.off) : 999; }))).toBeGreaterThan(55);
  });
  it("the marks stand as high above their ground as such things do", () => {
    const tall = Object.fromEntries(PILOTS_MARKS.map((m) => [m.id, m.top - heightOf(c, m.x, m.y)]));
    expect(tall.spire).toBeGreaterThan(24); expect(tall.spire).toBeLessThan(36);
    expect(tall.tree).toBeGreaterThan(13); expect(tall.tree).toBeLessThan(20);
    expect(tall.rock).toBeGreaterThan(7); expect(tall.rock).toBeLessThan(12);
    expect(tall.mill).toBeGreaterThan(16); expect(tall.mill).toBeLessThan(23);
  });
});
