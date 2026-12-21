/**
 * Shot holes seen in a hull (T17; the page only). The captain's frame shows each strike of a ball that
 * he can see, for a few seconds: where it struck (m from our ship), how high, and what (`falls`). The
 * page keeps each strike on a hull, the first time it is seen, in the struck ship's own axes, and draws
 * a hole there for as long as the page is open, or a scar where the ball glanced off. Only a strike the
 * frame marks is kept: the frame marks those within the glass's range, as the glass study reads them (T163).
 */

/** A strike is taken in only within this many seconds of it (s), and one seen again is the same within this (m). */
const FRESH = 1.5, SAME_M = 1.2;

/** A hole in her side: along her (m forward of midships), which side (+1 starboard), and its height above the water (m). */
export interface Hole { x: number; side: 1 | -1; z: number; /** A ball that glanced off: a pale scrape, not a hole (T163). */ scar?: true }

/** A ship as the page has her: her centre (m east, m north of ours), heading (deg), length and breadth (m). */
export interface HullAt { dx: number; dy: number; heading: number; lwl: number; beam: number }

/** A strike in the frame: as `PovFrame.falls` carries it. */
export interface Strike { dx: number; dy: number; age: number; kind: "graze" | "splash" | "strike" | "earth"; part?: string; z?: number; mark?: "hole" | "scar" }

/** Where a strike lies in a ship's own axes, or null if it is not in her hull. */
export function holeAt(p: { dx: number; dy: number; z: number }, s: HullAt): Hole | null {
  const h = (s.heading * Math.PI) / 180, ex = p.dx - s.dx, ey = p.dy - s.dy;
  const along = ex * Math.sin(h) + ey * Math.cos(h), across = ex * Math.cos(h) - ey * Math.sin(h);
  if (Math.abs(along) > s.lwl / 2 + 1 || Math.abs(across) > s.beam / 2 + 2) return null;
  return { x: along, side: across < 0 ? -1 : 1, z: p.z };
}

/** The holes the page has seen, by ship ("own" for ours). */
export class HoleBook {
  /** The most kept for one ship: what one mesh draws (two faces a hole). */
  static readonly MAX = 60;
  private readonly holes = new Map<string, Hole[]>();
  /** Strikes already taken in: when each struck (s) and where in the water (m, by our run). */
  private seen: { t: number; x: number; y: number }[] = [];

  /**
   * Take in a frame's strikes at page time `t` (s, the game's): `own` is our ship's heading and size and
   * how far she has run (m east, m north) since the page began, so a strike seen again in a later frame
   * is known by where it is in the water.
   */
  see(t: number, falls: readonly Strike[], own: { heading: number; lwl: number; beam: number; east: number; north: number }, others: readonly (HullAt & { id: string })[]): void {
    this.seen = this.seen.filter((s) => t - s.t < 2 * FRESH);
    for (const f of falls) {
      // Taken in only while fresh, so the ship struck has not moved on from where she was struck.
      if (f.kind !== "strike" || f.part !== "hull" || f.z === undefined || !f.mark || f.age > FRESH) continue;
      const at = { t: t - f.age, x: f.dx + own.east, y: f.dy + own.north };
      if (this.seen.some((s) => Math.abs(s.t - at.t) < 0.3 && Math.hypot(s.x - at.x, s.y - at.y) < SAME_M)) continue;
      this.seen.push(at);
      const p = { dx: f.dx, dy: f.dy, z: f.z }, scar = f.mark === "scar";
      const marked = (h: Hole): Hole => (scar ? { ...h, scar: true } : h);
      const mine = holeAt(p, { dx: 0, dy: 0, heading: own.heading, lwl: own.lwl, beam: own.beam });
      if (mine) { this.add("own", marked(mine)); continue; }
      let best: { id: string; hole: Hole; d: number } | null = null;
      for (const s of others) {
        const hole = holeAt(p, s);
        const d = Math.hypot(f.dx - s.dx, f.dy - s.dy);
        if (hole && (!best || d < best.d)) best = { id: s.id, hole, d };
      }
      if (best) this.add(best.id, marked(best.hole));
    }
  }

  of(id: string): Hole[] { return this.holes.get(id) ?? []; }

  clear(): void { this.holes.clear(); this.seen = []; }

  private add(id: string, h: Hole): void {
    const list = this.holes.get(id) ?? [];
    if (list.length >= HoleBook.MAX) return;
    list.push(h);
    this.holes.set(id, list);
  }
}
