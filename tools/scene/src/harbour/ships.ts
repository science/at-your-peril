/**
 * The ships he can point at from the inn's window, or find in the glass (T208): which way each lies from his eye, in the room's own axes (x right,
 * y out of the window, z up), and how wide she is seen. Arithmetic from the timetable alone: tested in test/scene/ships.test.ts.
 */
import { DROP } from "./place.ts";
import { along, harbourAt, LENGTH, type HarbourWord } from "./timetable.ts";

type Way = readonly [number, number, number];
/** The harbour's name for each, and the talk's; and how high her middle is above the water (m), and how high she stands. */
const NAMED: Record<string, { id: "flagship" | "sloop" | "hulk"; middle: number; tall: number }> = { flagship: { id: "flagship", middle: 24, tall: 27 }, pelican: { id: "sloop", middle: 9, tall: 13 }, sheerhulk: { id: "hulk", middle: 15, tall: 19 } };
export interface Seen { id: "flagship" | "sloop" | "hulk"; way: [number, number, number]; /** Half her length and half her height as they are seen (radians). */ wide: number; high: number }

/** The way from an eye in the room to a place in the harbour: `a` m right, `d` m out, `up` m above the water. */
export function wayOf(a: number, d: number, up: number, eye: Way): [number, number, number] {
  const v = [a - eye[0], d - eye[1], up - DROP - eye[2]], l = Math.hypot(...v);
  return [v[0]! / l, v[1]! / l, v[2]! / l];
}
export function shipsAt(word: HarbourWord, seconds: number, eye: Way): Seen[] {
  return harbourAt(word, seconds).flatMap((v) => {
    const n = NAMED[v.id];
    if (!n) return [];
    // End on she is as wide as her beam and her yards.
    const far = Math.hypot(v.a, v.d), h = along(v.heading), over = Math.abs((h.a * v.d - h.d * v.a) / far), half = (LENGTH[v.kind] / 2) * Math.max(0.3, over);
    return [{ id: n.id, way: wayOf(v.a, v.d, n.middle, eye), wide: half / far, high: n.tall / far }];
  });
}
/** The ship that lies along a way of looking, with a little to spare round her; the nearest to it, if there are two. */
export function shipAt(word: HarbourWord, seconds: number, eye: Way, way: Way, spare = 0.006): Seen["id"] | null {
  let best: Seen["id"] | null = null, least = 1;
  const turn = (w: Way) => Math.atan2(w[0], w[1]), rise = (w: Way) => Math.atan2(w[2], Math.hypot(w[0], w[1]));
  for (const s of shipsAt(word, seconds, eye)) {
    const off = Math.max(Math.abs(turn(way) - turn(s.way)) / (s.wide + spare), Math.abs(rise(way) - rise(s.way)) / (s.high + spare));
    if (off < least) { least = off; best = s.id; }
  }
  return best;
}
