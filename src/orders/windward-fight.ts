/**
 * The weatherly escort fights as one (tickets.md, T171; docs/design/the-escorts-together.md, "The weatherly one"). The
 * user, 2026-12-21: "The lugger will run and her best tactic is to run upwind, and fire ball at the chasing ship at the
 * rigging and sails, while trying to stay as far away as possible."
 *
 * For an escort of the convoy who lies closer to the wind than the sloop (the lugger, never the brig):
 * - **While her consort fights beside her** under the commodore's orders she keeps her part (consort.ts).
 * - **Her consort struck, she runs:** close-hauled on the tack that takes her from the sloop, under all the sail she can
 *   carry; or, the sloop to windward of her, as high as she can without closing it. Her guns are laid high with round shot, and fire as they bear while the sloop is within their reach. She does
 *   not yaw to bring one to bear: it would cost her ground, and ground is what saves her.
 * - **Alone with her consort still fighting** (`--escorts as-now`, or he is out of her sight) she does not desert him: she
 *   keeps the weather gauge, outside the sloop's carronades and within her own long guns.
 * - **In a calm** there is no wind to work to: running she sweeps directly from the sloop (sweeps.md, S7), and alone she
 *   fights by the rules as before.
 * - **Crippled,** or pressing a beaten sloop (press.ts), she fights by the rules as before.
 *
 * It is a state of her captain's (`Captain.windward`), not one of the plans a live provider is asked about (`PLANS`), and
 * it draws no dice. His orders are given by `runWindward` (routines.ts).
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, rangeTo, windwardOf } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { CABLE, toKnots } from "../core/units.ts";
import type { ShipClass } from "../ship/types.ts";
import { captainOf, type Captain, type Look } from "./captain.ts";
import { clarity, vesselTarget } from "./clarity.ts";
import { consortOf } from "./consort.ts";
import { spokenName } from "./known.ts";
import { becalmed, LIGHT_WAY_KN } from "./routines.ts";
import { sightOf } from "./sight.ts";
import { reachOf } from "./tactics.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

export type WindwardHow = "run" | "gauge";

/** What it is decided on: a plain record, as the other rules read (`RuleFacts`). */
export interface WindwardFacts {
  /** She lies closer to the wind than the sloop, by WEATHERLIER and more. */
  weatherlier: boolean;
  /** She cannot work to windward: a mast or the wheel gone, or CRIPPLED_SHARE of her canvas. */
  crippled: boolean;
  /** She presses a beaten or slack sloop (press.ts). */
  pressing: boolean;
  /** Her consort fights beside her under the commodore's orders, in her sight. */
  supporting: boolean;
  consortBeaten: boolean;
  /** No wind where she lies: no gauge to keep. */
  becalmed: boolean;
}

/**
 * She lies this much closer to the wind than the sloop, or more (deg), to be the weatherly one: about a quarter of a
 * point, more than two measurements of one rig differ by. ESTIMATE.
 */
export const WEATHERLIER = 3;
/** This share of her canvas shot away and she is crippled. ESTIMATE. */
export const CRIPPLED_SHARE = 1 / 3;
/** What she does: runs to windward, keeps the weather gauge, or null, fights by the rules as before. */
export function windwardChoice(r: WindwardFacts): WindwardHow | null {
  if (!r.weatherlier || r.crippled || r.pressing) return null;
  if (r.consortBeaten) return "run";
  return r.supporting || r.becalmed ? null : "gauge";
}

/** Whether she lies closer to the wind than her enemy, as her captain knows the two rigs. */
export const weatherlier = (l: Pick<Look, "v" | "enemy">): boolean =>
  l.enemy.crew.weatherliness.closeHauledTwa - l.v.crew.weatherliness.closeHauledTwa >= WEATHERLIER;

/** Whether she cannot work to windward (`WindwardFacts.crippled`). */
export function crippled(v: Vessel): boolean {
  const r = v.rulings;
  if (r?.wheel || r?.log.some((x) => x.mast && x.away)) return true;
  const area = (gone: boolean) => v.cls.sails.reduce((t, s) => t + (!s.studding && (!gone || v.ship.sails[s.id]?.lost) ? s.area : 0), 0);
  return area(true) >= CRIPPLED_SHARE * area(false);
}

/** The convoy's other escort, with orders from the commodore or without. */
function mateOf(world: World, v: Vessel): Vessel | undefined {
  const id = world.convoy?.vessels.find((x) => x.role === "escort" && x.id !== v.id)?.id;
  return world.ships.find((x) => x.id === id);
}

/** The facts of the choice, from his look; null for any ship but an escort of a convoy. */
export function windwardFacts(l: Look): WindwardFacts | null {
  const { world, v, c } = l, cv = world.convoy;
  if (!cv || cv.stranger || !cv.vessels.some((x) => x.id === v.id && x.role === "escort")) return null;
  const mate = mateOf(world, v), fighting = consortOf(l), seen = fighting ? sightOf(world, v, fighting) : null;
  return {
    weatherlier: weatherlier(l), crippled: crippled(v), pressing: !!c.pressing,
    supporting: !!seen && seen.lost === undefined, consortBeaten: !!mate?.rulings?.beaten,
    becalmed: becalmed(l),
  };
}

