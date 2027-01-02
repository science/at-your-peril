/**
 * The shot in flight (docs/design/gunnery.md, model 4; D5).
 *
 * - **A ball under gravity and air drag**, drag = ½ρ·Cd·A·v², with the drag coefficient of a sphere
 *   rising through the speed of sound (a standard curve: 0.47 slow, about 1.0 just above Mach 1).
 *   The ball is iron, its size from its weight.
 * - **Muzzle velocities fitted to the period's ranges** (docs/references/gunnery.md, 4.3):
 *   - long guns, a full charge (a third of the shot's weight): 538 m/s (about 1,770 ft/s), which puts a
 *     long 18-pounder's first grazes within 4% of Adye's 1,200, 1,600 and 2,150 yd at 2, 4 and 7
 *     degrees, and about 380 yd laid level. The 12- and 9-pounder take the same velocity, the same
 *     fraction of charge, and range a little shorter through the air alone.
 *   - carronades, a twelfth charge: 220 m/s, which gives Douglas's measured point blank for a
 *     24-pounder carronade (about 218 yd). Adye's carronade table cannot be fitted by any velocity:
 *     as Douglas said, it overrates the carronade. It stays the printed table (`printedGraze`); the
 *     gun captains lay by a table worked out from this flight (`table.ts`).
 * - **Other shot**, each fitted to Adye's ratios: double shot, two balls, at 0.54 of the velocity (half
 *   the range at 2 degrees); bar and chain shot at 1.86 times the drag (0.8 of the range); grape, nine
 *   balls each a ninth of the shot's weight, at 0.89 of the velocity (two thirds of the range at 4
 *   degrees); canister, half-pound balls (two to every pound of shot) at 0.59 (0.4). Grape and canister
 *   spread in a cone: about 1 and 3 degrees (ESTIMATES).
 * - **The graze.** A ball meeting the water at less than about 6 degrees ricochets, rising at a third
 *   of its fall (ESTIMATE); gunners counted on it. It keeps the more of its way the flatter it meets the water
 *   (`SKIP_LOSES`). Steeper, or slower than 60 m/s, or a spreading charge of small balls, it sinks.
 *
 * Positions are metres, x east, y north, z up from the sea; velocities m/s.
 */
import * as Maths from "../core/maths.ts";
import type { GunKind, ShotKind } from "../ship/guns.ts";

const G = 9.80665;
const RHO_AIR = 1.225;
const SOUND = 340;
const IRON = 7250; // kg/m³, cast iron
const LB = 0.45359;
const RAD = Math.PI / 180;

/** The drag coefficient of a sphere by Mach number. */
const SPHERE_CD: readonly [number, number][] = [[0, 0.47], [0.6, 0.48], [0.8, 0.6], [1.0, 0.9], [1.2, 1.0], [1.5, 0.96], [2.0, 0.92], [3.0, 0.9]];

/** The flight's own step (s): about 11 m at the muzzle. Shot in the world and the gun captain's table both fly by it. */
export const FLIGHT_STEP = 0.02;

/** Muzzle velocity (m/s): a long gun with a third charge, a carronade with a twelfth. */
export const MUZZLE_VELOCITY = { long: 538, carronade: 220 };

interface ShotMake {
  /** Balls fired, and each one's weight as a fraction of the shot's. */
  pellets: (shotLb: number) => number;
  each: (shotLb: number) => number;
  velocity: number;
  drag: number;
  /** The cone's half-angle (rad). */
  spread: number;
}

const SHOT_MAKE: Record<ShotKind, ShotMake> = {
  round: { pellets: () => 1, each: (lb) => lb, velocity: 1, drag: 1, spread: 0 },
  double: { pellets: () => 2, each: (lb) => lb, velocity: 0.54, drag: 1, spread: 0.003 },
  bar: { pellets: () => 1, each: (lb) => lb, velocity: 1, drag: 1.86, spread: 0 },
  chain: { pellets: () => 1, each: (lb) => lb, velocity: 1, drag: 1.86, spread: 0 },
  grape: { pellets: () => 9, each: (lb) => lb / 9, velocity: 0.89, drag: 1, spread: 1 * RAD },
  canister: { pellets: (lb) => Math.round(2 * lb), each: () => 0.5, velocity: 0.59, drag: 1, spread: 3 * RAD },
};

/** How many balls a round of this shot is, from a gun of `lb` pounds: one, two for double shot, nine of grape, canister's half-pound balls. */
export function ballsInRound(shot: ShotKind, lb: number): number {
  return SHOT_MAKE[shot].pellets(lb);
}

export interface P3 { x: number; y: number; z: number }

export interface Flight extends P3 {
  vx: number;
  vy: number;
  vz: number;
  /** One ball's mass (kg) and cross-section (m²), and a multiplier on its drag. */
  mass: number;
  area: number;
  drag: number;
  /** Balls flying together, and the cone they spread in (half-angle, rad). */
  pellets: number;
  spread: number;
  /** Metres flown, and times it has grazed the water. */
  travelled: number;
  grazes: number;
  alive: boolean;
}

