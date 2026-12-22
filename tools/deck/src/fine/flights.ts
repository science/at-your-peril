/**
 * Balls in flight (docs/design/the-naval-view.md). The frame gives where a ball was seen, twice a second; drawn there it hangs in the air for
 * half a second, and at half a cable it is upon us before the smoke of its gun has been shown. So a ball leaves its muzzle with the flash and
 * flies down the line it was seen on, as far as it was last seen, or to where it struck. Pure but for what it remembers.
 */
import type { Fired } from "./fired.ts";

export interface Seen { dx: number; dy: number; z: number }
export interface Fell { dx: number; dy: number; z?: number; kind: string; age: number }
/** How fast it goes (m/s), how long one is remembered (s), and how much further than its last sighting it may be drawn (s of flight). */
const SPEED = 400, KEPT = 3, ON = 0.3;

interface Flight { t: number; gun: Fired; de: number; dn: number; rise: number; reach: number; ends: number | null }

export class Flights {
  private flying: Flight[] = []; private told: { t: number; shot: readonly Seen[]; falls: readonly Fell[] }[] = [];

  /** A frame's balls, and what fell. */
  note(t: number, shot: readonly Seen[], falls: readonly Fell[]): void {
    if (this.told.length && t < this.told.at(-1)!.t) this.clear();
    const x = { t, shot, falls: falls.filter((f) => f.age < 0.6) }; this.told = [...this.told.filter((o) => o.t > t - KEPT), x]; this.match(x, this.flying);
  }

  /** A gun goes off at `t`, by the picture's time. */
  launch(gun: Fired, t: number): void {
    const f: Flight = { t, gun, de: gun.de, dn: gun.dn, rise: 0, reach: 0, ends: null };
    this.flying.push(f); for (const x of this.told) if (x.t >= gun.t - 0.6) this.match(x, this.flying.filter((o) => o.t === t));
  }

  /** Each sighting to the flight whose line it lies nearest, if it lies near one and is further on. */
  private match(x: { t: number; shot: readonly Seen[]; falls: readonly Fell[] }, flying: readonly Flight[]): void {
    const used = new Set<Flight>();
    const give = (s: { dx: number; dy: number; z?: number }, struck: boolean) => {
      let best: Flight | null = null, least = 1, far = 0;
      for (const f of flying) {
        if (used.has(f) || f.ends !== null || x.t < f.gun.t - 0.6 || x.t > f.t + KEPT) continue;
        const e = s.dx - f.gun.east, n = s.dy - f.gun.north, along = e * f.de + n * f.dn, off = Math.abs(e * f.dn - n * f.de) / (8 + 0.30 * Math.max(0, along));
        if (along > f.reach && off < least) { least = off; best = f; far = Math.hypot(e, n); }
      }
      if (!best) return;
      used.add(best); best.de = (s.dx - best.gun.east) / far; best.dn = (s.dy - best.gun.north) / far; best.reach = far;
      if (s.z !== undefined) best.rise = (s.z - best.gun.up) / far;
      if (struck) best.ends = far;
    };
    for (const s of x.shot) give(s, false);
    for (const s of x.falls) if (s.kind !== "graze") give(s, true);
  }

  /** Where each ball is at `t`. */
  at(t: number): (Seen & { de: number; dn: number })[] {
    this.flying = this.flying.filter((f) => t - f.t < KEPT && t > f.t - KEPT);
    return this.flying.flatMap((f) => {
      const d = (t - f.t) * SPEED, last = f.ends ?? Math.max(f.reach, SPEED * 0.2) + SPEED * ON;
      return d < 0 || d > last ? [] : [{ dx: f.gun.east + f.de * d, dy: f.gun.north + f.dn * d, z: f.gun.up + f.rise * d, de: f.de, dn: f.dn }];
    });
  }

  clear(): void { this.flying = []; this.told = []; }
}
