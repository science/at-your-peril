/**
 * Yawing to fire as the broadside is ready (T107 part 3, the user's idea, 2026-12-18: "holding the guns for a
 * broadside when you have to veer is necessary tactics when the enemy is ahead"). A standing order: each side holds
 * its fire until its whole broadside is ready (fire by broadsides, firing.ts), she keeps her course or her station,
 * and each time the broadside that a yaw would bring to bear is ready within the guns' best work, the master yaws her
 * (yaw.ts), it fires, and she comes back.
 *
 * Beyond their best work (`goodWork`, the range at which most of the broadside does good work), where the gun
 * captains would still fire (`withinWill`), she does not yaw: the first lieutenant asks once whether to yaw and fire
 * at this range, and a yes holds until the range changes band. Beyond the gun captains' range nothing would fire, and
 * nothing is asked. Fire as they bear, or cease fire, ends the order.
 */
import * as Maths from "../core/maths.ts";
import { courseName, norm180 } from "../core/angles.ts";
import { GUN_KINDS, type GunSide, type ShotKind } from "../ship/guns.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import { AT_WILL_REACH, BROADSIDE_SHARE, broadsideReady, fireByBroadside, setGunTarget } from "./firing.ts";
import { goodWork, reachWords } from "./gun-range.ts";
import { gunsOf } from "./guns.ts";
import { atQuarters } from "./quarters.ts";
import { gunReach } from "./tactics.ts";
import { trackedVessel } from "./tracked.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";
import { chaseAgain, turnBack, yaw, type YawTask } from "./yaw.ts";

/** The standing order (`GunsState.yawFire`): at whom; the band the range was in when last looked at, and since when. */
export interface YawFire {
  target: string;
  band?: YawBand;
  bandSince?: number;
  /** The captain's yes to yawing beyond the guns' best work, held until the band changes. */
  beyond?: true;
  /** A yaw refused (the wind, nothing to fire): not tried again before this, nor said again in the same words. */
  waitUntil?: number;
  refused?: string;
}

/** Within the guns' best work, beyond it but within the gun captains' range, or beyond every gun. */
export type YawBand = "good" | "beyond" | "out";

/** A yaw refused is not tried again for this long (s; ESTIMATE). */
const REFUSED_WAIT_S = 60;
/** Her broadside bears within this of abeam (deg), as in yaw.ts: the broadside then fires of itself. */
const BEARS_WITHIN = 25;

