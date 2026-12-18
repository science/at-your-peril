/**
 * Builds the bay of Saint-Brieuc's coast from the raw open data fetched by fetch.ts
 * (docs/design/the-coast.md, model 1): a grid of 50 m cells holding the height of the ground
 * relative to chart datum and the kind of bottom, a list of dangers smaller than a cell, with
 * the modern works in data/coast/works.json taken out. It writes
 *   data/coast/saint-brieuc.json      the header: where the grid lies, its size, the dangers, the
 *                                     works removed, the sources
 *   data/coast/saint-brieuc.bin.gz    the grid: int16 decimetres below datum, then a byte of bottom,
 *                                     cell by cell, row by row from the south
 * The same raw files give the same bytes.
 *
 *   npx tsx scripts/coast/build.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { fromLatLon, toLatLon, type LatLon } from "../../src/core/geo.ts";
import { BOTTOMS, type Bottom, type Danger } from "../../src/coast/coast.ts";
import { BOX, IGN_TILES } from "./fetch.ts";
import { lambert93, readLitto3d, samplesNear } from "./litto3d.ts";

const DATA = join(import.meta.dirname, "../../data/coast");
const RAW = join(DATA, "raw");

/** The grid: its origin on the globe, its edges, its cell. */
export const GRID = {
  name: "saint-brieuc",
  origin: { lat: 48.7, lon: -2.65 } as LatLon,
  south: 48.48, north: 48.92, west: -3.05, east: -2.25,
  cell: 50,
} as const;

/**
 * Chart datum in the bay is 5.9 m below IGN69, the land's datum (SHOM-IGN's Limite terre-mer at
 * Erquy: the highest astronomical tide 12.7 m above chart datum and 6.8 m above IGN69; Saint-Quay's
 * gauge: datum at −5.908 m IGN69).
 */
const DATUM_BELOW_IGN69 = 5.9;
/** The highest astronomical tide above chart datum (m), the shoreline's level. */
const HAT = 12.7;
/** A cell takes Litto3D's survey where at least this many of its hundred 5 m points have a height. */
const LITTO3D_LEAST = 50;
/** Ground that rises and falls more than this (m) within a 50 m cell under the highest tide is rock (an inference). */
const ROUGH = 2;

// ---------------------------------------------------------------------------------------- sources

interface Raster { lat0: number; lon0: number; dLat: number; dLon: number; rows: number; cols: number; v: Float32Array }

function sample(r: Raster, lat: number, lon: number): number {
  const fy = (lat - r.lat0) / r.dLat, fx = (lon - r.lon0) / r.dLon;
  const i = Math.floor(fx), j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= r.cols - 1 || j >= r.rows - 1) return NaN;
  const u = fx - i, w = fy - j;
  const a = r.v[j * r.cols + i]!, b = r.v[j * r.cols + i + 1]!, c = r.v[(j + 1) * r.cols + i]!, d = r.v[(j + 1) * r.cols + i + 1]!;
  if ([a, b, c, d].some(Number.isNaN)) {
    const near = (u < 0.5 ? (w < 0.5 ? a : c) : (w < 0.5 ? b : d));
    return near;
  }
  return (1 - u) * (1 - w) * a + u * (1 - w) * b + (1 - u) * w * c + u * w * d;
}

function nearest(r: Raster, lat: number, lon: number): number {
  const i = Math.round((lon - r.lon0) / r.dLon), j = Math.round((lat - r.lat0) / r.dLat);
  if (i < 0 || j < 0 || i >= r.cols || j >= r.rows) return NaN;
  return r.v[j * r.cols + i]!;
}

