/**
 * The captain's chart: a period chart of the bay drawn from the truth by fixed errors (docs/design/the-coast.md,
 * section 6; CS9). It is itself a Coast, on the same origin as the survey, so every lookup reads it as it reads
 * the survey (`chartSays` in coast.ts): the master believes what it gives until the lead tells him otherwise.
 *
 * Its errors are the same in every game (question 2, as recommended): each comes from the place it is in, by a
 * fixed hash, never from the world's dice, and a hand-chosen list overrides the rocks that matter.
 * - **The grid:** coarse blocks of the survey's cells, each the mean of its cells (the coastline and the banks
 *   smoothed), or its shallowest where any of it dries at datum (what dried was seen and charted). Water is
 *   charted in whole fathoms, rounded toward the shallow side, then off by a fathom either way at one block in
 *   two (ESTIMATE: research note, section 6, "the soundings a fathom or two in error").
 * - **The rocks** (the survey's dangers, smaller than a cell): each kept, moved a cable or two, left off,
 *   doubled a cable or two away, or marked doubtful. Rocks that dry are charted more often than those that never
 *   show (ESTIMATES below).
 * - **The sheet:** the whole drawn off by about half a mile with a small rotation. It moves the graticule, not
 *   the coast against itself: the master pilots by the land he sees, so the error is in latitude and longitude
 *   read off the sheet, and the chart frame draws it so.
 */
import * as Maths from "../core/maths.ts";
import { BOTTOMS, NO_SECOND, type Bottom, type Coast, type Danger } from "./coast.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { CABLE } from "../core/units.ts";
import { toLatLon, type LatLon } from "../core/geo.ts";

export type RockFate = "kept" | "moved" | "left-off" | "doubled" | "doubtful";

/** A rock as the chart has it: where it truly is, and what the chart made of it. */
export interface ChartedRock { x: number; y: number; least: number; fate: RockFate; to?: { x: number; y: number } }

/** The sheet's error: east and north (m) and a turn (degrees, clockwise) about the coast's origin. */
export interface SheetError { dx: number; dy: number; rot: number }

/**
 * What the sheet's printed graticule adds to a true latitude and longitude (deg): its lines are drawn `dx`, `dy` metres
 * out (Decided here 14). Nothing without a period chart. A latitude read off the printed lines is true plus this.
 */
export function graticuleOf(coast: { origin: LatLon; chart?: unknown }): { dLat: number; dLon: number } {
  const sheet = (coast.chart as { sheet?: SheetError } | undefined)?.sheet;
  if (!sheet) return { dLat: 0, dLon: 0 };
  const off = toLatLon(coast.origin, { x: sheet.dx, y: sheet.dy });
  return { dLat: off.lat - coast.origin.lat, dLon: off.lon - coast.origin.lon };
}

export interface ChartSpec {
  /** The survey's cells along each side of the chart's block. */
  block: number;
  sheet: SheetError;
  /** Hand-chosen rocks: the survey's danger nearest each point (within 30 m) takes this fate. */
  fates?: { x: number; y: number; fate: RockFate; to?: { x: number; y: number } }[];
  /**
   * How close the chart's soundings lie (m), and closer in the areas named: a surveyor sounded thickly where ships
   * went in (an anchorage, a cove), thinly in the offing. Without it, about a mile apart.
   */
  soundings?: ChartSoundings;
  /**
   * How far apart the surveyor armed his lead (m) (T103, the user: "old chart misleads more"): he brought up the bottom
   * at far fewer casts than he sounded, and every block between takes the bottom of the nearest armed cast. Each armed
   * cast lies in a square of this side, at a place of its own (a fixed draw), in water. Ground that dries keeps its own
   * bottom, seen at low water. Without it, every block has its own.
   */
  armed?: number;
  /** The height (m above datum) whose line is printed as the shore, with the sands before it stippled; without it, half tide. */
  shore?: number;
  /** Words printed on the sheet, each at a place in the coast's plane (m). */
  words?: readonly { x: number; y: number; words: string; /** Written on it since, by hand. */ pencil?: true }[];
  /** The land's slopes shaded with short strokes down them, as an engraver of the time did. */
  hills?: true;
  /** The sheet is cut close: to what the survey covers, but to seaward as far as she goes. */
  trim?: true;
  /** The sheet's title, line by line, about a place on it (m). */
  title?: { x: number; y: number; lines: readonly string[] };
}

