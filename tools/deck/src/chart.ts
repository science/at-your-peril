/**
 * The chart page's geometry (docs/design/the-chart-table.md, model 7): where a latitude and
 * longitude falls on the canvas, fitting the sheet, zooming about the pointer, the grid, the scale
 * of miles and the regions of doubt. Pure: unit tested in test/deck/chart.test.ts.
 *
 * The sheet is small (a few miles), so it is drawn as a plane: a minute of latitude is a mile, a
 * minute of longitude a mile times the cosine of the sheet's middle latitude, north up.
 *
 * A wide sheet of the chart book (the-chart-book.md) is too large for that and is on Mercator's projection (`mercator`): a straight line on it is a
 * steady course, its miles are longer toward the north, and what is measured on it is worked out on the globe (`offset`).
 */
import { spread } from "../../../src/core/regions.ts";
import { compassName, halfPointName } from "../../../src/core/angles.ts";
import { withinWords } from "../../../src/core/words.ts";
import type { ChartSheet } from "../../../src/present/chart-frame.ts";

export interface LatLon { lat: number; lon: number }
/** The tools above the chart. */
export type ChartTool = "move" | "rule" | "rule-ship" | "protractor" | "tacks" | "eraser" | "fix" | "mark" | "station" | "passage";
/** A sheet as the page draws it: the close chart's, or a wide one on Mercator's projection. */
export type PageSheet = ChartSheet & { mercator?: true };
/** Miles east and north of the sheet's middle. */
export interface En { e: number; n: number }
/** What the canvas shows: the point at its middle (miles from the sheet's middle) and its scale. */
export interface ChartView { e: number; n: number; pxPerMile: number }

const MID = (s: ChartSheet) => ({ lat: (s.south + s.north) / 2, lon: (s.west + s.east) / 2 });
const RAD = Math.PI / 180;

/**
 * The panel under the rose (T153, the user's UAT): her head by the tell-tale compass, the master's last heave of the log,
 * and the wind as last seen on deck, each line only when the cabin has it.
 */
export function rosePanel(c: { heading?: number; log?: { kn: number; drift?: true; when: string }; wind?: { from: number; kn: number; force: number; when: string } }): string[] {
  const lines: string[] = [];
  if (c.heading !== undefined) lines.push(`Ship's head ${compassName(c.heading)} (tell-tale)`);
  if (c.log) lines.push(`${c.log.drift ? "Drifting" : "Making"} ${c.log.kn.toFixed(1)} knots, by the log at ${c.log.when}`);
  if (c.wind) lines.push(`Wind ${compassName(c.wind.from).replace(" by ", "b")}, ${c.wind.kn} kn, force ${c.wind.force}`, `as last seen on deck, ${c.wind.when}`);
  return lines;
}

/**
 * What a press of a mouse button does on the chart (T166, the user's UAT): the right or middle button pans under every
 * tool and does no tool's work; the left does the tool's (erase, fix, either rule, or the rule with shift), and pans under
 * Move. A right press let go where it was pressed is a click (`isClick`): it rubs out the line lit under it (T228).
 */
export function pressAction(button: number, tool: ChartTool, shift: boolean): "pan" | "erase" | "fix" | "rule" | "rule-ship" | "angle" | "mark" | "tacks" | "station" | "passage" | "none" {
  if (button === 1 || button === 2) return "pan";
  if (button !== 0) return "none";
  if (tool === "eraser") return "erase";
  if (tool === "fix") return "fix";
  if (tool === "mark") return "mark";
  if (tool === "tacks") return "tacks";
  if (tool === "passage") return "passage";
  if (tool === "protractor" && !shift) return "angle";
  if (tool === "station" && !shift) return "station";
  if (tool === "rule-ship" && !shift) return "rule-ship";
  return tool === "rule" || shift ? "rule" : "pan";
}

/** How far up Mercator's paper a latitude lies, in minutes of longitude: the meridional parts. And the latitude at so many. */
const parts = (lat: number): number => (Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD) * 60;
const latOf = (m: number): number => (2 * Math.atan(Math.exp((m / 60) * RAD)) - Math.PI / 2) / RAD;

export function local(sheet: PageSheet, p: LatLon): En {
  const m = MID(sheet);
  if (sheet.mercator) { const k = Math.cos(m.lat * RAD); return { e: (p.lon - m.lon) * 60 * k, n: (parts(p.lat) - parts(m.lat)) * k }; }
  return { e: (p.lon - m.lon) * 60 * Math.cos(m.lat * RAD), n: (p.lat - m.lat) * 60 };
}

/** The latitude and longitude of a point given in miles from the sheet's middle: `local` undone. */
export function fromLocal(sheet: PageSheet, p: En): LatLon {
  const m = MID(sheet);
  if (sheet.mercator) { const k = Math.cos(m.lat * RAD); return { lat: latOf(parts(m.lat) + p.n / k), lon: m.lon + p.e / (60 * k) }; }
  return { lat: m.lat + p.n / 60, lon: m.lon + p.e / (60 * Math.cos(m.lat * RAD)) };
}

