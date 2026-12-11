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
