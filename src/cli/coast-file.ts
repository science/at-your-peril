/**
 * Reads a coast built by scripts/coast/build.ts from data/coast/ (docs/design/the-coast.md, model 1).
 * Here in the CLI's layer, so that nothing below it touches the file system: a level loads its coast
 * and hands it to the world at setup (WorldSetup.coast).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Coast, CoastTide, Danger } from "../coast/coast.ts";
import type { StreamZone } from "../coast/streams.ts";
import { fromLatLon } from "../core/geo.ts";
import type { TideConstants } from "../coast/tide.ts";
import { periodChart, type ChartSpec } from "../coast/period-chart.ts";

export const COAST_DIR = join(import.meta.dirname, "../../data/coast");

interface Header {
  name: string; origin: Coast["origin"]; cell: number; cols: number; rows: number; x0: number; y0: number;
  dangers: Danger[];
}

/** The tide over the bay of Saint-Brieuc: Saint-Quay-Portrieux's own constants, fitted from its gauge in the bay. */
function bayTide(dir: string): CoastTide {
  const constants = JSON.parse(readFileSync(join(dir, "tide-saint-quay.json"), "utf8")) as TideConstants;
  return { port: "Saint-Quay-Portrieux", constants: { z0: constants.z0, terms: constants.terms }, minutes: 0, ratio: 1, z0: constants.z0 };
}

/** The bay's stream zones (data/coast/streams.json), placed in the coast's plane. */
function bayStreams(dir: string, origin: Coast["origin"]): StreamZone[] {
  const file = JSON.parse(readFileSync(join(dir, "streams.json"), "utf8")) as { zones: (Omit<StreamZone, "x" | "y"> & { lat?: number; lon?: number })[] };
  return file.zones.map(({ lat, lon, ...z }) => (lat === undefined || lon === undefined ? z : { ...z, ...fromLatLon(origin, { lat, lon }) }));
}

/** The coast named, with its tide, streams and the captain's chart. */
export function loadCoast(name = "saint-brieuc", dir = COAST_DIR): Coast {
  const h = JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8")) as Header;
  const bytes = gunzipSync(readFileSync(join(dir, `${name}.bin.gz`)));
  const n = h.cols * h.rows;
  if (bytes.length !== n * 3) throw new Error(`${name}.bin.gz holds ${bytes.length} bytes, not ${n * 3}`);
  const depth = new Int16Array(n);
  for (let k = 0; k < n; k++) depth[k] = bytes.readInt16LE(k * 2);
  const coast: Coast = {
    name: h.name, origin: h.origin, cell: h.cell, cols: h.cols, rows: h.rows, x0: h.x0, y0: h.y0,
    depth, bottom: new Uint8Array(bytes.subarray(n * 2, n * 3)), dangers: h.dangers, tide: bayTide(dir),
    streams: bayStreams(dir, h.origin),
  };
  // The captain's chart of it, with the period's errors (data/coast/<name>.chart.json, CS9), where there is one.
  const chartFile = join(dir, `${name}.chart.json`);
  if (existsSync(chartFile)) coast.chart = periodChart(coast, JSON.parse(readFileSync(chartFile, "utf8")) as ChartSpec);
  return coast;
}
