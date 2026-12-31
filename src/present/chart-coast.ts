/**
 * The chart's coast (docs/design/the-coast.md, section 6; CS9): what the captain's chart prints of the coast, sent
 * to the chart page once, as it connects, for it does not change. It is drawn from the period chart
 * (period-chart.ts), never the survey, so the page holds only what the chart holds: its smoothed shore and the edge
 * of the drying ground, a sounding about every square mile in whole fathoms with the bottom's letter, and the rocks
 * where the chart puts them, doubtful ones marked. A coast with no period chart is its own chart.
 *
 * Every point is in latitude and longitude as the chart frame's are, so the pencil and the print lie together. The
 * sheet's own error is in its graticule alone (Decided here 14): `graticule` says how far its printed lines of
 * latitude and longitude lie from the true ones, and the page draws them so.
 */
import * as Maths from "../core/maths.ts";
import { toLatLon } from "../core/geo.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { bottomNotation, bottomsAt, chartedDepth, type Coast, type Coastal } from "../coast/coast.ts";
import { fixedDraw, graticuleOf, type PeriodChart } from "../coast/period-chart.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import type { World } from "../orders/world.ts";

export const CHART_COAST_VERSION = 1;

export interface ChartCoast {
  v: typeof CHART_COAST_VERSION;
  name: string;
  /** Added to a true latitude and longitude (deg), the sheet's printed graticule reads it. */
  graticule: { dLat: number; dLon: number };
  /** The shore at half tide, and the edge of the ground that dries at low water: segments, four numbers each (lat, lon, lat, lon). */
  shore: number[];
  drying: number[];
  /** About one a square mile, in whole fathoms at low water, with the bottom's letter (s, m, sh, g, r) where known. */
  soundings: { lat: number; lon: number; fathoms: number; bottom?: string }[];
  rocks: { lat: number; lon: number; dries: boolean; doubtful?: true }[];
  /** On a sheet that prints the high-water line as its shore: dots on the ground that dries before it (lat, lon, two to a dot), and the words on the sheet. */
  sands?: number[];
  words?: { lat: number; lon: number; words: string; pencil?: true }[];
  /** The strokes that shade the land's slopes, each from its top down (segments, as the shore's), and the sheet's title. */
  hills?: number[];
  title?: { lat: number; lon: number; lines: readonly string[] };
}

/** The dots of the sands lie so far apart (m), moved about as the soundings are. */
const SAND_EVERY = 110;

/** Soundings about a mile apart unless the chart says otherwise, each moved up to a third of the spacing from the lattice (by place, the same every game). */
const SOUNDING_EVERY = NAUTICAL_MILE, SOUNDING_JITTER = 1 / 3;
/** Six places of a degree: about ten centimetres. */
const deg = (x: number) => Math.round(x * 1e6) / 1e6;

/** The segments where a grid's depth crosses `level` (dm below datum), by marching squares between cell centres. */
function contour(c: Coast, level: number, ll: (x: number, y: number) => [number, number]): number[] {
  const out: number[] = [];
  const at = (i: number, j: number) => c.depth[j * c.cols + i]! - level;
  const px = (i: number) => c.x0 + (i + 0.5) * c.cell, py = (j: number) => c.y0 + (j + 0.5) * c.cell;
  for (let j = 0; j < c.rows - 1; j++) for (let i = 0; i < c.cols - 1; i++) {
    const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1);
    // Where the level crosses each edge of the square, if it does: bottom, right, top, left.
    const cross: [number, number][] = [];
    const edge = (v0: number, v1: number, x0: number, y0: number, x1: number, y1: number) => {
      if ((v0 < 0) === (v1 < 0)) return;
      const f = v0 / (v0 - v1);
      cross.push([x0 + f * (x1 - x0), y0 + f * (y1 - y0)]);
    };
    edge(a, b, px(i), py(j), px(i + 1), py(j));
    edge(b, e, px(i + 1), py(j), px(i + 1), py(j + 1));
    edge(d, e, px(i), py(j + 1), px(i + 1), py(j + 1));
    edge(a, d, px(i), py(j), px(i), py(j + 1));
    for (let k = 0; k + 1 < cross.length; k += 2) out.push(...ll(...cross[k]!), ...ll(...cross[k + 1]!));
  }
  return out;
}

