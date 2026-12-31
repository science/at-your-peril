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
 * - **the land** either side, coming out to a worn headland on each hand, and rising behind to the ridge.
 * Channels of this kind move with the winters, so the chart is drawn from the bay without it. The widths and slopes are ESTIMATES.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import type { LatLon } from "../core/geo.ts";
import { type Bottom, type Coast, BOTTOMS } from "./coast.ts";
import { fixtureBay } from "./fixture-bay.ts";
import { fixedDraw, periodChart, type ChartSpec } from "./period-chart.ts";
import type { StreamZone } from "./streams.ts";

/** Where the bay lies: on the empty beach between Dahouët and Erquy, over three miles from the guns at Erquy (T279), so that the ship's reckoning in the bay agrees with the chart of the coast that the week is chosen upon (`coveOf`, src/exercise/week-bay.ts). */
export const PILOTS_ORIGIN: LatLon = { lat: 48.599, lon: -2.53 };

type Pt = { x: number; y: number };

/** The line in, by the rock and the mill in one (deg true): S by E. */
export const PILOTS_LINE = 168.75;
/** Where she anchors: the middle of the pool. */
export const PILOTS_POOL: Pt = { x: 0, y: 550 };

const U = { x: Maths.sin((PILOTS_LINE * Math.PI) / 180), y: Maths.cos((PILOTS_LINE * Math.PI) / 180) };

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
const fromEntry = (bearing: number, m: number): Pt => ({ x: PILOTS_ENTRY.x + m * Maths.sin((bearing * Math.PI) / 180), y: PILOTS_ENTRY.y + m * Maths.cos((bearing * Math.PI) / 180) });

/** A thing on the land that shows from the sea and is on the chart: where it stands, and how high its top is above low water (m). */
export interface Landmark extends Pt { id: string; name: string; /** What it is, for the page to draw. */ kind: "spire" | "tree" | "rock" | "mill"; top: number }
const mark = (id: string, name: string, kind: Landmark["kind"], p: Pt, top: number): Landmark => ({ id, name, kind, x: Math.round(p.x), y: Math.round(p.y), top });
export const PILOTS_MARKS: readonly Landmark[] = [
  mark("spire", "the ruined spire", "spire", fromEntry(ENTRY_BEARINGS.spire, 3200), 94),
  mark("tree", "the lone tree", "tree", fromEntry(ENTRY_BEARINGS.tree, 2420), 63),
  mark("rock", "the white rock", "rock", onTheLine(610), 24),
  mark("mill", "the mill", "mill", onTheLine(2250), 86),
];

/** The angle between two of the marks from a place (deg, 0 to 180). */
export function angleBetween(a: string, b: string, p: Pt): number {
  const at = (id: string) => { const m = PILOTS_MARKS.find((x) => x.id === id)!; return (Maths.atan2(m.x - p.x, m.y - p.y) * 180) / Math.PI; };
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
/** The flat between the pool and the beach, as high as the sands: how much it dries (m), how far in from the middle of the pool a boat comes to it, and how broad it is (m). The ebb leaves mud upon it (T277). */
const POOL_EDGE = POOL.radius + (SANDS.dries - POOL.dries) * CHANNEL.slope;
export const PILOTS_FLAT = { dries: SANDS.dries, along: POOL_EDGE, wide: PILOTS_POOL.y - POOL_EDGE - BEACH.foot };
/** The cove's beach lies between these eastings; beyond them the shore comes out on either hand to a headland, and runs on (the user, 2026-12-28: "coastline that looks real"). */
const COVE = { half: 380 };
/** Where the shore lies (y, m), by easting, before the sea has worn it: joined smoothly. */
const SHORELINE: readonly (readonly [number, number])[] = [[-4000, 520], [-3300, 760], [-2750, 640], [-2150, 1020], [-1800, 960], [-1350, 560], [-900, 400], [-COVE.half, 230], [COVE.half, 230], [800, 330], [1150, 420], [1500, 800], [1850, 860], [2300, 560], [2900, 470], [3400, 690], [4000, 600]];

/** A smooth wander about nothing, between -1 and 1, one draw to every `step` metres: the same in every game. */
function wander(x: number, step: number, salt: number): number {
  const k = Math.floor(x / step), f = x / step - k, u = f * f * (3 - 2 * f), at = (n: number) => fixedDraw(n * 97, salt, 31) * 2 - 1;
  return at(k) * (1 - u) + at(k + 1) * u;
}

/** The shore on either side of the cove: how far north the land comes at an easting (m). */
export function shoreAt(x: number): number {
  let y = SHORELINE[0]![1];
  for (let k = 0; k + 1 < SHORELINE.length; k++) {
    const [xa, ya] = SHORELINE[k]!, [xb, yb] = SHORELINE[k + 1]!;
    if (x >= xa) { const f = Math.min(1, (x - xa) / (xb - xa)); y = ya + (yb - ya) * f * f * (3 - 2 * f); }
  }
  const worn = Math.min(1, Math.max(0, (Math.abs(x) - COVE.half) / 500));
  return y + worn * (95 * wander(x, 330, 1) + 55 * wander(x, 140, 2) + 25 * wander(x, 70, 3));
}

/**
 * The valleys that run down to the shore, each by its stream: where it goes (east, north, the floor's height above low water, and half its breadth; m). The
 * first comes out at the head of the cove. ESTIMATES, by the wooded combes of that coast.
 */
export const VALLEYS: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [[-120, 95, 12.5, 170], [-210, -120, 14, 120], [-420, -420, 18, 95], [-470, -800, 24, 90], [-760, -1250, 33, 80], [-900, -1900, 46, 60]],
  [[2520, 520, 12, 130], [2440, 250, 14, 90], [2230, -120, 20, 80], [2260, -600, 30, 70], [2020, -1200, 44, 50]],
  [[-1060, 480, 12, 120], [-1130, 250, 14, 80], [-1330, -80, 21, 75], [-1300, -520, 31, 65], [-1560, -1100, 45, 50]],
  [[-3250, 800, 12, 120], [-3180, 420, 17, 90], [-2950, -100, 30, 70], [-3050, -700, 44, 50]],
  // The dry one that the marks are seen up: the white rock lies at the foot of it and the mill stands at the head.
  ([[470, 12.5, 130], [640, 15, 90], [960, 25, 80], [1360, 37, 80], [1750, 48, 80], [2150, 62, 70]] as const).map(([along, floor, wide]) => { const p = onTheLine(along); return [p.x, p.y, floor, wide] as const; }),
];
/** The bare hill that the spire stands upon: how much higher than the land about it (m), and how broad. */
const KNOLL = { up: 9, broad: 170 };
/**
 * The west head, that the lone tree stands on: a bluff at the cliff's edge, level on the top (m above low water, and how broad), with a hollow of the moor
 * behind it (where its middle is from the tree, how deep, and how broad; m). So the tree has the sky behind it from everywhere to seaward, and not the hill
 * (the user, 2026-12-29: "moved forward towards the water so it really stands distinctly alone"). It is broad enough to be there in blocks of fifty metres.
 */
