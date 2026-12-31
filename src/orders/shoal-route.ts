/**
 * The master's route among the shoals (docs/design/the-coast.md, section 5; CS8). Told to make for a place on a
 * coast, he lays her course on what he believes of the water (`believedDepth`: the chart, the tide, the casts) at
 * the lowest the tide will fall while she is on her way. He keeps her out of water less than her draught and a
 * fathom, and off ground that dries at low water at any tide; and a cable off either where there is room. The way is a search over a grid of squares, straightened into
 * as few legs as clear the shoals.
 *
 * ESTIMATES: the square of 50 m; a cable's room kept where there is room, and never less than one square; the
 * tide looked at for two hours, in ten-minute steps.
 */
import * as Maths from "../core/maths.ts";
import { CABLE } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import type { Pt } from "../core/shapes.ts";
import { chartDangers, tideHeight } from "../coast/coast.ts";
import { believedDepth, NO_SHOALER, UNDER_KEEL } from "./pilotage.ts";
import { doubtMargin } from "./dead-reckoning.ts";
import { draughtOf } from "./lighten.ts";
import { envOf, type Vessel, type World } from "./world.ts";

/** The square of his search (m). */
const SQUARE = 50;
/** The most squares on a side; a longer passage is searched in larger squares. */
const MOST_SQUARES = 600;
/** The room he looks for round the start and the end (m), at the least. */
const PAD = 1000;
/** The room he keeps off shoal water where there is room (m), and the cost of going nearer (per square, at none). */
const ROOM = CABLE, CLOSE_COST = 4;
/** The tide he reckons with: its lowest over this long (s), looked at in these steps. */
const TIDE_LOOK = 7200, TIDE_STEP = 600;
/** The step along a leg in judging whether it is clear (m). */
const LEG_SAMPLE = 25;
/** Beating up a leg, he keeps this much inside its clear water (m), and wants a channel at least this wide either side to tack in (m). */
const CHANNEL_MARGIN = 60, NARROWEST = 100;
/** A channel this wide (m) is open water to beat in: a narrower one on a long leg is kept to the part that needs it. */
const WIDE = 4 * CABLE;

export interface ShoalRoute {
  /** The points to steer for in turn, the last the place made for (or the nearest water to it that will float her). */
  points: Pt[];
  /** For each leg he must beat up, the clear water he allows either side of it (m); none for a leg she can lie. */
  channels: (number | undefined)[];
  /** The water he wants under her (m below the surface at the tide's lowest he reckons with). */
  need: number;
}

/**
 * No way that keeps the water he wants under her (her draught and a fathom) at the tide's lowest over the next two
 * hours: he will not take her in, and says so (found laying CS12, where he laid a straight line onto the rocks).
 */
export class NoWater extends Error {
  constructor() { super("no way with a fathom under her keel on this tide"); this.name = "NoWater"; }
}

/** When the tide will be lowest over the look, from now (s). */
function lowestTide(world: World, at: Pt): number {
  let best = world.t, low = Infinity;
  for (let t = world.t; t <= world.t + TIDE_LOOK; t += TIDE_STEP) {
    const h = tideHeight(world, t, at);
    if (h < low) { low = h; best = t; }
  }
  return best;
}

/**
 * His route from `from` to `to`: null if there is no way that floats her (or none is needed, when the straight
 * line is clear, a single point). `beneath`: the water he wants beneath her keel (m), a fathom unless he must do with less, in a boat. The squares and the clearing of legs read the same water.
 */