/** EMODnet's CSV: two header lines, then latitude, longitude, elevation, elevation_max, a row each. */
function readEmodnet(): { mean: Raster; shallow: Raster } {
  const lines = readFileSync(join(RAW, "emodnet-dtm-2024.csv"), "utf8").split("\n").slice(2).filter(Boolean);
  const lats = new Set<number>(), lons = new Set<number>();
  const rows = lines.map((l) => l.split(",").map(Number) as [number, number, number, number]);
  for (const [la, lo] of rows) { lats.add(la); lons.add(lo); }
  const latList = [...lats].sort((a, b) => a - b), lonList = [...lons].sort((a, b) => a - b);
  const grid = (k: 2 | 3): Raster => {
    const r: Raster = {
      lat0: latList[0]!, lon0: lonList[0]!, rows: latList.length, cols: lonList.length,
      dLat: (latList.at(-1)! - latList[0]!) / (latList.length - 1), dLon: (lonList.at(-1)! - lonList[0]!) / (lonList.length - 1),
      v: new Float32Array(latList.length * lonList.length).fill(NaN),
    };
    for (const row of rows) {
      const i = Math.round((row[1] - r.lon0) / r.dLon), j = Math.round((row[0] - r.lat0) / r.dLat);
      r.v[j * r.cols + i] = row[k];
    }
    return r;
  };
  return { mean: grid(2), shallow: grid(3) };
}

/** IGN's height tiles (float32, rows from the north; 0 or below −1000 is the sea or no data). */
function readIgn(): (lat: number, lon: number) => number {
  const { rows, cols, width, height } = IGN_TILES;
  const dLat = (BOX.north - BOX.south) / rows, dLon = (BOX.east - BOX.west) / cols;
  const tiles: Raster[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const buf = readFileSync(join(RAW, `ign-heights-r${r}-c${c}.bil`));
    const raw = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
    const v = new Float32Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const h = raw[(height - 1 - y) * width + x]!;
      v[y * width + x] = h <= 0 || h < -1000 ? NaN : h;
    }
    tiles.push({
      lat0: BOX.south + r * dLat + dLat / height / 2, lon0: BOX.west + c * dLon + dLon / width / 2,
      dLat: dLat / height, dLon: dLon / width, rows: height, cols: width, v,
    });
  }
  return (lat, lon) => {
    const r = Math.min(rows - 1, Math.floor((lat - BOX.south) / dLat)), c = Math.min(cols - 1, Math.floor((lon - BOX.west) / dLon));
    const t = tiles[r * cols + c]!;
    const s = sample(t, lat, lon);
    return Number.isNaN(s) ? nearest(t, lat, lon) : s;
  };
}

interface Feature { geometry: { type: string; coordinates: unknown }; properties: Record<string, unknown> }
const readFeatures = (file: string): Feature[] => (JSON.parse(readFileSync(join(RAW, file), "utf8")) as { features: Feature[] }).features;

/** A feature's rings of [lon, lat] (polygons) or its lines. */
function rings(g: Feature["geometry"]): number[][][] {
  const c = g.coordinates as number[][][] & number[][][][] & number[][];
  switch (g.type) {
    case "Polygon": return c as number[][][];
    case "MultiPolygon": return (c as number[][][][]).flat();
    case "LineString": return [c as number[][]];
    case "MultiLineString": return c as number[][][];
    default: return [];
  }
}

// ------------------------------------------------------------------------------------- the bottom

/**
 * SHOM's natures de fond codes (typelem) as the game's kinds: fine sand (NFSF), coarse sand (NFSG) and stones (NFC,
 * cailloutis) keep their own kinds (the-coast.md, the bottom on the chart, decision 1); the mixed gravels stay gravel.
 */
const NDF: Record<string, Bottom> = {
  NFRoche: "rock", NFS: "sand", NFSF: "fine sand", NFSG: "coarse sand", NFG: "gravel", NFC: "stones", NFGC: "gravel",
  NFCG: "gravel", NFSFV: "mud", NFSV: "mud", NFV: "mud", NFSC: "shell",
};

/** Rock covered at low water and shallower than this (m below datum) is weed over rock, where the kelp grows (ESTIMATE). */
const WEED_DEPTH = 10;

/**
 * The bottom where neither survey has it (the-coast.md, the bottom on the chart, decision 3): a rule by depth and the
 * distance from rock, not a painting, after the period's word for the bay (fine sands in its shallows, sand and shell
 * over the scallop grounds, coarse sand in the deeper water and about the rocky plateaux). Each threshold an ESTIMATE.
 */
