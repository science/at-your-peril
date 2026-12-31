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
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { relativeBearing, type Pt } from "../core/relative.ts";
import { CABLE } from "../core/units.ts";
import { reachOf } from "./tactics.ts";
import { chasePortBody, GUN_KINDS, type GunSpec } from "../ship/guns.ts";
import type { ChaseMount, ShipClass } from "../ship/types.ts";
import { ensureGuns, gunPace, runOutThese, type GunsState } from "./guns.ts";
import { atQuarters, clearedForAction, clearingLeft } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
import { isOurs, ours, type Vessel, type World } from "./world.ts";
import { currentWind } from "../weather/wind.ts";

export type ChasePort = ChaseMount["port"];

/** Seconds of shifting for each hundredweight of gun, an average crew (ESTIMATE). */
export const SHIFT_S_PER_CWT = 8;
/**
 * The sea (m) at which green water comes over the bow of a ship heading into it, so that a bow chaser on an
 * open deck cannot be worked (ESTIMATE: Beaufort 6's large waves; the user's assertion, chase-guns.md), and
 * how far off the bow the sea must come from (deg, ESTIMATE).
 */
export const HEAD_SEA_M = 2.5, HEAD_SEA_ARC = 60;
/** The sea (m) in which a bridle port on a gun deck is kept shut, whatever her heading (ESTIMATE, chase-guns.md). */
export const BRIDLE_SHUT_M = 2;
/** An open-deck bow gun's arc is centred this far (deg) to its own side of right ahead: it fires through the bulwark beside the head. */
const OPEN_BOW_OUT = 20;
/** The coded captains (`chaseWanted`): she within this of a chase port's line to shift to it, and drawn this far off it to shift back (deg; ESTIMATES). */
export const CHASE_ON = 30, CHASE_KEEP = 75;
/** Nor within this range (m): close aboard the broadside serves (ESTIMATE). */
export const CHASE_MIN = 3 * CABLE;
/** A chase is both ships running the same way: their headings within this (deg) to begin it, and CHASE_KEEP to keep on (ESTIMATE). */
export const CHASE_SAME_WAY = 60;


export type ShiftAnswer =
  | { ok: true; port: ChasePort | null; guns: number; seconds: number; runOut?: true }
  | { ok: false; why: "not at quarters" | "none" | "forbidden" | "already" }
  | { ok: false; why: "clearing"; seconds: number };

/** The guns of hers listed for a port. */
export function chasersFor(v: Vessel, port: ChasePort): readonly GunSpec[] {
  let kept = CHASERS.get(v.cls);
  if (!kept) {
    const arm = v.cls.armament ?? [];
    const of = (p: ChasePort) => Object.freeze((v.cls.chasers ?? []).filter((c) => c.port === p).map((c) => arm.find((g) => g.id === c.gun)!).filter((g) => g));
    CHASERS.set(v.cls, kept = { bow: of("bow"), stern: of("stern") });
  }
  return kept[port];
}

/** Each class's chase guns for each port: asked every step, and the same for every ship of the class (T16). */
const CHASERS = new WeakMap<ShipClass, Record<ChasePort, readonly GunSpec[]>>();

/** The port a gun stands at now, if it has been shifted to one. */
export function chasePortOf(st: GunsState | undefined, g: GunSpec): ChasePort | undefined {
  return st?.state[g.id]?.chase;
}

/** Where a chase gun stands (m, x east, y north), or its muzzle `out` m beyond it, along the ship. */
export function chasePortAt(v: Vessel, g: GunSpec, port: ChasePort, out = 0): Pt {
  const h = (v.ship.heading * Math.PI) / 180, at = chasePortBody(v.cls.hull.lwl, g.side, port);
  const along = at.x + (port === "bow" ? out : -out), across = at.y;
  return { x: v.ship.x + along * Maths.sin(h) + across * Maths.cos(h), y: v.ship.y + along * Maths.cos(h) - across * Maths.sin(h) };
}

/** The mount a gun of hers is listed at for a port. */
const mountOf = (v: Vessel, g: GunSpec, port: ChasePort) => v.cls.chasers?.find((c) => c.gun === g.id && c.port === port);

/**
 * Whether a target lies within a chase gun's arc, its carriage's training about the line it fires along: right
 * astern at a stern port, right ahead at a bridle port, and at an open deck's bow port a little to its own side,
 * so that it bears from a little across the stem to four points on its own bow (chase-guns.md).
 */
export function chaseBears(v: Vessel, g: GunSpec, port: ChasePort, target: Pt): boolean {
  const rel = relativeBearing(v.ship, target);
  const line = port === "stern" ? 180 : mountOf(v, g, port)?.under ? 0 : (g.side === "starboard" ? OPEN_BOW_OUT : -OPEN_BOW_OUT);
  return Math.abs(norm180(rel - line)) <= GUN_KINDS[g.kind]!.train;
}

