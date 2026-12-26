/**
 * The coast: the depth of the sea floor and its kind, from a grid over a bay
 * (docs/design/the-coast.md, model 1; the lookups agreed with anchoring, T75).
 *
 * A coast is one grid of square cells in its own plane about its own origin on the globe. Each cell
 * holds the height of the ground relative to chart datum (lowest astronomical tide) in decimetres:
 * positive is depth below datum, negative is ground that dries or land. Each cell holds one kind of
 * bottom. Small dangers (a pinnacle of rock smaller than a cell) are kept apart in a list, each with
 * its least depth, and are tested as well as the grid.
 *
 * Between cell centres the depth is blended (sand and mud change smoothly). In a rock cell the cell's
 * own value holds over the whole cell, where it is shallower, so a rock is never lost between cells.
 * Beyond the grid the nearest edge cell's value holds.
 */
import { fromLatLon, toLatLon, type LatLon } from "../core/geo.ts";
import { harmonicHeight, type TideConstants } from "./tide.ts";
import type { StreamZone } from "./streams.ts";
import type { PeriodChart } from "./period-chart.ts";

/** The kinds of bottom (agreed with T75, which treats unknown as sand). */
export const BOTTOMS = ["mud", "sand", "shell", "gravel", "rock", "unknown", "fine sand", "coarse sand", "stones", "weed"] as const;
export type Bottom = (typeof BOTTOMS)[number];

/**
 * The period's letters for the bottom, as a chart prints them at a sounding and the captain pencils them beside a
 * cast ("11 s": eleven fathoms, sand). One table for the chart's soundings and the casts alike; unknown has none.
 */
export const BOTTOM_LETTERS: Partial<Record<Bottom, string>> = {
  sand: "s", mud: "m", shell: "sh", gravel: "g", rock: "r", "fine sand": "fs", "coarse sand": "crs", stones: "st", weed: "wd",
};

/**
 * Rock, or weed over rock (the-coast.md, the bottom on the chart, decision 1): what holes a hull struck on it, bilges
 * one borne on it, chafes a cable and gives an anchor next to no hold.
 */
export const rocky = (b: Bottom): boolean => b === "rock" || b === "weed";

/** A danger smaller than a cell: its place in the coast's plane (m), least depth below datum (m), and size. */
export interface Danger { x: number; y: number; least: number; radius: number; bottom: Bottom }

export interface Coast {
  name: string;
  /** The latitude and longitude of the coast's own (0, 0). */
  origin: LatLon;
  /** Cell size (m), the grid's columns (east) and rows (north). */
  cell: number;
  cols: number;
  rows: number;
  /** The grid's west and south edges in the coast's plane (m). */
  x0: number;
  y0: number;
  /** Depth below datum in decimetres, row by row from the south (index row * cols + col). */
  depth: Int16Array;
  /** Each cell's bottom, as an index into BOTTOMS. */
  bottom: Uint8Array;
  /**
   * A chart's mixed bottom: each cell's second kind, an index into BOTTOMS, or NO_SECOND (the bottom on the chart, CB:
   * "fs.sh", fine sand and shell, the main kind first). Only a period chart has it; the survey names one kind a cell.
   */
  also?: Uint8Array;
  dangers: readonly Danger[];
  /** The bay's tide, from a standard port's constants by the place's differences; none, the water stands at datum. */
  tide?: CoastTide;
  /** The tide's streams by zones (streams.ts); none, the world's current alone. */
  streams?: StreamZone[];
  /** Its streams are in no sailing directions: the master allows nothing for them till he has found them himself (T224). */
  streamsUncharted?: true;
  /** The captain's chart of it, with the period's errors (period-chart.ts); none, the survey is his chart. */
  chart?: PeriodChart;
}

/**
 * The tide over a coast: a standard port's harmonic constants, and the differences that make it the bay's.
 * The bay's height at a moment is z0 + ratio × (the port's height `minutes` later − the port's mean level).
 */
