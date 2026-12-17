/**
 * The land in the god view (docs/design/night-and-boats.md, NB13): the coast's grid, sent once with the hello
 * (src/inspect/coast-grid.ts), drawn as an image one pixel to a cell, north up: the land where the ground stands
 * above the tide now, and shoal water (under two metres) faintly. Pure, so it is tested in test/viz.
 */
import { worldToScreen, type Camera } from "./geometry.ts";

export interface CoastGrid { x0: number; y0: number; cell: number; cols: number; rows: number; depth: number[] }

/** The land's colour, and shoal water's (RGBA). */
export const LAND_RGBA = [0x6b, 0x5a, 0x3c, 255] as const;
export const SHOAL_RGBA = [0x46, 0xc7, 0xff, 70] as const;
/** Water shallower than this is shoal (m). */
export const SHOAL_M = 2;

/** The grid's pixels at the tide's height `tide` (m above datum), RGBA, row 0 the grid's northern edge. */
export function landPixels(g: CoastGrid, tide: number): Uint8ClampedArray<ArrayBuffer> {
  const px = new Uint8ClampedArray(g.cols * g.rows * 4);
  for (let j = 0; j < g.rows; j++) {
    for (let i = 0; i < g.cols; i++) {
      const water = g.depth[j * g.cols + i]! / 10 + tide;
      const c = water < 0 ? LAND_RGBA : water < SHOAL_M ? SHOAL_RGBA : null;
      if (c) px.set(c, ((g.rows - 1 - j) * g.cols + i) * 4);
    }
  }
  return px;
}

/** Where the image goes on the screen: its north-west corner (px), its pixels' size (px), and its rotation (rad). */
export function landPlacement(g: CoastGrid, c: Camera): { x: number; y: number; scale: number; rotation: number } {
  const nw = worldToScreen(c, { x: g.x0, y: g.y0 + g.rows * g.cell });
  return { x: nw.x, y: nw.y, scale: g.cell * c.scale, rotation: (-c.rotation * Math.PI) / 180 };
}

/** The tide to the tenth of a metre: the image is drawn again only when it moves that much. */
export const tideKey = (tide: number): number => Math.round(tide * 10);
