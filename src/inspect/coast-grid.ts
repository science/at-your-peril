/**
 * The coast's grid for the god view (docs/design/night-and-boats.md, NB13; T89 item 1): sent once with the god
 * view's hello, not in each frame, agreed with the coast (the-coast.md, Decided here 10). The page fills the land
 * where `depth / 10 + coast.tide.height < 0`, the tide being in every frame, so the drying line moves with it.
 * A large grid (the real bay) is coarsened to blocks of about `CELL_SENT` metres by the shallowest point in each,
 * so that no rock is lost; the small dangers kept apart from the grid are folded into their blocks the same way.
 */
import { fromLatLon, toLatLon } from "../core/geo.ts";
import { BOTTOM_LETTERS, bottomAt, bottomNotation, bottomsAt, chartedDepth, type Coast } from "../coast/coast.ts";
import { soundingPoints } from "../present/chart-coast.ts";
import type { RockFate } from "../coast/period-chart.ts";
import type { World } from "../orders/world.ts";

/** The grid as the page draws it: its south-west corner in the world's plane (m), cell size (m), and depths. */
export interface CoastGrid {
  x0: number;
  y0: number;
  cell: number;
  cols: number;
  rows: number;
  /** Depth below chart datum in decimetres, row by row from the south (negative where it dries). */
  depth: number[];
}

/** A grid with more cells than this is coarsened. */
export const MOST_CELLS = 100_000;
/** Coarsened, a block is about this many metres across. */
export const CELL_SENT = 100;

/** The grid of the world's coast as the god view draws it, or null with no coast. */
export function coastGrid(world: World): CoastGrid | null {
  const coast = world.coast;
  if (!coast) return null;
  const k = coast.cols * coast.rows > MOST_CELLS ? Math.max(1, Math.round(CELL_SENT / coast.cell)) : 1;
  const cols = Math.ceil(coast.cols / k), rows = Math.ceil(coast.rows / k);
  const depth = new Array<number>(cols * rows).fill(Infinity);
  for (let j = 0; j < coast.rows; j++) {
    for (let i = 0; i < coast.cols; i++) {
      const b = Math.floor(j / k) * cols + Math.floor(i / k);
      depth[b] = Math.min(depth[b]!, coast.depth[j * coast.cols + i]!);
    }
  }
  for (const d of coast.dangers) {
    const i = Math.floor((d.x - coast.x0) / (coast.cell * k)), j = Math.floor((d.y - coast.y0) / (coast.cell * k));
    if (i >= 0 && i < cols && j >= 0 && j < rows) depth[j * cols + i] = Math.min(depth[j * cols + i]!, Math.round(d.least * 10));
  }
  const at = corner(world, coast);
  return { x0: at.x, y0: at.y, cell: coast.cell * k, cols, rows, depth };
}

/** The coast grid's south-west corner in the world's plane: the coast's own plane may have another origin. */
function corner(world: World, coast: Coast): { x: number; y: number } {
  const a = world.origin, b = coast.origin;
  if (a.lat === b.lat && a.lon === b.lon) return { x: coast.x0, y: coast.y0 };
  return fromLatLon(a, toLatLon(b, { x: coast.x0, y: coast.y0 }));
}

/**
 * A rock the captain's chart does not keep where it is (the-coast.md, section 7; CS10): its true place in the world's
 * plane, its fate, and for one moved or doubled where the chart puts it.
 */
export interface ChartError { x: number; y: number; fate: Exclude<RockFate, "kept">; to?: { x: number; y: number } }

/**
 * A printed sounding whose bottom is wrong (the-coast.md, the bottom on the chart, CB4): where it is in the world's
 * plane, the chart's letters ("fs.sh") and the truth's ("crs"). Wrong means the true kind is none of those written.
 */
export interface BottomError { x: number; y: number; chart: string; truth: string }

/** The chart's wrong bottoms at its printed soundings, sent once with the god view's hello; null with no period chart. */
export function bottomErrors(world: World): BottomError[] | null {
  const coast = world.coast, period = coast?.chart;
  if (!coast || !period) return null;
  const truth = { origin: coast.origin, coast, t: 0 }, paper = { origin: coast.origin, coast: period, t: 0 };
  const a = world.origin, b = coast.origin, same = a.lat === b.lat && a.lon === b.lon;
  const out: BottomError[] = [];
  for (const p of soundingPoints(coast)) {
    if (!(chartedDepth(paper, p) > 0)) continue;
    const chart = bottomNotation(bottomsAt(paper, p)), real = BOTTOM_LETTERS[bottomAt(truth, p)];
    if (!chart || !real || chart.split(".").includes(real)) continue;
    const q = same ? p : fromLatLon(a, toLatLon(b, p));
    out.push({ x: Math.round(q.x), y: Math.round(q.y), chart, truth: real });
  }
  return out;
}

/** The chart's errors over the truth, sent once with the god view's hello; null where the coast has no period chart. */
export function chartErrors(world: World): ChartError[] | null {
  const coast = world.coast, period = coast?.chart;
  if (!coast || !period) return null;
  const a = world.origin, b = coast.origin, same = a.lat === b.lat && a.lon === b.lon;
  const place = (p: { x: number; y: number }) => {
    const q = same ? p : fromLatLon(a, toLatLon(b, p));
    return { x: Math.round(q.x), y: Math.round(q.y) };
  };
  return period.rocks.flatMap((r): ChartError[] => (r.fate === "kept" ? [] : [{ ...place(r), fate: r.fate, ...(r.to ? { to: place(r.to) } : {}) }]));
}
