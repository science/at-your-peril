/**
 * Labels laid out on a picture (T29): the deck page's names of what is in sight, and the god view's
 * words beside each vessel. Each is kept whole inside the view, none is drawn over another, and each
 * lies as near as it can to where it was wanted. Labels earlier in the list keep their places first:
 * give the most wanted first (the nearest vessel, our own ship).
 */

/** A label's box where it is wanted: its left and top edges and its size, in the picture's pixels. */
export interface LabelBox { key: string; x: number; y: number; w: number; h: number }
export interface LabelView { left: number; top: number; right: number; bottom: number }

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Where each label goes (its left and top): first moved inside the view, then, if it lies over one
 * already placed, up or down to the nearest place clear of them all, `gap` pixels apart. A label that
 * finds no clear place in the view stays where it was wanted. `blocked` are boxes already on the
 * picture that no label may lie over (the deck page's panels); they are not laid out themselves.
 */
export function layoutLabels(boxes: readonly LabelBox[], view: LabelView, gap = 2, blocked: readonly { x: number; y: number; w: number; h: number }[] = []): Map<string, { x: number; y: number }> {
  const placed: { x: number; y: number; w: number; h: number }[] = [...blocked];
  const out = new Map<string, { x: number; y: number }>();
  const hits = (x: number, y: number, w: number, h: number) =>
    placed.some((p) => x < p.x + p.w + gap && p.x < x + w + gap && y < p.y + p.h + gap && p.y < y + h + gap);
  for (const b of boxes) {
    const x = clamp(b.x, view.left, Math.max(view.left, view.right - b.w));
    const y0 = clamp(b.y, view.top, Math.max(view.top, view.bottom - b.h));
    let y = y0;
    if (hits(x, y, b.w, b.h)) {
      // Above or below each label in the way: the nearest of those clear of all and inside the view.
      const tries = placed.flatMap((p) => [p.y - b.h - gap, p.y + p.h + gap])
        .filter((c) => c >= view.top && c + b.h <= view.bottom && !hits(x, c, b.w, b.h))
        .sort((a, c) => Math.abs(a - y0) - Math.abs(c - y0));
      if (tries.length) y = tries[0]!;
    }
    placed.push({ x, y, w: b.w, h: b.h });
    out.set(b.key, { x, y });
  }
  return out;
}
