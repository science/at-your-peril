/**
 * The hurt go first (docs/design/the-wounded-first.md; the user, 2026-12-30: "the royalist captain will not send fit men, and the fit men will not go themselves, until the wounded are across"). Of the men
 * upon the pilot's beach two in three are hurt or sick. They take longer to lift into a boat than a sound man does to climb into her, and longer again to get up the ship's side.
 *
 * Captain d'Auvergne had it that there were a hundred and twenty, all of them sound, and the ship goes by that (`ShoreParty.count`) till the first load is alongside and their officer has told how it is. Until then
 * the truth stands in `Ferried.unknown`: the boats at the beach find it, and the officers aboard reckon without it. A party with neither is all sound, as in a game kept from before.
 */
import { boatOfficerOf } from "./boat-officer.ts";
import { shuttleOf, shuttles, soldiersOf, type Ferried } from "./ferry.ts";
import { PER_HEAD } from "./landing.ts";
import type { World } from "./world.ts";

/** Who is truly there. More of the hurt is the easy way to make the night longer (the user, 2026-12-30). ESTIMATE, by nights measured. */
export const FOUND = { count: 180, hurt: 120 } as const;
/** A hurt man handed into a boat over the bows, and got out of her and up the ship's side (s). ESTIMATES. */
export const HURT_IN = 20, HURT_OUT = 30;

/** So many into a boat at the beach, so many of them hurt (s). */
export const intoHer = (load: number, hurt = 0): number => hurt * HURT_IN + (load - hurt) * PER_HEAD.armed;
/** And out of her, and up the side (s). */
export const upTheSide = (load: number, hurt = 0): number => hurt * HURT_OUT + (load - hurt) * PER_HEAD.armed;
/** So many yet to get in or out, with so long to go (s), the hurt before the others: each takes `each` seconds, or `slow` if he is hurt. */
export function yetToGo(left: number, load: number, hurt: number, each: number, slow: number): number {
  const sound = load - hurt, n = left <= sound * each ? left / each : sound + (left - sound * each) / slow;
  return Math.max(0, Math.min(load, Math.ceil(n - 1e-9)));
}

/** Of those in our boats, or climbing the side, so many are hurt. */
const hurtInBoats = (world: World, f: Ferried): number =>
  world.ships.reduce((n, v) => n + (boatOfficerOf(v)?.landing?.hurt ?? 0), 0) + (world.landingsDue ?? []).reduce((n, d) => n + (d.landing.hurt ?? 0), 0) + (f.loadHurt ?? 0) + shuttles(f).reduce((n, id) => n + (shuttleOf(f, id)!.hurt ?? 0), 0);
const ashore = (world: World, f: Ferried, all: number): number => Math.max(0, all - (f.hurtAboard ?? 0) - hurtInBoats(world, f));

/** How many of the hurt are ashore yet, in no boat: as it is, and as the ship knows it. */
export function hurtThere(world: World): number { const f = soldiersOf(world)?.ferried; return f ? ashore(world, f, f.unknown?.hurt ?? f.hurt ?? 0) : 0; }
export function hurtKnown(world: World): number { const f = soldiersOf(world)?.ferried; return f ? ashore(world, f, f.hurt ?? 0) : 0; }
/** The hurt still to come aboard, those in the boats among them, as the ship knows it. */
export function hurtLeft(world: World): number { const f = soldiersOf(world)?.ferried; return Math.max(0, (f?.hurt ?? 0) - (f?.hurtAboard ?? 0)); }

/** Their officer is alongside with the first load, and has told how it is with them. False if it was known. */
export function toldOfThem(world: World): boolean {
  const p = soldiersOf(world), f = p?.ferried;
  if (!p || !f?.unknown) return false;
  p.count = f.unknown.count; f.hurt = f.unknown.hurt;
  delete f.unknown;
  return true;
}
