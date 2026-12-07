/**
 * Firing the great guns (docs/design/gunnery.md, model 3; D4).
 *
 * - **A gun fires** when it is loaded, run out and pointed (`GunState.readyAt`), the target lies
 *   within its arc (trained up to `GunKind.train` either side of square), and the roll is in its window.
 * - **The window.** For her hull the gun's captain fires as she comes upright, "when the vessel is
 *   nearest on an even keel": as his side of the deck passes level in the roll, either way. For her
 *   rigging he fires as his side rises (the French rule in Douglas), once a roll. In a smooth sea there
 *   is no roll and no wait. He fires early or late by his crew's training, and the roll at the moment
 *   he fires is added to the gun's elevation (`Shot.rollError`).
 * - **Laid by his table** (`src/crew/laying.ts`, the table from the flight: fall-of-shot.md, F1): the range he judges, the carriage's limits after the
 *   heel, so that the low side may fall short and the high side fly over.
 * - **"Fire as they bear"** is a standing order: each gun fires in its own first window. **"Fire a
 *   broadside"** fires every gun of the side that is ready at the next window, at one moment, with one
 *   moment's error for them all; a gun still loading misses it. **"Cease firing"** ends both.
 * - **The gun recoils** in, empty, and its crew load and run it out again while it is wanted out.
 *
 * - **The gun's own errors** (D5): the ball fits its bore loosely and the powder varies, so each shot
 *   leaves a little off its line (0.5 degrees), its elevation (0.3) and its velocity (2%), all
 *   ESTIMATES. Then it is loosed to fly (`shot.ts`). Each shot is recorded with where the gunner's
 *   table says it grazes (`Shot.reach`). Only our ship fires for now.
 */
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo, relativeBearing, type Pt } from "../core/relative.ts";
import { gunnerySkill } from "../crew/gun-drill.ts";
import { firingLag, judgedRange, lay, type Aim } from "../crew/laying.ts";
import { rollAt } from "../sailing/roll.ts";
import { gunnersGraze } from "../ballistics/table.ts";
import { GUN_KINDS, portSillAt, type GunSide, type GunSpec, type ShotKind } from "../ship/guns.ts";
import { ensureGuns, gunsOf, type GunsState } from "./guns.ts";
import { overGround } from "./reckoning.ts";
import { loose } from "./shot.ts";
import { atQuarters, clearedForAction, clearingLeft } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { DT, envOf, ours, type Vessel, type World } from "./world.ts";

/** The gun's axis above its port's sill (m): about a foot (docs/references/gunnery.md, addendum 2.4). */
const AXIS_ABOVE_SILL = 0.3;
/** The spread of a shot about its line and elevation (deg), and of its velocity (fraction): ESTIMATES. */
const LINE_ERROR = 0.5, ELEVATION_ERROR = 0.3, VELOCITY_ERROR = 0.02;
/** How far the muzzle stands out from the side when run out (m). */
const MUZZLE_OUT = 1.6;
/** A roll smaller than this either way (deg) is no roll: the guns do not wait for it. */
const SMOOTH = 0.5;
/** How long the god view keeps a shot (s). */
const SHOT_MEMORY = 20;

/** One shot fired: everything D5 needs to fly it, and the god view to draw it. */
export interface Shot {
  gun: string;
  side: GunSide;
  kind: string;
  shot: ShotKind;
  blank: boolean;
  aim: Aim;
  target: string;
  /** When the gun fired, the moment in the roll he chose, and when it was ready (s). */
  t: number;
  window: number;
  readyAt: number;
  /** The muzzle: where (m, x east, y north) and how high above the water (m). */
  x: number;
  y: number;
  height: number;
  /** The line of fire (deg true) and the elevation to the horizon (deg) as it left the gun, its own errors in. */
  azimuth: number;
  elevation: number;
  /** The gun's own errors: off the line laid and the elevation laid (deg), and in velocity (fraction). */
  lineError: number;
  elevationError: number;
  velocity: number;
  /** The gun's elevation on its carriage, and what he wanted to the horizon (deg). */
  carriage: number;
  wanted: number;
  laid: "short" | "over" | null;
  /** The roll's part in the elevation: how far his side moved between the moment chosen and the moment fired (deg). */
  rollError: number;
  /** The true range to the target and the range he judged (m). */
  range: number;
  judged: number;
  /** Where his table says a shot so laid, and fired on the roll, first grazes (m): before the gun's own errors. */
  reach: number;
}

export type FireAnswer =
  | { ok: true; ready: number; side?: GunSide }
  | { ok: false; why: "not at quarters" | "no target" }
  | { ok: false; why: "none run out" | "none bear"; side: GunSide }
  | { ok: false; why: "clearing"; seconds: number };