/**
 * Where the chart prints its soundings, in the coast's plane: on a lattice at the chart's spacing, closer in the areas
 * its spec names (ChartSpec.soundings), each point moved a little by a fixed draw so the soundings do not stand in rows.
 */
export function soundingPoints(coast: Coast): { x: number; y: number }[] {
  const chart: Coast = coast.chart ?? coast;
  const x1 = chart.x0 + chart.cols * chart.cell, y1 = chart.y0 + chart.rows * chart.cell;
  // The lattice's points inside a closer area give way to the closer one's, so the area is not crowded twice.
  const spec = (coast.chart as PeriodChart | undefined)?.soundings;
  const areas = spec?.closer ?? [];
  const inArea = (x: number, y: number) => areas.some((a) => Maths.hypot(x - a.x, y - a.y) < a.radius);
  const lattices: { every: number; x0: number; y0: number; x1: number; y1: number; keep: (x: number, y: number) => boolean }[] = [
    { every: spec?.every ?? SOUNDING_EVERY, x0: chart.x0, y0: chart.y0, x1, y1, keep: (x, y) => !inArea(x, y) },
    ...areas.map((a) => ({ every: a.every, x0: a.x - a.radius, y0: a.y - a.radius, x1: a.x + a.radius, y1: a.y + a.radius, keep: (x: number, y: number) => Maths.hypot(x - a.x, y - a.y) < a.radius })),
  ];
  const points: { x: number; y: number }[] = [];
  for (const l of lattices) {
    const jitter = l.every * SOUNDING_JITTER;
    for (let y = l.y0 + l.every / 2; y < l.y1; y += l.every) for (let x = l.x0 + l.every / 2; x < l.x1; x += l.every) {
      const p = { x: x + (fixedDraw(x, y, 11) - 0.5) * 2 * jitter, y: y + (fixedDraw(x, y, 12) - 0.5) * 2 * jitter };
      if (l.keep(p.x, p.y)) points.push(p);
    }
  }
  return points;
}

/** Dots over the ground that dries at low water and lies below the shore's line. */
function sandDots(c: Coast, high: number, ll: (x: number, y: number) => [number, number]): number[] {
  const out: number[] = [], step = SAND_EVERY, off = (x: number, y: number, salt: number) => (fixedDraw(x, y, salt) - 0.5) * step * 0.7;
  for (let y = c.y0 + step / 2; y < c.y0 + c.rows * c.cell; y += step) for (let x = c.x0 + step / 2; x < c.x0 + c.cols * c.cell; x += step) {
    const px = x + off(x, y, 13), py = y + off(x, y, 14), i = Math.floor((px - c.x0) / c.cell), j = Math.floor((py - c.y0) / c.cell);
    if (i < 0 || j < 0 || i >= c.cols || j >= c.rows) continue;
    const dries = -c.depth[j * c.cols + i]! / 10;
    if (dries > 0 && dries < high) out.push(...ll(px, py));
  }
  return out;
}

/**
 * The land's slopes in short strokes down them: thick where it is steep, at the cliffs and the sides of the hills, and none where it is flat.
 * Drawn from the ground's height smoothed over a cell or two, each stroke moved a little from its row.
 */