const UNKNOWN_RULE = { nearRock: 300, shallow: 10, shellTo: 25 };

function unknownKind(depthM: number, fromRockM: number): Bottom {
  if (fromRockM < UNKNOWN_RULE.nearRock) return "coarse sand";
  if (depthM < UNKNOWN_RULE.shallow) return "fine sand";
  if (depthM < UNKNOWN_RULE.shellTo) return "shell";
  return "coarse sand";
}

/** Each cell's distance (m) from the nearest rock cell, by eight-way steps (near enough for the rule above). */
function distanceFromRock(p: Plane, bottom: Uint8Array): Float32Array {
  const n = p.cols * p.rows, far = new Float32Array(n).fill(Infinity), rock = BOTTOMS.indexOf("rock");
  for (let k = 0; k < n; k++) if (bottom[k] === rock) far[k] = 0;
  const d1 = p.cell, d2 = p.cell * Math.SQRT2;
  for (let j = 0; j < p.rows; j++) for (let i = 0; i < p.cols; i++) {
    const k = j * p.cols + i;
    if (i > 0) far[k] = Math.min(far[k]!, far[k - 1]! + d1);
    if (j > 0) {
      far[k] = Math.min(far[k]!, far[k - p.cols]! + d1);
      if (i > 0) far[k] = Math.min(far[k]!, far[k - p.cols - 1]! + d2);
      if (i < p.cols - 1) far[k] = Math.min(far[k]!, far[k - p.cols + 1]! + d2);
    }
  }
  for (let j = p.rows - 1; j >= 0; j--) for (let i = p.cols - 1; i >= 0; i--) {
    const k = j * p.cols + i;
    if (i < p.cols - 1) far[k] = Math.min(far[k]!, far[k + 1]! + d1);
    if (j < p.rows - 1) {
      far[k] = Math.min(far[k]!, far[k + p.cols]! + d1);
      if (i < p.cols - 1) far[k] = Math.min(far[k]!, far[k + p.cols + 1]! + d2);
      if (i > 0) far[k] = Math.min(far[k]!, far[k + p.cols - 1]! + d2);
    }
  }
  return far;
}

/**
 * The source maps in EMODnet Geology's substrate layer that are used: only Augris et al. (2006), Paimpol to
 * Saint-Malo, whose own record (Ifremer's Sextant) says CC BY 4.0. The layer's other maps in the bay
 * (REBENT 2013, CNEXO 1973) are left out until their licences are read.
 */
const SUBSTRATE_SOURCES = new Set(["FR052"]);

/** EMODnet Geology's substrate (Ifremer's maps): the original French description first, then Folk's five classes. */
function substrateKind(p: Record<string, unknown>): Bottom {
  const s = String(p.original_substrate ?? "").toLowerCase();
  if (/roche|rocher/.test(s)) return "rock";
  if (/maerl|coquill/.test(s)) return "shell";
  if (/vase/.test(s)) return "mud";
  if (/cailloutis/.test(s)) return "stones";
  if (/gravier|caillou|blocs|galet/.test(s)) return "gravel";
  if (/sable(s)? fin/.test(s)) return "fine sand";
  if (/sable(s)? grossier/.test(s)) return "coarse sand";
  if (/sable/.test(s)) return "sand";
  return ({ 1: "mud", 2: "sand", 3: "gravel", 4: "gravel", 5: "rock" } as Record<number, Bottom>)[Number(p.folk_5cl)] ?? "unknown";
}

// --------------------------------------------------------------------------------------- the grid

interface Plane { x0: number; y0: number; cols: number; rows: number; cell: number }

