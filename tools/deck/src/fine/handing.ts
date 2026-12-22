/**
 * Another ship's sail coming in (docs/design/the-naval-view.md): the frame says which of her sails are set and nothing between, so all of it
 * was gone from one picture to the next as she struck. A sail just taken in hangs in its gear, not set and not yet furled, until her people
 * have it in hand. It shows no more than the frame says: that the sail is not set. Pure but for what it remembers.
 */
const FIRST = 9, SPREAD = 22, LEAP = 20;

export class Handing {
  private set: ReadonlySet<string> | null = null; private t = 0; private readonly from = new Map<string, number>();

  /** Which of her sails hang in their gear at `t` (s), when `set` are set. */
  inGear(set: readonly string[], t: number): string[] {
    if (this.set && (t < this.t || t - this.t > LEAP)) { this.set = null; this.from.clear(); }
    const now = new Set(set);
    if (this.set) for (const s of this.set) if (!now.has(s)) this.from.set(s, t);
    this.set = now; this.t = t;
    for (const [s, at] of this.from) if (now.has(s) || t - at > long(s)) this.from.delete(s);
    return [...this.from.keys()];
  }
}

/** How long her people take to furl it (s): each sail its own time, always the same. */
function long(sail: string): number { let h = 7; for (let i = 0; i < sail.length; i++) h = (h * 31 + sail.charCodeAt(i)) % 997; return FIRST + SPREAD * (h / 997); }

type P3 = [number, number, number];
/**
 * The shape of a sail in its gear (ship3d.ts draws today's from its foot, standing up with nothing to hold it): a square sail hangs from its
 * own yard, its clews hauled up and in to the quarters; one with a gaff is brailed in to its mast; a jib is down its stay, in a heap along the bowsprit,
 * which goes down by `steeve` for each metre aft.
 */
export function clewed(points: readonly P3[], kind: "square" | "studding" | "fore-aft", steeve = 0.38): P3[] {
  const zs = points.map((p) => p[2]), lo = Math.min(...zs), hi = Math.max(...zs), mid = (lo + hi) / 2;
  if (kind !== "fore-aft") return points.map(([x, y, z]): P3 => (z > mid ? [x, y, z] : [x, y * 0.42, hi - (hi - z) * 0.30]));
  if (points.length < 4) {
    // Run down its stay: the hanks in a heap at the tack, and the foot gathered in under the bowsprit, which goes down as it goes aft.
    const [tack, head, clew] = points as [P3, P3, P3], foot = (tack[0] - clew[0]) * 0.36;
    return [[...tack], [tack[0] + (head[0] - tack[0]) * 0.09, tack[1], tack[2] + (head[2] - tack[2]) * 0.09], [tack[0] - foot, clew[1], tack[2] - steeve * Math.abs(foot)]];
  }
  const luff = Math.max(...points.map((p) => p[0]));
  return points.map(([x, y, z]): P3 => [luff + (x - luff) * 0.22, y, z]);
}