/** Miles made good in latitude to each of the meridional parts crossed: how many miles there are in a minute of longitude on the way from one latitude to the other. */
const perMinute = (from: number, to: number): number => { const d = parts(to) - parts(from); return Math.abs(d) < 1e-6 ? Math.cos(((from + to) / 2) * RAD) : ((to - from) * 60) / d; };

/** How far one place lies east and north of another (miles), by a steady course: on a wide sheet, by Mercator's sailing. */
export function offset(sheet: PageSheet, a: LatLon, b: LatLon): En {
  if (sheet.mercator) return { e: (b.lon - a.lon) * 60 * perMinute(a.lat, b.lat), n: (b.lat - a.lat) * 60 };
  const p = local(sheet, a), q = local(sheet, b);
  return { e: q.e - p.e, n: q.n - p.n };
}

/** The place so many miles east and north of another: `offset` undone. */
export function advance(sheet: PageSheet, a: LatLon, d: En): LatLon {
  if (sheet.mercator) { const lat = a.lat + d.n / 60; return { lat, lon: a.lon + d.e / (60 * perMinute(a.lat, lat)) }; }
  const p = local(sheet, a);
  return fromLocal(sheet, { e: p.e + d.e, n: p.n + d.n });
}

/** The course and distance from one place to another. */
export const sailing = (sheet: PageSheet, a: LatLon, b: LatLon): Leg => legOf({ e: 0, n: 0 }, offset(sheet, a, b));

/**
 * The whole sheet on a canvas `w` by `h`, a margin of `pad` pixels round it, and besides that
 * `left` pixels kept clear at the left for the orders panel. With a panel there it lies against it: the room over is at the right, under the officers' words. A wide sheet is kept clear of the rose too (`right`).
 */
export function fit(sheet: PageSheet, w: number, h: number, pad = 24, left = 0, right = 0): ChartView {
  if (sheet.mercator) {
    // The middle latitude is not half-way up the paper.
    const ne = local(sheet, { lat: sheet.north, lon: sheet.east }), sw = local(sheet, { lat: sheet.south, lon: sheet.west }), ppm = Math.min((w - left - right - 2 * pad) / (ne.e - sw.e), (h - 2 * pad) / (ne.n - sw.n));
    return { e: left ? (w / 2 - left - pad) / ppm - ne.e : 0, n: (ne.n + sw.n) / 2, pxPerMile: ppm };
  }
  const a = local(sheet, { lat: sheet.north, lon: sheet.east });
  const pxPerMile = Math.min((w - left - 2 * pad) / (2 * a.e), (h - 2 * pad) / (2 * a.n));
  return { e: left ? (w / 2 - left - pad) / pxPerMile - a.e : 0, n: 0, pxPerMile };
}

/**
 * The same view on a sheet that has grown (75's play of the anchorage, 2026-12-18: a strange sail pencilled widened the
 * sheet, and the page refitted, shrinking the anchorage to a corner). A view is kept in miles from the sheet's middle,
 * which moves as the sheet grows: carried by its centre's latitude and longitude, at the same scale, every point stays
 * where it was on the screen.
 */
export function carryView(from: ChartSheet, to: ChartSheet, v: ChartView): ChartView {
  const centre = fromLocal(from, { e: v.e, n: v.n }), c = local(to, centre);
  return { e: c.e, n: c.n, pxPerMile: v.pxPerMile };
}

/** The view moved as little as brings a place into the clear of the page, inside what lies over its edges (px); the view itself when it is there already. */
export function withPlace(v: ChartView, w: number, h: number, p: En, clear: { left: number; top: number; right: number; bottom: number }): ChartView {
  const at = toScreen(v, w, h, p), px = Math.max(clear.left, Math.min(w - clear.right, at.px)), py = Math.max(clear.top, Math.min(h - clear.bottom, at.py));
  return px === at.px && py === at.py ? v : { ...v, e: v.e + (at.px - px) / v.pxPerMile, n: v.n - (at.py - py) / v.pxPerMile };
}

export function toScreen(v: ChartView, w: number, h: number, p: En): { px: number; py: number } {
  return { px: w / 2 + (p.e - v.e) * v.pxPerMile, py: h / 2 - (p.n - v.n) * v.pxPerMile };
}

export function fromScreen(v: ChartView, w: number, h: number, p: { px: number; py: number }): En {
  return { e: v.e + (p.px - w / 2) / v.pxPerMile, n: v.n - (p.py - h / 2) / v.pxPerMile };
}

const MIN_PPM = 5, MAX_PPM = 20000;

/** Zoom by `factor`, keeping the point under the pointer (`px`, `py`) where it is. */
export function zoomAt(v: ChartView, w: number, h: number, factor: number, px: number, py: number, least = MIN_PPM): ChartView {
  const under = fromScreen(v, w, h, { px, py });
  const pxPerMile = Math.min(MAX_PPM, Math.max(least, v.pxPerMile * factor));
  return { pxPerMile, e: under.e - (px - w / 2) / pxPerMile, n: under.n + (py - h / 2) / pxPerMile };
}