export function shoalRoute(world: World, v: Vessel, from: Pt, to: Pt, beneath = UNDER_KEEL): ShoalRoute | null {
  const need = draughtOf(v) + beneath;
  const tLow = lowestTide(world, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  const span = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) + 2 * Math.max(PAD, Maths.hypot(to.x - from.x, to.y - from.y) / 2);
  const sq = Math.max(SQUARE, span / MOST_SQUARES);
  const x0 = Math.min(from.x, to.x) - Math.max(PAD, Math.abs(to.x - from.x) / 2) - sq;
  const y0 = Math.min(from.y, to.y) - Math.max(PAD, Math.abs(to.y - from.y) / 2) - sq;
  const cols = Math.ceil((Math.max(from.x, to.x) + Math.max(PAD, Math.abs(to.x - from.x) / 2) + sq - x0) / sq);
  const rows = Math.ceil((Math.max(from.y, to.y) + Math.max(PAD, Math.abs(to.y - from.y) / 2) + sq - y0) / sq);
  const n = cols * rows;
  const centre = (k: number): Pt => ({ x: x0 + ((k % cols) + 0.5) * sq, y: y0 + (Math.floor(k / cols) + 0.5) * sq });
  const index = (p: Pt): number => {
    const i = Math.min(cols - 1, Math.max(0, Math.floor((p.x - x0) / sq)));
    const j = Math.min(rows - 1, Math.max(0, Math.floor((p.y - y0) / sq)));
    return j * cols + i;
  };
  // Shoal: too little water at the tide's lowest he reckons with, or ground that dries at low water, which is a danger at
  // every state of the tide and is given its room even when the tide covers it (the coordinator's follow-up: at high
  // water the route passed 29 m off the west point's reef).
  const shoalAt = (p: Pt): boolean => {
    const depth = believedDepth(world, v, p, tLow).depth;
    return depth < need || depth - tideHeight(world, tLow, p) < 0;
  };
  // Over such ground already, he may take her off it over any that floats her and is no shoaler than where she is (way-out.ts).
  const under = shoalAt(from) ? believedDepth(world, v, from).depth - tideHeight(world, world.t, from) : null;
  const offIt = (p: Pt): boolean => {
    const depth = believedDepth(world, v, p).depth;
    return depth >= need && depth - tideHeight(world, world.t, p) >= under! - NO_SHOALER;
  };

  // The shoal squares: the water at the square's middle and its corners' halfway points, and every danger in it.
  const shoal = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const c = centre(k), q = sq / 4;
    shoal[k] = shoalAt(c) || shoalAt({ x: c.x - q, y: c.y - q }) || shoalAt({ x: c.x + q, y: c.y - q })
      || shoalAt({ x: c.x - q, y: c.y + q }) || shoalAt({ x: c.x + q, y: c.y + q }) ? 1 : 0;
  }
  const tide = tideHeight(world, tLow, from);
  for (const d of chartDangers(world)) {
    // A rock: by the tide he reckons with, or at any tide if it dries.
    if (d.least + tide >= need && d.least >= 0) continue;
    const r = d.radius + sq / 2;
    for (let x = d.x - r; x <= d.x + r; x += sq / 2) for (let y = d.y - r; y <= d.y + r; y += sq / 2) {
      if (x < x0 || y < y0 || x >= x0 + cols * sq || y >= y0 + rows * sq) continue;
      shoal[index({ x, y })] = 1;
    }
  }

  // How far each square lies from shoal water, in squares (a chamfer distance, near enough).
  const far = new Float32Array(n).fill(Infinity);
  for (let k = 0; k < n; k++) if (shoal[k]) far[k] = 0;
  const pass = (order: number[]) => {
    for (const k of order) {
      const i = k % cols, j = Math.floor(k / cols);
      for (const [di, dj, w] of NEIGHBOURS) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue;
        const f = far[jj * cols + ii]! + w;
        if (f < far[k]!) far[k] = f;
      }
    }
  };
  const forward = Array.from({ length: n }, (_, k) => k);
  pass(forward);
  pass(forward.reverse());

  // Our own ship's master widens the room he keeps by half his doubt of her place (doubtMargin, J7 4): where there is room.
  const room = (ROOM + (v === world.ships[0] ? doubtMargin(world) : 0)) / sq;
  const leaves = (k: number) => under !== null && !!shoal[k] && offIt(centre(k));
  const clear = (k: number) => !shoal[k] && far[k]! >= 1, open = (k: number) => clear(k) || (under !== null && offIt(centre(k)));
  const start = index(from);
  // The end: the place itself if it floats her, else the nearest square that does.
  let goal = index(to);
  if (!clear(goal)) {
    let best = -1, bd = Infinity;
    for (let k = 0; k < n; k++) if (clear(k)) {
      const c = centre(k), d = Maths.hypot(c.x - to.x, c.y - to.y);
      if (d < bd) { bd = d; best = k; }
    }
    if (best < 0) return null;
    goal = best;
  }

  // A* over the squares, from where she is (whatever water she lies in) to the end.
  // In 64-bit floats: a 32-bit cost could round up past the sum just made, so the same square looked cheaper again and
  // again and was queued without end (found on the real bay, CS12). And each square is expanded once only.
  const cost = new Float64Array(n).fill(Infinity);
  const closed = new Uint8Array(n);
  const came = new Int32Array(n).fill(-1);
  const heap = new Heap();
  const gc = centre(goal);
  const h = (k: number) => { const c = centre(k); return Maths.hypot(c.x - gc.x, c.y - gc.y) / sq; };
  cost[start] = 0;
  heap.push(start, h(start));
  while (heap.size) {
    const k = heap.pop();
    if (k === goal) break;
    if (closed[k]) continue;
    closed[k] = 1;
    const i = k % cols, j = Math.floor(k / cols);
    for (const [di, dj, w] of NEIGHBOURS) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue;
      const m = jj * cols + ii;
      if (!open(m) && m !== goal) continue;
      const close = Math.max(0, (room - far[m]!) / room);
      const c = cost[k]! + w * (1 + CLOSE_COST * close);
      if (c < cost[m]!) { cost[m] = c; came[m] = k; heap.push(m, c + h(m)); }
    }
  }
  if (came[goal] === -1 && goal !== start) return null;

  // The squares along the way, then straightened: from each point, the furthest square further on that a straight
  // leg reaches clear of shoal water, keeping as much room as the squares it passes kept.
  const path: number[] = [];
  for (let k = goal; k !== -1; k = came[k]!) path.unshift(k);
  const end = shoal[index(to)] || far[index(to)]! < 1 ? centre(goal) : to;
  const at = (q: number): Pt => (q === 0 ? from : q === path.length - 1 ? end : centre(path[q]!));
  const roomOf = (q: number) => Math.min(room, far[path[q]!]!);
  const wind = envOf(world, v.ship).wind.dir, made = v.crew.weatherliness.madeGoodTwa;
  // A leg is clear if it keeps, at each point, as much room as the squares it stands in for kept there; one she must beat up (in the dead
  // angle) also wants a channel wide enough to tack in, and she keeps within its clear water less a margin.
  const leg = (a: number, b: number): { channel?: number } | null => {
    const p = at(a), r = at(b), d = Maths.hypot(r.x - p.x, r.y - p.y);
    let room = Infinity;
    for (let s = 0; s <= d; s += LEG_SAMPLE) {
      const k = index({ x: p.x + ((r.x - p.x) * s) / d, y: p.y + ((r.y - p.y) * s) / d });
      if (k === start) continue;
      // The room the path kept about this point of the leg, not the least anywhere along it: else a squeeze at one end
      // lets the leg graze a shoal at the other (J7 4: with his doubt's room, a leg into a cove cut a bank's edge).
      const q = a + Math.round(((b - a) * s) / Math.max(d, 1));
      let here = Infinity;
      for (let u = Math.max(a, q - 2); u <= Math.min(b, q + 2); u++) here = Math.min(here, roomOf(u));
      if ((shoal[k] && !leaves(k)) || far[k]! < Math.min(1, here) || far[k]! < here - 0.5) return null;
      room = Math.min(room, far[k]! * sq);
    }
    const upwind = d > 0 && Math.abs(norm180(wind - (Maths.atan2(r.x - p.x, r.y - p.y) * 180) / Math.PI)) < made;
    if (!upwind) return {};
    const channel = room - CHANNEL_MARGIN;
    return channel >= NARROWEST ? { channel } : null;
  };
  const points: Pt[] = [], channels: (number | undefined)[] = [];
  let a = 0;
  while (a < path.length - 1) {
    let b = path.length - 1;
    let got = leg(a, b);
    while (b > a + 1 && !got) got = leg(a, --b);
    // A leg to beat up whose channel is narrow only near its end (a cove's mouth) is broken where the water narrows:
    // the open water is a leg of its own with the wide channel it has, so he makes long boards there.
    if (got?.channel !== undefined && got.channel < WIDE) {
      for (let c = b - 1; c > a + 1; c--) {
        const open = leg(a, c);
        if (open && (open.channel === undefined || open.channel >= WIDE)) { b = c; got = open; break; }
      }
    }
    points.push(at(b));
    channels.push(got?.channel);
    a = b;
  }
  if (!points.length) { points.push(end); channels.push(undefined); }
  return { points, channels, need };
}

/** The eight neighbours of a square, with the distance to each, in squares. */
const NEIGHBOURS: readonly (readonly [number, number, number])[] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

/** A binary heap of squares by their priority, least first. */
class Heap {
  private keys: number[] = [];
  private pri: number[] = [];
  get size(): number { return this.keys.length; }
  push(k: number, p: number): void {
    const { keys, pri } = this;
    let i = keys.length;
    keys.push(k); pri.push(p);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (pri[up]! <= p) break;
      keys[i] = keys[up]!; pri[i] = pri[up]!;
      i = up;
    }
    keys[i] = k; pri[i] = p;
  }
  pop(): number {
    const { keys, pri } = this;
    const top = keys[0]!;
    const k = keys.pop()!, p = pri.pop()!;
    if (keys.length) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mp = p;
        if (l < keys.length && pri[l]! < mp) { m = l; mp = pri[l]!; }
        if (r < keys.length && pri[r]! < mp) { m = r; mp = pri[r]!; }
        if (m === i) break;
        keys[i] = keys[m]!; pri[i] = pri[m]!;
        i = m;
      }
      keys[i] = k; pri[i] = p;
    }
    return top;
  }
}
