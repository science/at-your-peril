/**
 * Batteries: guns ashore (docs/design/batteries.md, models 1 and 2; BA1).
 *
 * A battery is a fixed thing on the land, kept in `World.batteries`, not a vessel: a platform at a height above datum,
 * facing the sea, its guns along a parapet, each on a coast carriage that traverses with the battery (`arc` each side of
 * its facing) and fires over the parapet. Its guns loose their shot through `loose()` like a ship's, with the battery's id
 * as the firer, and are laid by `elevationTo`, which flies the ball to a point above or below the muzzle: the gunner's
 * table of a ship's guns knows muzzles only up to 8 m above the water.
 */
import * as Maths from "../core/maths.ts";
import { correctionShare, fallScatter, judgedMiss, judgedRange, judgingSpread } from "../crew/laying.ts";
import type { Estimate } from "./guns.ts";
import { ballsInRound } from "../ballistics/flight.ts";
import { standsUp, worksBody, type WorksBody } from "../ballistics/strike.ts";
import { elevationTo } from "../ballistics/table.ts";
import { tideHeight } from "../coast/coast.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import { poisson, Rng } from "../core/rng.ts";
import { shotSpread } from "../crew/laying.ts";
import { GUN_KINDS, type GunKind, type ShotKind } from "../ship/guns.ts";
import { loose, type InFlight } from "./shot.ts";
import type { Alarm } from "./battery-commander.ts";
import type { Furnace } from "./furnace.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { seedFor, type World } from "./world.ts";

/** A pound in kilograms. */
const LB_KG = 0.45359237;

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
  /** Loaded and laid again by then (battery-commander.ts). */
  readyAt?: number;
  /** The gun captain's estimate of the range and line to his target, as a ship's (guns.ts), corrected from his falls. */
  estimate?: Estimate;
}

/** How a battery is given to a world: where it stands, what it faces, its guns and its gunners. */
export interface BatterySpec {
  id: string;
  /** As the officers name it: "the battery on the heights". */
  name: string;
  /** Other names an order may call it by ("the battery", "the point gun"). */
  aliases?: string[];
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
  /** The coast's district (T88). */
  district?: string;
  /**
   * A field-piece on its wheels, and no battery's gun: its muzzle above the ground (m), its reach (m), its rounds (s between them) by day and in the dark, and how many times as wide it
   * shoots at what it can hardly see (field-gun.ts).
   */
  field?: { muzzle: number; reach: number; reload: { day: number; night: number }; dark: number };
}

export interface Battery extends Omit<BatterySpec, "guns"> {
  guns: BatteryGun[];
  /** Gunners killed or wounded. */
  down: number;
  /** The times of strikes on it or close by, within the last minute: what drives the gunners off. */
  struck: number[];
  /** Men struck down within the last minute, with when. */
  fallen: { t: number; n: number }[];
  /** Driven under cover: no gun fires until then. */
  slackUntil?: number;
  /** No gun left that can be served, from when. */
  silenced?: number;
  /** Its commander's alarm (battery-commander.ts), when his guns are manned, and when he first fired. */
  alarm?: Alarm;
  mannedAt?: number;
  /** The coast's district it belongs to, whose signal post passes the alarm along the coast (T88's alarm.ts). */
  district?: string;
  /** Its furnace for heating shot, if it has one (furnace.ts). */
  furnace?: Furnace;
  opened?: number;
  /** When he last fired at our ship. */
  fired?: number;
  /** A field-piece's balls that missed, by how far beyond her (m; less than nothing, short), till they are told of (shut-in.ts). */
  missed?: number[];
  /** Its balls that have gone into a hull. */
  hits?: number;
}