/** The sheet dragged by (`dx`, `dy`) pixels. */
export function panBy(v: ChartView, dx: number, dy: number): ChartView {
  return { ...v, e: v.e - dx / v.pxPerMile, n: v.n + dy / v.pxPerMile };
}

const STEPS = [0.5, 1, 2, 5, 10, 15, 30, 60];

/** Minutes of arc between grid lines: the finest that keeps them 60 pixels apart. */
export function gridStep(pxPerMile: number): number {
  return STEPS.find((s) => s * pxPerMile >= 60) ?? 60;
}

/** The latitudes and longitudes (deg) of the grid's lines within the sheet, on whole multiples of `step` minutes. */
export function gridLines(sheet: ChartSheet, step: number): { lats: number[]; lons: number[] } {
  const on = (lo: number, hi: number) => {
    const out: number[] = [];
    for (let k = Math.ceil((lo * 60) / step - 1e-9); k * step <= hi * 60 + 1e-9; k++) out.push((k * step) / 60);
    return out;
  };
  return { lats: on(sheet.south, sheet.north), lons: on(sheet.west, sheet.east) };
}

/**
 * The sheet's printed graticule, where its error puts it (the-coast.md, Decided here 14): a printed latitude or
 * longitude reads the true one plus `g`'s, so the line labelled L lies at L - g. Whole multiples of `step` minutes, as
 * printed, those falling on the sheet.
 */
export function printedLines(sheet: ChartSheet, step: number, g: { dLat: number; dLon: number }): { lats: { at: number; label: number }[]; lons: { at: number; label: number }[] } {
  const printed = gridLines({ south: sheet.south + g.dLat, north: sheet.north + g.dLat, west: sheet.west + g.dLon, east: sheet.east + g.dLon }, step);
  return {
    lats: printed.lats.map((label) => ({ at: label - g.dLat, label })),
    lons: printed.lons.map((label) => ({ at: label - g.dLon, label })),
  };
}

/** A cast's depth as the master pencils it: whole fathoms and the quarter ("4¾"), or "no bottom". */
/**
 * What is pencilled beside each cast, in the order they were made (CB3; ce's finding, 2026-12-18): the depth and the
 * bottom's letter, "9 s"; the depth alone where the arming made none out; and where the lead found no bottom, "no
 * bottom" on the first such cast after one with bottom and a bare dot (null) for the rest, as a master noted it once.
 */
export function castLabels(casts: readonly { fathoms: number | null; bottom?: string | null }[]): (string | null)[] {
  return casts.map((c, i) => {
    if (c.fathoms === null) return i === 0 || casts[i - 1]!.fathoms !== null ? "no bottom" : null;
    return c.bottom ? `${castFigure(c.fathoms)} ${c.bottom}` : castFigure(c.fathoms);
  });
}

/** Casts' words closer than this on the screen (px) crowd one another: one is written. */
/** A printed sounding within this of one of the captain's own (m) is struck out: the game's NOTE_RADIUS (src/coast/coast.ts). */
export const STRUCK_WITHIN_M = 100;

/**
 * Which printed soundings the captain's own soundings correct (T103): each within STRUCK_WITHIN_M of one of his, which
 * the page strikes through. By metres on the sphere's face, a minute of latitude a mile of 1852 m.
 */
export function struckSoundings(printed: readonly LatLon[], own: readonly LatLon[], within = STRUCK_WITHIN_M): boolean[] {
  const m = (a: LatLon, b: LatLon) => Math.hypot((a.lat - b.lat) * 60 * 1852, (a.lon - b.lon) * 60 * 1852 * Math.cos(a.lat * RAD));
  return printed.map((p) => own.some((o) => m(p, o) <= within));
}

/**
 * Which of the captain's own soundings are written on the screen (T103): under way they come every cable or so, closer
 * than the figures can stand, so the shoalest is written first, as a chart keeps its shoal soundings, then each clear by
 * `near` pixels of every one written; no bottom last.
 */
export function notesWritten(notes: readonly { fathoms: number; deeper?: true }[], at: readonly { px: number; py: number }[], near = CAST_CROWD): boolean[] {
  const order = notes.map((_, k) => k).sort((a, b) => (notes[a]!.deeper ? 1 : 0) - (notes[b]!.deeper ? 1 : 0) || notes[a]!.fathoms - notes[b]!.fathoms || a - b);
  const out = notes.map(() => false), kept: { px: number; py: number }[] = [];
  for (const k of order) {
    const p = at[k]!;
    if (kept.some((q) => Math.hypot(q.px - p.px, q.py - p.py) < near)) continue;
    out[k] = true;
    kept.push(p);
  }
  return out;
}

export const CAST_CROWD = 14;

/** How much room the pilot's words want beside a mark of his (px): about their length, and their height. */
const PILOT_WORDS = { wide: 120, high: 12 };

