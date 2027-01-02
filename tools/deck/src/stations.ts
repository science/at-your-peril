/**
 * The captain's places on deck and the keys that take him there (the user, 2026-12-10): Alt with
 * W, A, S or D, at any time, since the plain letters begin orders; and the number pad's 8, 4, 5
 * and 6 while the order line is empty, since once something is typed they are digits. Keys are
 * read by their place on the keyboard (`code`), so Option on a Mac, which makes a letter into
 * another character, still works. Page Up and Page Down walk the places in turn.
 *
 * The fifth, the weather shrouds (T119, the user, 2026-12-19): a few ratlines up the weather main shrouds (the
 * mizzen in a ship with one), outboard of her side, where a captain went to see under the topsail's foot. Alt+E or
 * the number pad's 9; a tack or wear brings him down to the weather side of the quarterdeck (`shroudsStep`).
 */

/** In order: larboard and starboard sides of the quarterdeck, the taffrail, the forecastle, the weather shrouds. */
export const STATIONS = [
  "the larboard side of the quarterdeck",
  "the starboard side of the quarterdeck",
  "the taffrail",
  "the forecastle",
  "the weather shrouds",
] as const;

/** The weather shrouds' place in `STATIONS`. */
export const SHROUDS = 4;
/** His feet on the ratlines, above her deck (m), and his eye above his feet. */
const SHROUDS_UP = 3, STANDING_EYE = 1.6;
/** Outboard of her side (m): the shrouds come down to the channels, outside the rail. */
const SHROUDS_OUT = 0.5;
/** The wind must be this far (deg) off the bow and the stern before he takes it to be on the other side. */
const SETTLED = 10;

/** The places on her deck: all but the shrouds. */
export function onDeckPlaces(): number[] {
  return STATIONS.map((_, i) => i).filter((i) => i !== SHROUDS);
}

/** What he is told when he goes to a place. */
export function goWords(station: number): string {
  return station === SHROUDS ? "(You go up into the weather shrouds.)" : `(You go to ${STATIONS[station]}.)`;
}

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
export function stationAt(shape: ShipShape, station: number, eye: number, side: 1 | -1 = 1): { x: number; y: number; z: number } {
  const L = shape.hull.lwl, B = shape.hull.beam;
  const aftMast = Math.min(...shape.masts.map((m) => m.x));
  const quarterdeck = Math.max(-0.44 * L, Math.min(-0.36 * L, aftMast - 0.12 * L));
  const out = (x: number, want: number) => {
    const half = halfBreadthAt(shape.hull.outline, x);
    return Math.max(0, Math.min(want, half - Math.min(INBOARD, 0.6 * half)));
  };
  switch (station) {
    case SHROUDS: {
      // The mizzen's shrouds in a ship with a mizzen fully rigged, else the main's (or her aftmost mast's), a metre
      // abaft the mast where the shrouds come down.
      const mizzen = shape.masts.find((m) => m.id === "mizzen" && m.tops.length >= 3);
      const mast = mizzen ?? shape.masts.find((m) => m.id === "main") ?? shape.masts.reduce((a, b) => (b.x < a.x ? b : a));
      const x = mast.x - 1, r = shape.hull.raised;
      const deck = r && (x < r.aftOf || x > r.foreOf) ? r.deck : shape.hull.deck;
      return { x, y: side * (halfBreadthAt(shape.hull.outline, x) + SHROUDS_OUT), z: deck + SHROUDS_UP + STANDING_EYE };
    }
    case 0: { const y = -out(quarterdeck, 0.3 * B); return { x: quarterdeck, y, z: eyeOverRail(shape, { x: quarterdeck, y }, eye) }; }
    case 2: return { x: -0.47 * L, y: 0, z: eye };
    case 3: return { x: 0.37 * L, y: out(0.37 * L, 0.15 * B), z: (shape.hull.raised?.deck ?? shape.hull.deck) + 1.7 };
    default: { const y = out(quarterdeck, 0.3 * B); return { x: quarterdeck, y, z: eyeOverRail(shape, { x: quarterdeck, y }, eye) }; }
  }
}

/** At the crosstrees (T312): his eye's distance from the mast there, with an arm round it and his head out past the topmast shrouds, which are drawn in to half a yard of it; and at the top below, where the lower shrouds end (m). */
const AT_CROSSTREES = 1.35, AT_TOP = 1.7;