/** Keeping the gauge, she keeps this much further off than the sloop's carronades reach (a share of it). ESTIMATE. */
const CLEAR_OF_CARRONADES = 1.1;
/** The other tack must take her this much more directly away from the sloop (cosines) before she goes about for it. ESTIMATE. */
const TACK_GAIN = 0.3;
/** Nearer than this to losing the weather gauge (m), she hauls her wind. ESTIMATE. */
const GAUGE_KEPT = CABLE;

/** The nearest and the furthest she means to lie from the sloop, keeping the gauge (m): the escorts' long shot (captain-rules.ts). */
export function runningRange(mine: ShipClass, hers: ShipClass): { near: number; far: number } {
  const r = reachOf(hers), far = 0.85 * reachOf(mine).long;
  return { near: Math.min(CLEAR_OF_CARRONADES * (r.carronade || r.long / 2), 0.9 * far), far };
}

/**
 * The course she wants (deg). Running from a sloop to windward of her: as high as she can without closing it. Running, or with the sloop near or the gauge in doubt: close-hauled on the tack that takes
 * her from the sloop; in a calm, directly from the sloop. Keeping the gauge, the sloop beyond `far`: down to a place to windward of the sloop where she will
 * be; else the sloop abeam. `close` is the nearest she can steer to the wind.
 */
export function windwardCourse(l: Look, how: WindwardHow, close: number): number {
  const { me, her, f } = l, from = f.wind.from;
  const cos = (a: number, b: number) => Maths.cos((norm180(a - b) * Math.PI) / 180);
  const now = norm180(me.heading - from) >= 0 ? 1 : -1, away = bearingTo(her, me);
  if (becalmed(l)) return away;
  // With too little way to go about smartly she stands on, as the other captains do in light airs (routines.ts).
  const way = toKnots(Maths.hypot(me.east, me.north)) >= LIGHT_WAY_KN;
  const tack = way && cos(from - now * close, away) - cos(from + now * close, away) > TACK_GAIN ? -now : now;
  const hauled = norm360(from + tack * close);
  if (how === "run") {
    // The sloop to windward of her: hauled, she would beat up towards the sloop. She lies as high as she can with the
    // sloop no further forward than her beam, and hauls up again as it draws aft; never with the wind abaft her beam.
    const off = norm180(bearingTo(me, her) - from) * tack;
    return windwardOf(me, her, from) < 0 ? norm360(from + tack * Math.min(90, Math.max(close, off + 90))) : hauled;
  }
  const { near, far } = runningRange(l.v.cls, l.enemy.cls), up = windwardOf(me, her, from);
  if (f.range < near || up < GAUGE_KEPT) return hauled;
  const mid = (near + far) / 2, r = (from * Math.PI) / 180;
  if (f.range > far) {
    // Where she will be when I could be up with her, ten minutes on at most.
    const s = Math.min(600, (f.range - mid) / Math.max(2, Maths.hypot(me.east, me.north)));
    return bearingTo(me, { x: her.x + her.east * s + mid * Maths.sin(r), y: her.y + her.north * s + mid * Maths.cos(r) });
  }
  const to = bearingTo(me, her), a = norm360(to - 90), b = norm360(to + 90);
  return Math.abs(norm180(a - me.heading)) <= Math.abs(norm180(b - me.heading)) ? a : b;
}

/** Heading within this of close-hauled (deg), anyone can see she has hauled her wind. ESTIMATE. */
const HAULED = 12;

/**
 * The first lieutenant sees an escort haul her wind to keep the weather gauge (T171, 4): once for each spell of it, when
 * she lies close-hauled to windward of us, in sight from our deck.
 */
export function watchWindward(world: World): GameEvent[] {
  const out: GameEvent[] = [], us = ours(world);
  for (const v of world.ships) {
    const w = captainOf(v)?.windward;
    if (!w || w.told || v.rulings?.beaten || windwardOf(v.ship, us.ship, world.wind.meanDir) <= 0) continue;
    if (Math.abs(norm180(world.wind.meanDir - v.ship.heading)) > v.crew.weatherliness.closeHauledTwa + HAULED) continue;
    if (spokenName(world, v.id) === null || clarity(world, us, "deck", vesselTarget(v)) <= 0) continue;
    w.told = true;
    out.push({ t: world.t, type: "EscortHaulsWind", significance: 2, data: { vessel: v.id, name: v.ship.name } });
  }
  return out;
}

/** The god view's words for her (T171, 4), or null when she fights by the rules as before. */
export function windwardWords(world: World, v: Vessel, c: Captain): string | null {
  if (!c.windward) return null;
  if (c.windward.how === "gauge") return "alone: keeps the weather gauge";
  return `runs to windward: the ${mateOf(world, v)?.ship.name ?? "other"} has struck`;
}