/**
 * Where the words of each of the pilot's notes stand on the screen (T219): beside a rock; at a line's far end, where it
 * says "to here"; for the edge of the drying ground, over its middle. Null, the mark alone, where they would lie on another
 * note's words, as when the sheet is seen whole: the note given first keeps its own.
 */
export function pilotWordsAt(notes: readonly { kind: string }[], at: readonly (readonly { px: number; py: number }[])[]): ({ px: number; py: number } | null)[] {
  const kept: { px: number; py: number }[] = [];
  return notes.map((n, k) => {
    const [a, b] = at[k]!, end = b ?? a!;
    const p = n.kind === "dries" && b ? { px: (a!.px + b.px) / 2 - PILOT_WORDS.wide / 2, py: (a!.py + b.py) / 2 + 9 } : n.kind === "channel" && b ? { px: (a!.px + b.px) / 2 + 7, py: (a!.py + b.py) / 2 } : { px: end.px + 8, py: end.py };
    if (kept.some((q) => Math.abs(q.px - p.px) < PILOT_WORDS.wide && Math.abs(q.py - p.py) < PILOT_WORDS.high)) return null;
    kept.push(p);
    return p;
  });
}

/**
 * The words written beside each cast on the screen, `castLabels` thinned where they would crowd (within `CAST_CROWD`):
 * a depth found is kept over "no bottom", and among either the later (the pickup at the chart: hove to for the
 * deep-sea lead, its "24 m" lay under the hand lead's "no bottom" after it and was lost). Null, a bare dot.
 */
export function castsWritten(casts: readonly { fathoms: number | null; bottom?: string | null }[], at: readonly { px: number; py: number }[], near = CAST_CROWD): (string | null)[] {
  const labels = castLabels(casts), out: (string | null)[] = casts.map(() => null), kept: { px: number; py: number }[] = [];
  const order = casts.map((_, k) => k).reverse();
  for (const k of [...order.filter((k) => casts[k]!.fathoms !== null), ...order.filter((k) => casts[k]!.fathoms === null)]) {
    const words = labels[k], p = at[k]!;
    if (!words || kept.some((d) => Math.hypot(d.px - p.px, d.py - p.py) < near)) continue;
    kept.push(p); out[k] = words;
  }
  return out;
}

/** What is written by her place by account: "15:12 by reckoning, within two cables". */
export const accountWords = (a: { when: string; doubt: number }): string => `${a.when} by reckoning${a.doubt ? `, within ${withinWords(a.doubt)}` : ""}`;

/** The circle about her last place, by how far out he may be (m) at so many pixels to the mile: none so small that her mark covers it. */
export function doubtCircle(doubt: number, pxPerMile: number): number | null {
  const r = (doubt / 1852) * pxPerMile;
  return r >= 9 ? r : null;
}

/**
 * Her track as the page inks it (J6's UAT, 2026-12-18): legs through her positions in the order plotted, each segment
 * belonging to its later position. A fix that moved her (`from`, where the reckoning had her) ends the leg before at
 * the reckoning's end, marked with a small cross, and begins a new one at the fix: the jump is not a leg she sailed.
 */
export function trackLegs<P extends { id: string; t: number; from?: unknown }>(positions: readonly P[]): { legs: { id: string; a: P | NonNullable<P["from"]>; b: P | NonNullable<P["from"]> }[]; ends: NonNullable<P["from"]>[] } {
  const own = [...positions].sort((a, b) => a.t - b.t);
  const legs: { id: string; a: P | NonNullable<P["from"]>; b: P | NonNullable<P["from"]> }[] = [], ends: NonNullable<P["from"]>[] = [];
  for (let i = 1; i < own.length; i++) {
    const p = own[i]!, prev = own[i - 1]!;
    if (p.from) { legs.push({ id: p.id, a: prev, b: p.from as NonNullable<P["from"]> }); ends.push(p.from as NonNullable<P["from"]>); }
    else legs.push({ id: p.id, a: prev, b: p });
  }
  return { legs, ends };
}

/** A name's box on the screen (px). */
export interface LabelBox { x0: number; y0: number; x1: number; y1: number }

/** Where a name may go beside its dot, in the order they are tried; level with it, right or left, only when asked for. */
const SIDES = ["above-right", "below-right", "above-left", "below-left", "right", "left"] as const;
export type LabelSide = (typeof SIDES)[number];

/** Rings of places further from a dot tried for its name when none beside it is clear, each this far out (px). */
const LABEL_RING = 14, LABEL_RINGS = 5;

/**
 * Where a printed name goes beside its dot (J6's UAT: the raid's four places at the cape were written over one another):
 * above right, below right, above left, below left, the first clear of the names already placed. None clear, the same
 * four further off, a ring at a time (the raid by night at the chart: the names crowded at the cape were written over
 * one another and over the other dots, and it was not plain which dot was the cove), and then `leader`: the page draws
 * a line from the dot to the name. Nowhere clear, above right. Returns the text's left end, its baseline, and its box.
 * On the sheet of the whole bay (T227) the names of the shore are tried on the land first (`first`, which of the four), and none may run off the sheet (`within`).
 */