/**
 * His eye on the way aloft and at the crosstrees (body axes): `up` 0 at the foot of the shrouds, 1 at the crosstrees, where it is as high as the rule of sight has it (`masthead`, heights.ts).
 * Up the lower shrouds to the top, then the topmast's; abaft the mainmast, on the side given, and clear of the mast. `side` between the two is his way round the mast from one to the other, abaft it.
 */
export function aloftAt(shape: ShipShape, side: number, up: number, masthead: number): { x: number; y: number; z: number } {
  const m = shape.masts.find((k) => k.id === "main") ?? shape.masts.reduce((a, b) => (b.x < a.x ? b : a)), r = shape.hull.raised, foot = m.x - 1;
  const deck = r && (foot < r.aftOf || foot > r.foreOf) ? r.deck : shape.hull.deck, low = deck + SHROUDS_UP + STANDING_EYE;
  const z = low + (masthead - low) * up, top = m.tops.length >= 3 ? low + 0.55 * (masthead - low) : masthead;
  const from = halfBreadthAt(shape.hull.outline, foot) + SHROUDS_OUT, atTop = top === masthead ? AT_CROSSTREES : AT_TOP;
  const y = z <= top ? from + (atTop - from) * ((z - low) / Math.max(0.1, top - low)) : AT_TOP + (AT_CROSSTREES - AT_TOP) * ((z - top) / (masthead - top));
  return { x: m.x - (z - deck) * Math.tan((m.rake * Math.PI) / 180) - 1 + 0.85 * up - 0.8 * (1 - side * side), y: side * y, z };
}

/** He looks this far round from right ahead or right astern (the sine of it) before he puts his head to the other side of the mast. */
const ROUND = 0.3;
/** The side of the mast that he puts his head to, to see where he looks (deg from her head, starboard positive): the near side to it, so that neither the mast nor its shrouds are before him. */
export const sideFor = (yaw: number, now: 1 | -1): 1 | -1 => { const s = Math.sin((yaw * Math.PI) / 180); return Math.abs(s) < ROUND ? now : s > 0 ? 1 : -1; };

/** The side of the crosstrees that one of the deck's keys takes him to when he is up there: larboard's or starboard's, and none for the others. */
export function aloftSide(station: number): 1 | -1 | null {
  return station === LARBOARD ? -1 : station === STARBOARD ? 1 : null;
}

const LARBOARD = 0, STARBOARD = 1, TAFFRAIL = 2, FORECASTLE = 3;

const ALT_KEYS: Record<string, number> = { KeyW: FORECASTLE, KeyA: LARBOARD, KeyS: TAFFRAIL, KeyD: STARBOARD, KeyE: SHROUDS };
const PAD_KEYS: Record<string, number> = { Numpad8: FORECASTLE, Numpad4: LARBOARD, Numpad5: TAFFRAIL, Numpad6: STARBOARD, Numpad9: SHROUDS };

/** The key for a place, as he is told it: "Alt+A". */
export function stationKey(station: number): string {
  return `Alt+${Object.keys(ALT_KEYS).find((k) => ALT_KEYS[k] === station)!.slice("Key".length)}`;
}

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

/** Where he is, and which shrouds he is in (+1 starboard, −1 larboard; null until the first frame up there). */
export interface InShrouds { station: number; side: 1 | -1 | null; words?: string }

/**
 * Each frame: in the shrouds, he keeps the side he went up on; when she has tacked or worn and the wind is settled on
 * the other side, he comes down to the weather side of the quarterdeck, and is told.
 */
export function shroudsStep(was: { station: number; side: 1 | -1 | null }, apparentAngle: number): InShrouds {
  if (was.station !== SHROUDS) return { station: was.station, side: null };
  const a = Math.abs(apparentAngle), settled = a >= SETTLED && a <= 180 - SETTLED;
  const now: 1 | -1 = apparentAngle >= 0 ? 1 : -1;
  if (was.side === null) return { station: SHROUDS, side: now };
  if (!settled || now === was.side) return { station: SHROUDS, side: was.side };
  const to = weatherSide(apparentAngle);
  return { station: to, side: null, words: `(You come down to ${STATIONS[to]}.)` };
}
