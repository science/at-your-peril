/**
 * Where a line laid off on the chart crosses the land (docs/design/the-chart-book.md, 4), by the shores that the wide sheets print: a fact about the line, told
 * whichever sheet lies open. Each stretch of it is looked at on the closest sheet that holds it. Rocks, and the sands that dry, are not counted: only the land.
 * Pure.
 */
import { WIDE } from "./chart-book.ts";
import { local, type En, type LatLon, type PageSheet } from "./chart.ts";

/** A line from a port begins on the land as the sheet has it, and one to a port ends there: so much of it at a place he named is no crossing (miles). */
const IN_PORT = 2.5;
/** A name lies so near the land it is told by (miles), or the latitude is told. */
const BY = 15;
/** Less land than this is beneath what a sheet can show: so many times what its coast was thinned by. */
const SHOWN = 1.5;
const CELL = 6;

interface Shore { sheet: PageSheet; least: number; near: (a: En, b: En) => [En, En][]; wet: En[] }
/** A sheet's shore on its own paper, in squares, so that a line need not be tried against all of it. */
function shoreOf(w: (typeof WIDE)[number]): Shore {
  const squares = new Map<string, [En, En][]>(), cells = (a: En, b: En): string[] => {
    const out: string[] = [], lo = (x: number, y: number) => Math.floor(Math.min(x, y) / CELL), hi = (x: number, y: number) => Math.floor(Math.max(x, y) / CELL);
    for (let e = lo(a.e, b.e); e <= hi(a.e, b.e); e++) for (let n = lo(a.n, b.n); n <= hi(a.n, b.n); n++) out.push(`${e},${n}`);
    return out;
  };
  const xs = w.coast.shore;
  for (let k = 0; k + 3 < xs.length; k += 4) {
    const a = local(w.sheet, { lat: xs[k]!, lon: xs[k + 1]! }), b = local(w.sheet, { lat: xs[k + 2]!, lon: xs[k + 3]! }), s: [En, En] = [a, b];
    for (const c of cells(a, b)) { const l = squares.get(c); if (l) l.push(s); else squares.set(c, [s]); }
  }
  return { sheet: w.sheet, least: w.thin * SHOWN, near: (a, b) => [...new Set(cells(a, b).flatMap((c) => squares.get(c) ?? []))], wet: w.coast.soundings.map((s) => local(w.sheet, s)) };
}
/** The closest sheets first; made when a passage is first laid off, as it takes a tenth of a second. */
let made: readonly Shore[] | null = null;
const shores = (): readonly Shore[] => (made ??= [...WIDE].sort((a, b) => a.thin - b.thin).map(shoreOf));

/** How far along from `a` to `b` (0 to 1) the line meets the shore, in order. */
function meets(s: Shore, a: En, b: En): number[] {
  const de = b.e - a.e, dn = b.n - a.n, out: number[] = [];
  for (const [p, q] of s.near(a, b)) {
    const fe = q.e - p.e, fn = q.n - p.n, d = de * fn - dn * fe;
    if (!d) continue;
    const t = ((p.e - a.e) * fn - (p.n - a.n) * fe) / d, u = ((p.e - a.e) * dn - (p.n - a.n) * de) / d;
    if (t >= 0 && t < 1 && u >= 0 && u < 1) out.push(t);
  }
  return out.sort((x, y) => x - y);
}
/** Whether a place is on the land: the shore is crossed an odd number of times on the way from it to the nearest sounding, which is water. */
function ashore(s: Shore, p: En): boolean {
  let wet = s.wet[0]!, far = Infinity;
  for (const w of s.wet) { const d = Math.hypot(w.e - p.e, w.n - p.n); if (d < far) { far = d; wet = w; } }
  return meets(s, p, wet).length % 2 === 1;
}

/** The part of a line that lies on a sheet, as how far along it is; null, none of it. */
function on(s: PageSheet, a: LatLon, b: LatLon, t0: number, t1: number): [number, number] | null {
  const p = local(s, a), q = local(s, b), sw = local(s, { lat: s.south, lon: s.west }), ne = local(s, { lat: s.north, lon: s.east });
  let from = t0, to = t1;
  for (const [d, room] of [[p.e - q.e, p.e - sw.e], [q.e - p.e, ne.e - p.e], [p.n - q.n, p.n - sw.n], [q.n - p.n, ne.n - p.n]] as const) {
    if (!d) { if (room < 0) return null; continue; }
    if (d < 0) from = Math.max(from, room / d); else to = Math.min(to, room / d);
  }
  return to - from > 1e-9 ? [from, to] : null;
}

/** The stretches of land on the straight course from one place to another, as how far along they begin and end. */
function stretches(a: LatLon, b: LatLon): { from: number; to: number; least: number }[] {
  const out: { from: number; to: number; least: number }[] = [];
  const look = (t0: number, t1: number, k: number): void => {
    const s = shores()[k];
    if (!s || t1 - t0 < 1e-9) return;
    const part = on(s.sheet, a, b, t0, t1);
    if (!part) { look(t0, t1, k + 1); return; }
    look(t0, part[0], k + 1);
    const p = local(s.sheet, a), q = local(s.sheet, b), at = (t: number): En => ({ e: p.e + (q.e - p.e) * t, n: p.n + (q.n - p.n) * t });
    const turns = [part[0], ...meets(s, at(part[0]), at(part[1])).map((t) => part[0] + t * (part[1] - part[0])), part[1]];
    let dry = ashore(s, at(part[0]));
    for (let i = 0; i + 1 < turns.length; i++, dry = !dry) if (dry) out.push({ from: turns[i]!, to: turns[i + 1]!, least: s.least });
    look(part[1], t1, k + 1);
  };
  look(0, 1, 0);
  // Where one sheet gives way to another the land goes on.
  return out.sort((x, y) => x.from - y.from).reduce<typeof out>((l, x) => { const was = l.at(-1); if (was && x.from - was.to < 1e-6) was.to = x.to; else l.push({ ...x }); return l; }, []);
}

/** A stretch of land under a line: its middle, and how many miles of it. */
export interface Crossed extends LatLon { miles: number }
/** Where the straight course from `a` to `b`, `miles` long, crosses the land. `begins` and `ends`: the line begins or ends at a place he named, which may be a port. */
export function landOn(a: LatLon, b: LatLon, miles: number, begins: boolean, ends: boolean): Crossed[] {
  if (!miles) return [];
  return stretches(a, b).filter((s) => {
    const long = (s.to - s.from) * miles;
    return long >= s.least && !(begins && s.from < 1e-6 && long < IN_PORT) && !(ends && s.to > 1 - 1e-6 && long < IN_PORT);
  }).map((s) => { const t = (s.from + s.to) / 2; return { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t, miles: (s.to - s.from) * miles }; });
}

const NAMES = [...new Map(WIDE.flatMap((w) => w.names).filter((n) => n.kind !== "water").map((n) => [n.name, n])).values()];
/** What the land there is told by: the nearest name on the sheets, else its latitude. */
export function byName(p: LatLon): string {
  const far = (n: LatLon) => Math.hypot((n.lat - p.lat) * 60, (n.lon - p.lon) * 60 * Math.cos((p.lat * Math.PI) / 180)), best = [...NAMES].sort((x, y) => far(x) - far(y))[0]!;
  if (far(best) <= BY) return `by ${best.name.replace(/^The /, "the ")}`;
  const m = Math.round(p.lat * 60);
  return `in ${Math.floor(m / 60)}° ${m % 60}' N`;
}