/** Something the guns can be fired at: a vessel or a sea object, by id. */
export function targetOf(world: World, id: string): (Pt & { name: string }) | null {
  const v = world.ships.find((x) => x.id === id);
  if (v) return { x: v.ship.x, y: v.ship.y, name: v.ship.name };
  const o = world.objects.find((x) => x.id === id);
  return o ? { x: o.x, y: o.y, name: o.name } : null;
}

/** Name what the guns are to be fired at (the mark, the ship engaged), or nothing. */
export function setGunTarget(world: World, id: string | null): void {
  const st = ensureGuns(ours(world));
  if (id) st.target = id;
  else delete st.target;
}

/** "the Circe", "the cask": how a target is named. */
export function targetName(name: string): string {
  return /^the /i.test(name) ? name : `the ${name}`;
}

/** The guns' target, if it is still there. */
export function gunTarget(world: World): (Pt & { id: string; name: string }) | null {
  const id = gunsOf(ours(world)).target;
  const t = id ? targetOf(world, id) : null;
  return t && id ? { ...t, id } : null;
}

/** Where a gun's port is (m, x east, y north), or its muzzle `out` m beyond it. */
function portAt(v: Vessel, g: GunSpec, out = 0): Pt {
  const h = (v.ship.heading * Math.PI) / 180, across = ((g.side === "starboard" ? 1 : -1) * (v.cls.hull.beam / 2 + out));
  return { x: v.ship.x + g.x * Math.sin(h) + across * Math.cos(h), y: v.ship.y + g.x * Math.cos(h) - across * Math.sin(h) };
}

/** Whether the target lies within the gun's arc. */
export function bears(v: Vessel, g: GunSpec, target: Pt): boolean {
  const rel = relativeBearing(v.ship, target);
  return Math.abs(norm180(rel - (g.side === "starboard" ? 90 : -90))) <= GUN_KINDS[g.kind]!.train;
}

/** How far a side of her deck is raised (deg; minus when lowered) by a list (+ to starboard). */
const raised = (side: GunSide, list: number) => (side === "starboard" ? -list : list);

/** Run out, loaded and pointed. */
function ready(st: GunsState, g: GunSpec, t: number): boolean {
  const s = st.state[g.id]!;
  return s.stage === "run-out" && !!s.loaded && !s.busy && (s.readyAt ?? 0) <= t + 1e-9;
}

/** The orders' gate: at quarters and cleared, with a target. */
function gate(world: World): { ok: false; why: "not at quarters" | "no target" } | { ok: false; why: "clearing"; seconds: number } | null {
  if (!atQuarters(world)) return { ok: false, why: "not at quarters" };
  if (!clearedForAction(world)) return { ok: false, why: "clearing", seconds: clearingLeft(world) };
  if (!gunTarget(world)) return { ok: false, why: "no target" };
  return null;
}

const readyBearing = (world: World, side?: GunSide) => {
  const v = ours(world), st = gunsOf(v), target = gunTarget(world)!;
  return (v.cls.armament ?? []).filter((g) => (!side || g.side === side) && ready(st, g, world.t) && bears(v, g, target)).length;
};

/** "Fire as they bear": the standing order. */
export function fireAsTheyBear(world: World): FireAnswer {
  const no = gate(world);
  if (no) return no;
  ensureGuns(ours(world)).fire = "as-they-bear";
  return { ok: true, ready: readyBearing(world) };
}

/** "Fire a broadside": the side she lies on, unless named; every gun of it ready at the next moment in the roll. */
export function fireBroadside(world: World, side?: GunSide): FireAnswer {
  const no = gate(world);
  if (no) return no;
  const v = ours(world), st = ensureGuns(v), target = gunTarget(world)!;
  const s = side ?? (relativeBearing(v.ship, target) >= 0 ? "starboard" : "larboard");
  const out = (v.cls.armament ?? []).filter((g) => g.side === s && ready(st, g, world.t));
  if (!out.length) return { ok: false, why: "none run out", side: s };
  const n = out.filter((g) => bears(v, g, target)).length;
  if (!n) return { ok: false, why: "none bear", side: s };
  st.broadside = s;
  return { ok: true, ready: n, side: s };
}

/** "Aim at her hull" or "aim at her rigging". */
export function aimAt(world: World, aim: Aim): { ok: true } {
  ensureGuns(ours(world)).aim = aim;
  return { ok: true };
}

/** "Cease firing". */
export function ceaseFiring(world: World): { ok: true } | { ok: false; why: "not firing" } {
  const st = ours(world).guns;
  if (!st?.fire && !st?.broadside) return { ok: false, why: "not firing" };
  st.fire = null;
  st.broadside = null;
  return { ok: true };
}

/**
 * The moment in this step (t - DT, t] that suits a side's guns: as the side passes level (her hull), or
 * passes level rising (her rigging). Now, in a smooth sea. Null if the roll gives none in this step.
 */
