/**
 * Which ship fired a ball, and from which gun (docs/design/the-naval-view.md). The captain's frame gives only where the balls in flight are
 * seen, and a ball goes two hundred metres between one frame and the next. Two sightings give its track; the ship that lies behind it on
 * that track fired it, and so long ago as it has been flying. Pure.
 *
 * At close range a ball lands before it can be seen twice, or at all. Then our own fire is told by which of our guns' crews go back to
 * loading, and hers by what it strikes: the ship on whose line to us the balls lie.
 */
export interface Ball { dx: number; dy: number }
export interface Firer { id: string; dx: number; dy: number; heading: number; length: number; guns: { id?: string; x: number; y: number; z: number; side: "larboard" | "starboard"; length: number; bore: number }[] }
export interface Fired { ship: string; t: number; /** The muzzle: metres east, north and up of our own ship. */ east: number; north: number; up: number; /** The way it points. */ de: number; dn: number; bore: number; /** If it will go by close to us: when, where it is then (m east and north of us) and how far off. */ pass?: { t: number; east: number; north: number; off: number } }

/** Balls seen at `t0` and again at `t1`, matched up, and the shots they came from. */
export function firedBy(first: readonly Ball[], t0: number, second: readonly Ball[], t1: number, ships: readonly Firer[], lost?: Ball[]): Fired[] {
  const out: Fired[] = [], used = new Set<number>(), count = new Map<string, number>(), dt = t1 - t0;
  if (dt <= 0) return out;
  for (const b of first) {
    let best = -1, bd = 420 * dt;
    second.forEach((c, i) => { const d = Math.hypot(c.dx - b.dx, c.dy - b.dy); if (!used.has(i) && d < bd && d > 2) { bd = d; best = i; } });
    if (best < 0) { lost?.push(b); continue; }
    used.add(best);
    const c = second[best]!, ve = (c.dx - b.dx) / bd, vn = (c.dy - b.dy) / bd;
    let from: Firer | null = null, least = 60, back = 0;
    for (const s of ships) {
      const along = (b.dx - s.dx) * ve + (b.dy - s.dy) * vn, off = Math.abs((b.dx - s.dx) * vn - (b.dy - s.dy) * ve);
      // Behind it on its track, and no further than a ball goes before it is seen.
      if (along < -4 || along > 700) continue;
      const cost = off + along * 0.02;
      if (off < s.length && cost < least) { least = cost; from = s; back = along; }
    }
    if (!from) continue;
    const h = (from.heading * Math.PI) / 180, k = ve * Math.cos(h) - vn * Math.sin(h) >= 0 ? 1 : -1, side = k > 0 ? "starboard" : "larboard", key = `${from.id}:${side}`;
    const guns = from.guns.filter((g) => g.side === side), n = count.get(key) ?? 0, g = guns[n % Math.max(1, guns.length)];
    count.set(key, n + 1);
    const x = g?.x ?? 0, y = g ? Math.abs(g.y) + g.length * 0.8 : 5;
    // Where on its track it is nearest to us, if that is still to come, and soon enough that it cannot have fallen short.
    const v = bd / dt, ahead = -(c.dx * ve + c.dy * vn), east = c.dx + ve * ahead, north = c.dy + vn * ahead, off = Math.hypot(east, north), pass = from.id !== "own" && off < 25 && ahead > -v * dt && ahead < 160 ? { t: t1 + ahead / v, east, north, off } : null;
    out.push({ ...(pass ? { pass } : {}), ship: from.id, t: t0 - Math.min(1.2, back / Math.max(150, bd / dt)), east: from.dx + Math.sin(h) * x + Math.cos(h) * y * k, north: from.dy + Math.cos(h) * x - Math.sin(h) * y * k, up: g?.z ?? 2, de: Math.cos(h) * k, dn: -Math.sin(h) * k, bore: g?.bore ?? 0.1 });
  }
  return out;
}

/** A gun of a ship's going off: its muzzle and the way it points. */
function muzzle(s: Firer, g: Firer["guns"][number], t: number): Fired {
  const h = (s.heading * Math.PI) / 180, k = g.side === "starboard" ? 1 : -1, y = Math.abs(g.y) + g.length * 0.8;
  return { ship: s.id, t, east: s.dx + Math.sin(h) * g.x + Math.cos(h) * y * k, north: s.dy + Math.cos(h) * g.x - Math.sin(h) * y * k, up: g.z, de: Math.cos(h) * k, dn: -Math.sin(h) * k, bore: g.bore };
}

/** Our own guns fired: those whose crews have just gone back to loading them. */
export function ourFire(ids: readonly string[], own: Firer, t: number): Fired[] { return own.guns.filter((g) => g.id !== undefined && ids.includes(g.id)).map((g) => muzzle(own, g, t)); }

/** Fire at us from so near that its balls were seen once (`balls`), or only where they struck us (`struck`). */
export function firedClose(balls: readonly Ball[], struck: readonly Ball[], t: number, ships: readonly Firer[]): Fired[] {
  const marks = balls.length ? balls : struck; if (!marks.length) return [];
  const at = { dx: marks.reduce((s, m) => s + m.dx, 0) / marks.length, dy: marks.reduce((s, m) => s + m.dy, 0) / marks.length };
  let from: Firer | null = null, least = Infinity;
  for (const s of ships) {
    const l = Math.hypot(s.dx, s.dy); if (s.id === "own" || l < 1 || l > 450 || !s.guns.length) continue;
    const along = -((at.dx - s.dx) * s.dx + (at.dy - s.dy) * s.dy) / l, off = Math.abs((at.dx - s.dx) * s.dy - (at.dy - s.dy) * s.dx) / l;
    // Her guns bear on us only if we are well out on her beam.
    const h = (s.heading * Math.PI) / 180, beam = Math.abs(s.dx * Math.cos(h) - s.dy * Math.sin(h)) / l;
    if (along < 0 || along > l + 40 || beam < 0.55) continue;
    const cost = off + l * 0.05; if (off < 30 && cost < least) { least = cost; from = s; }
  }
  if (!from) return [];
  const h = (from.heading * Math.PI) / 180, side = -from.dx * Math.cos(h) + from.dy * Math.sin(h) >= 0 ? "starboard" : "larboard", guns = from.guns.filter((g) => g.side === side), n = Math.min(guns.length, balls.length || Math.ceil(struck.length / 2));
  return Array.from({ length: n }, (_, i) => muzzle(from, guns[Math.floor((i * guns.length) / n)]!, t));
}
