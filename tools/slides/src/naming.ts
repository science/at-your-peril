/** Where the name of a thing goes (tools/slides): beside it and never on it, in the window, and clear of the words. Pure. */
import type { Box } from "./layout.ts";

const meet = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** `thing` as it lies in the window, `size` of the name, and the page's own `words`. Under it if it can be, or over it, or at its side; clear of the `others` that lie about, if there is any such place. */
export function nameAt(thing: Box, size: { w: number; h: number }, W: number, H: number, words: Box, others: readonly Box[] = [], gap = 6): Box {
  const { w, h } = size, edge = 10, across = Math.min(W - w - edge, Math.max(edge, thing.x + thing.w / 2 - w / 2)), down = Math.min(H - h - edge, Math.max(edge, thing.y + thing.h / 2 - h / 2));
  const tries: Box[] = [
    { x: across, y: thing.y + thing.h + gap, w, h }, { x: across, y: thing.y - gap - h, w, h },
    { x: thing.x + thing.w + gap, y: down, w, h }, { x: thing.x - gap - w, y: down, w, h },
    { x: thing.x + thing.w + gap, y: Math.max(edge, thing.y), w, h }, { x: thing.x - gap - w, y: Math.max(edge, thing.y), w, h },
  ];
  const good = (b: Box, clear: boolean) => b.x >= 0 && b.y >= 0 && b.x + w <= W && b.y + h <= H && (!clear || !meet(b, words));
  return tries.find((b) => good(b, true) && !others.some((o) => meet(b, o))) ?? tries.find((b) => good(b, true)) ?? tries.find((b) => good(b, false)) ?? { x: across, y: edge, w, h };
}
