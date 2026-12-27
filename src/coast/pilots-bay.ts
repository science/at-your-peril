/**
 * The pilot's channel, its ground (docs/design/the-pilots-channel.md, PC1; the user's idea, 2026-12-26): an invented bay at the
 * fixture bay's latitude and longitude, built in memory. The fixture bay is left as it is.
 *
 * In the coast's plane, metres, x east and y north:
 * - **the sands** dry eight metres over the whole head of the bay, out to `SANDS.edge`, and fall away to seaward from there;
 * - **the channel**, cut through them by the stream that comes down at the head of the cove: straight, S by E going in, its
 *   floor drying five metres, its sides soft sand at 1 in 15, with a bar across its mouth drying a foot more;
 * - **the pool** at its inner end, half a metre deeper;
 * - **the beach** above it, steep-to, its high-water line a quarter of a mile from the pool;
 * - **the land** either side, coming further north, and rising behind to the ridge.
 * Channels of this kind move with the winters, so the chart is drawn from the bay without it. The widths and slopes are ESTIMATES.
 */
import { norm180 } from "../core/angles.ts";
import type { LatLon } from "../core/geo.ts";
import { type Bottom, type Coast, BOTTOMS } from "./coast.ts";
import { FIXTURE_ORIGIN, fixtureBay } from "./fixture-bay.ts";
import { periodChart, type ChartSpec } from "./period-chart.ts";
import type { StreamZone } from "./streams.ts";

export const PILOTS_ORIGIN: LatLon = FIXTURE_ORIGIN;

type Pt = { x: number; y: number };

/** The line in, by the rock and the mill in one (deg true): S by E. */
export const PILOTS_LINE = 168.75;
/** Where she anchors: the middle of the pool. */
export const PILOTS_POOL: Pt = { x: 0, y: 550 };

const U = { x: Math.sin((PILOTS_LINE * Math.PI) / 180), y: Math.cos((PILOTS_LINE * Math.PI) / 180) };

/** A point `along` metres in from the pool on the line (negative: to seaward), and `off` metres to the east of it (negative: west). */
export function onTheLine(along: number, off = 0): Pt {
  return { x: PILOTS_POOL.x + U.x * along - U.y * off, y: PILOTS_POOL.y + U.y * along + U.x * off };
}

/** Where a point lies by the line: how far in from the pool, and how far to the east of it. */
export function byTheLine(p: Pt): { along: number; off: number } {
  const dx = p.x - PILOTS_POOL.x, dy = p.y - PILOTS_POOL.y;
  return { along: dx * U.x + dy * U.y, off: -dx * U.y + dy * U.x };
}

/** The start of the line, in deep water: where the pilot's two bearings cross, the spire SE ½ S and the tree SW. */
export const PILOTS_ENTRY: Pt = onTheLine(-2100);
export const ENTRY_BEARINGS = { spire: 140.625, tree: 225 } as const;
/** So far from the entry on a bearing (deg true). */
const fromEntry = (bearing: number, m: number): Pt => ({ x: PILOTS_ENTRY.x + m * Math.sin((bearing * Math.PI) / 180), y: PILOTS_ENTRY.y + m * Math.cos((bearing * Math.PI) / 180) });

/** A thing on the land that shows from the sea and is on the chart: where it stands, and how high its top is above low water (m). */
export interface Landmark extends Pt { id: string; name: string; /** What it is, for the page to draw. */ kind: "spire" | "tree" | "rock" | "mill"; top: number }
const mark = (id: string, name: string, kind: Landmark["kind"], p: Pt, top: number): Landmark => ({ id, name, kind, x: Math.round(p.x), y: Math.round(p.y), top });
export const PILOTS_MARKS: readonly Landmark[] = [
  mark("spire", "the ruined spire", "spire", fromEntry(ENTRY_BEARINGS.spire, 3200), 60),
  mark("tree", "the lone tree", "tree", fromEntry(ENTRY_BEARINGS.tree, 2690), 52),
  mark("rock", "the white rock", "rock", onTheLine(610), 27),
  mark("mill", "the mill", "mill", onTheLine(2250), 62),
];

/** The angle between two of the marks from a place (deg, 0 to 180). */
export function angleBetween(a: string, b: string, p: Pt): number {
  const at = (id: string) => { const m = PILOTS_MARKS.find((x) => x.id === id)!; return (Math.atan2(m.x - p.x, m.y - p.y) * 180) / Math.PI; };
  return Math.abs(norm180(at(a) - at(b)));
}

/** The bar's height above low water (m) and where it lies on the line, for the pilot's hours. */
export const PILOTS_BAR = { dries: 5.3, along: -1500 };

