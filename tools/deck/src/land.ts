/**
 * The land from the quarterdeck (docs/design/the-coast.md, section 8; CS11): the pure parts of drawing it. The sheet
 * (src/present/land.ts) comes once; each frame says where its south-west corner lies from her and how high the tide
 * stands. A vertex at the middle of each block, joined in triangles; each stood at its height above the water, the
 * earth's curve taken off by its distance from her as the sea's is (so a far headland sinks as the sea does), and held
 * a few metres down where it is under the sea, out of sight beneath the surface. The foreshore is sand, the land above
 * it green, the heights darker. Rocks within a metre of the surface show above it or break the sea over them.
 */
import { curvatureDrop } from "../../../src/core/horizon.ts";
import type { LandPlace, LandSheet } from "../../../src/present/land.ts";

/** Land under the sea is held this far down (m): under the surface, and under its troughs. */
const UNDER = 4;
/** The foreshore's top above datum (m): sand below it; and where the green is full, and where it darkens. */
const SAND_TO = 8, GREEN_FROM = 12, DARK_FROM = 60;
/** A rock this near the surface (m) breaks the sea over it. */
const BREAKS_WITHIN = 1;

const SEABED: [number, number, number] = [0.22, 0.26, 0.24];
const SAND: [number, number, number] = [0.76, 0.68, 0.5];
const GREEN: [number, number, number] = [0.36, 0.45, 0.25];
const DARK: [number, number, number] = [0.27, 0.33, 0.2];

const mix3 = (a: readonly number[], b: readonly number[], s: number) => a.map((x, i) => x + (b[i]! - x) * Math.min(1, Math.max(0, s)));

/** A block's colour by its height above datum (m). */
function colourAt(h: number): number[] {
  if (h < 0) return [...SEABED];
  if (h < SAND_TO) return [...SAND];
  if (h < GREEN_FROM) return mix3(SAND, GREEN, (h - SAND_TO) / (GREEN_FROM - SAND_TO));
  return mix3(GREEN, DARK, (h - GREEN_FROM) / (DARK_FROM - GREEN_FROM));
}

/** Wild land above the beach at the end of November: rough grass, brown bracken and dark heath, by patches. */
const WILD: readonly [number, number, number][] = [[0.40, 0.39, 0.24], [0.41, 0.31, 0.19], [0.27, 0.28, 0.18], [0.36, 0.37, 0.22]];
function wildAt(h: number, i: number, j: number): number[] {
  const p = Math.sin(i * 0.31 + Math.sin(j * 0.23) * 1.7) + Math.sin(j * 0.37 + i * 0.11 + 2) + 0.6 * Math.sin(i * 1.13 + j * 0.71), k = Math.min(2.999, Math.max(0, (p + 2.6) / 5.2 * 3)), n = Math.floor(k);
  return h < GREEN_FROM ? colourAt(h) : mix3(mix3(SAND, mix3(WILD[n]!, WILD[n + 1]!, k - n), (h - SAND_TO) / 6), DARK, (h - 70) / 60);
}

/** The height (m above datum) of the finer beach at a place in the sheet (m east and north of its corner), where the sheet has one there; else null (T288). */
export function onBeach(sheet: LandSheet, x: number, y: number): number | null {
  const b = sheet.beach; if (!b) return null;
  const p = (x / sheet.cell - 0.5 - b.i) * b.parts, q = (y / sheet.cell - 0.5 - b.j) * b.parts, across = b.cols * b.parts, up = b.rows * b.parts;
  if (p < 0 || q < 0 || p > across || q > up) return null;
  const i = Math.min(across - 1, Math.floor(p)), j = Math.min(up - 1, Math.floor(q)), u = p - i, v = q - j, at = (a: number, c: number) => b.height[c * (across + 1) + a]! / 10;
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}

/** The mesh in the sheet's own scene plane (x east, z south of its south-west corner), heights left at 0, with its colours. */
export function landMesh(sheet: LandSheet): { positions: Float32Array; colours: Float32Array; indices: Uint32Array } {
  const { cols, rows, cell, beach } = sheet, blocks = cols * rows, wide = beach ? beach.cols * beach.parts + 1 : 0, deep = beach ? beach.rows * beach.parts + 1 : 0, n = blocks + wide * deep;
  const positions = new Float32Array(n * 3), colours = new Float32Array(n * 3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    positions[3 * k] = (i + 0.5) * cell;
    positions[3 * k + 2] = -(j + 0.5) * cell;
    colours.set(sheet.trees ? wildAt(sheet.height[k]! / 10, i, j) : colourAt(sheet.height[k]! / 10), 3 * k);
  }
  // The finer beach's points after the blocks', and its squares in place of the blocks' own.
  if (beach) for (let j = 0; j < deep; j++) for (let i = 0; i < wide; i++) {
    const k = blocks + j * wide + i, fi = beach.i + i / beach.parts, fj = beach.j + j / beach.parts, h = beach.height[j * wide + i]! / 10;
    positions[3 * k] = (fi + 0.5) * cell; positions[3 * k + 2] = -(fj + 0.5) * cell;
    colours.set(sheet.trees ? wildAt(h, fi, fj) : colourAt(h), 3 * k);
  }
  const indices = new Uint32Array((Math.max(0, cols - 1) * Math.max(0, rows - 1) + (beach ? (wide - 1) * (deep - 1) - beach.cols * beach.rows : 0)) * 6);
  let q = 0;
  if (beach) for (let j = 0; j + 1 < deep; j++) for (let i = 0; i + 1 < wide; i++) { const a = blocks + j * wide + i; indices.set([a, a + 1, a + wide, a + 1, a + wide + 1, a + wide], q); q += 6; }
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) {
    if (beach && i >= beach.i && i < beach.i + beach.cols && j >= beach.j && j < beach.j + beach.rows) continue;
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    // Wound so the face looks up (the scene's +y) with x east and z south.
    indices.set([a, b, c, b, d, c], q);
    q += 6;
  }
  return { positions, colours, indices };
}

/** Each vertex's height in the scene (m): above the water by the tide, the curve's drop taken off, held down under the sea. */
export function landHeights(sheet: LandSheet, positions: Float32Array, at: LandPlace): Float32Array {
  const blocks = sheet.cols * sheet.rows, n = positions.length / 3, y = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const east = at.dx + positions[3 * k]!, north = at.dy - positions[3 * k + 2]!;
    y[k] = Math.max((k < blocks ? sheet.height[k]! : sheet.beach!.height[k - blocks]!) / 10 - at.tide, -UNDER) - curvatureDrop(Math.hypot(east, north));
  }
  return y;
}

/** The rocks seen at this tide: above the water, or breaking the sea within a metre over them. */
export type RockLook = { x: number; y: number; kind: "showing" | "breaking" };
export function rockLooks(sheet: LandSheet, tide: number): RockLook[] {
  return sheet.rocks.flatMap((r): RockLook[] => (r.top > tide ? [{ x: r.x, y: r.y, kind: "showing" }] : r.top > tide - BREAKS_WITHIN ? [{ x: r.x, y: r.y, kind: "breaking" }] : []));
}
