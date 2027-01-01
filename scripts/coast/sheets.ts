/**
 * The coasts of the chart book's wide sheets (docs/design/the-chart-book.md), from EMODnet's depths (scripts/coast/fetch.ts --only channel):
 *
 *   npx tsx scripts/coast/sheets.ts
 *
 * The grid's cells of land are empty, so the shore is the edge of the empty cells; the drying ground is what stands above the lowest tide. Each is drawn
 * as lines and thinned to what the sheet's scale can show, and a sounding is taken every few miles. It writes tools/deck/src/wide-coasts.ts.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { WIDE_SHEETS } from "../../tools/deck/src/wide-sheets.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";

const ROOT = join(import.meta.dirname, "../..");
type P = [number, number];

/** The grid as ERDDAP's DODS answer gives it: its shape in words, then big-endian figures, each array with its length before it, twice. */
function read(path: string): { lats: number[]; lons: number[]; z: Float32Array } {
  const b = readFileSync(path), head = b.indexOf("\nData:\n"), words = b.subarray(0, head).toString("latin1");
  const size = (name: string) => Number(new RegExp(`Float64 ${name}\\[${name} = (\\d+)\\]`).exec(words)![1]);
  const H = size("latitude"), W = size("longitude"), z = new Float32Array(H * W);
  let o = head + 7 + 8;
  for (let i = 0; i < z.length; i++, o += 4) z[i] = b.readFloatBE(o);
  const doubles = (n: number) => { o += 8; return Array.from({ length: n }, () => { const x = b.readDoubleBE(o); o += 8; return x; }); };
  return { z, lats: doubles(H), lons: doubles(W) };
}

const { lats, lons, z } = read(join(ROOT, "data/coast/raw/channel-dtm-2024.dods")), H = lats.length, W = lons.length;
const dLat = (lats[H - 1]! - lats[0]!) / (H - 1), dLon = (lons[W - 1]! - lons[0]!) / (W - 1);

/** The lines between the cells where `is` and those where it is not, joined end to end: columns and rows of the grid. */
function edges(is: (k: number) => boolean, i0: number, i1: number, j0: number, j1: number): P[][] {
  const segs: [P, P][] = [];
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const q = [j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i].map(is), e: P[] = [[i + 0.5, j], [i + 1, j + 0.5], [i + 0.5, j + 1], [i, j + 0.5]], c: P[] = [];
    for (let k = 0; k < 4; k++) if (q[k] !== q[(k + 1) % 4]) c.push(e[k]!);
    for (let k = 0; k + 1 < c.length; k += 2) segs.push([c[k]!, c[k + 1]!]);
  }
  const key = (p: P) => `${p[0]},${p[1]}`, at = new Map<string, [P, P][]>(), used = new Set<[P, P]>(), out: P[][] = [];
  for (const s of segs) for (const p of s) { const k = key(p), l = at.get(k); if (l) l.push(s); else at.set(k, [s]); }
  for (const s of segs) {
    if (used.has(s)) continue;
    used.add(s);
    const line: P[] = [s[0], s[1]];
    for (const end of [true, false]) for (;;) {
      const p = end ? line.at(-1)! : line[0]!, n = at.get(key(p))!.find((x) => !used.has(x));
      if (!n) break;
      used.add(n);
      const other = key(n[0]) === key(p) ? n[1] : n[0];
      if (end) line.push(other); else line.unshift(other);
    }
    out.push(line);
  }
  return out;
}

