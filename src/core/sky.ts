/**
 * The sun and the moon (docs/design/night-and-boats.md, model 1): where each stands in the sky at a moment and
 * a place, how much of the moon is lit, and when each rises and sets. Pure functions of a moment, given as Unix
 * milliseconds by Greenwich (a world's `epoch` plus its game time), and of a latitude and longitude.
 *
 * The positions are Meeus's low-precision series (Astronomical Algorithms, 2nd ed., 1998): the sun by chapter 25
 * (within about a hundredth of a degree), the moon by chapter 47 truncated to its larger terms (within a few
 * hundredths of a degree in longitude, enough to place her rising within a minute or two). Dynamical time is
 * taken as universal time: in 1796 they differed by some seventeen seconds.
 */
import * as Maths from "./maths.ts";
import type { LatLon } from "./geo.ts";

const RAD = Math.PI / 180;
const norm = (deg: number): number => ((deg % 360) + 360) % 360;
const sin = (deg: number): number => Maths.sin(deg * RAD);
const cos = (deg: number): number => Maths.cos(deg * RAD);

export type Body = "sun" | "moon";

/** A body's place on the ecliptic (degrees) and its distance from the earth's centre (km). */
export interface Ecliptic { lon: number; lat: number; km: number }

/** The Julian day of a moment given as Unix milliseconds. */
export function julianDay(ms: number): number {
  return ms / 86_400_000 + 2440587.5;
}

/** Julian centuries since J2000.0. */
function centuries(ms: number): number {
  return (julianDay(ms) - 2451545) / 36525;
}

/** The sun's apparent place (Meeus, chapter 25, the lower accuracy). */
export function sunEcliptic(ms: number): Ecliptic {
  const T = centuries(ms);
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  const omega = 125.04 - 1934.136 * T;
  const e = 0.016708634 - 0.000042037 * T;
  const v = M + C;
  const au = (1.000001018 * (1 - e * e)) / (1 + e * cos(v));
  return { lon: norm(L0 + C - 0.00569 - 0.00478 * sin(omega)), lat: 0, km: au * 149_597_870.7 };
}

/** The moon's larger periodic terms in longitude and distance: multiples of D, M, M', F; Σl (1e-6 deg); Σr (1e-3 km). */
const LR: readonly [number, number, number, number, number, number][] = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403],
  [0, 1, -2, 0, -2689, -7003], [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056],
  [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884],
];

/** The moon's larger terms in latitude: multiples of D, M, M', F; Σb (1e-6 deg). */
const B: readonly [number, number, number, number, number][] = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
];

/** The moon's geocentric place (Meeus, chapter 47, its larger terms). */
export function moonEcliptic(ms: number): Ecliptic {
  const T = centuries(ms);
  const Lp = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T, A3 = 313.45 + 481266.484 * T;
  let l = 0, r = 0, b = 0;
  for (const [d, m, mp, f, sl, sr] of LR) {
    const arg = d * D + m * M + mp * Mp + f * F;
    const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    l += sl * e * sin(arg);
    r += sr * e * cos(arg);
  }
  for (const [d, m, mp, f, sb] of B) {
    const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    b += sb * e * sin(d * D + m * M + mp * Mp + f * F);
  }
  l += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
  b += -2235 * sin(Lp) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(Lp - Mp) - 115 * sin(Lp + Mp);
  return { lon: norm(Lp + l / 1e6), lat: b / 1e6, km: 385000.56 + r / 1000 };
}

/** The obliquity of the ecliptic (degrees). */
function obliquity(ms: number): number {
  return 23.439291 - 0.0130042 * centuries(ms);
}

/** A body's right ascension and declination (degrees). */
export function equatorial(e: Ecliptic, ms: number): { ra: number; dec: number } {
  const eps = obliquity(ms);
  const ra = Maths.atan2(sin(e.lon) * cos(eps) - Maths.tan(e.lat * RAD) * sin(eps), cos(e.lon)) / RAD;
  const dec = Maths.asin(sin(e.lat) * cos(eps) + cos(e.lat) * sin(eps) * sin(e.lon)) / RAD;
  return { ra: norm(ra), dec };
}