export interface Landing {
  kind: "graze" | "sink";
  x: number;
  y: number;
  /** The angle it met the water at (deg). */
  angle: number;
}

function cd(mach: number): number {
  for (let i = 1; i < SPHERE_CD.length; i++) {
    const [m0, c0] = SPHERE_CD[i - 1]!, [m1, c1] = SPHERE_CD[i]!;
    if (mach <= m1) return c0 + ((c1 - c0) * (mach - m0)) / (m1 - m0);
  }
  return SPHERE_CD.at(-1)![1];
}

/**
 * The shot as it leaves the muzzle: on `azimuth` (deg true) at `elevation` (deg to the horizon), with
 * the ship's own motion over the ground, and its velocity scaled by `velocity` (the charge's variation).
 */
export function launch(kind: GunKind, shot: ShotKind, at: P3, azimuth: number, elevation: number, carrier: { east: number; north: number } = { east: 0, north: 0 }, velocity = 1): Flight {
  const make = SHOT_MAKE[shot];
  const mass = make.each(kind.shotLb) * LB, d = Maths.cbrt((6 * mass) / (Math.PI * IRON));
  const v = (kind.muzzle ?? (kind.carronade ? MUZZLE_VELOCITY.carronade : MUZZLE_VELOCITY.long)) * make.velocity * velocity;
  const h = v * Maths.cos(elevation * RAD);
  return {
    x: at.x, y: at.y, z: at.z,
    vx: h * Maths.sin(azimuth * RAD) + carrier.east, vy: h * Maths.cos(azimuth * RAD) + carrier.north, vz: v * Maths.sin(elevation * RAD),
    mass, area: (Math.PI * d * d) / 4, drag: make.drag, pellets: make.pellets(kind.shotLb), spread: make.spread,
    travelled: 0, grazes: 0, alive: true,
  };
}

/** Fly it on `dt` seconds; the straight piece it flew. */
export function advance(f: Flight, dt: number): { from: P3; to: P3 } {
  const from = { x: f.x, y: f.y, z: f.z };
  const v = Maths.hypot(f.vx, f.vy, f.vz);
  const k = (0.5 * RHO_AIR * cd(v / SOUND) * f.drag * f.area) / f.mass;
  f.vx -= k * v * f.vx * dt;
  f.vy -= k * v * f.vy * dt;
  f.vz -= (G + k * v * f.vz) * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.z += f.vz * dt;
  f.travelled += Maths.hypot(f.x - from.x, f.y - from.y, f.z - from.z);
  return { from, to: { x: f.x, y: f.y, z: f.z } };
}

/**
 * The share of its way a ball loses in a skip for each degree it meets the water at: 7% at one degree, a fifth at three, four tenths at six. At 1,200 yards a 32-pounder's ball that had skipped once went
 * 28 inches into very good wood, where balls flown straight went 22 to 48 (HMS Excellent, 1838), and pointed down five degrees from 36 yards balls skipped and entered the Leviathan's side, and at seven only
 * lodged (Douglas, 1855, arts. 139, 161, 162). The sources give no rate: the line is drawn through these (docs/review/shot-through-the-side.md). ESTIMATE.
 */
const SKIP_LOSES = 0.07;
/** Rising less than this clear of the water (m), a ball has skipped its last. (Keeping six tenths of its way it was spent before it came to this.) */
const RISES = 0.01;

/** If the piece just flown met the water, it grazes and ricochets, or sinks. */
export function meetWater(f: Flight, seg: { from: P3; to: P3 }): Landing | null {
  if (seg.to.z > 0 || f.vz >= 0) return null;
  // A piece that starts on the water (just after a flat graze) meets it again where it starts.
  const s = seg.from.z > 0 ? seg.from.z / (seg.from.z - seg.to.z) : 0;
  const x = seg.from.x + (seg.to.x - seg.from.x) * s, y = seg.from.y + (seg.to.y - seg.from.y) * s;
  const horizontal = Maths.hypot(f.vx, f.vy), speed = Maths.hypot(horizontal, f.vz);
  const angle = Maths.atan2(-f.vz, horizontal) / RAD;
  f.x = x;
  f.y = y;
  if (angle < 6 && speed > 60 && f.pellets <= 2 && (f.vz / 3) ** 2 > 2 * G * RISES) {
    f.z = 0;
    f.vz = -f.vz / 3;
    const keeps = 1 - SKIP_LOSES * angle;
    f.vx *= keeps;
    f.vy *= keeps;
    f.grazes++;
    return { kind: "graze", x, y, angle };
  }
  f.z = 0;
  f.alive = false;
  return { kind: "sink", x, y, angle };
}

/** Where a shot laid at `elevation` from `height` m first meets the water (m), in still air, flown in steps of `dt` s. */
export function grazeOf(kind: GunKind, shot: ShotKind, elevation: number, height: number, dt = FLIGHT_STEP): number {
  const f = launch(kind, shot, { x: 0, y: 0, z: height }, 90, elevation);
  for (let i = 0; i < 100000; i++) {
    const l = meetWater(f, advance(f, dt));
    if (l) return l.x;
  }
  return f.x;
}