{
  const parts: string[] = [];
  for (const w of WIDE_SHEETS) {
    const { south, north, west, east } = w.sheet, cos = Math.cos(((south + north) / 2) * (Math.PI / 180)), over = 0.04;
    const clampI = (i: number) => Math.max(0, Math.min(W - 1, i)), clampJ = (j: number) => Math.max(0, Math.min(H - 1, j));
    const i0 = clampI(Math.floor((west - over - lons[0]!) / dLon)), i1 = clampI(Math.ceil((east + over - lons[0]!) / dLon)), j0 = clampJ(Math.floor((south - over - lats[0]!) / dLat)), j1 = clampJ(Math.ceil((north + over - lats[0]!) / dLat));
    const miles = (p: P): P => [p[0] * dLon * 60 * cos, p[1] * dLat * 60];
    /** Douglas and Peucker's thinning: no point left out lies farther from the line than the sheet can show. */
    const thin = (l: P[]): P[] => {
      if (l.length < 3) return l;
      const a = miles(l[0]!), b = miles(l.at(-1)!), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      let far = 0, k = 0;
      for (let i = 1; i < l.length - 1; i++) { const p = miles(l[i]!), d = len ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / len : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) { far = d; k = i; } }
      return far <= w.thin ? [l[0]!, l.at(-1)!] : [...thin(l.slice(0, k + 1)).slice(0, -1), ...thin(l.slice(k))];
    };
    const round = (l: P[]) => l.flatMap((p) => [Math.round((lats[0]! + p[1] * dLat) * 1000), Math.round((lons[0]! + p[0] * dLon) * 1000)]);
    const land = (k: number) => Number.isNaN(z[k]!), dry = (k: number) => !land(k) && z[k]! > 0;
    const shore = edges(land, i0, i1, j0, j1).filter((l) => l.length > 4).map(thin).map(round);
    const drying = edges((k) => dry(k) || land(k), i0, i1, j0, j1).filter((l) => l.length > 6 && l.some(([x, y]) => { const i = Math.round(x), j = Math.round(y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (j + a) * W + i + b; if (k >= 0 && k < z.length && dry(k)) return true; } return false; })).map(thin).map(round);
    // A sounding every so many miles, each moved a little from its square's middle, as a boat's are; of the deep water only every third.
    const soundings: number[][] = [], stepJ = w.every / (dLat * 60), stepI = w.every / (dLon * 60 * cos);
    const chance = (a: number, b: number, c: number) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
    for (let r = 0, j = j0 + stepJ / 2; j < j1; j += stepJ, r++) for (let c = 0, i = i0 + stepI / 2; i < i1; i += stepI, c++) {
      const y = Math.round(j + (chance(r, c, 1) - 0.5) * stepJ * 0.6), x = Math.round(i + (chance(r, c, 2) - 0.5) * stepI * 0.6), k = y * W + x, lat = lats[0]! + y * dLat, lon = lons[0]! + x * dLon;
      if (y < 0 || y >= H || x < 0 || x >= W || land(k) || z[k]! > 0 || lat < south + 0.02 || lat > north - 0.02 || lon < west + 0.03 || lon > east - 0.03) continue;
      const fathoms = Math.floor(-z[k]! / FATHOM);
      if (fathoms > 60 && chance(r, c, 3) > 0.34) continue;
      soundings.push([Math.round(lat * 1000), Math.round(lon * 1000), fathoms]);
    }
    const lines = (ls: number[][]) => `[${ls.map((l) => `[${l.join(",")}]`).join(",\n      ")}]`;
    parts.push(`  ${w.id}: {\n    shore: ${lines(shore)},\n    drying: ${lines(drying)},\n    soundings: ${lines(soundings)},\n  },`);
    console.log(`${w.id}: ${shore.length} shores of ${shore.flat().length / 2} points, ${drying.length} drying lines of ${drying.flat().length / 2}, ${soundings.length} soundings`);
  }
  writeFileSync(join(ROOT, "tools/deck/src/wide-coasts.ts"), `/**
 * The coasts of the chart book's wide sheets: shores and the edges of the drying ground as lines, [lat, lon, lat, lon, ...], and soundings, [lat, lon, fathoms], in
 * thousandths of a degree. Made by scripts/coast/sheets.ts: not to be altered by hand. From EMODnet Digital Bathymetry (DTM 2024),
 * https://doi.org/10.12770/cf51df64-56f9-4a99-b1aa-36b8d7b743a1, thinned and put into fathoms. "This data product was created by EMODnet
 * (https://emodnet.ec.europa.eu/en/), and is owned by the EU and licensed under the Creative Commons Attribution 4.0 International (CC BY 4.0) license."
 * Not for navigation.
 */
export interface WideCoast { shore: number[][]; drying: number[][]; soundings: number[][] }
export const WIDE_COASTS: Readonly<Record<string, WideCoast>> = {
${parts.join("\n")}
};
`);
}
