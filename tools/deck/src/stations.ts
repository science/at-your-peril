/**
 * The captain's places on deck and the keys that take him there (the user, 2026-12-10): Alt with
 * W, A, S or D, at any time, since the plain letters begin orders; and the number pad's 8, 4, 5
 * and 6 while the order line is empty, since once something is typed they are digits. Keys are
 * read by their place on the keyboard (`code`), so Option on a Mac, which makes a letter into
 * another character, still works. Page Up and Page Down walk the four places in turn.
 */

/** In order: larboard and starboard sides of the quarterdeck, the taffrail, the forecastle. */
export const STATIONS = [
  "the larboard side of the quarterdeck",
  "the starboard side of the quarterdeck",
  "the taffrail",
  "the forecastle",
] as const;

import type { ShipShape } from "../../../src/ship/shape.ts";
import { halfBreadthAt } from "../../../src/core/shapes.ts";
import { eyeOverRail } from "./rail.ts";

/** How far inboard of her side the captain stands, at least (m): clear of the rail and the nettings, so the sea shows over them; in a narrow vessel, three fifths of her half-breadth there. */
const INBOARD = 1.8;

/**
 * Where the captain's eye is at a place (body axes: x forward, y starboard, z up), from her shape and
 * her height of eye on the quarterdeck: on the quarterdeck abaft the aftmost mast, at the taffrail,
 * or on the forecastle. On her quarterdeck's sides he stands a third of the way out, but never nearer
 * her side than `INBOARD`: her quarter is narrow where her stern draws in.
 */
export function stationAt(shape: ShipShape, station: number, eye: number): { x: number; y: number; z: number } {
  const L = shape.hull.lwl, B = shape.hull.beam;
  const aftMast = Math.min(...shape.masts.map((m) => m.x));
  const quarterdeck = Math.max(-0.44 * L, Math.min(-0.36 * L, aftMast - 0.12 * L));
  const out = (x: number, want: number) => {
    const half = halfBreadthAt(shape.hull.outline, x);
    return Math.max(0, Math.min(want, half - Math.min(INBOARD, 0.6 * half)));
  };
  switch (station) {
    case 0: { const y = -out(quarterdeck, 0.3 * B); return { x: quarterdeck, y, z: eyeOverRail(shape, { x: quarterdeck, y }, eye) }; }
    case 2: return { x: -0.47 * L, y: 0, z: eye };
    case 3: return { x: 0.37 * L, y: out(0.37 * L, 0.15 * B), z: (shape.hull.raised?.deck ?? shape.hull.deck) + 1.7 };
    default: { const y = out(quarterdeck, 0.3 * B); return { x: quarterdeck, y, z: eyeOverRail(shape, { x: quarterdeck, y }, eye) }; }
  }
}

const LARBOARD = 0, STARBOARD = 1, TAFFRAIL = 2, FORECASTLE = 3;

const ALT_KEYS: Record<string, number> = { KeyW: FORECASTLE, KeyA: LARBOARD, KeyS: TAFFRAIL, KeyD: STARBOARD };
const PAD_KEYS: Record<string, number> = { Numpad8: FORECASTLE, Numpad4: LARBOARD, Numpad5: TAFFRAIL, Numpad6: STARBOARD };

export interface KeyLike { code: string; altKey: boolean; ctrlKey: boolean; metaKey: boolean }

/** The place a key takes him to, or null if the key is not one of them (or belongs to the order line). */
export function stationForKey(e: KeyLike, orderLineEmpty: boolean): number | null {
  if (e.ctrlKey || e.metaKey) return null;
  if (e.altKey) return ALT_KEYS[e.code] ?? null;
  if (orderLineEmpty) return PAD_KEYS[e.code] ?? null;
  return null;
}

/** The weather side of her quarterdeck, where he starts: the side the wind is on (apparent angle, + starboard). */
export function weatherSide(apparentAngle: number): number {
  return apparentAngle >= 0 ? STARBOARD : LARBOARD;
}

/** The next place in turn, forward (+1) or back (−1), for Page Down and Page Up. */
export function nextStation(station: number, by: 1 | -1): number {
  return (station + by + STATIONS.length) % STATIONS.length;
}
