/**
 * Hauling off to refit (docs/design/balance-and-spares.md, C6; the user's answer to Q14, 2026-12-11).
 *
 * Every period case found took about an hour, hove to out of gunshot (*Constitution* after *Java*,
 * *Endymion*, *Indefatigable* and *Amazon*; `docs/references/spare-sails.md`). The first lieutenant offers
 * it when the rig is badly cut and the enemy is not pressing (officers.ts, `refit-wanted`); the captain's
 * order "haul off and refit" hands the ship to the master:
 *
 * - he steers with the enemy astern, never closer to the wind than close-hauled, until she is out of the
 *   enemy's long reach and half as far again;
 * - there he heaves to, and every split sail with a spare is bent (bending and knotting go a fifth quicker
 *   lying to);
 * - when no work is left on the rig he says so, and the order is done, with her hove to; or standing on, if
 *   the work is done before she is clear (ticket T65: the enemy keeping her company short of clear held a
 *   refitted Apollo running for an hour).
 *
 * `refitSeconds` is the work left on her rig, which `refitWanted` weighs: the masts' bends side by side, a
 * mast's one after another, and the boatswain's braces and stays, each in its own turn; the longest of them.
 */
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo } from "../core/relative.ts";
import { toKnots } from "../core/units.ts";
import { bendLeft, bendTimes } from "../crew/bending.ts";
import { orderHelmRound, orderManoeuvre } from "../crew/master.ts";
import { foeOf, pressing } from "./pressing.ts";
import { rigWorkSeconds } from "./rig-work.ts";
import { bendSails, shiftable } from "./spares.ts";
import { reachOf } from "./tactics.ts";
import { envOf, type GameEvent, type Vessel, type World } from "./world.ts";

/** The work left on her rig is worth hauling off for at this much (s), under way: a quarter of an hour. */
export const REFIT_WORTH = 15 * 60;
/** He heaves to this far out of the enemy's long reach: half as far again. */
export const REFIT_CLEAR = 1.5;
/** He alters the course he steers away only for a change of more than this (deg). */
const REFIT_YAW = 10;

/** The work left on her rig (s), under way: the longest of the masts' bends and the boatswain's two queues. */
export function refitSeconds(world: World, v: Vessel): number {
  const windKn = toKnots(world.wind.meanSpeed);
  const byMast = new Map<string, number>();
  for (const j of v.crew.bending?.jobs ?? []) byMast.set(j.lane, (byMast.get(j.lane) ?? 0) + bendLeft(j));
  for (const id of shiftable(v)) {
    const s = v.cls.sails.find((x) => x.id === id)!, t = bendTimes(s, v.cls, v.ship, windKn, true);
    byMast.set(s.mast, (byMast.get(s.mast) ?? 0) + Math.max(v.ship.roused?.[id] ? 0 : t.rouse, t.unbend) + t.bend);
  }
  // Weighed at the refit's pace, the whole company at it (rig-work.ts), whatever is in hand now.
  const r = v.rulings, left = (done: number, kind: "brace" | "stay") => {
    const all = rigWorkSeconds(v, kind, windKn, 1, true);
    return done ? Math.max(0, Math.min(done - world.t, all)) : all;
  };
  const braces = (r?.cut ?? []).reduce((n, c) => n + left(c.done, "brace"), 0);
  const stays = (r?.stays ?? []).reduce((n, x) => n + left(x.done, "stay"), 0);
  return Math.max(0, ...byMast.values(), braces, stays);
}

/** Her rig is cut badly enough to haul off and put right: a quarter of an hour's work and more. */
export function refitWanted(world: World, v: Vessel): boolean {
  return refitSeconds(world, v) >= REFIT_WORTH;
}

/** The nearest armed enemy of hers, if any. */
export function nearestFoe(world: World, v: Vessel): Vessel | null {
  const at = { x: v.ship.x, y: v.ship.y };
  return world.ships.filter((o) => o !== v && foeOf(world, v, o)).sort((a, b) => rangeTo(at, { x: a.ship.x, y: a.ship.y }) - rangeTo(at, { x: b.ship.x, y: b.ship.y }))[0] ?? null;
}

/** The course away from her: her bearing reversed, but never closer to the wind than close-hauled. */
export function awayFrom(world: World, v: Vessel, o: Vessel): number {
  const away = bearingTo({ x: o.ship.x, y: o.ship.y }, { x: v.ship.x, y: v.ship.y });
  const windFrom = envOf(world).wind.dir, close = v.crew.weatherliness.closeHauledTwa;
  const twa = norm180(windFrom - away);
  if (Math.abs(twa) >= close) return away;
  const side = twa >= 0 ? 1 : -1;
  return (((windFrom - side * close) % 360) + 360) % 360;
}

/** Out of her reach and half as far again. */
export function clearOf(v: Vessel, o: Vessel | null): boolean {
  if (!o) return true;
  return rangeTo({ x: v.ship.x, y: v.ship.y }, { x: o.ship.x, y: o.ship.y }) > REFIT_CLEAR * reachOf(o.cls).long;
}

/** Begin hauling off: the spares sent for, and the course away from the nearest enemy (or heave to at once, clear of her). */
export function beginRefit(world: World, v: Vessel): void {
  const env = envOf(world), o = nearestFoe(world, v);
  bendSails(world, v, shiftable(v));
  v.crew.task = null;
  v.crew.route = null;
  v.crew.manoeuvre = null;
  if (clearOf(v, o)) { orderManoeuvre(v.crew, v.ship, env, "heave-to", false); v.order!.refit = "lying-to"; return; }
  orderHelmRound(v.crew, v.ship, env, { kind: "course", heading: awayFrom(world, v, o!) }, v.cls);
  v.order!.refit = "opening";
  v.order!.refitFrom = world.t;
}

/** One step of hauling off to refit: steer away until clear, heave to, and say when she is refitted. */
export function followRefit(world: World, v: Vessel): GameEvent[] {
  const order = v.order;
  if (order?.spec.kind !== "refit" || order.status !== "active") return [];
  const env = envOf(world), o = nearestFoe(world, v);
  // The work done, she is refitted wherever she is: standing on away from her, if not yet clear (T65).
  if (order.refit === "opening" && !shiftable(v).length && refitSeconds(world, v) === 0) {
    order.status = "completed";
    return [{ t: world.t, type: "Refitted", significance: 2, data: { role: "master", pressed: pressing(world, v), under: true } }];
  }
  if (order.refit === "opening") {
    if (clearOf(v, o)) {
      orderManoeuvre(v.crew, v.ship, env, "heave-to", false);
      order.refit = "lying-to";
      return [{ t: world.t, type: "RefitLyingTo", significance: 2, data: { role: "master" } }];
    }
    // Not while a turn is in hand: the wear holds the helm until she is round (T26: the wheel shot away, it was begun again each step).
    const heading = awayFrom(world, v, o!), helm = v.crew.helm.order;
    if (!v.crew.manoeuvre && (helm.kind !== "course" || Math.abs(norm180(helm.heading - heading)) > REFIT_YAW)) orderHelmRound(v.crew, v.ship, env, { kind: "course", heading }, v.cls);
    return [];
  }
  // Lying to: what splits meanwhile is bent too; done when nothing is left.
  if (shiftable(v).length) bendSails(world, v, shiftable(v));
  if (refitSeconds(world, v) > 0) return [];
  order.status = "completed";
  return [{ t: world.t, type: "Refitted", significance: 2, data: { role: "master", pressed: pressing(world, v) } }];
}