function plane(): Plane {
  const sw = fromLatLon(GRID.origin, { lat: GRID.south, lon: GRID.west });
  const ne = fromLatLon(GRID.origin, { lat: GRID.north, lon: GRID.east });
  const x0 = Math.floor(sw.x / GRID.cell) * GRID.cell, y0 = Math.floor(sw.y / GRID.cell) * GRID.cell;
  return { x0, y0, cell: GRID.cell, cols: Math.ceil((ne.x - x0) / GRID.cell), rows: Math.ceil((ne.y - y0) / GRID.cell) };
}

/** Fills each polygon's cells (by their centres, even-odd) with a value, later polygons over earlier. */
function fillPolygons(p: Plane, out: Uint8Array, polys: { rings: number[][][]; value: number }[]): void {
  for (const poly of polys) {
    const pts = poly.rings.map((r) => r.map(([lon, lat]) => fromLatLon(GRID.origin, { lat: lat!, lon: lon! })));
    const ys = pts.flat().map((q) => q.y);
    const j0 = Math.max(0, Math.floor((Math.min(...ys) - p.y0) / p.cell)), j1 = Math.min(p.rows - 1, Math.ceil((Math.max(...ys) - p.y0) / p.cell));
    for (let j = j0; j <= j1; j++) {
      const y = p.y0 + (j + 0.5) * p.cell;
      const xs: number[] = [];
      for (const ring of pts) for (let k = 0; k < ring.length; k++) {
        const a = ring[k]!, b = ring[(k + 1) % ring.length]!;
        if ((a.y > y) !== (b.y > y)) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k]! - p.x0) / p.cell - 0.5)), i1 = Math.min(p.cols - 1, Math.floor((xs[k + 1]! - p.x0) / p.cell - 0.5));
        for (let i = i0; i <= i1; i++) out[j * p.cols + i] = poly.value;
      }
    }
  }
}

/** Marks the cells within `width` metres of a line. */
function markLines(p: Plane, out: Uint8Array, lines: number[][][], width: number): void {
  for (const line of lines) {
    const pts = line.map(([lon, lat]) => fromLatLon(GRID.origin, { lat: lat!, lon: lon! }));
    for (let k = 0; k + 1 < pts.length; k++) {
      const a = pts[k]!, b = pts[k + 1]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(len / (p.cell / 4)));
      for (let s = 0; s <= steps; s++) {
        const x = a.x + ((b.x - a.x) * s) / steps, y = a.y + ((b.y - a.y) * s) / steps;
        const r = Math.ceil(width / p.cell);
        const ci = Math.floor((x - p.x0) / p.cell), cj = Math.floor((y - p.y0) / p.cell);
        for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
          const i = ci + di, j = cj + dj;
          if (i < 0 || j < 0 || i >= p.cols || j >= p.rows) continue;
          const cx = p.x0 + (i + 0.5) * p.cell, cy = p.y0 + (j + 0.5) * p.cell;
          if (Math.hypot(cx - x, cy - y) <= width + p.cell / 2) out[j * p.cols + i] = 1;
        }
      }
    }
  }
}

/** Fills the cells that are NaN from their neighbours that are not, ring by ring, using only those `usable`. */
function fillHoles(p: Plane, depth: Float32Array, usable: (d: number) => boolean = () => true): void {
  for (let pass = 0; pass < 200; pass++) {
    const next = depth.slice();
    let left = 0;
    for (let j = 0; j < p.rows; j++) for (let i = 0; i < p.cols; i++) {
      const k = j * p.cols + i;
      if (!Number.isNaN(depth[k]!)) continue;
      let sum = 0, n = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= p.cols || jj >= p.rows) continue;
        const v = depth[jj * p.cols + ii]!;
        if (!Number.isNaN(v) && usable(v)) { sum += v; n++; }
      }
      if (n) next[k] = sum / n; else left++;
    }
    depth.set(next);
    if (!left) return;
  }
}

interface Work { shom: string; what: string; why: string }