/** The spacing of a chart's soundings (m), and areas sounded closer: within `radius` of (x, y), `every` apart. */
export interface ChartSoundings { every: number; closer?: { x: number; y: number; radius: number; every: number }[] }

export interface PeriodChart extends Coast {
  sheet: SheetError;
  /** How close its soundings lie, as the spec gave it. */
  soundings?: ChartSoundings;
  /** The height whose line is its shore, and the words on it, as the spec gave them. */
  shore?: number;
  words?: ChartSpec["words"];
  hills?: true;
  trim?: true;
  title?: ChartSpec["title"];
  /** Every survey danger and its fate, for the god view's errors and the tests. */
  rocks: ChartedRock[];
  /** Where the surveyor armed his lead, the centres of those blocks in the coast's plane (m); none, at every block. */
  armed?: { x: number; y: number }[];
}

/** Of rocks that dry at datum, and of those that never do: the share of each fate, in order (ESTIMATES). */
const DRYING_FATES: readonly [RockFate, number][] = [["kept", 0.6], ["moved", 0.2], ["doubtful", 0.1], ["doubled", 0.05], ["left-off", 0.05]];
const COVERED_FATES: readonly [RockFate, number][] = [["kept", 0.3], ["moved", 0.2], ["doubtful", 0.1], ["doubled", 0.05], ["left-off", 0.35]];
/** A hand-chosen fate is matched to the survey's danger within this (m). */
const MATCH = 30;