export interface CoastTide {
  port: string;
  constants: TideConstants;
  /** How many minutes earlier the tide comes here than at the port. */
  minutes: number;
  /** The bay's range as a share of the port's. */
  ratio: number;
  /** The bay's mean level above its chart datum (m). */
  z0: number;
}

/** The moment of game time 0 when a world names none: 08:00 on 18 March 1796, by Greenwich (the-coast.md, CS3). */
export const DEFAULT_EPOCH = Date.UTC(1796, 2, 18, 8);

/**
 * What the lookups need of the world (orders' World has it): where it lies, its coast if any, the time, and
 * `epoch`, the Unix milliseconds (Greenwich) at game time 0, which sets the day's tide (DEFAULT_EPOCH if none).
 */
export interface Coastal { origin: LatLon; coast?: Coast; t: number; epoch?: number; chartNotes?: readonly ChartNote[] }

/**
 * A cast of the lead written onto the captain's chart (T103, the user, 2026-12-18): where the master reckoned she was,
 * in the coast's own plane (m), the depth reduced to low water (m below datum) and the bottom the arming brought up. A
 * cast of no bottom is `deeper`: the water there is at least `depth`. Written only while he is sure of her place
 * (orders/chart-notes.ts); read before the old survey by the chart's lookups, `chartSays` and `chartBottoms`.
 */
export interface ChartNote { t: number; x: number; y: number; depth: number; deeper?: true; bottom?: Bottom }

/** A cast written on the chart stands for the water within this of it (m): half a cable, an ESTIMATE. */
export const NOTE_RADIUS = 100;
const noteIndex = new WeakMap<readonly ChartNote[], { n: number; cells: Map<string, ChartNote[]> }>();

/** The note nearest a point in the coast's plane within NOTE_RADIUS, if any: from an index kept by the list and its length. */
function noteNear(notes: readonly ChartNote[] | undefined, p: Pt): ChartNote | undefined {
  if (!notes?.length) return undefined;
  let index = noteIndex.get(notes);
  if (!index || index.n !== notes.length) {
    const cells = new Map<string, ChartNote[]>();
    for (const n of notes) {
      const key = `${Math.floor(n.x / NOTE_RADIUS)},${Math.floor(n.y / NOTE_RADIUS)}`;
      const list = cells.get(key);
      if (list) list.push(n); else cells.set(key, [n]);
    }
    noteIndex.set(notes, (index = { n: notes.length, cells }));
  }
  const bx = Math.floor(p.x / NOTE_RADIUS), by = Math.floor(p.y / NOTE_RADIUS);
  let best: ChartNote | undefined, bd = NOTE_RADIUS;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    for (const n of index.cells.get(`${bx + dx},${by + dy}`) ?? []) {
      const r = Math.hypot(p.x - n.x, p.y - n.y);
      if (r <= bd) { bd = r; best = n; }
    }
  }
  return best;
}

/** The note written on the captain's chart nearest a world position, within NOTE_RADIUS (T103). */
export function chartNoteAt(world: Coastal, pt: Pt): ChartNote | undefined {
  return world.coast && world.chartNotes?.length ? noteNear(world.chartNotes, inCoast(world, world.coast, pt)) : undefined;
}

interface Pt { x: number; y: number }

/** A world position in the coast's own plane, where its cells, dangers and stream zones lie. */
export function coastPoint(world: Coastal, pt: Pt): Pt {
  return world.coast ? inCoast(world, world.coast, pt) : pt;
}

