/**
 * The ground near at hand (docs/design/the-naval-view.md). The game sends the land as blocks 200 m wide, each its highest point: enough for a
 * bearing, too coarse for a cliff. Between those heights the new view makes ground of its own: the same heights, within twenty metres, and the
 * same shore, but the sea-faces steep and cut by gullies. It is decoration: no more is known by it than by the blocks. Pure.
 */
import { onBeach } from "../land.ts";
import { curvatureDrop } from "../../../../src/core/horizon.ts";
import type { LandPlace, LandSheet } from "../../../../src/present/land.ts";

/** Below this above datum (m) nothing is moved: the foreshore is the game's. */
const SHORE = 3;

const hash = (i: number, j: number) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ease = (t: number) => t * t * (3 - 2 * t);
const step = (a: number, b: number, x: number) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
/** Sharp-bottomed: 0 in a gully, near 1 between. */
const gully = (x: number, y: number) => Math.abs(2 * noise(x, y) - 1);

/** The height above datum (m) at a place in the sheet (m east and north of its corner). */
export function ground(sheet: LandSheet): (x: number, y: number) => number {
  const { cols, rows, cell, height } = sheet;
  const at = (i: number, j: number) => height[Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i))]! / 10;
  return (x, y) => {
    const fx = x / cell - 0.5, fy = y / cell - 0.5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1), sent = onBeach(sheet, x, y), plain = sent ?? (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
    if (plain <= SHORE) return plain;
    // Wild land is sent finer, its cliffs as they are: roughened a little and no more, for the marks stand upon it. And so is the land before a harbour looked into (T312), over which a hull is or is not seen.
    if (sheet.trees || sent !== null) return Math.max(SHORE, plain - ((1 - gully(x / 110, y / 110)) * 2.2 + noise(x / 27, y / 27) * 1.2) * step(12, 26, plain));
    const rise = Math.hypot((b - a) * (1 - v) + (d - c) * v, (c - a) * (1 - u) + (d - b) * u) / cell;
    // Where it rises quickly from the sea it goes up as a cliff, and eases off above.
    const cliff = step(0.02, 0.07, rise) * step(0.25, 0.6, noise(x / 310 + 5, y / 310) * 0.6 + rise * 3), up = plain - SHORE;
    const faced = up < 6 ? up * 4.5 : up < 34 ? 27 + (up - 6) * 0.25 : up;
    const cut = (1 - gully(x / 170, y / 170)) * 7 + (1 - gully(x / 62 + 9, y / 62)) * 3.4 + noise(x / 24, y / 24) * 1.4 - 4;
    return Math.max(SHORE, plain + (faced - up) * cliff - cut * step(0, 14, up) * (0.35 + 0.65 * step(0.02, 0.12, rise)));
  };
}

export interface GroundMade { positions: Float32Array; normals: Float32Array; indices: Uint32Array; x: number; y: number; half: number }

/** The ground within `half` m of her, `net` m between points, a row at each step so that no picture waits for it; null where there is no land. */
export function* groundNear(sheet: LandSheet, her: LandPlace, half: number, net: number): Generator<void, GroundMade | null> {
  // With a finer beach its points fall on the beach's corners that are the coast's own points (T288).
  const by = sheet.beach ? net / 2 : 0, cx = Math.round(-her.dx / sheet.cell) * sheet.cell + by, cy = Math.round(-her.dy / sheet.cell) * sheet.cell + by, n = Math.round((2 * half) / net) + 1;
  const h = ground(sheet), y = new Float32Array(n * n), positions = new Float32Array(n * n * 3), normals = new Float32Array(n * n * 3);
  let land = false;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const px = cx - half + i * net, py = cy - half + j * net, out = px < 0 || py < 0 || px > sheet.cols * sheet.cell || py > sheet.rows * sheet.cell, v = out ? -20 : h(px, py), k = j * n + i;
      y[k] = v; land ||= v > her.tide;
      positions[3 * k] = px; positions[3 * k + 2] = -py;
      positions[3 * k + 1] = Math.max(v, her.tide - 4) - curvatureDrop(Math.hypot(her.dx + px, her.dy + py));
    }
    yield;
  }
  if (!land) return null;
  const faces: number[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = j * n + i, gx = (y[j * n + Math.min(n - 1, i + 1)]! - y[j * n + Math.max(0, i - 1)]!) / (2 * net), gy = (y[Math.min(n - 1, j + 1) * n + i]! - y[Math.max(0, j - 1) * n + i]!) / (2 * net), l = Math.hypot(gx, gy, 1);
      normals[3 * k] = -gx / l; normals[3 * k + 1] = 1 / l; normals[3 * k + 2] = gy / l;
      if (i + 1 >= n || j + 1 >= n) continue;
      const b = k + 1, c = k + n, d = c + 1;
      if (Math.max(y[k]!, y[b]!, y[c]!, y[d]!) > her.tide - 3) faces.push(k, b, c, b, d, c);
    }
    yield;
  }
  return { positions, normals, indices: new Uint32Array(faces), x: cx, y: cy, half };
}
