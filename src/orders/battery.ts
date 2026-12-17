/**
 * Batteries: guns ashore (docs/design/batteries.md, models 1 and 2; BA1).
 *
 * A battery is a fixed thing on the land, kept in `World.batteries`, not a vessel: a platform at a height above datum,
 * facing the sea, its guns along a parapet, each on a coast carriage that traverses with the battery (`arc` each side of
 * its facing) and fires over the parapet. Its guns loose their shot through `loose()` like a ship's, with the battery's id
 * as the firer, and are laid by `elevationTo`, which flies the ball to a point above or below the muzzle: the gunner's
 * table of a ship's guns knows muzzles only up to 8 m above the water.
 */
import { elevationTo } from "../ballistics/table.ts";
import { tideHeight } from "../coast/coast.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import type { Rng } from "../core/rng.ts";
import { shotSpread } from "../crew/laying.ts";
import { GUN_KINDS, type GunKind, type ShotKind } from "../ship/guns.ts";
import { loose, type InFlight } from "./shot.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import type { World } from "./world.ts";

/** A gun's muzzle above the platform on its coast carriage, firing over the parapet (m, ESTIMATE). */
export const MUZZLE_ABOVE_PLATFORM = 2.3;
/** How far forward of the battery's middle line the muzzles stand, over the parapet (m, ESTIMATE). */
const MUZZLE_FORWARD = 1;
/** The point of a vessel a battery's gunners lay on: her side, a metre above the water. */
const AIM_ABOVE_WATER = 1;
/** The spread of a ball's velocity (fraction), as a ship's gun's (firing.ts). */
const VELOCITY_ERROR = 0.02;
/** The garde-côtes' skill at the guns (0 to 1, as `gunSkill`): fair (ESTIMATE). */
export const GARRISON_SKILL = 0.5;

export type BatteryGunState = "served" | "dismounted" | "spiked" | "burst";

export interface BatteryGun {
  id: string;
  /** Its kind in GUN_KINDS. */
  kind: string;
  /** Where it stands along the parapet from the battery's middle (m), + to the right as the battery faces out. */
  along: number;
  state: BatteryGunState;
}

/** How a battery is given to a world: where it stands, what it faces, its guns and its gunners. */
export interface BatterySpec {
  id: string;
  /** As the officers name it: "the battery on the heights". */
  name: string;
  /** Its middle in the world's frame (m). */
  x: number;
  y: number;
  /** The platform's height above datum (m). */
  platform: number;
  /** The bearing it faces (deg true), and how far its guns traverse either side of it (deg). */
  facing: number;
  arc: number;
  /** An earth parapet before the guns, or none (a gun exposed on its point). */
  works: "earthwork" | "none";
  guns: { id: string; kind: string; along: number }[];
  /** Men at the guns when manned. */
  gunners: number;
}

export interface Battery extends Omit<BatterySpec, "guns"> {
  guns: BatteryGun[];
}

/** Put a battery in the world. */
export function placeBattery(world: World, spec: BatterySpec): Battery {
  const b: Battery = { ...spec, guns: spec.guns.map((g) => ({ ...g, state: "served" })) };
  (world.batteries ??= []).push(b);
  return b;
}

export function batteryOf(world: World, id: string): Battery | undefined {
  return world.batteries?.find((b) => b.id === id);
}

/** A gun's muzzle: in the world's frame, its height above the water as the tide stands now (m). */
export function muzzleOf(world: World, b: Battery, g: BatteryGun): { x: number; y: number; z: number } {
  const rad = (d: number) => (d * Math.PI) / 180;
  const right = rad(b.facing + 90), out = rad(b.facing);
  return {
    x: b.x + g.along * Math.sin(right) + MUZZLE_FORWARD * Math.sin(out),
    y: b.y + g.along * Math.cos(right) + MUZZLE_FORWARD * Math.cos(out),
    z: b.platform + MUZZLE_ABOVE_PLATFORM - tideHeight(world, world.t, b),
  };
}

/** Whether a point lies within the battery's traverse. */
export function batteryBears(b: Battery, target: Pt): boolean {
  return Math.abs(norm180(bearingTo(b, target) - b.facing)) <= b.arc;
}

/** The kind of the gun `gun` of the ship or battery `by`: what a ruling weighs a ball by. */
export function gunOf(world: World, by: string, gun: string): GunKind | undefined {
  const v = world.ships.find((x) => x.id === by);
  const kind = v ? v.cls.armament?.find((g) => g.id === gun)?.kind : batteryOf(world, by)?.guns.find((g) => g.id === gun)?.kind;
  return kind ? GUN_KINDS[kind] : undefined;
}

/**
 * Fire one of a battery's guns at a vessel: laid by `elevationTo` on her side within the carriage's limits, and, with
 * the battery's dice given, with the spread of the garrison's pointing and of the charge. Null if the gun cannot be
 * served, the vessel is not in the world, or she is beyond the traverse.
 */
export function fireBatteryGun(world: World, b: Battery, gunId: string, target: string, shot: ShotKind = "round", rng?: Rng): InFlight | null {
  const g = b.guns.find((x) => x.id === gunId), v = world.ships.find((x) => x.id === target);
  if (!g || g.state !== "served" || !v || !batteryBears(b, v.ship)) return null;
  const kind = GUN_KINDS[g.kind]!, m = muzzleOf(world, b, g), range = rangeTo(m, v.ship);
  const wanted = elevationTo(kind, shot, range, AIM_ABOVE_WATER - m.z);
  const carriage = Math.min(kind.elevation.up, Math.max(-kind.elevation.down, wanted));
  const spread = shotSpread(GARRISON_SKILL);
  const elevation = carriage + (rng ? spread.elevation * rng.normal() : 0);
  const azimuth = bearingTo(m, v.ship) + (rng ? spread.line * rng.normal() : 0);
  const velocity = 1 + (rng ? VELOCITY_ERROR * rng.normal() : 0);
  return loose(world, b.id, {
    // A battery's gun has no side or deck of a ship: "starboard" and "battery" fill the laying's fields.
    gun: g.id, side: "starboard", deck: "battery", target, rigging: false, aimHeight: AIM_ABOVE_WATER,
    laid: wanted > kind.elevation.up ? "short" : wanted < -kind.elevation.down ? "over" : null, origin: { x: m.x, y: m.y },
    kind: g.kind, shot, notional: false, at: m, azimuth, elevation, carrier: { east: 0, north: 0 }, velocity,
  });
}
