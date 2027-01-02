/**
 * The land as the quarterdeck sees it (docs/design/the-coast.md, section 8; CS11). The coast's heights go to the deck
 * page once, in a plane of their own with no place on the earth (the captain's frame carries none: the-captains-view.md),
 * and each captain's frame says where that plane lies from her and how high the tide stands, so the page lays the
 * land where it is and the shore where the water meets it.
 *
 * The page draws a coarse mesh (question 6, as recommended: "yes, simply"): blocks of LAND_CELL metres, each its
 * highest point, so a headland or a rock is not lost to the blocks. The rocks that may show, those within a metre of
 * datum (a metre under the surface at the lowest of the tide), are sent apart, each where it lies, for the page to
 * show awash or breaking by the tide.
 */
import { fromLatLon, toLatLon } from "../core/geo.ts";
import { gridDepth, inCoast, tideHeight, type Coast } from "../coast/coast.ts";
import { pilotsTrees, TREE_KINDS } from "../coast/pilots-woods.ts";
import { ours, type World } from "../orders/world.ts";

export const LAND_VERSION = 1;
/** The mesh's block (m): coarse, as phase 1 asks. */
export const LAND_CELL = 200;
/** Wild land with its trees is sent closer, for the ship goes in to a quarter of a mile of it (T255). */
const WILD_CELL = 50;
/** A rock that comes within this of datum (m) may show or break at low water. */
const ROCK_WITHIN = 1;

export interface LandSheet {
  v: typeof LAND_VERSION;
  /** Block size (m), and the blocks along each side, row by row from the south. */
  cell: number;
  cols: number;
  rows: number;
  /** Each block's highest point above datum (dm; below datum, negative). */
  height: number[];
  /** Rocks that may show: where each lies from the sheet's south-west corner (m east, m north), and its top above datum (m). */
  rocks: { x: number; y: number; top: number }[];
  /** Wild land (coast.ts, `grows`): its trees, four figures to each: m east and north of the corner, how tall (dm), and its kind (`TREE_KINDS`). No fields are drawn on it. */
  trees?: number[];
  /**
   * The beach where our boats land, closer than the blocks have it (T288). A block stands at its highest point, which laid the drawn edge of the water twenty metres to seaward of
   * the true one, and the boats on dry sand. It fills `cols` by `rows` of the squares between the middles of the blocks, from block (`i`, `j`), each cut into `parts`; its heights
   * (dm above datum) are at the corners, row by row from the south, and run into the blocks' own at its edges.
   */
  beach?: Beach;
}
export interface Beach { i: number; j: number; cols: number; rows: number; parts: number; height: number[] }

/** How far the finer beach reaches to each side of the place and inland of it, and to seaward (m); and over how much of that it runs into the blocks. */
const BEACH_SIDE = 250, BEACH_OUT = 350, BEACH_BLENDS = 50;
/** So close (m) are its corners: half a cell of the coast, so that the coast's own points are among them. */
const BEACH_CELL = 12.5;

/** The finer beach at a place in the coast's plane. */
const beachAt = (coast: Coast, sheet: LandSheet, place: { x: number; y: number }): Beach =>
  closer(coast, sheet, { x: place.x - BEACH_SIDE, y: place.y - BEACH_SIDE }, { x: place.x + BEACH_SIDE, y: place.y + BEACH_OUT }, BEACH_CELL, BEACH_BLENDS);

/** The coast as the game has it between two corners in its own plane, a point each `step` m, run into the blocks over the outer `blends` m. */
function closer(coast: Coast, sheet: LandSheet, from: { x: number; y: number }, to: { x: number; y: number }, step: number, blends: number): Beach {
  const { cell, cols: across } = sheet, parts = Math.round(cell / step), at = (x: number) => Math.floor(x / cell - 0.5);
  const i = Math.max(0, at(from.x - coast.x0)), j = Math.max(0, at(from.y - coast.y0)), cols = Math.min(across - 2, at(to.x - coast.x0)) + 1 - i, rows = Math.min(sheet.rows - 2, at(to.y - coast.y0)) + 1 - j;
  const block = (a: number, b: number) => sheet.height[b * across + a]!, height: number[] = [];
  for (let q = 0; q <= rows * parts; q++) for (let p = 0; p <= cols * parts; p++) {
    const a = Math.min(cols - 1, Math.floor(p / parts)), b = Math.min(rows - 1, Math.floor(q / parts)), u = p / parts - a, v = q / parts - b;
    const blocks = (block(i + a, j + b) * (1 - u) + block(i + a + 1, j + b) * u) * (1 - v) + (block(i + a, j + b + 1) * (1 - u) + block(i + a + 1, j + b + 1) * u) * v;
    const own = -10 * gridDepth(coast, { x: coast.x0 + (i + 0.5) * cell + p * step, y: coast.y0 + (j + 0.5) * cell + q * step });
    const edge = Math.min(p, cols * parts - p, q, rows * parts - q) * step, k = Math.min(1, edge / blends);
    height.push(Math.round(blocks + (own - blocks) * k));
  }
  return { i, j, cols, rows, parts, height };
}

