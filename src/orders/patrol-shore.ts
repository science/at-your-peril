/**
 * The shore on the night with the patrol lugger about (docs/design/the-patrol-lugger.md, "The watch-house" and "The same
 * night again"): the watch kept from the point, and the coast going quiet again after an alarm.
 *
 * - **The watch-house on the point:** the parish's coast guard, five men by the regulation of 1756, one of them out of
 *   doors (particular-service.md, "The garde-côtes militia"). He looks out to sea every few minutes, by the one rule of
 *   sight (clarity.ts), and what he sees must stay in his sight awhile before he makes up his mind that a ship is there which
 *   has no business to be. Then a musket and a fire: the coast is roused. A light at sea is nothing to him: fishermen show them, and the lugger.
 * - **The coast quiet again:** the lugger, having seen nothing of the ship for an hour and a half, goes back to her beat;
 *   the soldiers go up from the beach, or leave a guard on it till daylight, one night in two. The friends come down again
 *   at the hour agreed for it if the beach is clear.
 *
 * The hours and chances are ESTIMATES. Nothing here is told on deck but what is seen from it.
 */
import { bearingTo, type Pt } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { seeingFrom, vesselTarget } from "./clarity.ts";
import { GROUP_EVERY } from "./lanterns.ts";
import { SOLDIERS_S } from "./patrol.ts";
import { Rng } from "../core/rng.ts";
import { ours, seedFor, type GameEvent, type World } from "./world.ts";

/** A watch-house on the shore: where it stands and its man's eye above the water (m); when he next looks out, and since when he has had the ship in sight. */
export interface WatchHouse extends Pt { name: string; eye: number; looks?: number; since?: number }

/** He has her in sight this long before he calls the others out (s). ESTIMATE. */
export const WATCHMAN_SURE = 180;
/** Four hours at a door in November, he looks out this often (s), drawn each time. ESTIMATE. */
export const LOOKS_OUT = [120, 600] as const;
/** The lugger gives up looking for a ship she has not seen for so long (s). ESTIMATE. */
export const SETTLES_S = 5400;
/** The soldiers leave a guard on the beach till daylight, so often. ESTIMATE. */
const GUARD = 1 / 2;

/** The watch-house's man, once a second: the coast roused if he has been sure of our ship so long. */
export function stepWatchHouse(world: World): GameEvent[] {
  const n = world.patrol!, h = n.house, me = ours(world);
  if (!h || n.roused) return [];
  if (h.since === undefined && world.t < (h.looks ??= world.t)) return [];
  if (seeingFrom(world, h, vesselTarget(me)).hull <= 0) { delete h.since; h.looks = world.t + new Rng(seedFor(world.rng, `patrol:looks:${Math.round(world.t)}`)).range(...LOOKS_OUT); return []; }
  h.since ??= world.t;
  if (world.t - h.since < WATCHMAN_SURE) return [];
  const dice = new Rng(seedFor(world.rng, `patrol:house:${Math.round(world.t)}`));
  n.roused = { t: world.t, by: "shore", soldiers: world.t + dice.range(...SOLDIERS_S) };
  delete n.challenge;
  return [{ t: world.t, type: "NightPatrol", significance: 3, data: { what: "shore-alarm", who: "officer-of-the-watch", rel: norm180(bearingTo(me.ship, h) - me.ship.heading), name: h.name } }];
}

/** The lugger has given it up: the coast is quiet, and whether soldiers are left on the beach is drawn. */
export function settle(world: World): void {
  const n = world.patrol!;
  if (!n.roused) return;
  const dice = new Rng(seedFor(world.rng, `patrol:settled:${Math.round(n.roused.t)}`));
  n.before = { t: n.roused.t, guard: dice.next() < GUARD, ...(n.before?.again ? { again: true as const, over: true as const } : {}) };
  delete n.roused;
}

/** The friends come down to the beach again at the hour agreed, the coast being quiet and no guard on it: their light shows anew. */
export function friendsAgain(world: World): void {
  const n = world.patrol!, p = world.shoreParties?.find((x) => x.id === world.service?.party);
  if (n.roused || !n.before || n.before.guard || n.before.again || n.second === undefined || p?.where !== "ship") return;
  n.before.again = true;
  for (const l of world.lanterns ?? []) {
    if (l.party !== p.id) continue;
    delete l.met; delete l.answered; delete l.answer; delete l.watch; delete l.unseen; delete l.hushed;
    l.from = n.second + Math.max(0, Math.ceil((world.t - n.second) / GROUP_EVERY)) * GROUP_EVERY;
  }
}
