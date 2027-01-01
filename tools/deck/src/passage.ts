/**
 * A passage laid off on the chart (docs/design/the-chart-book.md, 4): its legs, each straight or in boards where she cannot lie it, with their miles by the
 * globe and their hours by what is known of her sailing in the wind there is. Pure. It is the same on whichever sheet it is laid. No set is counted in it.
 */
import { compassName } from "../../../src/core/angles.ts";
import type { Craft, SailingFrame } from "../../../src/present/sailing-frame.ts";
import { advance, offset, sailing, type LatLon, type PageSheet } from "./chart.ts";
import { byName, landOn, portsClear, type Crossed } from "./shores.ts";
import { beatTo, type Tack } from "./tacks.ts";

/** As he keeps it: where it goes, whose it is, and on which legs he would go about the other way round. */
export interface Passage { id: string; name: string; craft: string; /** Her name, for when she is no longer among those he can ask for. */ of: string; points: LatLon[]; other: boolean[] }
export interface PassageBoard { tack: Tack | null; bearing: number; miles: number; hours: number; from: LatLon; to: LatLon; /** Where it lies over the land (shores.ts). */ land: Crossed[] }
export interface PassageLeg { bearing: number; miles: number; /** Sailed, with the boards. */ sailed: number; hours: number; boards: PassageBoard[] }
export interface Laid { legs: PassageLeg[]; miles: number; sailed: number; hours: number; /** How many times she goes about. */ about: number }

/** Any sheet on Mercator's projection will do to measure by: what is measured is on the globe. */
const GLOBE: PageSheet = { south: 48, north: 51, west: -7, east: 0, mercator: true };
const METRES = 1852;
/** No board is longer than this (miles): some five or six hours of it, by which she keeps within reach of the line. Shorter ones would take as long, since the way lost in stays is not counted. */
const BOARD_MOST = 30;
/** Nor is the longer of two boards cut shorter than this to keep them off the land (miles). */
const BOARD_LEAST = 3;
/** Where a straight course crosses the land. */
export type LandOn = typeof landOn;
const off = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

/** Her speed at an angle from the wind (kn), between the figures on either side. */
export function speedAt(c: Craft, twa: number): number {
  const s = c.speeds;
  if (!s.length) return 0;
  if (twa <= s[0]![0]) return s[0]![1];
  const k = s.findIndex(([a]) => a >= twa);
  if (k < 0) return s.at(-1)![1];
  const [a0, v0] = s[k - 1]!, [a1, v1] = s[k]!;
  return v0 + ((v1 - v0) * (twa - a0)) / (a1 - a0);
}

/** How she must head to make good a track so far from the wind: her leeway is the whole of it close-hauled and none by a broad reach. */
function heads(c: Craft, track: number): number {
  const leeway = c.made - c.lies;
  let twa = track;
  for (let i = 0; i < 20; i++) twa = track - Math.max(0, leeway * (1 - (twa - c.lies) / (112.5 - c.lies)));
  return twa;
}

/** One leg as she would sail it. */
function legOf(c: Craft, wind: number, a: LatLon, b: LatLon, other: boolean, land: LandOn): PassageLeg {
  const straight = sailing(GLOBE, a, b), angle = off(straight.bearing, wind), clear = portsClear(a, b, straight.miles);
  if (angle >= c.made - 1e-6) {
    const kn = speedAt(c, heads(c, angle)), hours = kn > 0 ? straight.miles / kn : Infinity;
    return { bearing: straight.bearing, miles: straight.miles, sailed: straight.miles, hours, boards: [{ tack: null, bearing: straight.bearing, miles: straight.miles, hours, from: a, to: b, land: land(a, b, straight.miles, true, true, clear) }] };
  }
  const o = offset(GLOBE, a, b), kn = speedAt(c, c.lies), beat = { wind, made: c.made, kn: Math.max(kn, 0.01), tack: "starboard" as const };
  const pair = (d: { e: number; n: number }) => beatTo(beat, { x: d.e * METRES, y: d.n * METRES }).ways;
  // The longer board first, unless he would have it the other way.
  const first = [...pair(o)].sort((x, y) => y[0]!.miles - x[0]!.miles)[other ? 1 : 0]!, times = Math.ceil(Math.max(...first.map((w) => w.miles)) / BOARD_MOST);
  const crossed = (l: readonly PassageBoard[]) => l.reduce((n, x) => n + x.land.reduce((m, y) => m + y.miles, 0), 0);
  /** So much of the way in two boards; in four and more, each shorter, where a longer one would strike the land. */
  const part = (from: LatLon, to: LatLon): PassageBoard[] => {
    const d = offset(GLOBE, from, to), ways = pair(d), way = ways.find((w) => w[0]!.tack === first[0]!.tack) ?? ways[0];
    // So little of it that she lies it straight, by a hair.
    if (!way) { const s = sailing(GLOBE, from, to); return [{ tack: first[0]!.tack, bearing: s.bearing, miles: s.miles, hours: kn > 0 ? s.miles / kn : Infinity, from, to, land: land(from, to, s.miles, from === a, to === b, clear) }]; }
    const turn = advance(GLOBE, from, { e: way[0]!.to.x / METRES, n: way[0]!.to.y / METRES });
    const two = way.map((w, i): PassageBoard => { const p = i ? turn : from, q = i ? to : turn; return { tack: w.tack, bearing: w.bearing, miles: w.miles, hours: kn > 0 ? w.minutes / 60 : Infinity, from: p, to: q, land: land(p, q, w.miles, p === a, q === b, clear) }; });
    if (!crossed(two) || Math.max(...way.map((w) => w.miles)) < 2 * BOARD_LEAST) return two;
    const half = advance(GLOBE, from, { e: d.e / 2, n: d.n / 2 }), four = [...part(from, half), ...part(half, to)];
    // Worth going about so much oftener only for half a mile of land at each time: where the line itself lies over the land no cutting helps.
    return crossed(two) - crossed(four) >= (four.length - two.length) / 2 || !crossed(four) ? four : two;
  };
  const boards: PassageBoard[] = [];
  for (let k = 0, from = a; k < times; k++) {
    const to = k === times - 1 ? b : advance(GLOBE, a, { e: (o.e * (k + 1)) / times, n: (o.n * (k + 1)) / times });
    boards.push(...part(from, to)); from = to;
  }
  return { bearing: straight.bearing, miles: straight.miles, sailed: boards.reduce((n, x) => n + x.miles, 0), hours: boards.reduce((n, x) => n + x.hours, 0), boards };
}

