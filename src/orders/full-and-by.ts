/**
 * Full and by with braces cut (T128, part 2): each step, for every ship steering full and by with no manoeuvre in hand,
 * the master holds her as close as she lies with her square sails full (`heldOff`, crew/full-and-by.ts). For our ship he
 * tells the captain once when cut braces hold her off, naming them and the course she lies, and again when they are
 * knotted and she is full and by again.
 */
import { closestToWind } from "../crew/helmsman.ts";
import { heldOff, sideOf } from "../crew/full-and-by.ts";
import { norm360 } from "../core/angles.ts";
import type { Env } from "../sailing/step.ts";
import type { GameEvent } from "./types.ts";
import type { Vessel, World } from "./world.ts";

/** She is not brought back by less than this (degrees): the helm order is left be for a small change of her way. */
const SETTLE_DEG = 2;

export function keepFull(world: World, v: Vessel, env: Env): GameEvent[] {
  const { crew, ship, cls } = v;
  const order = crew.helm.order;
  if (order.kind !== "wind" || !order.full || (crew.manoeuvre && !crew.manoeuvre.done)) return [];
  const close = closestToWind(crew.weatherliness.closeHauledTwa, env);
  if (close === 0) return [];
  const side = sideOf(order.twa);
  const held = heldOff(cls, ship, env, side, close);
  const want = held?.twa ?? close;
  if (Math.abs(Math.abs(order.twa) - want) >= SETTLE_DEG || (!held && Math.abs(order.twa) !== close)) order.twa = side * want;
  // Said once for the braces that hold her off, and once more when they are knotted: not as her way, and with it the
  // course they allow, comes and goes about the margin.
  const told = order.held ?? [];
  const fresh = held?.groups.filter((g) => !told.includes(g)) ?? [];
  const knotted = told.filter((g) => !ship.fouled?.[g as keyof typeof ship.fouled]);
  if (fresh.length) {
    order.held = [...told, ...fresh];
    if (v !== world.ships[0]) return [];
    return [{ t: world.t, type: "FullAndByHeldOff", significance: 2, data: { groups: order.held, course: norm360(env.wind.dir - side * held!.twa), twa: held!.twa } }];
  }
  if (knotted.length && knotted.length === told.length) {
    delete order.held;
    if (v !== world.ships[0]) return [];
    return [{ t: world.t, type: "FullAndByAgain", significance: 1, data: { groups: knotted, course: norm360(env.wind.dir - side * close) } }];
  }
  if (knotted.length) order.held = told.filter((g) => !knotted.includes(g));
  return [];
}
