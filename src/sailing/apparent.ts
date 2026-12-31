/** True and apparent wind, and ship velocity over the ground. */
import * as Maths from "../core/maths.ts";
import { norm180, toDeg, toRad } from "../core/angles.ts";
import type { Current } from "../sea/effects.ts";

export interface Motion {
  heading: number;
  u: number;
  v: number;
}

/** Ship velocity over the ground (m/s, east/north): water velocity plus current. */
export function groundVelocity(s: Motion, current: Current): { east: number; north: number } {
  const h = toRad(s.heading);
  return {
    north: s.u * Maths.cos(h) - s.v * Maths.sin(h) + current.north,
    east: s.u * Maths.sin(h) + s.v * Maths.cos(h) + current.east,
  };
}

export interface ApparentWind {
  /** Apparent wind angle (deg) the wind comes FROM, relative to the bow: + starboard, − larboard. */
  awa: number;
  aws: number;
  /** True wind angle relative to the bow, same sign convention. */
  twa: number;
  tws: number;
  /** Air velocity relative to the ship in body axes (x forward, y starboard). */
  bodyX: number;
  bodyY: number;
}

/**
 * What the apparent wind at any height has in common for one ship at one moment: her own motion over the ground and
 * the sines and cosines of her heading and the wind's direction. The wind is stronger aloft, so each sail has its own
 * apparent wind, but only the wind's strength differs: a step works this frame once and reads each sail's from it
 * (T173 part 5). The sums are made in the same order as before, so the figures are the same to the last bit
 * (test/sailing/apparent-quick.test.ts).
 */
export interface WindFrame {
  /** The true wind's speed at the reference height (m/s) and its angle off the bow. */
  speed: number;
  twa: number;
  sinDir: number; cosDir: number;
  sinHeading: number; cosHeading: number;
  /** The ship's velocity over the ground (m/s). */
  east: number; north: number;
}

export function windFrame(s: Motion, wind: { dir: number; speed: number }, current: Current): WindFrame {
  const a = toRad(wind.dir), h = toRad(s.heading);
  const sinHeading = Maths.sin(h), cosHeading = Maths.cos(h);
  return {
    speed: wind.speed, twa: norm180(wind.dir - s.heading),
    sinDir: Maths.sin(a), cosDir: Maths.cos(a), sinHeading, cosHeading,
    north: s.u * cosHeading - s.v * sinHeading + current.north,
    east: s.u * sinHeading + s.v * cosHeading + current.east,
  };
}

/** The apparent wind in a frame, where the true wind is `heightFactor` times its strength at the reference height. */
export function apparentIn(f: WindFrame, heightFactor = 1): ApparentWind {
  const tws = f.speed * heightFactor;
  const ae = -tws * f.sinDir - f.east;
  const an = -tws * f.cosDir - f.north;
  const bodyX = an * f.cosHeading + ae * f.sinHeading;
  const bodyY = -an * f.sinHeading + ae * f.cosHeading;
  const aws = Maths.hypot(bodyX, bodyY);
  const awa = aws < 1e-9 ? 0 : toDeg(Maths.atan2(-bodyY, -bodyX));
  return { awa, aws, twa: f.twa, tws, bodyX, bodyY };
}

export function apparentWind(
  s: Motion,
  wind: { dir: number; speed: number },
  current: Current,
  heightFactor = 1,
): ApparentWind {
  return apparentIn(windFrame(s, wind, current), heightFactor);
}