const HEAD = { top: 47, broad: 190, hollow: { x: -250, y: -750, deep: 9, broad: 650 } };

/** How a place lies by a valley: how far from the edge of its floor (m, 0 on it) and the floor's height there. The nearest of them. */
export function valleyAt(x: number, y: number): { off: number; floor: number } {
  let best = { off: Infinity, floor: 0 };
  for (const v of VALLEYS) for (let k = 0; k + 1 < v.length; k++) {
    const [ax, ay, ah, aw] = v[k]!, [bx, by, bh, bw] = v[k + 1]!, l2 = (bx - ax) ** 2 + (by - ay) ** 2, f = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2));
    const off = Math.max(0, Maths.hypot(x - ax - f * (bx - ax), y - ay - f * (by - ay)) - (aw + f * (bw - aw)) / 2);
    if (off < best.off) best = { off, floor: ah + f * (bh - ah) };
  }
  return best;
}

/** The land's height (m above low water) so far inland of its shore: a cliff, then the hill behind it, rising to moor at sixty-odd metres and never level. */
function hill(x: number, y: number, s: number): number {
  const back = Math.max(0, s), roll = 0.55 * wander(x + y * 0.4, 620, 6) + 0.45 * wander(y - x * 0.35, 470, 7) + 0.25 * wander(x - y * 0.6, 190, 8);
  const plain = 13 + Math.min(9, back / 9) + 42 * (1 - Maths.exp(-back / 850)), h = plain + roll * Math.min(13, back / 32);
  const v = valleyAt(x, y);
  // A valley's side: steep at the foot and easing toward the hill's own height.
  const [spire, tree] = ["spire", "tree"].map((id) => PILOTS_MARKS.find((m) => m.id === id)!) as [Landmark, Landmark], from = (m: Pt, dx = 0, dy = 0) => Maths.hypot(x - m.x - dx, y - m.y - dy);
  const knoll = KNOLL.up * Maths.exp(-((from(spire) / KNOLL.broad) ** 2)) * Math.min(1, back / 120), hollow = HEAD.hollow.deep * Maths.exp(-((from(tree, HEAD.hollow.x, HEAD.hollow.y) / HEAD.hollow.broad) ** 2)) * Math.min(1, back / 120);
  const moor = Math.max(13, Math.min(h - hollow, v.floor + 0.30 * v.off) + knoll);
  return moor + Math.max(0, HEAD.top - moor) * Maths.exp(-(Maths.pow(from(tree) / HEAD.broad, 4))) * Math.min(1, back / 45);
}