/** Put a battery in the world. */
export function placeBattery(world: World, spec: BatterySpec): Battery {
  const b: Battery = { ...spec, guns: spec.guns.map((g) => ({ ...g, state: "served" })), down: 0, struck: [], fallen: [] };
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
    x: b.x + g.along * Maths.sin(right) + MUZZLE_FORWARD * Maths.sin(out),
    y: b.y + g.along * Maths.cos(right) + MUZZLE_FORWARD * Maths.cos(out),
    z: b.platform + (b.field?.muzzle ?? MUZZLE_ABOVE_PLATFORM) - tideHeight(world, world.t, b),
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
 * the battery's dice given, with the spread of the garrison's pointing (`wild` times as wide in the dark) and of the charge. Null if the gun cannot be
 * served, the vessel is not in the world, or she is beyond the traverse.
 */
export function fireBatteryGun(world: World, b: Battery, gunId: string, target: string, shot: ShotKind = "round", rng?: Rng, heated = false, wild = 1): InFlight | null {
  const g = b.guns.find((x) => x.id === gunId), v = world.ships.find((x) => x.id === target);
  if (!g || g.state !== "served" || !v || !batteryBears(b, v.ship)) return null;
  const kind = GUN_KINDS[g.kind]!, m = muzzleOf(world, b, g), range = rangeTo(m, v.ship);
  // Laid for the range as the gun captain judges it, as a ship's gun is (firing.ts), and on the line he has corrected
  // to; with no dice, for the true range (the tests' exact laying).
  const est = rng ? estimateFor(world, g, target, range, rng) : null;
  const judged = est ? Math.max(10, range * (1 + est.error)) : range;
  // Of a ship on the ground they see her bottom too, and lay on the middle of what they see.
  const up = standsUp(v.ship), aim = AIM_ABOVE_WATER + up - Math.min(up, v.cls.hull.draught) / 2, wanted = elevationTo(kind, shot, judged, aim - m.z);
  const carriage = Math.min(kind.elevation.up, Math.max(-kind.elevation.down, wanted));
  const spread = shotSpread(GARRISON_SKILL);
  const elevation = carriage + (rng ? wild * spread.elevation * rng.normal() : 0);
  const azimuth = bearingTo(m, v.ship) + (est?.line ?? 0) + (rng ? wild * spread.line * rng.normal() : 0);
  const velocity = 1 + (rng ? VELOCITY_ERROR * rng.normal() : 0);
  return loose(world, b.id, {
    // A battery's gun has no side or deck of a ship: "starboard" and "battery" fill the laying's fields.
    gun: g.id, side: "starboard", deck: "battery", target, rigging: false, aimHeight: aim,
    laid: wanted > kind.elevation.up ? "short" : wanted < -kind.elevation.down ? "over" : null, origin: { x: m.x, y: m.y },
    kind: g.kind, shot, notional: false, at: m, azimuth, elevation, carrier: { east: 0, north: 0 }, velocity,
    ...(heated ? { heated: true } : {}),
  });
}

/** A battery gun captain's estimate kept this long (s), as a ship's (firing.ts). */
const REJUDGE_S = 300;

/** The gun captain's estimate for this target: kept, or judged afresh. */
function estimateFor(world: World, g: BatteryGun, target: string, range: number, rng: Rng): Estimate {
  const e = g.estimate;
  if (e && e.target === target && world.t - e.t <= REJUDGE_S) return e;
  return (g.estimate = { target, error: judgedRange(range, GARRISON_SKILL, rng.normal()) / range - 1, line: 0, t: world.t, seen: 0 });
}

/**
 * The battery's own falls taken in (batteries.md, model 2, as built in BA9): each gun captain corrects his estimate
 * from where his shot fell, as a ship's does (firing.ts, `correct`), by the garrison's skill.
 */
export function watchBatteryFalls(world: World, b: Battery, rng: Rng, seen = true): void {
  const g = world.gunnery;
  if (!g?.falls.length) return;
  const mine = g.falls.filter((f) => f.by === b.id);
  if (!mine.length) return;
  g.falls = g.falls.filter((f) => f.by !== b.id);
  if (b.field) (b.missed ??= []).push(...mine.filter((f) => f.kind !== "strike").map((f) => f.along));
  if (!seen) return; // in the dark nobody sees where it fell
  for (const f of mine) {
    const gun = b.guns.find((x) => x.id === f.gun), est = gun?.estimate;
    if (!gun || !est || est.target !== f.target || f.laid !== null) continue;
    const miss = judgedMiss(f.along, f.across, GARRISON_SKILL, rng.normal(), rng.normal());
    const k = correctionShare(GARRISON_SKILL, est.seen++, judgingSpread(f.range, GARRISON_SKILL), fallScatter(GUN_KINDS[gun.kind]!, f.shot, f.range, muzzleOf(world, b, gun).z, GARRISON_SKILL));
    est.error -= (k * miss.along) / f.range;
    est.line -= k * miss.across;
  }
}

/**
 * The battery struck (batteries.md, model 3; ESTIMATES). A ball in the parapet's earth does no harm. A ball on a gun
 * dismounts it with a chance by the ball's energy, half for a French 24-pounder's at 400 m/s; a pellet of grape, 0.02.
 * Gunners struck: a round ball across the platform strikes down one man on the mean, a pellet of grape 0.4 (a ship's
 * deck's figure for a ball without splinters). Four strikes on it or within 15 m in a minute, or two men down in a
 * minute, drive the gunners under cover for three minutes. With no gun served, or fewer than four men to serve one, it
 * is silenced.
 */
export const NEAR_M = 15;
const FEAR_WINDOW_S = 60, FEAR_STRIKES = 4, FEAR_MEN = 2;
export const SLACK_S = 180;
const DISMOUNT = 0.5, DISMOUNT_REF_J = 0.5 * 24 * 1.0792 * LB_KG * 400 * 400, DISMOUNT_PELLET = 0.02;
const MEN_BALL = 1, MEN_PELLET = 0.4, LEAST_TO_SERVE = 4;

/** A battery's own dice for what its strikes do (kept with the umpires', by its id). */
function batteryDice(world: World, b: Battery): Rng {
  world.umpires ??= {};
  return (world.umpires[`battery:${b.id}`] ??= new Rng(seedFor(world.rng, `battery:${b.id}`)));
}


/** The battery's boxes as it stands now, the tide as it is. */
export function worksOf(world: World, b: Battery): WorksBody {
  return worksBody(b, b.platform - tideHeight(world, world.t, b), b.guns, b.works === "earthwork");
}

/** Whether a gun of the battery can be served now. */
export function canServe(b: Battery): boolean {
  return !b.silenced && b.gunners >= LEAST_TO_SERVE && b.guns.some((g) => g.state === "served");
}

/**
 * One step of the batteries: each strike on a battery (`BatteryStruck`) ruled, the gunners driven off or the battery
 * silenced. The events are what our deck sees: the battery slackening, silenced.
 */
export function stepBatteries(world: World, shot: readonly GameEvent[]): GameEvent[] {
  const out: GameEvent[] = [];
  for (const b of world.batteries ?? []) {
    const t = world.t;
    for (const e of shot) {
      if (e.type !== "BatteryStruck" || e.data?.target !== b.id) continue;
      b.struck.push(t);
      const d = e.data, part = String(d.part), pellets = Number(d.pellets ?? 1), rng = batteryDice(world, b);
      const kind = gunOf(world, String(d.by), String(d.gun));
      const kg = ((kind?.shotLb ?? 18) * LB_KG) / Math.max(1, ballsInRound(d.shot as ShotKind, kind?.shotLb ?? 18));
      const multi = d.shot === "grape" || d.shot === "canister";
      if (part === "gun") {
        const g = b.guns.find((x) => x.id === d.gun);
        const chance = multi ? 1 - Maths.pow(1 - DISMOUNT_PELLET, pellets) : DISMOUNT * Math.min(1, (0.5 * kg * Number(d.speed) ** 2) / DISMOUNT_REF_J);
        if (g?.state === "served" && rng.next() < chance) g.state = "dismounted";
      }
      // Under cover, or gone from a silenced battery, the gunners are not where the shot falls.
      const away = b.silenced !== undefined || b.slackUntil! > t;
      if ((part === "men" || part === "gun") && !away) {
        const n = Math.min(b.gunners, poisson(rng, multi ? MEN_PELLET * pellets : MEN_BALL));
        if (n) { b.gunners -= n; b.down += n; b.fallen.push({ t, n }); }
      }
    }
    b.struck = b.struck.filter((x) => t - x < FEAR_WINDOW_S);
    b.fallen = b.fallen.filter((x) => t - x.t < FEAR_WINDOW_S);
    if (b.silenced !== undefined) continue;
    if (!canServe(b)) {
      b.silenced = t;
      out.push({ t, type: "BatterySilenced", significance: 2, data: { battery: b.id, name: b.name } });
      continue;
    }
    const men = b.fallen.reduce((n, x) => n + x.n, 0);
    if ((b.struck.length >= FEAR_STRIKES || men >= FEAR_MEN) && !(b.slackUntil! > t)) {
      b.slackUntil = t + SLACK_S;
      b.struck = [];
      b.fallen = [];
      out.push({ t, type: "BatterySlackened", significance: 1, data: { battery: b.id, name: b.name } });
    }
  }
  return out;
}
