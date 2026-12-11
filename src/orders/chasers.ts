/**
 * Bow and stern chasers (docs/design/chasers.md): guns shifted from their broadside ports to ports
 * at the bow or the stern, bearing ahead or astern, laid on the pitch.
 *
 * - **Which guns:** the class's list (`ShipClass.chasers`), long guns only.
 * - **Shifting:** each gun is run in and hauled to its new port by its crew, 8 s a hundredweight of
 *   gun at an average crew's pace (ESTIMATE, `chase-guns.md`); then it is loaded and run out there
 *   by the gun drill as any gun wanted out. Shifting back is the same.
 * - **Where it stands and bears:** a bow port a metre abaft the stem, a little to the gun's side of
 *   it; a stern port at the counter. It bears within its carriage's training of right ahead or
 *   astern. Firing is `firing.ts`.
 */
import { norm180 } from "../core/angles.ts";
import { relativeBearing, type Pt } from "../core/relative.ts";
import { GUN_KINDS, type GunSpec } from "../ship/guns.ts";
import type { ChaseMount } from "../ship/types.ts";
import { ensureGuns, gunPace, type GunsState } from "./guns.ts";
import { atQuarters, clearedForAction, clearingLeft } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

export type ChasePort = ChaseMount["port"];

/** Seconds of shifting for each hundredweight of gun, an average crew (ESTIMATE). */
export const SHIFT_S_PER_CWT = 8;
/** A bow port's distance abaft the stem, and a stern port's inside the stern (m, ESTIMATE). */
const BOW_IN = 1, STERN_IN = 0.5;
/** How far to its side of the centre line a chase gun stands (m, ESTIMATE): beside the stem at the bow, wider at the stern. */
const BOW_OUT = 0.8, STERN_OUT = 1.2;

export type ShiftAnswer =
  | { ok: true; port: ChasePort | null; guns: number; seconds: number }
  | { ok: false; why: "not at quarters" | "none" | "forbidden" | "already" }
  | { ok: false; why: "clearing"; seconds: number };

/** The guns of hers listed for a port. */
export function chasersFor(v: Vessel, port: ChasePort): GunSpec[] {
  const arm = v.cls.armament ?? [];
  return (v.cls.chasers ?? []).filter((c) => c.port === port).map((c) => arm.find((g) => g.id === c.gun)!).filter((g) => g);
}

/** The port a gun stands at now, if it has been shifted to one. */
export function chasePortOf(st: GunsState | undefined, g: GunSpec): ChasePort | undefined {
  return st?.state[g.id]?.chase;
}

/** Where a chase gun stands (m, x east, y north), or its muzzle `out` m beyond it, along the ship. */
export function chasePortAt(v: Vessel, g: GunSpec, port: ChasePort, out = 0): Pt {
  const h = (v.ship.heading * Math.PI) / 180, half = v.cls.hull.lwl / 2;
  const along = port === "bow" ? half - BOW_IN + out : -(half - STERN_IN + out);
  const across = (g.side === "starboard" ? 1 : -1) * (port === "bow" ? BOW_OUT : STERN_OUT);
  return { x: v.ship.x + along * Math.sin(h) + across * Math.cos(h), y: v.ship.y + along * Math.cos(h) - across * Math.sin(h) };
}

/** Whether a target lies within a chase gun's arc: its carriage's training about right ahead, or right astern. */
export function chaseBears(v: Vessel, g: GunSpec, port: ChasePort, target: Pt): boolean {
  const rel = relativeBearing(v.ship, target);
  return Math.abs(norm180(rel - (port === "bow" ? 0 : 180))) <= GUN_KINDS[g.kind]!.train;
}

/** How far a chase gun is raised (deg) by her pitch (+ bow up): the bow's gun with it, the stern's against it. */
export const pitchRaised = (port: ChasePort, pitch: number) => (port === "bow" ? pitch : -pitch);

/**
 * Shift the guns listed for a port to it ("shift guns to the bow ports"), or every shifted gun back to
 * its broadside port (`to` null): each run in, hauled across, then loaded and run out at the chase port.
 */
export function shiftChasers(world: World, to: ChasePort | null, v: Vessel = ours(world)): ShiftAnswer {
  if (world.exercise) return { ok: false, why: "forbidden" };
  const st = ensureGuns(v), arm = v.cls.armament ?? [];
  const guns = to ? chasersFor(v, to) : arm.filter((g) => st.state[g.id]!.chase || st.state[g.id]!.shifting);
  if (!guns.length) return { ok: false, why: "none" };
  if (!atQuarters(world, v)) return { ok: false, why: "not at quarters" };
  if (!clearedForAction(world, v)) return { ok: false, why: "clearing", seconds: clearingLeft(world, v) };
  const moving = guns.filter((g) => { const s = st.state[g.id]!; return !s.dismounted && (s.shifting ? s.shifting.to !== to : (s.chase ?? null) !== to); });
  if (!moving.length) return { ok: false, why: "already" };
  let seconds = 0;
  for (const g of moving) {
    const s = st.state[g.id]!, pace = gunPace(v, st, g) ?? 1;
    const secs = GUN_KINDS[g.kind]!.weightCwt * SHIFT_S_PER_CWT * pace;
    seconds = Math.max(seconds, secs);
    s.stage = s.stage === "secured" ? "secured" : "cast-loose";
    s.portOpen = false;
    s.busy = null;
    delete s.readyAt;
    delete s.chase;
    s.shifting = { to, until: world.t + secs };
  }
  if (to) delete (st.chaseTold ??= {})[to];
  return { ok: true, port: to, guns: moving.length, seconds };
}

/**
 * Each step: a gun whose shifting is done stands at its new port, wanted loaded and run out there (or,
 * shifted back, cast loose at its broadside port). Told once when a port's guns are all run out.
 */
export function stepChasers(world: World, v: Vessel): GameEvent[] {
  const st = v.guns;
  if (!st || !v.cls.chasers) return [];
  const out: GameEvent[] = [];
  for (const g of v.cls.armament ?? []) {
    const s = st.state[g.id]!;
    if (!s.shifting || world.t < s.shifting.until - 1e-9) continue;
    const to = s.shifting.to;
    delete s.shifting;
    if (to) { s.chase = to; s.want = "run-out"; s.load = true; }
    else if (s.want === "run-out") s.want = "cast-loose";
  }
  for (const port of ["bow", "stern"] as const) {
    const guns = chasersFor(v, port).filter((g) => st.state[g.id]!.chase === port && !st.state[g.id]!.dismounted);
    if (!guns.length || st.chaseTold?.[port]) continue;
    if (guns.every((g) => st.state[g.id]!.stage === "run-out" && !st.state[g.id]!.busy)) {
      (st.chaseTold ??= {})[port] = true;
      out.push({ t: world.t, type: "ChasersRunOut", significance: 1, data: { vessel: v.id, port, guns: guns.length, kind: guns[0]!.kind } });
    }
  }
  return out;
}
