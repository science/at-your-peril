/**
 * How far one can see at sea (docs/design/the-captains-view.md, model 2;
 * docs/references/sighting.md): the day's visible distance in clear air, and the fog banks that
 * lie on the sea, drift with the wind, and break up or close in at the times a level gives.
 *
 * A world that says nothing of its weather has the visible distance every level had before the
 * rule of sight was built: 4 miles, within which any vessel was seen and beyond which none was.
 *
 * The air veils a dark thing by its "extinction": the contrast it shows against the sky falls as
 * e^(−τ), where τ, the veil, adds up along the line of sight. In air whose visible distance is V,
 * each metre adds ln 50 / V, so that a thing V off shows 2% of its contrast, which is the least
 * the eye makes out (Koschmieder's law). A fog bank is air with a short visible distance; a line
 * of sight through one adds its share, though both ends stand in clear air.
 *
 * Everything here is a pure function of the weather and the time: no chance is drawn after a
 * level's banks are scattered (`scatterBanks`, from a seed of its own).
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";

/** A fog bank where it lies at time 0: its centre (m) and its radius (m) at its fullest. */
export interface FogBank {
  x: number;
  y: number;
  radius: number;
}

export interface Fog {
  banks: FogBank[];
  /** The visible distance in the heart of a bank (m). */
  thick: number;
  /** How wide a bank's edge is (m): over it the fog thins from thick to clear. */
  edge: number;
  /** How the banks drift (m/s east and north): with the wind. */
  drift: { east: number; north: number };
  /** Game times (s) between which the banks shrink from their fullest to nothing: the fog breaks up. */
  breaks?: readonly [number, number];
  /** Game times (s) between which they grow from nothing to their fullest: the fog closes in. */
  closes?: readonly [number, number];
}

export interface Visibility {
  /** How far off a large dark thing (a ship) can just be made out, in the day's clear air (m). */
  clear: number;
  fog?: Fog;
}

/** The visible distance of a world that names none: the 4 miles of the rule before (m). */
export const USUAL_VISIBILITY = 4 * NAUTICAL_MILE;

/** The veil at which a dark thing is lost: its contrast down to the eye's threshold of 2%. */
export const LOST = Maths.log(50);
const THRESHOLD = 1 / 50;
/** Points taken along the part of a line of sight that passes through a bank. */
const SAMPLES = 16;

/** The day's visible distance in clear air (m). */
export function visibleDistance(vis: Visibility | undefined): number {
  return vis?.clear ?? USUAL_VISIBILITY;
}

/** How plain a thing stands out behind this veil: 1 as it is, 0 lost. */
export function veilClarity(tau: number): number {
  return Math.max(0, (Maths.exp(-tau) - THRESHOLD) / (1 - THRESHOLD));
}

/** How plain a thing `d` metres off stands out through clear air whose visible distance is `visible` (0 to 1). */
export function airClarity(d: number, visible: number): number {
  if (visible <= 0 || d >= visible) return 0;
  return veilClarity((LOST * d) / visible);
}

/** Where a bank lies at time `t`, and how big it is then. */
export function bankAt(fog: Fog, bank: FogBank, t: number): FogBank {
  return { x: bank.x + fog.drift.east * t, y: bank.y + fog.drift.north * t, radius: bank.radius * sizeAt(fog, t) };
}

/** The visible distance at a place at time `t` (m). */
export function visibleAt(vis: Visibility | undefined, t: number, x: number, y: number): number {
  const clear = visibleDistance(vis), fog = vis?.fog;
  if (!fog) return clear;
  let extra = 0;
  for (const b of fog.banks) {
    const at = bankAt(fog, b, t);
    extra += density(at, fog.edge, Maths.hypot(x - at.x, y - at.y));
  }
  return 1 / (1 / clear + Math.min(1, extra) * (1 / fog.thick - 1 / clear));
}

/** The veil along the line from (ax, ay) to (bx, by) at time `t`. */
export function veil(vis: Visibility | undefined, t: number, ax: number, ay: number, bx: number, by: number): number {
  const clear = visibleDistance(vis), d = Maths.hypot(bx - ax, by - ay);
  let tau = (LOST * d) / clear;
  const fog = vis?.fog;
  if (!fog || d === 0) return tau;
  const ux = (bx - ax) / d, uy = (by - ay) / d, perMetre = LOST * (1 / fog.thick - 1 / clear);
  for (const b of fog.banks) {
    const at = bankAt(fog, b, t);
    if (at.radius <= 0) continue;
    // The part of the line inside the bank's circle, if any.
    const along = (at.x - ax) * ux + (at.y - ay) * uy;
    const off = Math.abs((at.x - ax) * uy - (at.y - ay) * ux);
    if (off >= at.radius) continue;
    const half = Math.sqrt(at.radius * at.radius - off * off);
    const s0 = Math.max(0, along - half), s1 = Math.min(d, along + half);
    if (s1 <= s0) continue;
    const step = (s1 - s0) / SAMPLES;
    let sum = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const s = s0 + (i + 0.5) * step;
      sum += density(at, fog.edge, Maths.hypot(ax + ux * s - at.x, ay + uy * s - at.y));
    }
    tau += perMetre * sum * step;
  }
  return tau;
}

/** How a level scatters its banks: so many, their centres within a square, their radii between two figures (m). */
export interface Scatter {
  count: number;
  area: { x: number; y: number; half: number };
  radius: readonly [number, number];
}

/** Banks scattered from a seed of their own: the same seed gives the same banks, and the world's chance is not drawn. */
export function scatterBanks(seed: number, how: Scatter): FogBank[] {
  const rng = new Rng(seed), banks: FogBank[] = [];
  for (let i = 0; i < how.count; i++) {
    banks.push({
      x: how.area.x + rng.range(-how.area.half, how.area.half),
      y: how.area.y + rng.range(-how.area.half, how.area.half),
      radius: rng.range(how.radius[0], how.radius[1]),
    });
  }
  return banks;
}

/** How big the banks are at time `t`, as a share of their fullest. */
function sizeAt(fog: Fog, t: number): number {
  let k = 1;
  if (fog.breaks) k *= 1 - ramp(t, fog.breaks);
  if (fog.closes) k *= ramp(t, fog.closes);
  return k;
}

/** 0 before `from`, 1 after `to`, straight between. */
function ramp(t: number, [from, to]: readonly [number, number]): number {
  if (t <= from) return 0;
  if (t >= to) return 1;
  return (t - from) / (to - from);
}

/** How thick a bank is `r` metres from its centre: 1 within its edge, thinning smoothly to 0 at its rim. */
function density(bank: FogBank, edge: number, r: number): number {
  if (r >= bank.radius) return 0;
  const width = Math.min(edge, bank.radius);
  const inner = bank.radius - width;
  if (r <= inner) return 1;
  const u = (bank.radius - r) / width;
  return u * u * (3 - 2 * u);
}
