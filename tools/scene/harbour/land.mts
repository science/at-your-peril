/**
 * The ground over the water from the inn (T208), from open height data, on a fan of lines from the window:
 *   npx tsx tools/scene/harbour/land.mts <folder of terrarium tiles, z14 and z12>
 * Tiles: https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png (sources and licences: tools/scene/public/harbour/SOURCES.txt).
 * The harbour's own bed and what is at the water's level is set below the water; the modern dockyard's ground is not wanted, and what lies nearer
 * than the harbour's far side is left out.
 */
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { BEARING } from "../src/harbour/place.ts";
import { COLS, FAN, FAR, NEAR, reach, ROWS } from "../src/harbour/fan.ts";

const EYE = { lat: 50.37, lon: -4.1735 }, M_LAT = 111_200, M_LON = 111_320 * Math.cos((EYE.lat * Math.PI) / 180), folder = process.argv[2]!;
const tiles = new Map<string, Float32Array | null>();
function tile(z: number, x: number, y: number): Float32Array | null {
  const k = `${z}-${x}-${y}`;
  if (!tiles.has(k)) {
    const f = [`${folder}/dem/${k}.png`, `${folder}/dem12/${k}.png`].find(existsSync);
    if (!f) tiles.set(k, null);
    else { const b = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]), h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = b[i * 3]! * 256 + b[i * 3 + 1]! + b[i * 3 + 2]! / 256 - 32768; tiles.set(k, h); }
  }
  return tiles.get(k)!;
}
function height(lat: number, lon: number, z: number): number | null {
  const n = 2 ** z, r = (lat * Math.PI) / 180, X = ((lon + 180) / 360) * n * 256 - 0.5, Y = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n * 256 - 0.5, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
  let s = 0;
  for (const [i, j, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]] as const) { const h = tile(z, (x0 + i) >> 8, (y0 + j) >> 8); if (!h) return null; s += w * h[((y0 + j) & 255) * 256 + ((x0 + i) & 255)]!; }
  return s;
}
const out = new Int16Array(COLS * ROWS);
for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
  const b = ((BEARING - FAN / 2 + (FAN * c) / (COLS - 1)) * Math.PI) / 180, d = reach(r), lat = EYE.lat + (d * Math.cos(b)) / M_LAT, lon = EYE.lon + (d * Math.sin(b)) / M_LON;
  let h = (d < 4600 ? height(lat, lon, 14) : null) ?? height(lat, lon, 12) ?? 0;
  // The flats of St John's Lake are under water: the tide has only begun to ebb. A shore stands up from it by a low bank.
  h = h < 2.4 ? -4 : h < 5 ? 0.6 + (h - 2.4) * 1.7 : h;
  if (d < 1150) h = -4;
  out[r * COLS + c] = Math.round(Math.max(-4, h) * 20);
}
writeFileSync(new URL("../public/harbour/land.bin", import.meta.url), Buffer.from(out.buffer));
console.log(`${COLS} by ${ROWS}, ${NEAR} to ${FAR} m, ${(out.byteLength / 1024).toFixed(0)} KB, highest ${Math.max(...out) / 20} m`);
for (const a of [-36, -30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30, 36]) { const c = Math.round(((a + FAN / 2) / FAN) * (COLS - 1)); let up = -9, at = 0; let shore = 0; for (let r = 0; r < ROWS; r++) { const h = out[r * COLS + c]! / 20, d = reach(r), e = (Math.atan2(h - 34.2, d) * 180) / Math.PI; if (h > 0 && !shore) shore = d; if (e > up) { up = e; at = d; } } console.log(a, "shore", shore.toFixed(0), "skyline", up.toFixed(2), "deg at", at.toFixed(0)); }