export function placeLabel(dot: { px: number; py: number }, width: number, height: number, placed: readonly LabelBox[], o: { first?: readonly LabelSide[]; within?: LabelBox } = {}): PlacedLabel {
  return labelRoom(dot, width, height, placed, o) ?? { x: dot.px + 9, y: dot.py - 6, box: { x0: dot.px + 9, y0: dot.py - 6 - height, x1: dot.px + 9 + width, y1: dot.py - 4 }, leader: false };
}
export interface PlacedLabel { x: number; y: number; box: LabelBox; leader: boolean }
/** The same, no more than `rings` out; and null when there is no room for it there, for a name that had better be left out than written over another. */
export function labelRoom(dot: { px: number; py: number }, width: number, height: number, placed: readonly LabelBox[], o: { first?: readonly LabelSide[]; within?: LabelBox; rings?: number } = {}): PlacedLabel | null {
  const beside = [{ dx: 9, dy: -6 }, { dx: 9, dy: 6 + height }, { dx: -9 - width, dy: -6 }, { dx: -9 - width, dy: 6 + height }, { dx: 9, dy: 5 + height / 2 }, { dx: -9 - width, dy: 5 + height / 2 }];
  const tried = [...new Set([...(o.first ?? []).map((s) => SIDES.indexOf(s)), 0, 1, 2, 3])].map((i) => beside[i]!), in_ = o.within;
  const at = (t: { dx: number; dy: number }, ring: number) => {
    const out = ring * LABEL_RING, x = dot.px + t.dx + Math.sign(t.dx) * out, y = dot.py + t.dy + (t.dy < 0 ? -out : out);
    return { x, y, box: { x0: x, y0: y - height, x1: x + width, y1: y + 2 }, leader: ring > 0 };
  };
  const clear = (b: LabelBox) => (!in_ || (b.x0 >= in_.x0 && b.x1 <= in_.x1 && b.y0 >= in_.y0 && b.y1 <= in_.y1)) && !placed.some((p) => b.x0 < p.x1 && p.x0 < b.x1 && b.y0 < p.y1 && p.y0 < b.y1);
  for (let ring = 0; ring <= (o.rings ?? LABEL_RINGS); ring++) {
    const found = tried.map((t) => at(t, ring)).find((c) => clear(c.box));
    if (found) return found;
  }
  return null;
}

/** The words of a bearing: beside its line, `out` pixels from her; or further along it, a little at a time and no more than `most`, to be clear of what is written already. */
export function bearingWordsAt(from: { px: number; py: number }, u: { x: number; y: number }, out: number, most: number, width: number, height: number, placed: readonly LabelBox[]): { x: number; y: number } {
  const at = (d: number) => ({ x: from.px + u.x * d + 6, y: from.py + u.y * d - 6 });
  for (let d = out; d <= most; d += 6) { const l = at(d), box = { x0: l.x, y0: l.y - height, x1: l.x + width, y1: l.y + 2 }; if (!placed.some((p) => overlap(box, p))) return l; }
  return at(out);
}

/**
 * Words written across a leg near one of its ends (`end`; `u` the way along it to the other): `inward` pixels in, or further, a little at a time and no more
 * than `most`, to be clear of what is written already. The pilot's two lines and the line in all meet at the entry, and were written there one over another.
 */
export function wordsOnLeg(end: { px: number; py: number }, u: { x: number; y: number }, inward: number, most: number, width: number, height: number, placed: readonly LabelBox[]): { x: number; y: number; box: LabelBox } {
  const at = (d: number) => { const x = end.px + u.x * d, y = end.py + u.y * d - 6; return { x, y, box: { x0: x - width / 2, y0: y - height, x1: x + width / 2, y1: y + 2 } }; };
  for (let d = inward; d <= most; d += 4) { const l = at(d); if (!placed.some((p) => overlap(l.box, p))) return l; }
  return at(inward);
}
const overlap = (a: LabelBox, b: LabelBox): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** A dot's own box (px), so that no name is written over it. */
export const dotBox = (p: { px: number; py: number }, r = 5): LabelBox => ({ x0: p.px - r, y0: p.py - r, x1: p.px + r, y1: p.py + r });

/** The point on a box nearest a dot: where a name's leader line meets it. */
export function leaderEnd(dot: { px: number; py: number }, b: LabelBox): { px: number; py: number } {
  return { px: Math.min(Math.max(dot.px, b.x0), b.x1), py: Math.min(Math.max(dot.py, b.y0 + 3), b.y1 - 3) };
}

/** Positions whose dots lie within this of one another (px) share one time label. */
export const FOLD_PX = 14;

