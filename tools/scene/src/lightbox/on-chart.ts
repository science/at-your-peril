/**
 * The council held on the chart, as it is worked out (docs/design/the-council.md, "On the chart"; T321): what is pencilled at each place, where there is room for it, and where the reading glass is laid. What is drawn of it is in bay.ts.
 */
import { briefOf } from "../../../../src/exercise/council-brief.ts";
import { TITLES, type Bears, type NoteGroup } from "../../../../src/exercise/council-notes.ts";
import type { Drawn, Jot, Whereabouts } from "../../../../src/exercise/lightbox.ts";
import { leaderEnd, type LabelBox } from "../../../deck/src/chart.ts";

export interface Px { px: number; py: number }
/** So many lines are written on the sheet at one place; the rest is read where the place is pointed at. */
export const MOST = 5;
/** A line on the sheet: the note that it is of, and the few words of it. */
export interface Pencilled { id: string; of: Bears; words: string }

/** What stands at each place, of all that has been noted, in the order in which it was heard. */
export function written(notes: readonly Jot[]): Record<string, Pencilled[]> {
  const out: Record<string, Pencilled[]> = {};
  for (const n of notes) {
    const words = briefOf(n); if (!n.at || !words) continue;
    for (const [at, ls] of Object.entries(out)) if (at !== n.at) out[at] = ls.filter((l) => l.id !== n.id || n.id.includes("-feint-"));
    const here = (out[n.at] ??= []), it = { id: n.id, of: n.of, words }, was = here.findIndex((l) => l.id === n.id || l.words === words), old = here.findIndex((l) => l.of === n.of);
    if (was >= 0) here[was] = it; else if (here.length < MOST) here.push(it); else here[old >= 0 ? old : 0] = it;
  }
  return Object.fromEntries(Object.entries(out).filter(([, ls]) => ls.length));
}

/** Everything that has been noted of a place, as it is read there: by what it bears on, one man's words together. */
export function readInFull(notes: readonly Jot[], place: string): NoteGroup[] {
  const last = [...new Map(notes.filter((n) => n.at === place).map((n) => [n.id, n])).values()];
  return (Object.keys(TITLES) as Bears[]).flatMap((of) => { const said: NoteGroup["said"] = []; for (const n of last.filter((y) => y.of === of)) { const by = n.by.replace(/^./, (c) => c.toUpperCase()), it = said.find((s) => s.by === by); if (it) it.words += ` ${n.words}`; else said.push({ by, words: n.words }); } return said.length ? [{ title: TITLES[of], said }] : []; });
}

/** What a line does with the glass: lays it somewhere, lays it aside, for a man who speaks of no place, or leaves it where it is. */
export const leansTo = (l: Drawn): Whereabouts | "aside" | "stays" => l.on ?? (l.by ? "aside" : "stays");

/** How much nearer things look through the glass. */
export const NEARER = 1.18;
/** The brass about it, of its radius. */
export const RIM = 0.085;
/** Where everything lies on the sheet as it is drawn now: its `size`; `r`, the radius of the glass where nothing wants it larger or smaller, and `ring`, of a place's ring; `rest`, where the glass lies when it is laid aside; and the boxes of the `names` ("the place erquy", for a stretch of coast). */
export interface Geometry { size: { w: number; h: number }; r: number; ring: number; rest: Px; numbers: Readonly<Record<string, Px>>; spots: Readonly<Record<string, Px>>; names: Readonly<Record<string, LabelBox>> }
export interface Lens extends Px { r: number }
const corners = (b: LabelBox): Px[] => [{ px: b.x0, py: b.y0 }, { px: b.x1, py: b.y0 }, { px: b.x0, py: b.y1 }, { px: b.x1, py: b.y1 }];
const apart = (a: Px, b: Px) => Math.hypot(a.px - b.px, a.py - b.py);
/**
 * The glass for a line that is about this; undefined for what is not on the sheet. What is spoken of is whole under it with its name: a spot, and then the ring of its place is left clear, or is whole under it too; or a stretch of coast, by its ring. It is as near the
 * usual size as that allows, and its rim cuts as few other names as may be.
 */
