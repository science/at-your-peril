/**
 * Litto3D Bretagne's 5 m survey of the shore (SHOM-IGN), for scripts/coast/build.ts: the land, the
 * foreshore and the shallows near Erquy, far finer than EMODnet's 115 m grid. Read from the 1 km tiles
 * unpacked into data/coast/raw/litto3d/5m/ (ESRI ASCII, Lambert-93, heights on IGN69).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RAD = Math.PI / 180;

/** Lambert-93 (EPSG:2154), metres, from latitude and longitude on GRS80 (as RGF93 and WGS84 agree here to a metre). */
export function lambert93(lat: number, lon: number): { x: number; y: number } {
  const a = 6378137, f = 1 / 298.257222101, e = Math.sqrt(2 * f - f * f);
  const t = (phi: number) => Math.tan(Math.PI / 4 - phi / 2) / ((1 - e * Math.sin(phi)) / (1 + e * Math.sin(phi))) ** (e / 2);
  const m = (phi: number) => Math.cos(phi) / Math.sqrt(1 - (e * Math.sin(phi)) ** 2);
  const p1 = 44 * RAD, p2 = 49 * RAD, p0 = 46.5 * RAD, l0 = 3 * RAD;
  const n = (Math.log(m(p1)) - Math.log(m(p2))) / (Math.log(t(p1)) - Math.log(t(p2)));
  const F = m(p1) / (n * t(p1) ** n), r0 = a * F * t(p0) ** n;
  const r = a * F * t(lat * RAD) ** n, th = n * (lon * RAD - l0);
  return { x: 700_000 + r * Math.sin(th), y: 6_600_000 + r0 - r * Math.cos(th) };
}

interface Tile { x0: number; y0: number; cols: number; rows: number; cell: number; v: Float32Array }

/** The 5 m tiles, by their kilometre square ("x_y" of the south-west corner in km). */
export function readLitto3d(dir: string): Map<string, Tile> {
  const tiles = new Map<string, Tile>();
  if (!existsSync(dir)) return tiles;
  for (const name of readdirSync(dir).filter((f) => /MNT5M.*\.asc$/.test(f)).sort()) {
    const text = readFileSync(join(dir, name), "utf8");
    const lines = text.split("\n");
    const head: Record<string, number> = {};
    let i = 0;
    for (; i < 6; i++) { const [k, v] = lines[i]!.trim().split(/\s+/); head[k!.toLowerCase()] = Number(v); }
    const cols = head.ncols!, rows = head.nrows!, cell = head.cellsize!, nodata = head.nodata_value!;
    const v = new Float32Array(cols * rows).fill(NaN);
    for (let r = 0; r < rows; r++) {
      const vals = lines[i + r]!.trim().split(/\s+/);
      // Rows run from the north; kept here from the south.
      for (let c = 0; c < cols; c++) { const h = Number(vals[c]); v[(rows - 1 - r) * cols + c] = h === nodata ? NaN : h; }
    }
    const x0 = head.xllcenter! - cell / 2, y0 = head.yllcenter! - cell / 2;
    tiles.set(`${Math.round(x0 / 1000)}_${Math.round(y0 / 1000)}`, { x0, y0, cols, rows, cell, v });
  }
  return tiles;
}

/** The survey's heights (m above IGN69) within a square of `half` metres about a Lambert-93 point: the valid ones. */
export function samplesNear(tiles: Map<string, Tile>, x: number, y: number, half: number): number[] {
  const out: number[] = [];
  for (let sx = x - half + 2.5; sx < x + half; sx += 5) for (let sy = y - half + 2.5; sy < y + half; sy += 5) {
    const t = tiles.get(`${Math.floor(sx / 1000)}_${Math.floor(sy / 1000)}`);
    if (!t) continue;
    const c = Math.floor((sx - t.x0) / t.cell), r = Math.floor((sy - t.y0) / t.cell);
    if (c < 0 || r < 0 || c >= t.cols || r >= t.rows) continue;
    const h = t.v[r * t.cols + c]!;
    if (!Number.isNaN(h)) out.push(h);
  }
  return out;
}
