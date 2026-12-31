/**
 * The gun captain's table (docs/design/fall-of-shot.md, F1; the user's decision, 2026-12-06: a
 * skilled crew knows where its shot falls at a given elevation and charge).
 *
 * For a gun kind and a shot (which names the charge: each shot is fired with its own), the first
 * graze at every quarter degree from 15 down to 20 up, flown by the same model and the same step as
 * shot in the world (`flight.ts`), from guns every half metre in height up to 8 m. Between them it
 * is read straight across, both ways: elevation to graze, and graze to elevation. Each column is
 * flown once, when first wanted, and kept by the gun kind.
 *
 * The printed tables of the period (Adye's: `printedGraze` in `src/ship/guns.ts`) are not what the
 * gun captains lay by: they overstate the carronade.
 */
import * as Maths from "../core/maths.ts";
import type { GunKind, ShotKind } from "../ship/guns.ts";
import { advance, FLIGHT_STEP, grazeOf, launch } from "./flight.ts";

const LOW = -15, HIGH = 20, STEP = 0.25;
const ELEVATIONS = Math.round((HIGH - LOW) / STEP) + 1;
const HEIGHT_STEP = 0.5, HEIGHTS = 17; // 0 to 8 m
const RAD = Math.PI / 180;

/** Columns of first grazes (m) by elevation, for each shot and height, kept by the gun kind. */
const COLUMNS = new WeakMap<GunKind, Map<string, Float64Array>>();

function column(kind: GunKind, shot: ShotKind, hi: number): Float64Array {
  let byKind = COLUMNS.get(kind);
  if (!byKind) COLUMNS.set(kind, (byKind = new Map()));
  const key = `${shot}:${hi}`;
  let col = byKind.get(key);
  if (!col) {
    col = new Float64Array(ELEVATIONS);
    // A gun on the water itself is taken as 5 cm up, so that a shot laid level still flies.
    for (let i = 0; i < ELEVATIONS; i++) col[i] = grazeOf(kind, shot, LOW + i * STEP, Math.max(0.05, hi * HEIGHT_STEP));
    // The graze only grows with elevation; a flat spot is nudged so the table reads back one way.
    for (let i = 1; i < ELEVATIONS; i++) if (col[i]! <= col[i - 1]!) col[i] = col[i - 1]! + 1e-6;
    byKind.set(key, col);
  }
  return col;
}

/** The two heights either side of `height`, and how far between them it lies. */
function heights(height: number): [number, number, number] {
  const f = Math.min(HEIGHTS - 1, Math.max(0, height / HEIGHT_STEP));
  const lo = Math.min(HEIGHTS - 2, Math.floor(f));
  return [lo, lo + 1, f - lo];
}

function grazeIn(col: Float64Array, elevation: number): number {
  const f = Math.min(ELEVATIONS - 1, Math.max(0, (elevation - LOW) / STEP));
  const i = Math.min(ELEVATIONS - 2, Math.floor(f));
  return col[i]! + (col[i + 1]! - col[i]!) * (f - i);
}

function elevationIn(col: Float64Array, range: number, height: number): number {
  if (range <= col[0]!) return -Maths.atan(Math.max(0.05, height) / range) / RAD; // close under her side: along the line of sight
  if (range >= col[ELEVATIONS - 1]!) return HIGH;
  let a = 0, b = ELEVATIONS - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (col[m]! <= range) a = m;
    else b = m;
  }
  return LOW + (a + (range - col[a]!) / (col[b]! - col[a]!)) * STEP;
}

/** Where a shot laid at `elevation` degrees to the horizon first grazes (m), from a gun `height` m above the water. */
export function gunnersGraze(kind: GunKind, shot: ShotKind, elevation: number, height: number): number {
  const [lo, hi, f] = heights(height);
  return grazeIn(column(kind, shot, lo), elevation) * (1 - f) + grazeIn(column(kind, shot, hi), elevation) * f;
}

/** The elevation to the horizon (deg) that grazes at `range` m: the table read backwards. */
export function gunnersElevation(kind: GunKind, shot: ShotKind, range: number, height: number): number {
  const [lo, hi, f] = heights(height);
  return elevationIn(column(kind, shot, lo), range, height) * (1 - f) + elevationIn(column(kind, shot, hi), range, height) * f;
}

/** The height (m) above or below the muzzle at which a ball laid at `elevation` stands `range` m out, flown as in the world. */
function heightOut(kind: GunKind, shot: ShotKind, elevation: number, range: number): number {
  const f = launch(kind, shot, { x: 0, y: 0, z: 0 }, 90, elevation);
  for (let i = 0; i < 100000 && f.x < range; i++) {
    const before = { x: f.x, z: f.z };
    advance(f, FLIGHT_STEP);
    if (f.x >= range) return before.z + ((f.z - before.z) * (range - before.x)) / (f.x - before.x);
    if (f.vx <= 0) break;
  }
  return -Infinity;
}

/**
 * The elevation to the horizon (deg) that carries a ball to a point `dz` m above (+) or below the muzzle, `range` m
 * out (batteries.md, model 2): a battery's gun on a cliff laying on a ship, or a ship's on a battery. Found by flying
 * the ball, as the world does, between 15 degrees down and 20 up; past what 20 degrees reaches, 20.
 */
export function elevationTo(kind: GunKind, shot: ShotKind, range: number, dz: number): number {
  let lo = LOW, hi = HIGH;
  if (heightOut(kind, shot, hi, range) < dz) return HIGH;
  if (heightOut(kind, shot, lo, range) > dz) return LOW;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (heightOut(kind, shot, mid, range) < dz) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
