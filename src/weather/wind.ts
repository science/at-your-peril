/**
 * Wind: a mean direction and speed (which scripts may ramp), plus gusts and slow
 * veering/backing as seeded mean-reverting (Ornstein–Uhlenbeck) processes.
 * Directions are where the wind blows FROM, degrees true. Speeds in m/s at 10 m height.
 */
import * as Maths from "../core/maths.ts";
import { norm360, angleDiff, toRad } from "../core/angles.ts";
import type { Rng } from "../core/rng.ts";

export interface WindParams {
  /** Gust standard deviation as a fraction of mean speed. */
  gustFraction: number;
  /** Gust correlation time (s). */
  gustTau: number;
  /** Standard deviation of direction wander (degrees). */
  veerSd: number;
  /** Correlation time of direction wander (s). */
  veerTau: number;
}

export const DEFAULT_WIND_PARAMS: WindParams = { gustFraction: 0.12, gustTau: 25, veerSd: 6, veerTau: 900 };

export interface WindChange {
  /** Game time (s) when the change starts. */
  at: number;
  /** Duration of the ramp (s). */
  over: number;
  toSpeed?: number;
  toDir?: number;
}

interface Ramp {
  start: number;
  end: number;
  fromSpeed: number;
  toSpeed: number;
  fromDir: number;
  dirDelta: number;
}

export interface WindState {
  meanDir: number;
  meanSpeed: number;
  gust: number;
  veer: number;
  params: WindParams;
  pending: WindChange[];
  ramp: Ramp | undefined;
}

export function createWind(
  init: { dirFrom: number; speed: number },
  params: Partial<WindParams> = {},
): WindState {
  return {
    meanDir: norm360(init.dirFrom),
    meanSpeed: init.speed,
    gust: 0,
    veer: 0,
    params: { ...DEFAULT_WIND_PARAMS, ...params },
    pending: [],
    ramp: undefined,
  };
}

/** Queue a scripted change of mean wind (kept sorted by start time). */
export function scheduleWindChange(wind: WindState, change: WindChange): void {
  wind.pending.push(change);
  wind.pending.sort((a, b) => a.at - b.at);
}

function ou(x: number, dt: number, tau: number, sd: number, rng: Rng): number {
  if (sd === 0) return 0;
  const a = Maths.exp(-dt / tau);
  return x * a + sd * Math.sqrt(1 - a * a) * rng.normal();
}

/**
 * A flat calm that lasts (sweeps.md; `--calm`): no wind, no gusts, no sea, and any change the level had scheduled (the
 * first command's breeze, rising from half an hour in) put off.
 */
export function flatCalm(w: { wind: WindState; sea: { waveHeight: number } }): void {
  w.wind.meanSpeed = 0;
  w.wind.gust = 0;
  w.wind.pending = [];
  w.wind.ramp = undefined;
  w.sea.waveHeight = 0;
}

/** Advance the wind from game time t by dt seconds. */
export function stepWind(wind: WindState, t: number, dt: number, rng: Rng): void {
  const next = wind.pending[0];
  if (next && t >= next.at) {
    wind.pending.shift();
    wind.ramp = {
      start: next.at,
      end: next.at + Math.max(next.over, 1e-9),
      fromSpeed: wind.meanSpeed,
      toSpeed: next.toSpeed ?? wind.meanSpeed,
      fromDir: wind.meanDir,
      dirDelta: next.toDir === undefined ? 0 : angleDiff(wind.meanDir, next.toDir),
    };
  }
  const r = wind.ramp;
  if (r) {
    const f = Math.min(1, (t + dt - r.start) / (r.end - r.start));
    wind.meanSpeed = r.fromSpeed + (r.toSpeed - r.fromSpeed) * f;
    wind.meanDir = norm360(r.fromDir + r.dirDelta * f);
    if (f >= 1) wind.ramp = undefined;
  }
  const p = wind.params;
  wind.gust = ou(wind.gust, dt, p.gustTau, p.gustFraction * wind.meanSpeed, rng);
  wind.veer = ou(wind.veer, dt, p.veerTau, p.veerSd, rng);
}

/** The wind actually blowing now: direction (from) and speed. */
export function currentWind(wind: WindState): { dir: number; speed: number } {
  return { dir: norm360(wind.meanDir + wind.veer), speed: Math.max(0, wind.meanSpeed + wind.gust) };
}

/** Velocity of the air (m/s, east/north components) for a wind from `dirFrom` at `speed`. */
export function windVelocity(dirFrom: number, speed: number): { east: number; north: number } {
  const a = toRad(dirFrom);
  return { east: -speed * Maths.sin(a), north: -speed * Maths.cos(a) };
}
