/**
 * The master's turn away from a rake (gunnery.md, D10; T83), while an enemy hangs under our stern.
 *
 * He turned her for the minute, came back to her course, and so gave the enemy her stern again; and asked again, and turned her
 * the other way: twenty-odd yeses in half an hour, starboard and larboard by turns, and a hundred and eleven men down (a captain who says yes to
 * everything, called on deck at seed 2, 2026-12-28). So he keeps the enemy abeam as she tries to come round, for which he has the captain's yes
 * already, and comes back to the course only when that course would not have us raked again.
 *
 * No turn holds against an order to close her, to keep station on her or to chase: that brings her back under the same fire when the minute is out.
 * There the captain's yes turns her once, and after it he only says that she rakes us (first-command, seeds 1 to 3, 2026-12-28).
 *
 * He turns her on to no shoal: of a rake and the ground, the ground is the worse.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360, POINT } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import { KNOT, toKnots } from "../core/units.ts";
import { orderHelmRound } from "../crew/master.ts";
import type { GunSide } from "../ship/guns.ts";
import { armedEnemy } from "./enemies.ts";
import { clearCourse } from "./pilotage.ts";
import { sightOf } from "./sight.ts";
import { factsOf, type ShipSeen } from "./tactics.ts";
import type { Order, OrderSpec } from "./types.ts";
import { envOf, type Vessel, type World } from "./world.ts";

/** The longest he holds the turn (s, ESTIMATE): past it he goes back to the captain's course, and says again if she is raked. */
const HOLDS_MOST = 600;
/** How often he looks (s), and how far she must have drawn from abeam before he alters for it (deg). ESTIMATES. */
const LOOKS = 5, DRAWN = 2 * POINT;
/** The way he judges the water by, for a ship with next to none on her yet (m/s). */
const TURNING_WAY = 3 * KNOT;

/**
 * An enemy who may fire on us (T171, 4): armed, unstruck, no merchant, her people at quarters, and with a gun mounted on a side (`side`, or
 * either). All of it shows from our deck within her guns' reach. Whether she has cleared yet, has loaded, or has the men to serve a gun
 * does not, and he does not go by it (the user, 2026-12-28: "The master shouldn't have special knowledge about when the other ship is
 * ready to fire").
 */
export function ableToRake(world: World, me: Vessel, v: Vessel, side?: GunSide): boolean {
  if (!armedEnemy(world, me, v) || !v.quarters || world.convoy?.vessels.some((c) => c.id === v.id && c.role === "merchant")) return false;
  return (v.cls.armament ?? []).some((g) => (!side || g.side === side) && !v.guns?.state[g.id]?.dismounted);
}

/** The headings that bring her abeam, the nearer first: such as our ship will lie, and has the water for. */
export function beamTurns(world: World, me: Vessel, her: { x: number; y: number }): { h: number; turn: number }[] {
  const wind = world.wind.meanDir + world.wind.veer, at = bearingTo(me.ship, her);
  return [norm360(at - 90), norm360(at + 90)]
    .filter((h) => Math.abs(norm180(wind - h)) >= me.crew.weatherliness.closeHauledTwa && clearCourse(world, me, h, Math.max(me.ship.u, TURNING_WAY)))
    .map((h) => ({ h, turn: norm180(h - me.ship.heading) })).sort((a, b) => Math.abs(a.turn) - Math.abs(b.turn));
}

/** Whether he holds the turn past its minute before going back to this: a course, the wind, or lying to. From a chase he would not keep her. */
export const holdsFor = (next: OrderSpec): boolean => next.kind === "steer" || next.kind === "full-and-by" || next.kind === "heave-to";
/** Whether the order in force takes her back to a ship when the turn's minute is out: closing her, keeping station on her, or in chase (the turn itself in hand, or not). */
export function closesAgain(v: Vessel): boolean {
  if (v.crew.station?.conned) return true;
  const spec = v.order?.spec, next = spec?.kind === "steer" && spec.forS !== undefined && v.queue?.after === v.order!.id ? v.queue.specs[0] : spec;
  return next?.kind === "make-for" || next?.kind === "chase";
}
/** Whether `seen` would rake `v` were she on this heading, now or within the minute. */
export function rakedOn(world: World, v: Vessel, seen: ShipSeen, heading: number): boolean {
  const me = sightOf(world, v, v)!, way = Maths.hypot(me.east, me.north), a = (heading * Math.PI) / 180;
  const f = factsOf({ ...me, heading, east: way * Maths.sin(a), north: way * Maths.cos(a) }, seen, { from: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed) }, world.t);
  return !!(f.sheRakes ?? f.sheWillRake);
}
/** The heading she would go back to, where he would hold the turn for it. */
function goesBackTo(world: World, v: Vessel, next: OrderSpec | undefined): number | null {
  if (!next || !holdsFor(next)) return null;
  if (next.kind === "steer") return next.heading;
  const wind = world.wind.meanDir + world.wind.veer, side = norm180(wind - v.ship.heading) >= 0 ? 1 : -1;
  return norm360(wind - side * v.crew.weatherliness.closeHauledTwa);
}

/**
 * The turn in hand: she is kept abeam as she draws from it, and true while it is to be held past its minute, for on
 * the course it goes back to she would rake us, now or within the minute.
 */
export function holdsHerAbeam(world: World, v: Vessel, o: Order): boolean {
  const spec = o.spec;
  if (spec.kind !== "steer" || !spec.rake || world.t - o.issuedAt >= HOLDS_MOST) return false;
  const her = world.ships.find((x) => x.id === spec.rake), seen = her && ableToRake(world, v, her) ? sightOf(world, v, her) : null;
  if (!seen || seen.lost !== undefined) return false;
  if (world.t % LOOKS < 0.5 && !(v.crew.manoeuvre && !v.crew.manoeuvre.done)) {
    const best = beamTurns(world, v, seen)[0];
    if (best && Math.abs(norm180(best.h - spec.heading)) > DRAWN) {
      const heading = Math.round(best.h);
      o.spec = { ...spec, heading };
      orderHelmRound(v.crew, v.ship, envOf(world, v.ship), { kind: "course", heading, ordered: heading }, v.cls);
    }
  }
  const back = goesBackTo(world, v, v.queue?.after === o.id ? v.queue.specs[0] : undefined);
  return back !== null && rakedOn(world, v, seen, back);
}