export function lensFor(on: Whereabouts | undefined, g: Geometry): Lens | undefined {
  const spot = on?.spot ? g.spots[on.spot] : undefined, ring = on?.place ? g.numbers[on.place] : undefined, mid = spot ?? ring; if (!mid) return undefined;
  const own = spot ? on!.spot! : `the place ${on!.place!}`, name = g.names[own], must = [mid, ...(name ? corners(name) : [])], others = Object.entries(g.names).filter(([k]) => k !== own).map(([, b]) => b);
  let best: { lens: Lens; cost: number } | undefined;
  const x = must.map((p) => p.px), y = must.map((p) => p.py), c0 = { px: (Math.min(...x) + Math.max(...x)) / 2, py: (Math.min(...y) + Math.max(...y)) / 2 };
  for (let r = g.r * 0.76; r <= g.r * 1.3; r += g.r * 0.06) { const out = r * (1 + RIM) + 3, sees = r / NEARER - 2;
    for (let dx = -60; dx <= 60; dx += 4) for (let dy = -60; dy <= 60; dy += 4) {
      const c = { px: c0.px + dx, py: c0.py + dy }; if (c.px < out || c.px > g.size.w - out || c.py < out || c.py > g.size.h - out) continue;
      const short = 4 * Math.max(0, apart(c, mid) + 5 - sees) + must.reduce((s, p) => s + Math.max(0, apart(c, p) - sees), 0) + (spot ? 0 : Math.max(0, apart(c, mid) + g.ring - sees)), covers = spot && ring ? Math.max(0, Math.min(out + g.ring - apart(c, ring), apart(c, ring) + g.ring - sees)) : 0;
      const near = short * 40 + covers * 25 + Math.abs(r - g.r) * 0.9 + apart(c, c0) * 0.25 + Math.max(0, apart(c, mid) - sees * 0.45) * (name ? 0.25 : 4); if (best && near >= best.cost) continue;
      const cost = near + 9 * others.filter((b) => Math.hypot(Math.max(b.x0 - c.px, 0, c.px - b.x1), Math.max(b.y0 - c.py, 0, c.py - b.y1)) < out && corners(b).some((p) => apart(c, p) > sees)).length; if (!best || cost < best.cost) best = { lens: { ...c, r }, cost };
    } }
  return best?.lens;
}

/** How long the handle is, of the glass's radius, from the middle of the glass to its end. */
export const HANDLE = 2.15;
/** Which way the handle lies (radians, clockwise from the right): over as little as may be of what is written, and not off the sheet; down to the right, all else alike. */
export function handleFor(c: Px, r: number, written_: readonly LabelBox[], within: LabelBox): number {
  const over = (a: number): number => { let n = 0; for (let k = 1.1; k <= HANDLE; k += 0.15) { const x = c.px + Math.cos(a) * r * k, y = c.py + Math.sin(a) * r * k; if (x < within.x0 || x > within.x1 || y < within.y0 || y > within.y1) n += 3; if (written_.some((b) => x > b.x0 - 5 && x < b.x1 + 5 && y > b.y0 - 5 && y < b.y1 + 5)) n++; } return n; };
  return Array.from({ length: 16 }, (_, i) => (Math.PI * (2 + i)) / 8).map((a, i) => ({ a, n: over(a) + Math.min(i, 16 - i) * 0.05 })).sort((a, b) => a.n - b.n)[0]!.a % (2 * Math.PI);
}