/** A fixed draw in [0, 1) from a place and a purpose: the same in every game. */
export function fixedDraw(x: number, y: number, salt: number): number {
  let h = Math.imul(Math.round(x) | 0, 0x9e3779b1) ^ Math.imul(Math.round(y) | 0, 0x85ebca77) ^ Math.imul(salt, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function fateOf(d: Danger): RockFate {
  const r = fixedDraw(d.x, d.y, 1);
  let sum = 0;
  for (const [fate, share] of d.least < 0 ? DRYING_FATES : COVERED_FATES) if (r < (sum += share)) return fate;
  return "kept";
}

/** A place a cable or two from a rock, in a direction of its own. */
function offFrom(d: { x: number; y: number }, salt: number): { x: number; y: number } {
  const far = CABLE * (1 + fixedDraw(d.x, d.y, salt)), dir = 2 * Math.PI * fixedDraw(d.x, d.y, salt + 1);
  return { x: Math.round(d.x + far * Maths.sin(dir)), y: Math.round(d.y + far * Maths.cos(dir)) };
}

/** The chart of a coast by its spec. */
export function periodChart(coast: Coast, spec: ChartSpec): PeriodChart {
  const b = spec.block, cols = Math.ceil(coast.cols / b), rows = Math.ceil(coast.rows / b);
  const depth = new Int16Array(cols * rows), bottom = new Uint8Array(cols * rows), also = new Uint8Array(cols * rows).fill(NO_SECOND);
  const rock = BOTTOMS.indexOf("rock"), weed = BOTTOMS.indexOf("weed"), unknown = BOTTOMS.indexOf("unknown"), counts = new Uint16Array(BOTTOMS.length);
  for (let J = 0; J < rows; J++) for (let I = 0; I < cols; I++) {
    let sum = 0, n = 0, least = Infinity;
    counts.fill(0);
    for (let j = J * b; j < Math.min(coast.rows, (J + 1) * b); j++) for (let i = I * b; i < Math.min(coast.cols, (I + 1) * b); i++) {
      const k = j * coast.cols + i, d = coast.depth[k]!;
      sum += d; n++; if (d < least) least = d;
      counts[coast.bottom[k]!]!++;
    }
    const K = J * cols + I;
    let dm = least < 0 ? least : sum / n; // decimetres below datum
    if (dm > 0) {
      const fathoms = Math.floor(dm / 10 / FATHOM);
      const r = fixedDraw(I, J, 2), off = r < 0.25 ? -1 : r < 0.75 ? 0 : 1;
      dm = Math.round(Math.max(0, fathoms + off) * FATHOM * 10);
    }
    depth[K] = Math.round(dm);
    let most = 0;
    for (let x = 1; x < counts.length; x++) if (counts[x]! > counts[most]!) most = x;
    // Rocky ground (rock, or weed over rock) over a quarter of the block is printed as such: the more of the two.
    bottom[K] = (counts[rock]! + counts[weed]!) * 4 >= n ? (counts[weed]! > counts[rock]! ? weed : rock) : most;
    // A second kind over a quarter of the block is written after the main ("fs.sh"); not unknown, nor the main's own.
    let next = -1;
    for (let x = 0; x < counts.length; x++) {
      if (x === bottom[K] || x === unknown || (bottom[K] === rock && x === weed) || (bottom[K] === weed && x === rock)) continue;
      if (next < 0 || counts[x]! > counts[next]!) next = x;
    }
    if (next >= 0 && counts[next]! * 4 >= n) also[K] = next;
  }

  const armed = spec.armed ? armBottoms(spec.armed / (coast.cell * b), cols, rows, depth, bottom, also) : null;

  const chosen = new Map<Danger, { fate: RockFate; to?: { x: number; y: number } }>();
  for (const f of spec.fates ?? []) {
    let best: Danger | undefined, bd = MATCH;
    for (const d of coast.dangers) { const r = Maths.hypot(d.x - f.x, d.y - f.y); if (r <= bd) { bd = r; best = d; } }
    if (!best) throw new Error(`no rock within ${MATCH} m of (${f.x}, ${f.y}) for the chart`);
    chosen.set(best, { fate: f.fate, ...(f.to ? { to: f.to } : {}) });
  }
  const rocks: ChartedRock[] = [], dangers: Danger[] = [];
  for (const d of coast.dangers) {
    const hand = chosen.get(d), fate = hand?.fate ?? fateOf(d);
    const to = fate === "moved" || fate === "doubled" ? hand?.to ?? offFrom(d, 3) : undefined;
    rocks.push({ x: d.x, y: d.y, least: d.least, fate, ...(to ? { to } : {}) });
    if (fate === "left-off") continue;
    if (fate !== "moved") dangers.push(d);
    if (to) dangers.push({ ...d, x: to.x, y: to.y });
  }
  const { chart: _survey, ...rest } = coast;
  return { ...rest, name: `${coast.name}, the period chart`, cell: coast.cell * b, cols, rows, depth, bottom, also, dangers, sheet: spec.sheet, rocks,
    ...(armed ? { armed: armed.map(([I, J]) => ({ x: coast.x0 + (I + 0.5) * coast.cell * b, y: coast.y0 + (J + 0.5) * coast.cell * b })) } : {}),
    ...(spec.soundings ? { soundings: spec.soundings } : {}), ...(spec.shore !== undefined ? { shore: spec.shore } : {}), ...(spec.words ? { words: spec.words } : {}), ...(spec.hills ? { hills: spec.hills } : {}), ...(spec.trim ? { trim: spec.trim } : {}), ...(spec.title ? { title: spec.title } : {}) };
}

/**
 * The surveyor's bottoms from fewer casts (ChartSpec.armed): in each square of `every` blocks a side, one block at a place
 * of its own where the lead was armed, if that block is in water; every block in water then takes the bottom, main and
 * second kind, of the nearest armed block. `bottom` and `also` are rewritten in place. Returns the armed blocks.
 */
function armBottoms(every: number, cols: number, rows: number, depth: Int16Array, bottom: Uint8Array, also: Uint8Array): [number, number][] {
  const side = Math.max(1, every), armed: [number, number][] = [], tiles = new Map<string, [number, number]>();
  for (let tj = 0; tj * side < rows; tj++) for (let ti = 0; ti * side < cols; ti++) {
    const I = Math.min(cols - 1, Math.floor((ti + fixedDraw(ti, tj, 21)) * side));
    const J = Math.min(rows - 1, Math.floor((tj + fixedDraw(ti, tj, 22)) * side));
    if (depth[J * cols + I]! <= 0) continue;
    armed.push([I, J]);
    tiles.set(`${ti},${tj}`, [I, J]);
  }
  const ownBottom = bottom.slice(), ownAlso = also.slice();
  for (let J = 0; J < rows; J++) for (let I = 0; I < cols; I++) {
    const K = J * cols + I;
    if (depth[K]! <= 0) continue;
    const ti = Math.floor(I / side), tj = Math.floor(J / side);
    let best: [number, number] | undefined, bd = Infinity;
    for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) {
      const t = tiles.get(`${ti + a},${tj + c}`);
      if (!t) continue;
      const r = Maths.hypot(t[0] - I, t[1] - J);
      if (r < bd) { bd = r; best = t; }
    }
    if (!best) continue;
    const A = best[1] * cols + best[0];
    bottom[K] = ownBottom[A]!; also[K] = ownAlso[A]!;
  }
  return armed;
}