/**
 * Whether the sea stops a chase gun (chase-guns.md): at a bridle port on a gun deck, shut in a seaway; at an
 * open deck's bow port, swamped in a heavy head sea. Stern ports are not hindered (not modelled).
 */
export function chaseHindered(world: World, v: Vessel, g: GunSpec, port: ChasePort): "shut" | "swamped" | null {
  if (port !== "bow") return null;
  const h = world.sea.waveHeight;
  if (mountOf(v, g, port)?.under) return h >= BRIDLE_SHUT_M ? "shut" : null;
  const seaFrom = currentWind(world.wind).dir;
  return h >= HEAD_SEA_M && Math.abs(norm180(seaFrom - v.ship.heading)) <= HEAD_SEA_ARC ? "swamped" : null;
}

/**
 * The chase port a coded captain wants (the-convoy-orders.md, 11), given where his enemy lies off his bow
 * (`rel`, deg), her range, and how far her heading differs from his (`across`, deg): in a chase only, both
 * running the same way, the bow with her ahead, chasing, the stern with her astern, fleeing; between CHASE_MIN
 * and his long guns' reach, and only with guns listed for it. A port in use is kept until she draws CHASE_KEEP
 * off its line or turns as far across his course, then the guns go back (null). A fight, not a chase, is
 * fought with the broadside.
 *
 * `running` (T171, windward-fight.ts): he means only to get away, and has no broadside fight to weaken. The stern is
 * wanted whenever she lies astern, at any range and whatever her heading, and kept until she draws CHASE_KEEP off it.
 */
export function chaseWanted(v: Vessel, rel: number, range: number, across: number, now: ChasePort | null, running = false): ChasePort | null {
  const off = (p: ChasePort) => Math.abs(norm180(rel - (p === "bow" ? 0 : 180)));
  if (running) return chasersFor(v, "stern").length && off("stern") <= (now === "stern" ? CHASE_KEEP : CHASE_ON) ? "stern" : null;
  const reach = reachOf(v.cls).long, turned = Math.abs(norm180(across));
  if (turned <= CHASE_SAME_WAY && range >= CHASE_MIN && range <= reach)
    for (const p of ["bow", "stern"] as const) if (chasersFor(v, p).length && off(p) <= CHASE_ON) return p;
  return now && off(now) <= CHASE_KEEP && turned <= CHASE_KEEP && range <= reach ? now : null;
}

/** The chase port her guns stand at or are being shifted to, if any. */
export function chasePortInUse(v: Vessel): ChasePort | null {
  const st = v.guns;
  if (!st) return null;
  for (const s of Object.values(st.state)) { const p = s.shifting ? s.shifting.to : s.chase; if (p) return p; }
  return null;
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
  if (!moving.length) {
    // At their port already, but housed there with the guns secured: run them out where they stand.
    const housed = to ? guns.filter((g) => !st.state[g.id]!.shifting) : [];
    const seconds = housed.length ? runOutThese(world, v, housed) : null;
    return seconds === null ? { ok: false, why: "already" } : { ok: true, port: to, guns: housed.length, seconds, runOut: true };
  }
  const seconds = shift(world, v, moving, to);
  return { ok: true, port: to, guns: moving.length, seconds };
}

/**
 * The retreat beaten: every chase gun hauled back to its broadside port, in the time a shift takes (the user,
 * 2026-12-11), there to be secured. No quarters needed. The seconds it takes, or 0 with none shifted.
 */
export function returnChasers(world: World, v: Vessel): number {
  const st = v.guns;
  if (!st) return 0;
  const guns = (v.cls.armament ?? []).filter((g) => { const s = st.state[g.id]!; return !s.dismounted && (s.chase || (s.shifting && s.shifting.to)); });
  return guns.length ? shift(world, v, guns, null) : 0;
}

function shift(world: World, v: Vessel, moving: readonly GunSpec[], to: ChasePort | null): number {
  const st = ensureGuns(v);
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
  return seconds;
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
  // Ours: the first lieutenant says once that the sea stops the bow chasers, and again only after it has eased.
  const bow = chasersFor(v, "bow").filter((g) => st.state[g.id]!.chase === "bow" && !st.state[g.id]!.dismounted);
  const hindered = bow.length && isOurs(world, v) ? chaseHindered(world, v, bow[0]!, "bow") : null;
  if (hindered && !st.chaseHinderedTold) out.push({ t: world.t, type: "ChasersSwamped", significance: 1, data: { vessel: v.id, how: hindered } });
  if (hindered) st.chaseHinderedTold = true;
  else delete st.chaseHinderedTold;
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
