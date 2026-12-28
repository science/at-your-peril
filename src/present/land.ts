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
import { tideHeight, type Coast } from "../coast/coast.ts";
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
}

/** The land placed for one frame: the sheet's south-west corner from her (m east, m north), and the tide above datum (m). */
export interface LandPlace { dx: number; dy: number; tide: number }

/** Worked once for each coast: it does not change. */
const SHEETS = new WeakMap<Coast, LandSheet>();

/** The land sheet for a world on a coast; null on the open sea. */
export function landOf(world: World): LandSheet | null {
  const coast = world.coast;
  if (!coast) return null;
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