/**
 * Her positions' times as the pencil writes them (the night playthrough, 2026-12-18: at anchor 18:00 and 20:00 were
 * written over one another): positions on one spot, within `FOLD_PX` of the first there, fold into one label from the
 * first time to the last ("18:00–20:00"), written at the first; each position apart keeps its own. In time order; the
 * latest of a fold carries its words for the eraser. Where folded labels still meet, `placeLabel` keeps them apart.
 */
export function foldTimes<P extends { id: string; t: number; when: string; px: number; py: number }>(positions: readonly P[], near = FOLD_PX): { ids: string[]; latest: string; text: string; px: number; py: number }[] {
  const groups: { members: P[]; px: number; py: number }[] = [];
  for (const p of [...positions].sort((a, b) => a.t - b.t)) {
    const g = groups.find((x) => Math.hypot(p.px - x.px, p.py - x.py) <= near);
    if (g) g.members.push(p);
    else groups.push({ members: [p], px: p.px, py: p.py });
  }
  return groups.map((g) => {
    const first = g.members[0]!, last = g.members.at(-1)!;
    return { ids: g.members.map((m) => m.id), latest: last.id, text: first.when === last.when && last.t - first.t < 60 ? first.when : `${first.when}–${last.when}`, px: g.px, py: g.py };
  });
}

/**
 * The order a click with the Fix tool puts in the order line (the coordinator's item 5, words agreed with ce): her
 * position as read off the sheet's printed lines, in degrees and minutes to the tenth, "our position is
 * 48°41.5'N 2°28.3'W". The page draws at the truth and the printed lines are the sheet's error (`graticule`) off it,
 * so the figures read are the truth plus that; the master plots them back by the same lines (chartToTrue).
 */
export function positionOrder(at: LatLon, graticule: { dLat: number; dLon: number }): string { return `our position is ${read(at, graticule, 1)}`; }

/** A point he marks where two lines cross: to the hundredth of a minute (some ten metres), as it is a place he has worked out. */
export function positionWords(at: LatLon, graticule: { dLat: number; dLon: number }): string { return read(at, graticule, 2); }

function read(at: LatLon, graticule: { dLat: number; dLon: number }, places: 1 | 2): string {
  const parts = 10 ** places, dm = (deg: number, pos: string, neg: string) => {
    const n = Math.round(Math.abs(deg) * 60 * parts), d = Math.floor(n / (60 * parts)), m = (n % (60 * parts)) / parts;
    return `${d}°${m.toFixed(places)}'${deg < 0 ? neg : pos}`;
  };
  return `${dm(at.lat + graticule.dLat, "N", "S")} ${dm(at.lon + graticule.dLon, "E", "W")}`;
}

export function castFigure(fathoms: number | null): string {
  if (fathoms === null) return "no bottom";
  const quarters = Math.round(fathoms * 4), whole = Math.floor(quarters / 4), part = ["", "¼", "½", "¾"][quarters % 4]!;
  return `${whole || !part ? whole : ""}${part}`;
}

/** Degrees and minutes, to the half minute: "49°58′N", "49°58½′N". */
const dm = (deg: number, pos: string, neg: string) => {
  const halves = Math.round(Math.abs(deg) * 120), d = Math.floor(halves / 120), m = halves % 120;
  return `${d}°${String(Math.floor(m / 2)).padStart(2, "0")}${m % 2 ? "½" : ""}′${deg < 0 ? neg : pos}`;
};
export const latLabel = (deg: number) => dm(deg, "N", "S");
export const lonLabel = (deg: number) => dm(deg, "E", "W");

const BARS: [number, string][] = [[0.05, "½ cable"], [0.1, "1 cable"], [0.2, "2 cables"], [0.25, "¼ mile"], [0.5, "½ mile"], [1, "1 mile"], [2, "2 miles"], [5, "5 miles"], [10, "10 miles"], [20, "20 miles"]];

/** A scale of miles 80 to 200 pixels long. */
export function scaleBar(pxPerMile: number): { miles: number; px: number; label: string } {
  const [miles, label] = BARS.find(([m]) => m * pxPerMile >= 80 && m * pxPerMile <= 200)
    ?? BARS.reduce((a, b) => (Math.abs(b[0] * pxPerMile - 140) < Math.abs(a[0] * pxPerMile - 140) ? b : a));
  return { miles, px: miles * pxPerMile, label };
}

/** How far she may now be from where she was pencilled (miles): the deck ghosts' formula (src/core/regions.ts). */
export function regionMiles(rangeM: number, agoS: number, speedKn: number | null): number {
  const s = spread(rangeM, agoS, speedKn);
  return Math.max(s.along, s.across) / 1852;
}

/** The point `miles` along a bearing (deg true) from a point: a bearing line's far end. */
export function alongBearing(from: LatLon, bearing: number, miles: number): LatLon {
  const b = bearing * RAD;
  return { lat: from.lat + (miles * Math.cos(b)) / 60, lon: from.lon + (miles * Math.sin(b)) / (60 * Math.cos(from.lat * RAD)) };
}

// --- The rule and the pencil (the-chart-table.md, model 7, CT8) ---------------------------------