/** Where Litto3D's cells lie: how many, their mean place, and the farthest of them from it (km). */
function surveyedSpan(p: Plane, cells: number[], n: number, lat: number, lon: number): { cells: number; within: { lat: number; lon: number; km: number } } {
  if (!n) return { cells: 0, within: { lat: 0, lon: 0, km: 0 } };
  const centre = { lat: lat / n, lon: lon / n }, c = fromLatLon(GRID.origin, centre);
  let far = 0;
  for (const k of cells) {
    const x = p.x0 + ((k % p.cols) + 0.5) * p.cell, y = p.y0 + (Math.floor(k / p.cols) + 0.5) * p.cell;
    far = Math.max(far, Math.hypot(x - c.x, y - c.y));
  }
  const r = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
  return { cells: n, within: { lat: r(centre.lat, 4), lon: r(centre.lon, 4), km: r(far / 1000, 1) } };
}

function build(): void {
  const p = plane();
  const n = p.cols * p.rows;
  const { mean, shallow } = readEmodnet();
  const ign = readIgn();
  const depth = new Float32Array(n).fill(NaN);
  const rockShallow = new Float32Array(n).fill(NaN);
  const litto = readLitto3d(join(RAW, "litto3d", "5m"));
  const rough = new Uint8Array(n);
  let surveyed = 0, sLat = 0, sLon = 0;
  const cellsAt: number[] = [];

  for (let j = 0; j < p.rows; j++) for (let i = 0; i < p.cols; i++) {
    const at = toLatLon(GRID.origin, { x: p.x0 + (i + 0.5) * p.cell, y: p.y0 + (j + 0.5) * p.cell });
    const land = ign(at.lat, at.lon);
    const sea = sample(mean, at.lat, at.lon);
    const k = j * p.cols + i;
    if (!Number.isNaN(land) && land + DATUM_BELOW_IGN69 >= HAT) depth[k] = -(land + DATUM_BELOW_IGN69);
    else if (!Number.isNaN(sea)) depth[k] = -sea;
    else if (!Number.isNaN(land)) depth[k] = -(land + DATUM_BELOW_IGN69);
    rockShallow[k] = -nearest(shallow, at.lat, at.lon);
    // Litto3D's 5 m survey of the shore, where it covers the cell: its mean, its highest point, its roughness.
    if (litto.size) {
      const l93 = lambert93(at.lat, at.lon);
      const hs = samplesNear(litto, l93.x, l93.y, p.cell / 2);
      if (hs.length >= LITTO3D_LEAST) {
        const meanH = hs.reduce((a, b) => a + b, 0) / hs.length, top = Math.max(...hs), low = Math.min(...hs);
        depth[k] = -(meanH + DATUM_BELOW_IGN69);
        rockShallow[k] = -(top + DATUM_BELOW_IGN69);
        if (top - low > ROUGH && top + DATUM_BELOW_IGN69 < HAT) rough[k] = 1;
        surveyed++; sLat += at.lat; sLon += at.lon;
        cellsAt.push(k);
      }
    }
  }

  // The bottom: Ifremer's maps first, SHOM's 1:50 000 over them where it has a polygon.
  const bottom = new Uint8Array(n).fill(BOTTOMS.indexOf("unknown"));
  fillPolygons(p, bottom, readFeatures("seabed-substrate-250k.json").filter((f) => SUBSTRATE_SOURCES.has(String(f.properties.code)))
    .map((f) => ({ rings: rings(f.geometry), value: BOTTOMS.indexOf(substrateKind(f.properties)) })));
  fillPolygons(p, bottom, readFeatures("natures-de-fond-50000.json").map((f) => ({ rings: rings(f.geometry), value: BOTTOMS.indexOf(NDF[String(f.properties.typelem)] ?? "unknown") })));

  // The modern works: the cells within 30 m of each structure listed are cleared and filled from the
  // seabed round them (no neighbour above the highest tide counts).
  const works = (JSON.parse(readFileSync(join(DATA, "works.json"), "utf8")) as { remove: Work[] }).remove;
  const ids = new Set(works.map((w) => w.shom));
  const coastline = readFeatures("limite-terre-mer.json");
  const struck = new Uint8Array(n);
  markLines(p, struck, coastline.filter((f) => ids.has(String(f.properties.bdouvr))).flatMap((f) => rings(f.geometry)), 30);
  for (let k = 0; k < n; k++) if (struck[k]) depth[k] = NaN;
  fillHoles(p, depth, (d) => d > -HAT);
  fillHoles(p, depth);

  // Rough ground under the highest tide in Litto3D's survey is rock, whatever the coarser maps say.
  for (let k = 0; k < n; k++) if (rough[k] && !struck[k]) bottom[k] = BOTTOMS.indexOf("rock");

  // Rock keeps its shallowest sounding over the cell.
  for (let k = 0; k < n; k++) {
    if (BOTTOMS[bottom[k]!] === "rock" && !struck[k] && !Number.isNaN(rockShallow[k]!)) depth[k] = Math.min(depth[k]!, rockShallow[k]!);
  }

  // Weed over rock where rock lies covered at low water in less than WEED_DEPTH; then the unknown, below the highest
  // tide, by the rule (the land keeps "unknown": nobody sounds it).
  const weed = BOTTOMS.indexOf("weed"), rock = BOTTOMS.indexOf("rock"), unknown = BOTTOMS.indexOf("unknown");
  for (let k = 0; k < n; k++) if (bottom[k] === rock && depth[k]! > 0 && depth[k]! < WEED_DEPTH) bottom[k] = weed;
  const fromRock = distanceFromRock(p, bottom.map((b) => (b === weed ? rock : b)));
  for (let k = 0; k < n; k++) {
    if (bottom[k] !== unknown || !(depth[k]! > -HAT)) continue;
    bottom[k] = BOTTOMS.indexOf(unknownKind(Math.max(0, depth[k]!), fromRock[k]!));
  }

  // Islets and rocks above the highest tide smaller than a cell: the closed natural shorelines under 60 m across.
  const dangers: Danger[] = [];
  for (const f of coastline) {
    if (f.properties.typetc !== "COALNE") continue;
    for (const line of rings(f.geometry)) {
      const a = line[0]!, b = line.at(-1)!;
      if (a[0] !== b[0] || a[1] !== b[1]) continue;
      const pts = line.map(([lon, lat]) => fromLatLon(GRID.origin, { lat: lat!, lon: lon! }));
      const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
      const across = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      if (across >= 60) continue;
      const x = (Math.max(...xs) + Math.min(...xs)) / 2, y = (Math.max(...ys) + Math.min(...ys)) / 2;
      if (x < p.x0 || y < p.y0 || x > p.x0 + p.cols * p.cell || y > p.y0 + p.rows * p.cell) continue;
      dangers.push({ x: Math.round(x), y: Math.round(y), least: -HAT, radius: Math.max(5, Math.round(across / 2)), bottom: "rock" });
    }
  }
  dangers.sort((a, b) => a.y - b.y || a.x - b.x);

  const bytes = Buffer.alloc(n * 3);
  for (let k = 0; k < n; k++) bytes.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round((depth[k] ?? 0) * 10))), k * 2);
  Buffer.from(bottom).copy(bytes, n * 2);
  writeFileSync(join(DATA, `${GRID.name}.bin.gz`), gzipSync(bytes, { level: 9, mtime: 0 } as never));
  const header = {
    name: "the bay of Saint-Brieuc", origin: GRID.origin, cell: p.cell, cols: p.cols, rows: p.rows, x0: p.x0, y0: p.y0,
    datum: "chart datum (lowest astronomical tide); depth in decimetres, positive below it",
    bottoms: BOTTOMS, dangers, worksRemoved: works.map((w) => w.shom),
    sources: { litto3d: surveyedSpan(p, cellsAt, surveyed, sLat, sLon) },
    attribution: "ATTRIBUTION.md",
  };
  writeFileSync(join(DATA, `${GRID.name}.json`), JSON.stringify(header, null, 1) + "\n");
  console.log(`${GRID.name}: ${p.cols} × ${p.rows} cells, ${dangers.length} dangers, ${works.length} works removed`);
}

build();
