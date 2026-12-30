/**
 * The trees of a wild shore from the quarterdeck (docs/design/the-pilots-channel.md, "The land"; T255): the pure parts. The land sheet gives each tree's
 * place, height and kind (src/coast/pilots-woods.ts); here are its shape, its colour, and the ground it stands on as the page draws it.
 */
import { onBeach } from "./land.ts";
import { curvatureDrop } from "../../../src/core/horizon.ts";
import { TREE_KINDS, type TreeKind } from "../../../src/coast/pilots-woods.ts";
import type { LandPlace, LandSheet } from "../../../src/present/land.ts";

export interface TreeAt { x: number; y: number; tall: number; kind: TreeKind; /** Its own number from 0 to 1: how it is turned, spread and coloured. */ own: number }

export function treesOf(sheet: LandSheet): TreeAt[] {
  const t = sheet.trees ?? [], out: TreeAt[] = [];
  for (let k = 0; k + 3 < t.length; k += 4) out.push({ x: t[k]!, y: t[k + 1]!, tall: t[k + 2]! / 10, kind: TREE_KINDS[t[k + 3]!]!, own: ownOf(t[k]!, t[k + 1]!) });
  return out;
}

function ownOf(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The ground's height above datum (m) as the older view's mesh has it: between the middles of the blocks. */
export function meshGround(sheet: LandSheet): (x: number, y: number) => number {
  const { cols, rows, cell, height } = sheet, at = (i: number, j: number) => height[Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i))]! / 10;
  return (x, y) => {
    const beach = onBeach(sheet, x, y); if (beach !== null) return beach;
    const fx = x / cell - 0.5, fy = y / cell - 0.5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

/** Its colour (red, green, blue; 0 to 1, as the screen has them) at the end of November: the oak russet or bare, the holm oak dark, thorn grey, gorse green with a few flowers. */
const COLOURS: Record<TreeKind, readonly (readonly [number, number, number])[]> = {
  oak: [[0.40, 0.31, 0.19], [0.34, 0.29, 0.20], [0.45, 0.33, 0.17], [0.36, 0.34, 0.24]],
  holm: [[0.17, 0.22, 0.13], [0.20, 0.25, 0.14], [0.15, 0.19, 0.13]],
  thorn: [[0.27, 0.26, 0.18], [0.24, 0.26, 0.16], [0.31, 0.27, 0.19]],
  gorse: [[0.21, 0.26, 0.12], [0.24, 0.28, 0.13], [0.33, 0.32, 0.13]],
};
export function colourOf(t: Pick<TreeAt, "kind" | "own">): [number, number, number] {
  const c = COLOURS[t.kind], pick = c[Math.floor(t.own * 977) % c.length]!, light = 0.86 + 0.28 * ((t.own * 61) % 1);
  return [pick[0] * light, pick[1] * light, pick[2] * light];
}

/** How broad it is for its height, and how far the west wind has laid it over to the eastward (m at its head for each m of its height). */
export const SPREAD: Record<TreeKind, number> = { oak: 1.05, holm: 0.95, thorn: 1.25, gorse: 2.1 };
export const LEANS: Record<TreeKind, number> = { oak: 0.06, holm: 0.08, thorn: 0.42, gorse: 0.15 };

/**
 * The lumps of leaf that a tree is made of, for a tree one metre high and one broad: middle (east, up, north) and half-breadths. Near at hand it has
 * several; farther off, one is enough.
 */
export function lumps(kind: TreeKind, near: boolean): { at: [number, number, number]; r: [number, number, number] }[] {
  if (kind === "gorse") return [{ at: [0, 0.42, 0], r: [0.5, 0.58, 0.5] }];
  const whole = { at: [0, kind === "thorn" ? 0.70 : 0.62, 0] as [number, number, number], r: [0.5, kind === "thorn" ? 0.32 : 0.40, 0.5] as [number, number, number] };
  if (!near) return [whole];
  return kind === "thorn"
    ? [{ at: [-0.10, 0.62, 0.04], r: [0.30, 0.20, 0.32] }, { at: [0.18, 0.74, -0.06], r: [0.34, 0.24, 0.30] }, { at: [0.02, 0.84, 0.10], r: [0.22, 0.16, 0.22] }]
    : [{ at: [0, 0.60, 0], r: [0.42, 0.30, 0.42] }, { at: [-0.20, 0.72, 0.12], r: [0.27, 0.22, 0.27] }, { at: [0.20, 0.68, 0.14], r: [0.26, 0.22, 0.26] }, { at: [0.05, 0.82, -0.10], r: [0.28, 0.18, 0.28] }, { at: [-0.05, 0.50, -0.24], r: [0.25, 0.20, 0.22] }];
}

/** How plainly a tree is drawn: 0 with its trunk and its boughs, nearer than the first of these (m); 1 as one rough lump, nearer than the second; 2 as a plainer one. */
export const PLAIN_WITHIN = [700, 2300] as const;
export type Plain = 0 | 1 | 2;

/** Where each tree stands in the scene: from the sheet's corner (x east, z south), its foot above datum with the earth's curve taken off, and how plainly it is drawn. */
export function stood(trees: readonly TreeAt[], h: (x: number, y: number) => number, at: LandPlace): { up: Float32Array; plain: Uint8Array } {
  const up = new Float32Array(trees.length), plain = new Uint8Array(trees.length);
  trees.forEach((t, k) => { const d = Math.hypot(at.dx + t.x, at.dy + t.y); up[k] = h(t.x, t.y) - curvatureDrop(d); plain[k] = d < PLAIN_WITHIN[0] ? 0 : d < PLAIN_WITHIN[1] ? 1 : 2; });
  return { up, plain };
}
