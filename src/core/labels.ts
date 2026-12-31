/**
 * Labels laid out on a picture (T29): the deck page's names of what is in sight, and the god view's
 * words beside each vessel. Each is kept whole inside the view, none is drawn over another, and each
 * lies as near as it can to where it was wanted. Labels earlier in the list keep their places first:
 * give the most wanted first (the nearest vessel, our own ship).
 */

import * as Maths from "./maths.ts";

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

/** A thing named on the picture: the point its line comes down to (its top), its name's size, and the box the thing itself fills. */
export interface Flag { key: string; ax: number; ay: number; w: number; h: number; thing: { x: number; y: number; w: number; h: number } }
/** Where a name stands, and the line from its foot to the thing; none when the name could be put nowhere clear and lies on its place. */
export interface FlagAt { x: number; y: number; line: { x1: number; y1: number; x2: number; y2: number } | null }
type Box = { x: number; y: number; w: number; h: number };

/** Names stand this far over what they name, at the least (px), and are moved up by steps of so much, and aside by these, to clear the others. */
const LIFT = 26, STEP = 13, ASIDE = [0, 45, -45, 90, -90, 150, -150, 220, -220, 290, -290];
/** A name kept where it stood is worth so much further from its thing (px): so names do not jump as the ship rolls. */
const KEPT = 60;

/** A line over another thing named is worth so much further off for each pixel of that thing it covers, and so much for touching it at all. */
const OVER = 8, TOUCH = 40;

/** How much of the line from a to b lies in the box (px). */
function through(b: Box, x1: number, y1: number, x2: number, y2: number): number {
  let lo = 0, hi = 1;
  for (const [p, d, from, to] of [[x1, x2 - x1, b.x, b.x + b.w], [y1, y2 - y1, b.y, b.y + b.h]] as const) {
    if (Math.abs(d) < 1e-9) { if (p <= from || p >= to) return 0; continue; }
    const a = (from - p) / d, c = (to - p) / d;
    lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c));
  }
  return Math.max(0, hi - lo) * Maths.hypot(x2 - x1, y2 - y1);
}

/** Where a thing's line comes to: the thing's top; or, for one under a panel, the panel's edge at that height, on the side with the more room. */
function shownAt(f: Flag, blocked: readonly Box[], view: LabelView): Flag {
  const p = blocked.find((b) => f.ax > b.x && f.ax < b.x + b.w && f.ay > b.y && f.ay < b.y + b.h);
  return p ? { ...f, ax: view.right - (p.x + p.w) >= p.x - view.left ? p.x + p.w : p.x } : f;
}

/**
 * Names stood over what they name, each with a thin line down to it (the user's UAT, 2026-12-28: the pilot's white rock and his mill, which are to be brought into
 * one, were hidden by their own names). No name lies on any thing named, nor on another name, and no line goes through another's name; nor through another thing, or
 * by its edge where the two touch, the line then coming in from the side. Those earlier in the
 * list choose first. A thing that lies under one of the `blocked` panels is named beside the panel, its line coming to the panel's edge at the thing's height. `kept` remembers where each stood from one picture to the next. A name with nowhere clear to stand is laid out as `layoutLabels` has it.
 */
export function flagLabels(things: readonly Flag[], view: LabelView, opts: { blocked?: readonly Box[]; kept?: Map<string, { dx: number; up: number }>; gap?: number } = {}): Map<string, FlagAt> {
  const { blocked = [], kept, gap = 3 } = opts, flags = things.map((f) => shownAt(f, blocked, view)), names: Box[] = [], lines: NonNullable<FlagAt["line"]>[] = [], out = new Map<string, FlagAt>(), left: Flag[] = [];
  const hits = (a: Box, b: Box, g: number) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
  for (const f of flags) {
    const was = kept?.get(f.key);
    let best: { cost: number; at: FlagAt; dx: number; up: number } | null = null;
    // Where it stood first, then every height over the thing, and at each a little to either side.
    const tries = was ? [was] : [];
    const consider = (dx: number, up: number, held: boolean) => {
      let cost = up + Math.abs(dx) * 0.6 - (held ? KEPT : 0);
      if (best && cost >= best.cost) return;
      const x = clamp(f.ax + dx - f.w / 2, view.left, Math.max(view.left, view.right - f.w)), y = f.ay - up - f.h, box = { x, y, w: f.w, h: f.h };
      if (y < view.top || y + f.h > view.bottom) return;
      const x1 = clamp(f.ax + dx, x + 4, x + f.w - 4), y1 = y + f.h;
      if ([...blocked, ...names].some((b) => hits(box, b, gap)) || flags.some((o) => hits(box, o.thing, gap))) return;
      for (const o of flags) if (o !== f) { const over = through(o.thing, x1, y1, f.ax, f.ay); if (over > 0) cost += TOUCH + over * OVER; }
      if ((best && cost >= best.cost) || names.some((b) => through(b, x1, y1, f.ax, f.ay))) return;
      if (lines.some((l) => through(box, l.x1, l.y1, l.x2, l.y2))) return;
      best = { cost, at: { x, y, line: { x1, y1, x2: f.ax, y2: f.ay } }, dx, up };
    };
    for (const t of tries) consider(t.dx, t.up, true);
    for (let up = LIFT; up < f.ay - view.top; up += STEP) for (const dx of ASIDE) consider(dx, up, false);
    const b = best as { cost: number; at: FlagAt; dx: number; up: number } | null;
    if (!b) { kept?.delete(f.key); left.push(f); continue; }
    kept?.set(f.key, { dx: b.dx, up: b.up });
    names.push({ x: b.at.x, y: b.at.y, w: f.w, h: f.h }); lines.push(b.at.line!);
    out.set(f.key, b.at);
  }
  const rest = layoutLabels(left.map((f) => ({ key: f.key, x: f.ax - f.w / 2, y: f.ay - 6 - f.h, w: f.w, h: f.h })), view, gap, [...blocked, ...names]);
  for (const [k, p] of rest) out.set(k, { ...p, line: null });
  return out;
}