/** What the notes' places are found by: the size of each (`w` by `h`), what is `placed` already, the sheet's edges, its shore, and where the glass will lie (`lenses`, for a place's own notes), each with what it counts for. */
export interface Room { w: number; h: number; placed: readonly LabelBox[]; within: LabelBox; shore: readonly Px[]; lenses: (id: string) => readonly (Px & { r: number; cost: number })[] }
/** Whether a line from one point to another runs over a box. */
export function crosses(a: Px, b: Px, box: LabelBox): boolean {
  let from = 0, to = 1;
  for (const [p, d, lo, hi] of [[a.px, b.px - a.px, box.x0, box.x1], [a.py, b.py - a.py, box.y0, box.y1]] as const) { if (!d) { if (p < lo || p > hi) return false; continue; } const s = (lo - p) / d, t = (hi - p) / d; from = Math.max(from, Math.min(s, t)); to = Math.min(to, Math.max(s, t)); }
  return from <= to;
}
/**
 * Room for the notes of each place: as near its ring as may be, over nothing that is written, and clear of the shore and of the glass if that does not take them far. They are tried in every order, for the one that has the first choice
 * may send another across the sheet, and the order is taken in which the farthest are least far.
 */
export function blocksFor(at: Readonly<Record<string, Px>>, o: Room): Record<string, LabelBox> {
  const ids = Object.keys(at), { w, h } = o, over = (a: LabelBox, b: LabelBox) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, free: LabelBox[] = [];
  for (let x0 = o.within.x0; x0 + w <= o.within.x1; x0 += 8) for (let y0 = o.within.y0; y0 + h <= o.within.y1; y0 += 6) { const b = { x0, y0, x1: x0 + w, y1: y0 + h }; if (!o.placed.some((p) => over(p, b))) free.push(b); }
  // The shore is thousands of points: counted once by squares of 6, and a box by the squares under it.
  const squares = new Map<number, number>(); for (const p of o.shore) { const k = Math.floor(p.px / 6) * 10000 + Math.floor(p.py / 6); squares.set(k, (squares.get(k) ?? 0) + 1); }
  const coast = [...squares].map(([k, n]) => ({ px: Math.floor(k / 10000) * 6 + 3, py: (k % 10000) * 6 + 3, n })), ashore = free.map((b) => { let n = 0; for (const p of coast) if (p.px > b.x0 - 4 && p.px < b.x1 + 4 && p.py > b.y0 - 4 && p.py < b.y1 + 4) n += p.n; return 5 * n; }), to = (b: LabelBox, p: Px) => Math.hypot(Math.max(b.x0 - p.px, 0, p.px - b.x1), Math.max(b.y0 - p.py, 0, p.py - b.y1));
  const choices = ids.map((id) => { const p = at[id]!, ls = o.lenses(id), names = o.placed.filter((b) => !(p.px >= b.x0 && p.px <= b.x1 && p.py >= b.y0 && p.py <= b.y1)); return free.map((box, i) => ({ box, cost: to(box, p) + 45 * names.filter((b) => crosses(p, leaderEnd(p, box), b)).length + 0.12 * Math.hypot(box.x0 + w / 2 - p.px, box.y0 + h / 2 - p.py) + ashore[i]! + ls.reduce((s, l) => s + Math.max(0, Math.min(1, (l.r - to(box, l)) / 30)) * l.cost, 0) })).sort((a, b) => a.cost - b.cost); });
  let best: { boxes: (LabelBox | undefined)[]; cost: number } | undefined;
  const go = (left: number[], boxes: (LabelBox | undefined)[], cost: number): void => {
    if (best && cost >= best.cost) return; if (!left.length) { best = { boxes, cost }; return; }
    for (const i of left) { const c = choices[i]!.find(({ box }) => !boxes.some((b) => b && over(b, box))), next = [...boxes]; next[i] = c?.box; go(left.filter((j) => j !== i), next, cost + (c ? c.cost + c.cost ** 2 / 90 : 5000)); }
  };
  go(ids.map((_, i) => i), [], 0);
  return Object.fromEntries(ids.flatMap((id, i) => { const b = best?.boxes[i]; return b ? [[id, b]] : []; }));
}