/** The sands: how much they dry (m), where their seaward face begins, and how far it runs down to low water (m). */
const SANDS = { dries: 8, edge: 1900, face: 500 };
/** The channel: its floor's height (m, drying), half its floor's width, its sides' slope, and where it begins, inside the pool. */
const CHANNEL = { dries: 5, half: 45, slope: 15 };
/** The bar across its mouth, where the stream drops its sand: its top's height (m, drying), where it lies, and how far it falls away either side. */
const BAR = { ...PILOTS_BAR, half: 200 };
const POOL = { dries: 4.5, radius: 120 };
/** The beach: where the sands meet it, and its slope up to the head of it. */
const BEACH = { foot: 150, slope: 15, top: 13 };
/** The land on each side: beyond this easting its shore lies so far north. */
const EAST_SIDE = { x: 1400, shore: 700 }, WEST_SIDE = { x: -1700, shore: 900 };

/** The land's height (m above low water) so far inland of its shore: a cliff, then a slope to the ridge. */
const inland = (s: number): number => Math.min(45, 13 + Math.min(7, s / 15) + s / 60);

function land(x: number, y: number): number {
  let h = -Infinity;
  if (y < BEACH.foot) h = Math.max(h, Math.min(BEACH.top, SANDS.dries + (BEACH.foot - y) / BEACH.slope));
  const head = BEACH.foot - (BEACH.top - SANDS.dries) * BEACH.slope;
  if (y < head) h = Math.max(h, inland(head - y));
  for (const [side, by] of [[EAST_SIDE, x - EAST_SIDE.x], [WEST_SIDE, WEST_SIDE.x - x]] as const) {
    if (by > 0 && y < side.shore) h = Math.max(h, inland(Math.min(by, side.shore - y) * 2));
  }
  return h;
}

/** The sands and the sea's floor before them: height above low water (m; negative, below it). */
function sands(y: number): number {
  const out = y - SANDS.edge;
  if (out <= 0) return SANDS.dries;
  if (out <= SANDS.face) return SANDS.dries * (1 - out / SANDS.face);
  return -Math.min(45, (out - SANDS.face) / 60);
}

/** The channel's and the pool's floor at a point (m above low water), or Infinity outside them. */
function cut(x: number, y: number): number {
  const { along, off } = byTheLine({ x, y });
  const floor = CHANNEL.dries + (BAR.dries - CHANNEL.dries) * Math.max(0, 1 - Math.max(0, Math.abs(along - BAR.along) - 50) / BAR.half);
  const channel = along <= 0 ? floor + Math.max(0, Math.abs(off) - CHANNEL.half) / CHANNEL.slope : Infinity;
  const pool = POOL.dries + Math.max(0, Math.hypot(along, off) - POOL.radius) / CHANNEL.slope;
  return Math.min(channel, pool);
}

/** The streams: the offing's and the shore's as the fixture bay has them, dying away up the channel between the sands. */
const STREAMS: readonly StreamZone[] = [
  { name: "the offing", flood: 90, springsKn: 1.8, lagMinutes: 60, turn: 0, source: "as the fixture bay's offing (the-coast.md, 'The stream off an open shore')" },
  { name: "along the sands", y: 2300, reach: 2500, flood: 90, springsKn: 1.5, lagMinutes: 30, turn: 0, source: "as the fixture bay's shore" },
  { name: "the head of the bay", x: 0, y: 300, core: 800, reach: 2100, flood: 90, springsKn: 0.15, lagMinutes: 0, turn: 0, source: "sheltered by the land on both sides: ESTIMATE, as the fixture bay's cove" },
];

function ground(channel: boolean): Coast {
  const cell = 25, x0 = -4000, y0 = -2500, cols = 320, rows = 400;
  const depth = new Int16Array(cols * rows), bottom = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell;
    const sea = channel ? Math.min(sands(y), cut(x, y)) : sands(y), dry = land(x, y), h = Math.max(sea, dry);
    // The sides' shores are rocky; the beach and all between is sand, giving way to mud in the offing.
    const kind: Bottom = dry > sea && (dry > BEACH.top || x > EAST_SIDE.x || x < WEST_SIDE.x) ? "rock" : y > 4000 ? "mud" : "sand";
    depth[j * cols + i] = Math.round(-h * 10);
    bottom[j * cols + i] = BOTTOMS.indexOf(kind);
  }
  const tide = fixtureBay().tide;
  return { name: "the pilot's bay", origin: PILOTS_ORIGIN, cell, cols, rows, x0, y0, depth, bottom, dangers: [], streams: STREAMS.map((z) => ({ ...z })), streamsUncharted: true, ...(tide ? { tide } : {}) };
}

/**
 * The land's edge as this sheet prints it: the high-water line (m above low water). The half-tide line of the other charts runs along the seaward face
 * of the sands here, a mile from the beach, and was taken for the shore (the user's game, 2026-12-27).
 */
const SHORE = 10;

/** The captain's chart of it: the surveyor's sheet, in blocks of a hundred metres, with the sands and no channel in them. */
const CHART: ChartSpec = { block: 4, sheet: { dx: 40, dy: -45, rot: 0 }, soundings: { every: 740 }, shore: SHORE, words: [{ x: 0, y: 1550, words: "Sands, dry at low water" }] };

export function pilotsBay(): Coast {
  return { ...ground(true), chart: periodChart(ground(false), CHART) };
}