/** The land placed for one frame: the sheet's south-west corner from her (m east, m north), and the tide above datum (m). */
export interface LandPlace { dx: number; dy: number; tide: number }

/** Worked once for each coast: it does not change. */
const SHEETS = new WeakMap<Coast, LandSheet>();

/**
 * And once for each harbour looked into (T312): the bay's blocks of 200 m, each at its highest point, hid the hull of a vessel over the low islands of Bréhat that the rule of sight had in plain view. So the land from her to
 * the harbour goes closer, at the coast's own points.
 */
const LOOKED = new WeakMap<object, LandSheet>();
/** So much of it on each side (m), a point each so far; she drifts along the shore as she lies to. */
const LOOK_SIDE = 1000, LOOK_CELL = 25, LOOK_BLENDS = 200;
function lookedInto(world: World, coast: Coast, bay: LandSheet): LandSheet {
  const look = world.look!, had = LOOKED.get(look); if (had) return had;
  const all = [ours(world).ship, ...look.things].map((p) => inCoast(world, coast, p)), xs = all.map((p) => p.x), ys = all.map((p) => p.y);
  const sheet: LandSheet = { ...bay, beach: closer(coast, bay, { x: Math.min(...xs) - LOOK_SIDE, y: Math.min(...ys) - LOOK_SIDE }, { x: Math.max(...xs) + LOOK_SIDE, y: Math.max(...ys) + LOOK_SIDE }, LOOK_CELL, LOOK_BLENDS) };
  LOOKED.set(look, sheet);
  return sheet;
}

/** The land sheet for a world on a coast; null on the open sea. */
export function landOf(world: World): LandSheet | null {
  const coast = world.coast;
  if (!coast) return null;
  const bay = bayOf(world, coast);
  return world.look && !bay.beach ? lookedInto(world, coast, bay) : bay;
}
function bayOf(world: World, coast: Coast): LandSheet {
  const kept = SHEETS.get(coast);
  if (kept) return kept;
  const k = Math.max(1, Math.round((coast.grows ? WILD_CELL : LAND_CELL) / coast.cell));
  const cols = Math.ceil(coast.cols / k), rows = Math.ceil(coast.rows / k);
  const least = new Array<number>(cols * rows).fill(Infinity);
  for (let j = 0; j < coast.rows; j++) for (let i = 0; i < coast.cols; i++) {
    const b = Math.floor(j / k) * cols + Math.floor(i / k);
    least[b] = Math.min(least[b]!, coast.depth[j * coast.cols + i]!);
  }
  const rocks = coast.dangers.filter((d) => d.least < ROCK_WITHIN)
    .map((d) => ({ x: Math.round(d.x - coast.x0), y: Math.round(d.y - coast.y0), top: Math.round(-d.least * 10) / 10 }));
  const sheet: LandSheet = { v: LAND_VERSION, cell: coast.cell * k, cols, rows, height: least.map((d) => -d), rocks };
  if (coast.grows) sheet.trees = pilotsTrees(coast).flatMap((t) => [t.x - coast.x0, t.y - coast.y0, Math.round(t.tall * 10), TREE_KINDS.indexOf(t.kind)]);
  // The blocks of 200 m that other coasts are sent in are too coarse to set a beach into.
  const place = coast.grows ? world.shorePlaces?.[0] : undefined;
  if (place) sheet.beach = beachAt(coast, sheet, inCoast(world, coast, place));
  SHEETS.set(coast, sheet);
  return sheet;
}

/** Where the land sheet lies from our ship, and the tide where she is; none on the open sea. */
export function landPlace(world: World): LandPlace | undefined {
  const coast = world.coast;
  if (!coast) return undefined;
  const a = world.origin, b = coast.origin;
  const corner = a.lat === b.lat && a.lon === b.lon ? { x: coast.x0, y: coast.y0 } : fromLatLon(a, toLatLon(b, { x: coast.x0, y: coast.y0 }));
  const me = ours(world).ship;
  return { dx: Math.round((corner.x - me.x) * 10) / 10, dy: Math.round((corner.y - me.y) * 10) / 10, tide: Math.round(tideHeight(world, world.t, me) * 100) / 100 };
}