function windowIn(world: World, v: Vessel, side: GunSide, aim: Aim): number | null {
  const env = envOf(world), t = world.t;
  const at = (u: number) => raised(side, rollAt(u, v.cls, v.ship, env, v.id).angle);
  if (rollAt(t, v.cls, v.ship, env, v.id).amplitude < SMOOTH) return t;
  let a = t - DT, b = t;
  const ra = at(a), rb = at(b);
  const crosses = aim === "rigging" ? ra < 0 && rb >= 0 : (ra < 0 && rb >= 0) || (ra > 0 && rb <= 0);
  if (!crosses) return null;
  for (let i = 0; i < 20; i++) {
    const m = (a + b) / 2;
    if (Math.sign(at(m)) === Math.sign(ra)) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

/** Fire one gun at the moment `window`, `lag` seconds early or late: lay it, record the shot, and let it recoil. */
function fire(world: World, v: Vessel, st: GunsState, g: GunSpec, target: Pt & { id: string }, window: number, lag: number): Shot {
  const s = st.state[g.id]!, kind = GUN_KINDS[g.kind]!, charge = s.loaded!, skill = gunnerySkill(v.ship.crew);
  const env = envOf(world), port = portAt(v, g), aim = st.aim ?? "hull";
  const range = rangeTo(port, target);
  const height = portSillAt(g, v.ship.heel, v.cls.hull.beam) + AXIS_ABOVE_SILL;
  const judged = judgedRange(range, skill, world.rng.normal());
  const l = lay(kind, charge.shot, judged, raised(g.side, v.ship.heel), height, aim);
  const side = (u: number) => raised(g.side, rollAt(u, v.cls, v.ship, env, v.id).angle);
  const rollError = side(window + lag) - side(window);
  const lineError = LINE_ERROR * world.rng.normal(), elevationError = ELEVATION_ERROR * world.rng.normal();
  const velocity = 1 + VELOCITY_ERROR * world.rng.normal();
  const elevation = l.elevation + side(window) + rollError + elevationError;
  const azimuth = bearingTo(port, target) + lineError;
  const shot: Shot = {
    gun: g.id, side: g.side, kind: g.kind, shot: charge.shot, blank: charge.blank, aim, target: target.id,
    t: world.t, window, readyAt: s.readyAt ?? window, x: port.x, y: port.y, height,
    azimuth, elevation, lineError, elevationError, velocity, carriage: l.carriage, wanted: l.wanted, laid: l.laid,
    rollError, range, judged, reach: gunnersGraze(kind, charge.shot, elevation - elevationError, height),
  };
  const muzzle = portAt(v, g, MUZZLE_OUT);
  loose(world, v.id, { gun: g.id, target: target.id, kind: g.kind, shot: charge.shot, notional: charge.blank, at: { ...muzzle, z: height }, azimuth, elevation, carrier: overGround(v.ship, world.current), velocity });
  s.stage = "cast-loose"; // recoiled in, the port empty
  s.loaded = null;
  s.load = true;
  delete s.readyAt;
  return shot;
}

/** One step: each gun that should fire now, fires. */
export function stepFiring(world: World): GameEvent[] {
  const v = ours(world), st = v.guns;
  if (!st) return [];
  const t = world.t;
  if (st.shots) st.shots = st.shots.filter((x) => t - x.t < SHOT_MEMORY);
  if (!atQuarters(world)) { st.fire = null; st.broadside = null; }
  if (!st.fire && !st.broadside) return [];
  const target = gunTarget(world);
  if (!target) return [];
  const aim = st.aim ?? "hull", skill = gunnerySkill(v.ship.crew), arm = v.cls.armament ?? [];
  const events: GameEvent[] = [];
  const record = (side: GunSide, shots: Shot[], broadside: boolean) => {
    if (!shots.length) return;
    st.shots = [...(st.shots ?? []), ...shots];
    events.push({ t, type: "ShotsFired", significance: 1, data: { side, broadside, guns: shots.length, short: shots.filter((x) => x.laid === "short").length, over: shots.filter((x) => x.laid === "over").length, shots } });
  };
  for (const side of ["starboard", "larboard"] as const) {
    if (st.broadside !== side && st.fire !== "as-they-bear") continue;
    const window = windowIn(world, v, side, aim);
    if (window === null) continue;
    const guns = arm.filter((g) => g.side === side && ready(st, g, t) && bears(v, g, target));
    if (!guns.length) continue;
    if (st.broadside === side) {
      const lag = firingLag(skill) * world.rng.normal(); // one moment for them all
      record(side, guns.map((g) => fire(world, v, st, g, target, window, lag)), true);
      st.broadside = null;
    } else {
      record(side, guns.map((g) => fire(world, v, st, g, target, window, firingLag(skill) * world.rng.normal())), false);
    }
  }
  return events;
}