/** A leg laid off with the rule: its bearing (deg true) and length (miles). */
export interface Leg { bearing: number; miles: number }

export function legOf(a: En, b: En): Leg {
  return { bearing: ((Math.atan2(b.e - a.e, b.n - a.n) * 180) / Math.PI + 360) % 360, miles: Math.hypot(b.e - a.e, b.n - a.n) };
}

/** As the officers say a distance: cables under a mile, miles to the tenth beyond. */
export function distanceWords(miles: number): string {
  if (miles < 0.95) { const c = Math.max(1, Math.round(miles * 10)); return `${c} cable${c === 1 ? "" : "s"}`; }
  const m = Math.round(miles * 10) / 10;
  return m === 1 ? "1 mile" : `${m % 1 ? m.toFixed(1) : m} miles`;
}

/** The rule's readout, in points and in degrees: "NE by E, 056°, 1.2 miles". A pilot's bearing is ruled to the half point, and compared with one read in degrees. */
export function readout(leg: Leg): string {
  return `${halfPointName(leg.bearing)}, ${String(Math.round(leg.bearing) % 360).padStart(3, "0")}°, ${distanceWords(leg.miles)}`;
}

/** Under this she has no way on her to reckon a time by (kn). */
const NO_WAY = 0.5;
/** What the tools reckon a time by (the user, 2026-12-28): the way she has on her now, by the log. `last`: when it was hove, below, where it cannot be watched. */
export interface Speed { kn: number; last?: string }
const minutesOf = (n: number): string => { const m = Math.max(1, Math.round(n)); return m < 60 ? `${m} minute${m === 1 ? "" : "s"}` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`; };
export const hasWay = (s: Speed | null): s is Speed => !!s && s.kn >= NO_WAY;
export const speedWords = (s: Speed): string => `${Math.round(s.kn * 10) / 10} knot${s.kn === 1 ? "" : "s"}${s.last ? `, the log at ${s.last}` : ""}`;

/** How long it is to the end of a line as she goes now, through the water: nothing is allowed for the set. */
export function timeWords(miles: number, s: Speed | null): string {
  if (!s) return "Her speed is not known here: no time to give";
  return hasWay(s) ? `${minutesOf((miles / s.kn) * 60)} at her speed now, ${speedWords(s)}` : `No way on her now (${speedWords(s)}): no time to give`;
}

/** The set beside it, which the time and the course leave out. */
export const setWords = (set: { toward: number; kn: number } | undefined): string =>
  set ? `Set, not allowed for: about ${knotsWords(set.kn)} to the ${compassName(set.toward)}` : "Set, not allowed for: none known";

/** Knots to the quarter, as they are said: "¾ knot", "1½ knots". */
export function knotsWords(kn: number): string {
  const q = Math.round(kn * 4), whole = Math.floor(q / 4), part = ["", "¼", "½", "¾"][q % 4]!;
  return `${whole || !part ? whole : ""}${part} knot${q <= 4 ? "" : "s"}`;
}

const bearingWords = (deg: number) => `${halfPointName(deg)}, ${String(Math.round(deg) % 360).padStart(3, "0")}°`;

/**
 * A ruled line named at both its ends, each by the way it lies from the other (the user's UAT, 2026-12-26: "show both ends of the line
 * while drawing"): ruled from a tree to the north-east, the tree's end reads SW, which is what the tree bears from anywhere along it.
 */
export function endWords(bearing: number): { from: string; to: string } { return { from: bearingWords((bearing + 180) % 360), to: bearingWords(bearing) }; }

/** The readout beside the pointer while he rules between two points: the way out, and the way back, or what the mark he began on bears from here. */
export function ruleWords(leg: Leg, fromMark: string | null): string[] {
  const back = endWords(leg.bearing).from;
  return [readout(leg), fromMark ? `From here ${fromMark} bears ${back}` : `Back: ${back}`];
}

/** The order a leg from her plotted position stands for: a mark to make for, or a course and distance. */
export function legOrder(leg: Leg, toMark: string | null): string {
  return toMark ? `make for ${toMark}` : `set a course ${compassName(leg.bearing)} ${distanceWords(leg.miles)}`;
}

/** The nearest of `points` within `radius` pixels of `p`, or −1. */
/** Something on the sheet the pointer can take (px): its point, the lines drawn from it, and the words written beside it. */
export interface Reachable { id: string; px: number; py: number; segs?: readonly (readonly [number, number, number, number])[]; box?: { x0: number; y0: number; x1: number; y1: number } }

/** A line or words count this much farther than a mark's own point, so a mark wins where a line drawn from another begins on it (px). */
const BEFORE_LINES = 1;

/** How far `p` is from a thing: its point, the nearest of its lines, or its words (px; lines and words a pixel farther). */
function reachOf(t: Reachable, p: { px: number; py: number }): number {
  let d = Math.hypot(t.px - p.px, t.py - p.py);
  for (const [ax, ay, bx, by] of t.segs ?? []) {
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const k = len2 ? Math.max(0, Math.min(1, ((p.px - ax) * dx + (p.py - ay) * dy) / len2)) : 0;
    d = Math.min(d, Math.hypot(ax + k * dx - p.px, ay + k * dy - p.py) + BEFORE_LINES);
  }
  const b = t.box;
  if (b) d = Math.min(d, Math.hypot(Math.max(b.x0 - p.px, 0, p.px - b.x1), Math.max(b.y0 - p.py, 0, p.py - b.y1)) + BEFORE_LINES);
  return d;
}

/**
 * The eraser's reach (the user's UAT, 2026-12-18): the thing nearest `p`, its point, any of its lines or its words,
 * within `margin` screen pixels at any zoom; null if none is.
 */
export function nearest<T extends Reachable>(things: readonly T[], p: { px: number; py: number }, margin = 12): T | null {
  let best: T | null = null, bestD = margin;
  for (const t of things) { const d = reachOf(t, p); if (d <= bestD) { best = t; bestD = d; } }
  return best;
}

export function hit(points: readonly { px: number; py: number }[], p: { px: number; py: number }, radius = 10): number {
  let best = -1, bestD = radius;
  points.forEach((q, i) => { const d = Math.hypot(q.px - p.px, q.py - p.py); if (d <= bestD) { best = i; bestD = d; } });
  return best;
}

/** A press and its release within this of one another (px) are a click; farther, a drag (T228). */
export const CLICK_SLOP = 4;

/** Whether the pointer, which strayed at most `strayed` pixels from where it was pressed, clicked and did not drag. */
export const isClick = (strayed: number): boolean => strayed <= CLICK_SLOP;

/** Which set of sailing directions lies open after one is opened or shut by hand (T228): one at a time, or none. */
export function openAfter(open: string | null, title: string, nowOpen: boolean): string | null {
  return nowOpen ? title : open === title ? null : open;
}

/** One short piece of a pencil stroke (px): how heavy the lead lay there, from 0 to `WEIGHTS` - 1. */
export interface GrainPiece { x0: number; y0: number; x1: number; y1: number; weight: number }
/** How many weights of lead a stroke is drawn in: one path each, so a stroke costs a few calls and not one a piece. */
export const WEIGHTS = 4;
/** The length of a piece (px). */
export const GRAIN = 3;
/** How far a piece may lie off the ruled line (px): under half a pixel, so a bearing reads true. */
const WAVER = 0.35;

/** A number from 0 to 1 for a line's `seed` and its `k`th piece: the same every time it is asked. */
function grainOf(seed: number, k: number): number {
  let h = Math.imul(seed ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A line's own seed, from its name. */
export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * A pencil line as the lead lays it on rough paper (T228): short pieces, heavier and lighter, with a bare place where it
 * skipped. Its grain is its own by `seed` and counted from its beginning, so it is the same in every frame and moves
 * with the sheet. Only the pieces within `w` by `h` are made: a bearing runs twelve miles, mostly off the screen.
 * `dash`: so many pieces drawn and so many left out, for a broken line.
 */
export function pencilGrain(a: { px: number; py: number }, b: { px: number; py: number }, seed: number, w: number, h: number, dash?: readonly [number, number]): GrainPiece[] {
  const dx = b.px - a.px, dy = b.py - a.py, len = Math.hypot(dx, dy);
  if (!len) return [];
  // The part of the line on the canvas, a little over (Liang and Barsky's clip).
  let from = 0, to = 1;
  const over = 8;
  for (const [p, q] of [[-dx, a.px + over], [dx, w + over - a.px], [-dy, a.py + over], [dy, h + over - a.py]] as const) {
    if (!p) { if (q < 0) return []; continue; }
    if (p < 0) from = Math.max(from, q / p); else to = Math.min(to, q / p);
  }
  if (from >= to) return [];
  const ux = dx / len, uy = dy / len, out: GrainPiece[] = [];
  const off = (k: number) => (k <= 0 || k * GRAIN >= len ? 0 : (grainOf(seed ^ 0x5bd1e995, k) * 2 - 1) * WAVER);
  for (let k = Math.floor((from * len) / GRAIN); k * GRAIN < to * len; k++) {
    if (dash && k % (dash[0] + dash[1]) >= dash[0]) continue;
    const lead = 0.6 * grainOf(seed, k) + 0.4 * grainOf(seed ^ 0x27d4eb2f, Math.floor(k / 9));
    if (lead < 0.12 && k > 0) continue;
    const s0 = k * GRAIN, s1 = Math.min(len, s0 + GRAIN), o0 = off(k), o1 = off(k + 1);
    out.push({ x0: a.px + ux * s0 - uy * o0, y0: a.py + uy * s0 + ux * o0, x1: a.px + ux * s1 - uy * o1, y1: a.py + uy * s1 + ux * o1, weight: Math.min(WEIGHTS - 1, Math.floor(lead * WEIGHTS)) });
  }
  return out;
}