/** The shot most of her guns hold or are loading. */
function heldShot(v: Vessel): ShotKind {
  const held: Partial<Record<ShotKind, number>> = {};
  for (const s of Object.values(gunsOf(v).state)) { const h = s.busy?.load?.shot ?? s.loaded?.shot; if (h) held[h] = (held[h] ?? 0) + 1; }
  return (Object.entries(held) as [ShotKind, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "round";
}

/** Her bearing from us, relative to our head (deg, + to starboard). */
const relOf = (us: Vessel, her: { x: number; y: number }) => norm180((Maths.atan2(her.x - us.ship.x, her.y - us.ship.y) * 180) / Math.PI - us.ship.heading);

/** The range of the vessel the order names, and its band: the guns' best work (`good`) and the gun captains' reach (`will`), in m. */
export function yawBand(world: World, v: Vessel = ours(world)): { band: YawBand; range: number; good: number; will: number; name: string } | null {
  const yf = gunsOf(v).yawFire, id = yf?.target ?? gunsOf(v).target;
  const her = id ? trackedVessel(world, id, v) : null;
  if (!her) return null;
  const range = Maths.hypot(her.x - v.ship.x, her.y - v.ship.y), st = gunsOf(v);
  const good = goodWork(v, heldShot(v)).m;
  // The held broadside fires once BROADSIDE_SHARE of it bears within the gun captains' range (firing.ts): the reach that
  // share of the guns has, not the longest gun's (the agent's UAT, 2026-12-19: the long six's, where no broadside fired).
  const reaches = (v.cls.armament ?? []).filter((g) => !st.state[g.id]?.dismounted).map((g) => AT_WILL_REACH * gunReach(GUN_KINDS[g.kind]!)).sort((a, b) => b - a);
  const will = reaches[Math.max(0, Math.ceil(reaches.length * BROADSIDE_SHARE) - 1)] ?? 0;
  return { band: range <= good ? "good" : range <= will ? "beyond" : "out", range, good, will, name: her.name };
}

/** "Yaw to fire as the broadside is ready": the order given, and the master's answer. */
export function yawToFire(world: World, id: string): string {
  const v = ours(world);
  if (!atQuarters(world)) return "We're not at quarters, sir: the guns would not fire. Beat to quarters first.";
  if (!trackedVessel(world, id)) return "I can't see her, sir.";
  setGunTarget(world, id);
  const r = fireByBroadside(world);
  if (!r.ok) {
    return r.why === "clearing" ? "She's still clearing for action, sir: the guns can't fire yet."
      : r.why === "none out" ? "The guns are not run out, sir: there's no broadside to yaw for. Run them out first."
      : "We're not at quarters, sir: the guns would not fire. Beat to quarters first.";
  }
  gunsOf(v).yawFire = { target: id };
  // What each yaw comes back to, as the yaw itself goes back (yaw.ts): the chase, the station, hove to (the agent's UAT, 2026-12-19).
  const back = v.crew.station?.conned ? "take up our station again" : (turnBack(v) ?? chaseAgain(v))?.words.replace(/ to [NESW][\w ]*$/, " to her course") ?? "come back to her course";
  return `Aye aye, sir: each broadside held till it's ready, and I'll yaw her to bring it to bear and ${back} each time.`;
}

/** The captain's yes to yawing beyond the guns' best work (the first lieutenant's question): held until the band changes. */
export function acceptYawBeyond(world: World): void {
  const yf = gunsOf(ours(world)).yawFire;
  if (yf) yf.beyond = true;
}

/** The side a yaw would bring to bear on her, ready and not bearing already; null when there is nothing to yaw for. */
function sideToYaw(world: World, v: Vessel, yf: YawFire): GunSide | null {
  const her = trackedVessel(world, yf.target, v);
  if (!her) return null;
  const rel = relOf(v, her), side: GunSide = rel >= 0 ? "starboard" : "larboard";
  if (Math.abs(Math.abs(rel) - 90) <= BEARS_WITHIN) return null; // she bears: the held broadside fires of itself
  return broadsideReady(gunsOf(v), v, side, world.t) ? side : null;
}

/**
 * The standing order, each step after the guns and the yaw in hand: ended by any other fire order; else, the broadside
 * a yaw would bring to bear ready within the guns' best work (or beyond it, told yes), the master yaws her and says so.
 */
export function stepYawFire(world: World, v: Vessel): GameEvent[] {
  const st = gunsOf(v), yf = st.yawFire;
  if (!yf) return [];
  if (st.fire !== "by-broadside") { delete st.yawFire; return []; }
  const b = yawBand(world, v);
  if (!b) return [];
  if (b.band !== yf.band) { yf.band = b.band; yf.bandSince = world.t; delete yf.beyond; }
  if (v.yaw || world.t < (yf.waitUntil ?? 0)) return [];
  const side = sideToYaw(world, v, yf);
  if (!side || b.band === "out" || (b.band === "beyond" && !yf.beyond)) return [];
  const said = yaw(world, yf.target);
  // The yaw lays the guns on her and fires as they bear: the standing order is kept.
  st.fire = "by-broadside";
  const t = world.t, task = v.yaw as YawTask | undefined;
  if (!task) {
    yf.waitUntil = t + REFUSED_WAIT_S;
    if (said === yf.refused) return [];
    yf.refused = said;
    return [{ t, type: "YawToFire", significance: 1, data: { words: said } }];
  }
  delete yf.refused;
  const spec = v.order?.spec, to = spec?.kind === "steer" ? ` to ${courseName(spec.heading)}` : "";
  const back = task.conned ? "take up our station on her again" : task.back?.words ?? "give you back the helm";
  return [{ t, type: "YawToFire", significance: 1, data: { side, words: `I'll yaw her${to} to bring the ${side} broadside to bear, sir, and ${back} once it's fired.` } }];
}

/**
 * The first lieutenant's question (T107 part 3): the broadside a yaw would bring to bear is ready, but she lies beyond
 * the guns' best work, where they would still fire: shall the master yaw her and fire at this range? Asked once in
 * each spell in that band.
 */
export function yawFireChecks(world: World): Seen[] {
  const v = ours(world), yf = gunsOf(v).yawFire;
  if (!yf || yf.beyond || v.yaw || gunsOf(v).fire !== "by-broadside") return [];
  const b = yawBand(world, v);
  if (!b || b.band !== "beyond" || yf.band !== "beyond") return [];
  const side = sideToYaw(world, v, yf);
  if (!side) return [];
  return [noticed("yaw-beyond", {
    grace: 0, due: world.t, matter: `${yf.target}:${yf.bandSince ?? 0}`, proposal: { kind: "yaw-beyond" },
    facts: { side, name: b.name, range: reachWords(b.range), good: reachWords(b.good) },
  })];
}
