/**
 * The light of the sky (docs/design/night-and-boats.md, model 2): how bright it is at a place and a moment, from
 * the sun through the twilights, the moon by her phase and height, and the stars, as illuminance in lux; and how
 * far off a ship can be made out in that light (model 3). Pure functions of a place and a moment.
 *
 * The figures are ESTIMATE, from standard photometry: full daylight is thousands of lux; the sun on the horizon
 * about 400; the end of civil twilight (the sun 6 degrees down) about 3; the end of nautical twilight (12 down)
 * about a hundredth; a full moon high in a clear sky about a quarter; a clear starlit night about a thousandth.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { moonEcliptic, phaseOf, seenFrom, skyPlace, sunEcliptic } from "../core/sky.ts";
import type { LatLon } from "../core/geo.ts";

export interface SkyLight {
  /** Illuminance on the sea (lux). */
  lux: number;
  /** The sun's altitude (degrees). */
  sun: number;
  /** The moon's altitude and true bearing (degrees), and her lit fraction. */
  moon: { altitude: number; bearing: number; fraction: number };
}

/** The sun's light by its altitude: (altitude in degrees, log10 lux) between which it is blended. */
const SUN: readonly [number, number][] = [[-18, -4], [-12, -2.1], [-6, 0.48], [0, 2.6], [10, 4]];
/** A full moon at the zenith (lux), and the light of the stars and the air's glow on a clear night (lux). */
export const FULL_MOON_LUX = 0.3;
export const STARLIGHT_LUX = 0.001;
/** An overcast sky lets through this share of the moon's and the stars' light. */
export const OVERCAST = 0.2;

/** Blends a table of (x, y) pairs at x, holding the ends. */
function blend(table: readonly [number, number][], x: number): number {
  if (x <= table[0]![0]) return table[0]![1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i]!, [x0, y0] = table[i - 1]!;
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return table[table.length - 1]![1];
}

function sunLux(altitude: number): number {
  return altitude < -18 ? 0 : Maths.pow(10, blend(SUN, altitude));
}

/**
 * The moon's light: a full moon's at the zenith, dimmed by her phase as her brightness falls off (the magnitude's
 * phase law, 0.026 a degree of phase angle and the fourth-power term: a half moon gives about a tenth of a full
 * one's light) and by her height, as the sine of her altitude.
 */
function moonLux(altitude: number, fraction: number): number {
  if (altitude <= 0) return 0;
  const i = (Maths.acos(2 * fraction - 1) * 180) / Math.PI;
  const dim = Maths.pow(10, -0.4 * (0.026 * i + 4e-9 * Maths.pow(i, 4)));
  return FULL_MOON_LUX * dim * Maths.sin((altitude * Math.PI) / 180);
}

/** The light of the sky at a place and a moment (Unix ms); an overcast sky lets through a fifth of the moon and stars. */
export function skyLight(place: LatLon, ms: number, overcast = false): SkyLight {
  // Each body's place on the ecliptic worked out once, for where it stands and for the moon's phase: the moon's is the cost of it.
  const sunAt = sunEcliptic(ms), moonAt = moonEcliptic(ms);
  const sun = seenFrom(sunAt, ms, place).altitude;
  const m = seenFrom(moonAt, ms, place);
  const { fraction } = phaseOf(moonAt, sunAt);
  const veil = overcast ? OVERCAST : 1;
  return { lux: sunLux(sun) + veil * (moonLux(m.altitude, fraction) + STARLIGHT_LUX), sun, moon: { altitude: m.altitude, bearing: m.bearing, fraction } };
}

/**
 * The light of the sky alone (lux), as `skyLight` gives it, sparing the moon's place while the sun is no more than
 * civil twilight's 6 degrees down: its light alone is then above `DAYLIGHT_LUX`, and sight is not limited by it.
 */
export function luxAt(place: LatLon, ms: number, overcast = false): number {
  const sun = skyPlace("sun", ms, place).altitude;
  return sun >= -6 ? sunLux(sun) : skyLight(place, ms, overcast).lux;
}

/** Light at or above this (lux, the end of civil twilight) puts no limit on sight beyond the day's air. */
export const DAYLIGHT_LUX = 3;

/** How far a ship can be made out by the light (nm), by log10 of the light (ESTIMATE; the plan's "Decided here" 1). */
const NIGHT_RANGE: readonly [number, number][] = [[-4, 0.3], [-3, 0.6], [-1.7, 1.25], [-0.6, 2.5], [Maths.log10(DAYLIGHT_LUX), 6]];

/** A small thing (a boat) is made out at this share of a ship's night range. */
export const SMALL_AT_NIGHT = 0.25;

/** How far off a ship can be made out in this light (m); Infinity in daylight and civil twilight. */
export function nightRange(lux: number): number {
  return lux >= DAYLIGHT_LUX ? Infinity : blend(NIGHT_RANGE, Maths.log10(Math.max(lux, 1e-6))) * NAUTICAL_MILE;
}

/** Whether lights can be seen at all: the sky darker than civil twilight's end. */
export function lightsShow(lux: number): boolean {
  return lux < DAYLIGHT_LUX;
}
