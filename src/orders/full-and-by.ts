/**
 * Full and by with braces cut (T128, part 2): each step, for every ship steering full and by with no manoeuvre in hand,
 * the master holds her as close as she lies with her square sails full (`heldOff`, crew/full-and-by.ts). For our ship he
 * tells the captain once when cut braces hold her off, naming them and the course she lies, and again when they are
 * knotted and she is full and by again. A course the captain orders is held off in the same way, while the cut yards
 * would lie aback on it (part 4, the coordinator's default): the master steers the nearest course they draw on and
 * gives the ordered one back when they are knotted, saying each once (`keepCourse`).
 */
import { closestToWind } from "../crew/helmsman.ts";
import { heldOff, sideOf } from "../crew/full-and-by.ts";
import { norm180, norm360 } from "../core/angles.ts";
import type { Env } from "../sailing/step.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import type { GameEvent } from "./types.ts";
import type { Vessel, World } from "./world.ts";

/** The wind the master judges by: the mean, not the gust of the moment, at the ship's height and current. */
const meanEnv = (world: World, env: Env): Env => ({ ...env, wind: { ...env.wind, dir: norm360(world.wind.meanDir + world.wind.veer), speed: world.wind.meanSpeed } });

/** She is not brought back by less than this (degrees): the helm order is left be for a small change of her way. */
const SETTLE_DEG = 2;
/**
 * The master says she is held off only when it is by a point or more (degrees). Nearer, he steers it without a word,
 * as near as a helmsman holds a course: so he does not speak of "NNW, the best she'll lie NNW" as the wind wanders.
 */
const TELL_DEG = 11.25;

/**
 * What the master says, once for the braces that hold her off by a point or more, and once more when they are knotted.
 * `told` is kept on the helm order (`held`). Other ships keep it too and say nothing.
 */
function tell(world: World, v: Vessel, order: { held?: string[] }, groups: string[] | null, off: number): "held" | "knotted" | null {
  const told = order.held ?? [];
  const fresh = groups && off >= TELL_DEG ? groups.filter((g) => !told.includes(g)) : [];
  const knotted = told.filter((g) => !v.ship.fouled?.[g as keyof typeof v.ship.fouled]);
  if (fresh.length) {
    order.held = [...told, ...fresh];
    return v === world.ships[0] ? "held" : null;
  }
  if (knotted.length && knotted.length === told.length) {
    delete order.held;
    return v === world.ships[0] ? "knotted" : null;
  }
  if (knotted.length) order.held = told.filter((g) => !knotted.includes(g));
  return null;
}

export function keepFull(world: World, v: Vessel, here: Env): GameEvent[] {
  const { crew, ship, cls } = v, env = meanEnv(world, here);
  const order = crew.helm.order;
  if (order.kind !== "wind" || !order.full || (crew.manoeuvre && !crew.manoeuvre.done)) return [];
  const close = closestToWind(crew.weatherliness.closeHauledTwa, env);
  if (close === 0) return [];
  const side = sideOf(order.twa);
  const held = heldOff(cls, ship, env, side, close);
  const want = held?.twa ?? close;
  if (Math.abs(Math.abs(order.twa) - want) >= SETTLE_DEG || (!held && Math.abs(order.twa) !== close)) order.twa = side * want;
  const told = order.held ?? [];
  const said = tell(world, v, order, held?.groups ?? null, want - close);
  if (said === "held") return [{ t: world.t, type: "FullAndByHeldOff", significance: 2, data: { groups: order.held, course: norm360(env.wind.dir - side * want), twa: want } }];
  if (said === "knotted") return [{ t: world.t, type: "FullAndByAgain", significance: 1, data: { groups: told, course: norm360(env.wind.dir - side * close) } }];
  return [];
}

/**
 * A course the captain ordered, held off while cut braces leave yards aback on it: steered the nearest course on which
 * they draw (`heldOff`), the ordered course kept in the helm order and given back when they are knotted. A course that
 * a shift of wind has put inside the closest she lies is held off too: she would not lie it with her yards braced.
 * The player's ship only, not one under a coded captain or other commander (`officer`): held off so, the coded Circe
 * and the coded Apollo changed the sham fight's result (seeds 10 and 13), and a fight's difficulty is not turned before
 * the user's playtest.
 */
export function keepCourse(world: World, v: Vessel, here: Env): GameEvent[] {
  const { crew, ship, cls } = v, env = meanEnv(world, here);
  const order = crew.helm.order;
  if (v.officer) return [];
  if (order.kind !== "course" || order.ordered === undefined || (crew.manoeuvre && !crew.manoeuvre.done)) return [];
  // Only with braces cut, or to give back a course he steered off for them: a heading the order has been given by
  // other work (a merchant's master giving way) is not his to undo.
  if (!order.off && !order.held && !TRIM_GROUPS.some((g) => ship.fouled?.[g])) return [];
  const close = closestToWind(crew.weatherliness.closeHauledTwa, env);
  if (close === 0) return [];
  const twa = norm180(env.wind.dir - order.ordered), side = sideOf(twa);
  const found = heldOff(cls, ship, env, side, close);
  const held = found && found.twa > Math.abs(twa) ? found : null;
  const want = held ? norm360(env.wind.dir - side * held.twa) : order.ordered;
  if (held) {
    if (!order.off || Math.abs(norm180(order.heading - want)) >= SETTLE_DEG) order.heading = want;
    order.off = true;
  } else if (order.off) {
    order.heading = order.ordered;
    delete order.off;
  }
  const told = order.held ?? [];
  const said = tell(world, v, order, held?.groups ?? null, held ? held.twa - Math.abs(twa) : 0);
  if (said === "held") return [{ t: world.t, type: "CourseHeldOff", significance: 2, data: { groups: order.held, ordered: order.ordered, course: want } }];
  if (said === "knotted") return [{ t: world.t, type: "CourseRestored", significance: 1, data: { groups: told, course: order.ordered } }];
  return [];
}
