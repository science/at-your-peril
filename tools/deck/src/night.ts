/**
 * The quarterdeck at night (night-and-boats.md, model 10): how much daylight there is by the light of the sky, and
 * where the sun stands in the scene. Pure: tested in test/deck. The page darkens its sky, sea and lights by the
 * first and turns its sun by the second; lights are drawn as points (main.ts).
 */
import type { P3 } from "./geometry.ts";
import { rangeWords } from "../../../src/core/distance.ts";

/** Below this the sky is as dark as it is drawn (lux, starlight); at and above this it is full day (an overcast noon's light is far more). */
const NIGHT_LUX = 0.001, DAY_LUX = 400;

/**
 * How fast the drawn light falls away through the twilight, as a power of the log of the light (the night playthrough,
 * 2026-12-18): by the log alone the sun 7 degrees down drew half a day, and the deck looked like an afternoon.
 */
const TWILIGHT_POWER = 2.5;

/** How much of the day's light the page draws (0 to 1), by the log of the sky's light: 0 under starlight, 1 by day. */
export function daylight(lux: number): number {
  const f = (Math.log10(Math.max(lux, 1e-9)) - Math.log10(NIGHT_LUX)) / (Math.log10(DAY_LUX) - Math.log10(NIGHT_LUX));
  return Math.max(0, Math.min(1, f)) ** TWILIGHT_POWER;
}

/** The share of their own pale glow the sails keep on a dark night: canvas shows faintly against the sky, no more. */
export const SAIL_NIGHT = 0.15;

/** The sails' own glow (0 to 1, of their day's), by how much of the day's light there is. */
export function sailGlow(day: number): number {
  return SAIL_NIGHT + (1 - SAIL_NIGHT) * Math.max(0, Math.min(1, day));
}

/** The daylight (0 to 1, `daylight`) at which a boat needs no help to be seen: about a good moon's. */
const SMALL_HELPED = 0.12;
/** Down to this much of the game's own measure of her (`air`) she is drawn whole. */
const SMALL_WHOLE = 0.2;

/**
 * How a boat or a mark is drawn by night (T221; the user's UAT, 2026-12-25: the cutter ten metres off, "I couldn't see her at all").
 * Seen from a deck she has the dark water behind her and not the sky, and the page drew the two equally black. `lift`: how much of the
 * starlight on her she is given back, 1 on a dark night and 0 by day or a good moon. `seen`: how much of her is drawn over what is
 * behind her, by the frame's `air`: whole near at hand, and nothing where the watch lose her.
 */
export function smallAtNight(day: number, air: number): { lift: number; seen: number } {
  const k = Math.max(0, Math.min(1, day / SMALL_HELPED)), lift = 1 - k * k * (3 - 2 * k);
  return { lift, seen: 1 + (Math.min(1, Math.sqrt(Math.max(0, air) / SMALL_WHOLE)) - 1) * lift };
}

/**
 * Whether a point of the moon's face is lit (1) or dark (0): the point at (x, y) on her disc, in her radii, x to the
 * right of the picture and y up, looking toward her along `toMoon`; lit where her sphere there faces the sun. The sky's
 * shader (sea.ts) draws her by the same rule, so her phase and the side it is on come from where the sun is.
 */
export function moonLit(x: number, y: number, toMoon: P3, toSun: P3): number {
  const r2 = x * x + y * y;
  if (r2 >= 1) return 0;
  const [mx, my, mz] = toMoon;
  // Right of the picture: toMoon crossed with up, laid level; up the picture: right crossed with toMoon.
  let ex = -mz, ez = mx;
  const el = Math.hypot(ex, ez) || 1;
  ex /= el; ez /= el;
  const ux = 0 * mz - ez * my, uy = ez * mx - ex * mz, uz = ex * my - 0 * mx;
  const z = Math.sqrt(1 - r2);
  // Her surface's outward normal there, toward the eye.
  const n = [x * ex + y * ux - z * mx, y * uy - z * my, x * ez + y * uz - z * mz];
  return n[0]! * toSun[0] + n[1]! * toSun[1] + n[2]! * toSun[2] > 0 ? 1 : 0;
}

/** Toward a body at this bearing (deg true) and altitude (deg), in the scene (x east, y up, z south), a unit vector. */
export function skyVector(bearing: number, altitude: number): P3 {
  const b = (bearing * Math.PI) / 180, a = (altitude * Math.PI) / 180;
  return [Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)];
}

/** The sun's strength on the scene (0 to 1): nothing below the horizon, rising to full by 8 degrees up. */
export function sunStrength(altitude: number): number {
  return Math.max(0, Math.min(1, altitude / 8));
}

/**
 * Where a light ashore is drawn: on the line from the eye to it, and short of the land. Whether he sees it is the game's to say (the frame has only those
 * that he does), and the drawn land, coarser than the game's, hid a lantern carried a yard above the path.
 */
export function shortOfLand(eye: P3, light: P3): P3 {
  const k = 0.4;
  return [eye[0] + (light[0] - eye[0]) * k, eye[1] + (light[1] - eye[1]) * k, eye[2] + (light[2] - eye[2]) * k];
}

/** A light this near a thing on the picture is hers (m). */
const SAME_PLACE = 30;

/** A light as the frame gives it: named as the ship knows it, with its range as judged when there is one. */
export interface LightSeen { kind: "ship" | "lantern"; dx: number; dy: number; height: number; name: string; id?: string; range?: number | null }

/**
 * The labels for the lights (the user's UAT, 2026-12-17: knowledge, not sight): each light named as the ship knows it,
 * "a light" when she cannot say whose, with its range as the deck judges it. A light where the picture already names a
 * thing (a vessel seen by her hull or her light: the frame names her) is not named twice.
 */
export function lightLabels(lights: readonly LightSeen[], things: readonly { dx: number; dy: number }[], within = SAME_PLACE): { key: string; name: string; words: string; light: LightSeen }[] {
  const out: { key: string; name: string; words: string; light: LightSeen }[] = [];
  lights.forEach((l, i) => {
    if (l.id && out.some((o) => o.light.id === l.id)) return; // lanterns together have one name between them
    if (things.some((t) => Math.hypot(t.dx - l.dx, t.dy - l.dy) <= within)) return;
    out.push({ key: `light:${l.id ?? `${l.kind}-${i}`}`, name: l.name, words: l.range ? rangeWords(l.range) : "", light: l });
  });
  return out;
}