/** A world position in the coast's own plane. */
function inCoast(world: Coastal, coast: Coast, pt: Pt): Pt {
  const a = world.origin, b = coast.origin;
  if (a.lat === b.lat && a.lon === b.lon) return pt;
  return fromLatLon(b, toLatLon(a, pt));
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

function cellAt(coast: Coast, p: Pt): number {
  const i = clamp(Math.floor((p.x - coast.x0) / coast.cell), 0, coast.cols - 1);
  const j = clamp(Math.floor((p.y - coast.y0) / coast.cell), 0, coast.rows - 1);
  return j * coast.cols + i;
}

/** The grid's depth (m below datum) at a point in the coast's plane, before the dangers. */
function gridDepth(coast: Coast, p: Pt): number {
  const { cell, cols, rows, depth } = coast;
  const fx = clamp((p.x - coast.x0) / cell - 0.5, 0, cols - 1);
  const fy = clamp((p.y - coast.y0) / cell - 0.5, 0, rows - 1);
  const i = Math.min(Math.floor(fx), cols - 2), j = Math.min(Math.floor(fy), rows - 2);
  const u = fx - i, v = fy - j;
  const at = (ii: number, jj: number): number => depth[jj * cols + ii]!;
  const blended = ((1 - u) * (1 - v) * at(i, j) + u * (1 - v) * at(i + 1, j)
    + (1 - u) * v * at(i, j + 1) + u * v * at(i + 1, j + 1)) / 10;
  const k = cellAt(coast, p);
  return rocky(BOTTOMS[coast.bottom[k]!]!) ? Math.min(blended, depth[k]! / 10) : blended;
}

const BUCKET = 200;
const buckets = new WeakMap<Coast, Map<string, Danger[]>>();

/** The dangers within a bucket of a point, from an index kept by coast. */
function dangersNear(coast: Coast, p: Pt): Danger[] {
  let index = buckets.get(coast);
  if (!index) {
    index = new Map();
    for (const d of coast.dangers) {
      const key = `${Math.floor(d.x / BUCKET)},${Math.floor(d.y / BUCKET)}`;
      const list = index.get(key);
      if (list) list.push(d); else index.set(key, [d]);
    }
    buckets.set(coast, index);
  }
  const bx = Math.floor(p.x / BUCKET), by = Math.floor(p.y / BUCKET);
  const near: Danger[] = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const list = index.get(`${bx + dx},${by + dy}`);
    if (list) for (const d of list) if (Math.hypot(p.x - d.x, p.y - d.y) <= d.radius) near.push(d);
  }
  return near;
}

/** The depth below chart datum (m) at a world position, without the tide. Negative where it dries; Infinity with no coast. */
export function chartedDepth(world: Coastal, pt: Pt): number {
  return world.coast ? depthOn(world, world.coast, pt) : Infinity;
}

/**
 * The depth below datum (m) the captain's chart gives at a world position: the period chart's, with its errors,
 * or the survey's where the coast has none. What the master believes before the lead (CS9). Infinity with no coast.
 */
export function chartSays(world: Coastal, pt: Pt): number {
  const coast = world.coast;
  if (!coast) return Infinity;
  const chart = coast.chart ?? coast, note = chartNoteAt(world, pt);
  if (!note) return depthOn(world, chart, pt);
  // His own cast stands for the water about it; a rock the chart marks there still stands.
  const p = inCoast(world, chart, pt);
  let d = note.deeper ? Math.max(gridDepth(chart, p), note.depth) : note.depth;
  for (const danger of dangersNear(chart, p)) d = Math.min(d, danger.least);
  return d;
}

/** The rocks the captain's chart shows, in the coast's plane: the period chart's, or the survey's. */
export function chartDangers(world: Coastal): readonly Danger[] {
  return world.coast ? (world.coast.chart ?? world.coast).dangers : [];
}

/** A grid's depth below datum at a world position, its dangers within. */
function depthOn(world: Coastal, coast: Coast, pt: Pt): number {
  const p = inCoast(world, coast, pt);
  let d = gridDepth(coast, p);
  for (const danger of dangersNear(coast, p)) d = Math.min(d, danger.least);
  return d;
}

/** The kind of bottom at a world position: a danger's where one lies, else the cell's; unknown with no coast. */
export function bottomAt(world: Coastal, pt: Pt): Bottom {
  return world.coast ? bottomOn(world, world.coast, pt) : "unknown";
}

/** A cell with no second kind in `Coast.also`. */
export const NO_SECOND = 255;