function land(x: number, y: number): number {
  let h = -Infinity;
  if (y < BEACH.foot) h = Math.max(h, Math.min(BEACH.top, SANDS.dries + (BEACH.foot - y) / BEACH.slope));
  const head = BEACH.foot - (BEACH.top - SANDS.dries) * BEACH.slope;
  if (y < head) h = Math.max(h, hill(x, y, head - y));
  // The points of the cove come down to its beach.
  const side = Math.abs(x) - COVE.half, s = shoreAt(x) - y;
  if (side > 0 && s > 0) h = Math.max(h, hill(x, y, Math.min(side, s) * 1.5));
  return h;
}

/** The sands and the sea's floor before them: height above low water (m; negative, below it). */
function sands(x: number, y: number): number {
  // Their edge wanders, but not where the channel's mouth goes through it.
  const { off } = byTheLine({ x, y }), out = y - SANDS.edge - Math.min(1, Math.max(0, (Math.abs(off) - 350) / 500)) * (190 * wander(x, 620, 4) + 70 * wander(x, 240, 5));
  if (out <= 0) return SANDS.dries;
  if (out <= SANDS.face) return SANDS.dries * (1 - out / SANDS.face);
  return -Math.min(45, (out - SANDS.face) / 60);
}

/** The channel's and the pool's floor at a point (m above low water), or Infinity outside them. */
function cut(x: number, y: number): number {
  const { along, off } = byTheLine({ x, y });
  const floor = CHANNEL.dries + (BAR.dries - CHANNEL.dries) * Math.max(0, 1 - Math.max(0, Math.abs(along - BAR.along) - 50) / BAR.half);
  const channel = along <= 0 ? floor + Math.max(0, Math.abs(off) - CHANNEL.half) / CHANNEL.slope : Infinity;
  const pool = POOL.dries + Math.max(0, Maths.hypot(along, off) - POOL.radius) / CHANNEL.slope;
  return Math.min(channel, pool);
}

/**
 * The streams, dying away up the channel between the sands. Half as strong as the fixture bay's (the user, 2026-12-27): against its knot and a half a sloop
 * gains nothing to windward, and the captain is to beat for the entry. The bay is invented, and the strength of its streams an ESTIMATE.
 */
const STREAMS: readonly StreamZone[] = [
  { name: "the offing", flood: 90, springsKn: 0.9, lagMinutes: 60, turn: 0, source: "half the fixture bay's offing (the-coast.md, 'The stream off an open shore')" },
  { name: "along the sands", y: 2300, reach: 2500, flood: 90, springsKn: 0.75, lagMinutes: 30, turn: 0, source: "half the fixture bay's shore" },
  { name: "the head of the bay", x: 0, y: 300, core: 800, reach: 2100, flood: 90, springsKn: 0.15, lagMinutes: 0, turn: 0, source: "sheltered by the land on both sides: ESTIMATE, as the fixture bay's cove" },
];

/**
 * The floor of the channel and the pool as the pilot carries it in his head (m above low water), or null off the end of them: their shape is his trade. Beside the channel it is the
 * sand's own height, and to seaward of the bar that falls away: he took the channel's side for a wall out there, and said "sand ten yards ahead" in seven fathoms (the user, 2026-12-29).
 */
export const pilotKnows = (p: Pt): number | null => { const h = cut(p.x, p.y); return Number.isFinite(h) ? Math.min(h, sands(p.x, p.y)) : null; };

function ground(channel: boolean): Coast {
  const cell = 25, x0 = -4000, y0 = -2500, cols = 320, rows = 400;
  const depth = new Int16Array(cols * rows), bottom = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell;
    const sea = channel ? Math.min(sands(x, y), cut(x, y)) : sands(x, y), dry = land(x, y), h = Math.max(sea, dry);
    // The sides' shores are rocky; the beach and all between is sand, giving way to mud in the offing.
    const kind: Bottom = dry > sea && (dry > BEACH.top || Math.abs(x) > COVE.half) ? "rock" : y > 4000 ? "mud" : "sand";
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

/** The captain's chart of it: the surveyor's sheet, in blocks of fifty metres, with the sands and no channel in them; and in the pilot's pencil, that there is one. */
const CHART: ChartSpec = {
  block: 2, sheet: { dx: 40, dy: -45, rot: 0 }, soundings: { every: 740 }, shore: SHORE, hills: true,
  trim: true,
  title: { x: -2450, y: -1050, lines: ["A PLAN", "of the BAY, and of the", "SANDS at the head of it", "The Soundings in Fathoms at Low Water"] },
  words: [{ x: 2300, y: 1500, words: "Sands, dry at Low Water" }, { x: 60, y: 1420, words: "Somewhere in these sands is a", pencil: true }, { x: 60, y: 1230, words: "navigable channel, and an open pool", pencil: true }],
};

export function pilotsBay(): Coast {
  return { ...ground(true), grows: "pilots-woods", chart: periodChart(ground(false), CHART) };
}