export function layOff(p: Pick<Passage, "points" | "other">, c: Craft, wind: { from: number }, land: LandOn = landOn): Laid {
  const legs = p.points.slice(1).flatMap((b, i) => { const a = p.points[i]!; return sailing(GLOBE, a, b).miles < 0.02 ? [] : [legOf(c, wind.from, a, b, !!p.other[i], land)]; });
  const sum = (f: (l: PassageLeg) => number) => legs.reduce((n, l) => n + f(l), 0);
  return { legs, miles: sum((l) => l.miles), sailed: sum((l) => l.sailed), hours: sum((l) => l.hours), about: sum((l) => Math.max(0, l.boards.length - 1)) };
}

/** That it crosses the land, and where, each place once; null when it is all by water. A fact about the line as he laid it. */
export function landWords(l: Laid): string | null {
  const by = [...new Set(l.legs.flatMap((leg) => leg.boards.flatMap((b) => b.land.map(byName))))];
  return by.length ? `crosses the land ${by.slice(0, 3).join(", ")}${by.length > 3 ? " and farther on" : ""}` : null;
}

/** A new passage's name, numbered where there is one of that name already. */
export function nameFor(name: string, list: readonly Passage[]): string {
  let n = 1, out = name;
  while (list.some((p) => p.name === out)) out = `${name} (${++n})`;
  return out;
}

/** How a passage is drawn, on the sheet and beside its name in the list: strokes and gaps (px, round-ended, so that one of no length is a dot) and the pencil. */
export interface PassageLine { dash: readonly number[]; ink: string }
const GREY = "#3f3c38", BROWN = "#8a4a1c";
const LINES: readonly PassageLine[] = [
  { dash: [11, 7], ink: GREY }, { dash: [0.1, 6], ink: BROWN }, { dash: [13, 6, 0.1, 6], ink: GREY },
  { dash: [11, 7], ink: BROWN }, { dash: [0.1, 6], ink: GREY }, { dash: [13, 6, 0.1, 6], ink: BROWN },
];
/** The line of each passage in the list, by its id: its own while the list is short, else the next that is free. Past six they are used again. */
export function linesFor(list: readonly Passage[]): Map<string, PassageLine> {
  const out = new Map<string, PassageLine>(), taken = new Set<number>();
  for (const p of list) {
    if (taken.size === LINES.length) taken.clear();
    let k = Math.max(0, (Number(p.id) || 1) - 1) % LINES.length;
    while (taken.has(k)) k = (k + 1) % LINES.length;
    taken.add(k); out.set(p.id, LINES[k]!);
  }
  return out;
}

/** Hours as he reads them: "40 minutes", "6½ hours", "1 day 9 hours". */
export function hoursWords(h: number): string {
  if (!Number.isFinite(h)) return "no wind to sail by";
  if (h < 0.96) return `${Math.max(5, Math.round((h * 60) / 5) * 5)} minutes`;
  if (h < 10) { const n = Math.round(h * 2), w = Math.floor(n / 2); return `${w}${n % 2 ? "½" : ""} hour${n > 2 ? "s" : ""}`; }
  const n = Math.round(h), d = Math.floor(n / 24), r = n % 24;
  return d ? `${d} day${d > 1 ? "s" : ""}${r ? ` ${r} hour${r > 1 ? "s" : ""}` : ""}` : `${n} hours`;
}
export const milesWords = (m: number): string => `${m < 10 ? Math.round(m * 10) / 10 : Math.round(m)} miles`;

/** A leg in words: "ENE, 104 miles, 16 hours", or its boards, those on each tack together. */
export function legWords(l: PassageLeg): string[] {
  if (l.boards.length === 1) return [`${compassName(l.bearing)}, ${milesWords(l.miles)}, ${hoursWords(l.hours)}`];
  const n = l.boards.length, both = [l.boards[0]!, ...l.boards.filter((b) => b.tack !== l.boards[0]!.tack).slice(0, 1)].map((b) => { const on = l.boards.filter((x) => x.tack === b.tack), sum = (f: (x: PassageBoard) => number) => on.reduce((t, x) => t + f(x), 0); return { ...b, miles: sum((x) => x.miles), hours: sum((x) => x.hours) }; });
  return [`${compassName(l.bearing)}, ${milesWords(l.miles)}, which she cannot lie${n > 2 ? `, in ${n} boards` : ""}:`, ...both.map((b) => `${b.tack} tack, ${compassName(b.bearing)}, ${milesWords(b.miles)}, ${hoursWords(b.hours)}`)];
}

/** What its hours go by, to stand under it. */
export function byWords(c: Craft, s: SailingFrame): string {
  const whose = c.by ?? (c.hurt ? "as she is now, hurt aloft, by the master's judgement" : "by the master's table of her");
  return `${whose.charAt(0).toUpperCase()}${whose.slice(1)}, wind ${compassName(s.wind.from)}, ${s.wind.kn} knots${s.wind.when ? `, as at ${s.wind.when}` : ""}`;
}