/** The bottom's kinds at a world position, the main first and a chart's second after it ("fs.sh"). */
export function bottomsAt(world: Coastal, pt: Pt): Bottom[] {
  const coast = world.coast;
  if (!coast) return ["unknown"];
  const main = bottomOn(world, coast, pt), also = coast.also;
  if (!also) return [main];
  const p = inCoast(world, coast, pt);
  if (dangersNear(coast, p)[0]) return [main];
  const second = also[cellAt(coast, p)]!;
  return second === NO_SECOND ? [main] : [main, BOTTOMS[second]!];
}

/** The chart's letters for a bottom of one kind or two, joined by a full stop, the main first: "fs.sh"; null unknown. */
export function bottomNotation(kinds: readonly Bottom[]): string | null {
  const letters = kinds.map((k) => BOTTOM_LETTERS[k]).filter((l): l is string => !!l);
  return letters.length ? letters.join(".") : null;
}

/** The kinds the captain's chart marks at a world position, the main first: the period chart's, or the survey's. */
export function chartBottoms(world: Coastal, pt: Pt): Bottom[] {
  const coast = world.coast, noted = chartNoteAt(world, pt)?.bottom;
  if (noted) return [noted];
  return coast ? bottomsAt({ ...world, coast: coast.chart ?? coast }, pt) : ["unknown"];
}

/** The kind of bottom the captain's chart marks at a world position: the period chart's, or the survey's. */
export function chartBottom(world: Coastal, pt: Pt): Bottom {
  const coast = world.coast, noted = chartNoteAt(world, pt)?.bottom;
  if (noted) return noted;
  return coast ? bottomOn(world, coast.chart ?? coast, pt) : "unknown";
}

/** A grid's bottom at a world position: a danger's where one lies, else the cell's. */
function bottomOn(world: Coastal, coast: Coast, pt: Pt): Bottom {
  const p = inCoast(world, coast, pt);
  const danger = dangersNear(coast, p)[0];
  return danger ? danger.bottom : BOTTOMS[coast.bottom[cellAt(coast, p)]!] ?? "unknown";
}

/** The tide's height above chart datum (m) at game time `t` (s); one height over the whole bay. At datum with no tide. */
export function tideHeight(world: Coastal, t: number, _pt: Pt): number {
  const tide = world.coast?.tide;
  if (!tide) return 0;
  const ms = (world.epoch ?? DEFAULT_EPOCH) + t * 1000 + tide.minutes * 60_000;
  return tide.z0 + tide.ratio * (harmonicHeight(tide.constants, ms) - tide.constants.z0);
}

/** Metres of water at a world position and time: the charted depth plus the tide's height. Negative where dry. */
export function depthAt(world: Coastal, pt: Pt, t: number = world.t): number {
  return chartedDepth(world, pt) + tideHeight(world, t, pt);
}

/** A turn of the tide: high or low water, when (game time, s) and how high above datum (m). */
export interface TideTurn { kind: "high" | "low"; t: number; height: number }

/**
 * The tide's turns between `from` and `from + span` (s), in order: where its height stops rising or falling,
 * found by stepping ten minutes and refining to the minute. None with no tide, or one that hardly moves.
 */
export function tideTurns(world: Coastal, from: number, span: number): TideTurn[] {
  if (!world.coast?.tide) return [];
  const at = { x: 0, y: 0 }, h = (t: number) => tideHeight(world, t, at);
  const STEP = 600, turns: TideTurn[] = [];
  let lo = Infinity, hi = -Infinity;
  for (let t = from; t <= from + span; t += STEP) { const v = h(t); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (hi - lo < 0.05) return [];
  let prev = h(from), rising = h(from + 60) > prev;
  for (let t = from + STEP; t <= from + span; t += STEP) {
    const v = h(t), up = v > prev;
    if (up !== rising) {
      // The turn lies within the last two steps: find it to the minute.
      let best = t - STEP, bestV = h(best);
      for (let u = t - 2 * STEP; u <= t; u += 60) { const x = h(u); if (rising ? x > bestV : x < bestV) { best = u; bestV = x; } }
      if (best >= from) turns.push({ kind: rising ? "high" : "low", t: best, height: bestV });
      rising = up;
    }
    prev = v;
  }
  return turns;
}