/** Greenwich mean sidereal time (degrees; Meeus 12.4). */
export function siderealTime(ms: number): number {
  const jd = julianDay(ms), T = (jd - 2451545) / 36525;
  return norm(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - (T * T * T) / 38_710_000);
}

const EARTH_KM = 6378.14;

export function eclipticOf(body: Body, ms: number): Ecliptic {
  return body === "sun" ? sunEcliptic(ms) : moonEcliptic(ms);
}

/**
 * A body's altitude above the horizon (degrees) and its true bearing (degrees from north), seen from the earth's
 * surface at a place: the moon lowered by her parallax. No refraction: the rising and setting allow for it.
 */
export function skyPlace(body: Body, ms: number, place: LatLon): { altitude: number; bearing: number } {
  return seenFrom(eclipticOf(body, ms), ms, place);
}

/** As skyPlace, of a body whose place on the ecliptic at that moment is known already. */
export function seenFrom(ecl: Ecliptic, ms: number, place: LatLon): { altitude: number; bearing: number } {
  const { ra, dec } = equatorial(ecl, ms);
  const H = siderealTime(ms) + place.lon - ra;
  const phi = place.lat;
  const geo = Maths.asin(sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(H)) / RAD;
  const parallax = Maths.asin(EARTH_KM / ecl.km) / RAD;
  const altitude = geo - parallax * cos(geo);
  const bearing = norm(Maths.atan2(sin(H), cos(H) * sin(phi) - Maths.tan(dec * RAD) * cos(phi)) / RAD + 180);
  return { altitude, bearing };
}

/** A body's altitude (degrees), as skyPlace. */
export function altitude(body: Body, ms: number, place: LatLon): number {
  return skyPlace(body, ms, place).altitude;
}

/**
 * The altitude of a body's centre at its rising and setting (degrees): refraction at the horizon (34') and its
 * half-width (the sun's 16'; the moon's about 15.5', from her distance).
 */
export function horizonAltitude(body: Body, ms: number): number {
  if (body === "sun") return -0.8333;
  const km = moonEcliptic(ms).km;
  return -0.5667 - (Maths.asin(1737.4 / km) / RAD);
}

/** Whether a body is above the horizon (its upper edge risen). */
export function isUp(body: Body, ms: number, place: LatLon): boolean {
  return altitude(body, ms, place) > horizonAltitude(body, ms);
}

/** The moon's lit fraction (0 new, 1 full), whether she is waxing, and her age in days since new. */
export function moonPhase(ms: number): { fraction: number; waxing: boolean; age: number } {
  return phaseOf(moonEcliptic(ms), sunEcliptic(ms));
}

/** As moonPhase, the moon's and the sun's places on the ecliptic known already. */
export function phaseOf(m: Ecliptic, s: Ecliptic): { fraction: number; waxing: boolean; age: number } {
  const elong = norm(m.lon - s.lon);
  const psi = Maths.acos(cos(m.lat) * cos(m.lon - s.lon)) / RAD;
  const i = Maths.atan2(s.km * sin(psi), m.km - s.km * cos(psi)) / RAD;
  return { fraction: (1 + cos(i)) / 2, waxing: elong < 180, age: (elong / 360) * 29.530588 };
}

const STEP = 10 * 60_000;

/**
 * The times a body rises and sets between two moments (Unix ms), each to within a few seconds: found by stepping
 * ten minutes at a time and halving the step where its upper edge crosses the horizon.
 */
export function risings(body: Body, from: number, to: number, place: LatLon): { rise: number[]; set: number[] } {
  const above = (ms: number) => altitude(body, ms, place) - horizonAltitude(body, ms);
  const out = { rise: [] as number[], set: [] as number[] };
  let t0 = from, a0 = above(t0);
  while (t0 < to) {
    const t1 = Math.min(to, t0 + STEP), a1 = above(t1);
    if ((a0 <= 0) !== (a1 <= 0)) {
      let lo = t0, hi = t1, alo = a0;
      while (hi - lo > 1000) {
        const mid = (lo + hi) / 2, am = above(mid);
        if ((am <= 0) === (alo <= 0)) { lo = mid; alo = am; } else hi = mid;
      }
      (a1 > 0 ? out.rise : out.set).push(Math.round((lo + hi) / 2));
    }
    t0 = t1; a0 = a1;
  }
  return out;
}
