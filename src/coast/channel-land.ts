/**
 * The land about the western Channel, coarsely: for whether a passage of a day or two runs over it (src/exercise/news-road.ts), and for nothing finer.
 * Drawn by hand from the capes as the chart book's sheets name them, to a mile or two (tools/deck/src/wide-sheets.ts has the coast itself).
 */
import type { LatLon } from "../core/geo.ts";
import { pointInPolygon } from "../core/shapes.ts";

interface Land { name: string; edge: readonly (readonly [number, number])[] }

const LANDS: readonly Land[] = [
  { name: "the coast of France", edge: [
    [47.7, -4.35], [47.8, -4.37], [48.04, -4.72], [48.1, -4.35], [48.17, -4.55], [48.33, -4.77], [48.5, -4.78], [48.58, -4.6], [48.67, -4.35], [48.7, -3.97], [48.66, -3.8], [48.72, -3.6], [48.83, -3.5], [48.87, -3.2], [48.86, -3.05],
    [48.78, -3.0], [48.65, -2.82], [48.53, -2.7], [48.63, -2.5], [48.685, -2.32], [48.65, -2.05], [48.7, -1.85], [48.62, -1.5], [48.83, -1.6], [49.05, -1.6], [49.35, -1.8], [49.53, -1.87], [49.72, -1.94], [49.65, -1.6], [49.69, -1.27],
    [49.58, -1.25], [49.35, -1.15], [49.35, -0.3], [47.7, -0.3],
  ] },
  { name: "the coast of England", edge: [
    [50.13, -5.7], [50.06, -5.71], [50.03, -5.65], [50.1, -5.5], [49.96, -5.2], [50.14, -5.03], [50.22, -4.8], [50.33, -4.65], [50.35, -4.4], [50.315, -4.22], [50.36, -4.14], [50.3, -4.05], [50.21, -3.8], [50.222, -3.642], [50.35, -3.53], [50.4, -3.48],
    [50.55, -3.48], [50.62, -3.4], [50.69, -3.05], [50.7, -2.75], [50.6, -2.5], [50.515, -2.455], [50.6, -2.4], [50.62, -2.2], [50.59, -2.0], [50.7, -1.93], [50.72, -1.6], [50.78, -1.35], [50.8, -1.15], [50.78, -1.0], [50.72, -0.78], [50.8, -0.5], [50.8, -0.3],
    [51.5, -0.3], [51.5, -4.5], [50.6, -4.95], [50.25, -5.4],
  ] },
  { name: "the Isle of Wight", edge: [[50.665, -1.58], [50.575, -1.3], [50.685, -1.07], [50.765, -1.3]] },
  { name: "Ushant", edge: [[48.48, -5.14], [48.43, -5.11], [48.45, -5.03], [48.48, -5.05]] },
  { name: "Jersey", edge: [[49.26, -2.25], [49.17, -2.25], [49.16, -2.06], [49.2, -2.02], [49.245, -2.02]] },
  { name: "the Minquiers", edge: [[49.03, -2.22], [48.93, -2.22], [48.93, -1.96], [49.03, -1.96]] },
  { name: "Guernsey", edge: [[49.51, -2.5], [49.44, -2.68], [49.415, -2.55]] },
  { name: "Scilly", edge: [[49.97, -6.4], [49.87, -6.4], [49.88, -6.25], [49.97, -6.25]] },
];
const AREAS = LANDS.map((l) => ({ name: l.name, edge: l.edge.map(([y, x]) => ({ x, y })) }));

/** The land or the rocks at a place, by name; null for open water. */
export function landAt(p: LatLon): string | null {
  return AREAS.find((a) => pointInPolygon({ x: p.lon, y: p.lat }, a.edge))?.name ?? null;
}