function hillStrokes(c: Coast, high: number, title: { x: number; y: number } | undefined, ll: (x: number, y: number) => [number, number]): number[] {
  const out: number[] = [], at = (i: number, j: number) => -c.depth[Math.min(c.rows - 1, Math.max(0, j)) * c.cols + Math.min(c.cols - 1, Math.max(0, i))]! / 10;
  for (let j = 1; j < c.rows - 1; j++) for (let i = 1; i < c.cols - 1; i++) {
    const h = at(i, j);
    if (h < high) continue;
    const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * c.cell), gy = (at(i, j + 1) - at(i, j - 1)) / (2 * c.cell), steep = Maths.hypot(gx, gy);
    if (steep < 0.012) continue;
    const n = steep > 0.05 ? 3 : 1, long = c.cell * (steep > 0.05 ? 0.95 : 0.7);
    for (let k = 0; k < n; k++) {
      const x = c.x0 + (i + fixedDraw(i, j, 41 + k)) * c.cell, y = c.y0 + (j + fixedDraw(i, j, 51 + k)) * c.cell, l = long * (0.6 + 0.6 * fixedDraw(i, j, 61 + k));
      if (title && Math.abs(x - title.x) < 1150 && y < title.y + 260 && y > title.y - 800) continue; // the engraver left the paper clear for it
      out.push(...ll(x, y), ...ll(x - (gx / steep) * l, y - (gy / steep) * l));
    }
  }
  return out;
}

/** The chart's coast for a world on a coast; null on the open sea. */
export function chartCoast(world: World): ChartCoast | null {
  return world.coast ? chartCoastOf(world.coast) : null;
}

/** What the captain's chart prints of a coast, with no world on it (the sheet of the whole bay, T227). */
export function chartCoastOf(coast: Coast): ChartCoast {
  const chart: Coast = coast.chart ?? coast;
  const ll = (x: number, y: number): [number, number] => { const g = toLatLon(coast.origin, { x, y }); return [deg(g.lat), deg(g.lon)]; };
  const paper: Coastal = { origin: coast.origin, coast: chart, t: 0 };
  const period = coast.chart as PeriodChart | undefined, high = period?.shore, shore = Math.round(-(high ?? coast.tide?.z0 ?? 0) * 10);

  const soundings: ChartCoast["soundings"] = [];
  for (const p of soundingPoints(coast)) {
    const d = chartedDepth(paper, p);
    if (!(d > 0)) continue;
    const letter = bottomNotation(bottomsAt(paper, p));
    const [lat, lon] = ll(p.x, p.y);
    soundings.push({ lat, lon, fathoms: Math.floor(d / FATHOM + 1e-6), ...(letter ? { bottom: letter } : {}) });
  }

  const rocks: ChartCoast["rocks"] = [];
  const put = (x: number, y: number, least: number, doubtful = false) => { const [lat, lon] = ll(x, y); rocks.push({ lat, lon, dries: least < 0, ...(doubtful ? { doubtful: true as const } : {}) }); };
  if (period) {
    for (const r of period.rocks) {
      if (r.fate === "left-off") continue;
      if (r.fate !== "moved") put(r.x, r.y, r.least, r.fate === "doubtful");
      if (r.to) put(r.to.x, r.to.y, r.least);
    }
  } else for (const d of coast.dangers) put(d.x, d.y, d.least);

  const g = graticuleOf(coast);
  return {
    v: CHART_COAST_VERSION, name: chart.name,
    graticule: { dLat: deg(g.dLat), dLon: deg(g.dLon) },
    shore: contour(chart, shore, ll), drying: contour(chart, 0, ll), soundings, rocks,
    ...(high === undefined ? {} : { sands: sandDots(chart, high, ll) }), ...(period?.words ? { words: period.words.map((w) => { const [lat, lon] = ll(w.x, w.y); return { lat, lon, words: w.words, ...(w.pencil ? { pencil: w.pencil } : {}) }; }) } : {}),
    ...(period?.hills && high !== undefined ? { hills: hillStrokes(chart, high, period.title, ll) } : {}), ...(period?.title ? { title: { ...(([lat, lon]) => ({ lat, lon }))(ll(period.title.x, period.title.y)), lines: period.title.lines } } : {}),
  };
}
