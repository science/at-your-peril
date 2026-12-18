/**
 * The quarterdeck at night (night-and-boats.md, model 10): how much daylight there is by the light of the sky, and
 * where the sun stands in the scene. Pure: tested in test/deck. The page darkens its sky, sea and lights by the
 * first and turns its sun by the second; lights are drawn as points (main.ts).
 */
import type { P3 } from "./geometry.ts";
import { rangeWords } from "../../../src/core/distance.ts";

/** Below this the sky is as dark as it is drawn (lux, starlight); at and above this it is full day (an overcast noon's light is far more). */
const NIGHT_LUX = 0.001, DAY_LUX = 400;

/** How much of the day's light the page draws (0 to 1), by the log of the sky's light: 0 under starlight, 1 by day. */
export function daylight(lux: number): number {
  const f = (Math.log10(Math.max(lux, 1e-9)) - Math.log10(NIGHT_LUX)) / (Math.log10(DAY_LUX) - Math.log10(NIGHT_LUX));
  return Math.max(0, Math.min(1, f));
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
    if (things.some((t) => Math.hypot(t.dx - l.dx, t.dy - l.dy) <= within)) return;
    out.push({ key: `light:${l.id ?? `${l.kind}-${i}`}`, name: l.name, words: l.range ? rangeWords(l.range) : "", light: l });
  });
  return out;
}
