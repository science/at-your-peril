/** True and apparent wind, and ship velocity over the ground. */
import { norm180, toDeg, toRad } from "../core/angles.ts";
import type { Current } from "../sea/effects.ts";
import { windVelocity } from "../weather/wind.ts";

export interface Motion {
  heading: number;
  u: number;
  v: number;
}

/** Ship velocity over the ground (m/s, east/north): water velocity plus current. */
export function groundVelocity(s: Motion, current: Current): { east: number; north: number } {
  const h = toRad(s.heading);
  return {
    north: s.u * Math.cos(h) - s.v * Math.sin(h) + current.north,
    east: s.u * Math.sin(h) + s.v * Math.cos(h) + current.east,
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

export function apparentWind(
  s: Motion,
  wind: { dir: number; speed: number },
  current: Current,
  heightFactor = 1,
): ApparentWind {
  const tws = wind.speed * heightFactor;
  const w = windVelocity(wind.dir, tws);
  const g = groundVelocity(s, current);
  const ae = w.east - g.east;
  const an = w.north - g.north;
  const h = toRad(s.heading);
  const bodyX = an * Math.cos(h) + ae * Math.sin(h);
  const bodyY = -an * Math.sin(h) + ae * Math.cos(h);
  const aws = Math.hypot(bodyX, bodyY);
  const awa = aws < 1e-9 ? 0 : toDeg(Math.atan2(-bodyY, -bodyX));
  return { awa, aws, twa: norm180(wind.dir - s.heading), tws, bodyX, bodyY };
}
