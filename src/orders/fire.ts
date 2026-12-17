/**
 * Fire aboard, kept simple (docs/design/batteries.md, model 6; BA5).
 *
 * A heated ball that lodges in her may set her on fire, one that goes clean through seldom (FIRE_CHANCE, ESTIMATE: a
 * sloop fighting a battery with a furnace for an hour expects one or two fires). A fire has a place (forward, amidships,
 * aft, by where the ball struck) and a size, 1 at the start.
 *
 * - **Found** at once if the gun crews at quarters saw the ball lodge, else after one to three minutes on the fire's
 *   own dice (`FireFound`).
 * - **Fought** once found: six firemen, the boarders' second division with the buckets and the engine at quarters,
 *   without an order; not at quarters the first lieutenant turns the hands up to it, a minute later (differs from the
 *   plan's question to the captain: a fire is no matter to wait for an order). Six more at once when it is spreading.
 * - **Grows** by a half every three minutes, less what the men put out (each man as much as holds a fire of 0.4).
 *   Six men put out a new fire in about four minutes. At size 4 it is spreading (`FireSpreading`); at 8 it is at the
 *   magazine and the ship is lost (`FireLost`; ending the level is the raid's, BA9).
 *
 * Left for later: smoke, the fire in the rigging, flooding the magazine, the men taken from the guns, the surgeon's
 * burns, the umpires' ruling of fire in the sham fight.
 */
import { Rng } from "../core/rng.ts";
import { atQuarters } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { seedFor, type Vessel, type World } from "./world.ts";

export type FirePlace = "forward" | "amidships" | "aft";

export interface Fire {
  place: FirePlace;
  size: number;
  started: number;
  /** When it is found (set at the start), and whether it has been. */
  findAt: number;
  found?: boolean;
  /** When the men are at it (found, and a minute more when not at quarters). */
  foughtFrom?: number;
  spreading?: boolean;
}

/** A ball lodged is often found and dug out before it catches; one through her seldom stays in her timbers. */
export const FIRE_CHANCE = { lodged: 0.15, through: 0.03 };
export const FIRE_SPREADING = 4;
export const FIRE_LOST = 8;
export const FIREMEN = 6;
const GROWTH = Math.log(1.5) / 180;
/** What one man puts out each second: as much as holds a fire of 0.4 at its growth. */
const PER_MAN = 0.4 * GROWTH;
const FIND_S = { least: 60, most: 180 };
const TURN_UP_S = 60;

/** The fire's own dice for this ship (kept with the umpires'). */
function diceOf(world: World, v: Vessel): Rng {
  world.umpires ??= {};
  return (world.umpires[`fire:${v.id}`] ??= new Rng(seedFor(world.rng, `fire:${v.id}`)));
}

/** A fire's size after `dt` s with `men` at it: it grows by a half every three minutes, less what they put out. */
export function fireGrows(size: number, men: number, dt: number): number {
  return Math.max(0, size + dt * (size * GROWTH - men * PER_MAN));
}

/** Where along her a strike `u` m forward of midships is. */
export function placeAlong(v: Vessel, u: number): FirePlace {
  const third = v.cls.hull.lwl / 6;
  return u > third ? "forward" : u < -third ? "aft" : "amidships";
}

/** Start a fire in her; `seen`, the ball was seen to lodge and it is found at once. */
export function startFire(world: World, v: Vessel, place: FirePlace, seen = false): Fire {
  const dice = diceOf(world, v);
  const f: Fire = { place, size: 1, started: world.t, findAt: seen ? world.t : world.t + FIND_S.least + (FIND_S.most - FIND_S.least) * dice.next() };
  (v.fires ??= []).push(f);
  return f;
}

/** A heated ball in her (lodged or through): a fire, on the fire's dice. */
export function hotBall(world: World, v: Vessel, u: number, how: "lodged" | "through"): Fire | null {
  if (!diceOf(world, v).chance(FIRE_CHANCE[how], "fire.start")) return null;
  return startFire(world, v, placeAlong(v, u), atQuarters(world, v));
}

/** One step of every fire aboard every ship. */
export function stepFires(world: World, dt: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const v of world.ships) {
    if (!v.fires?.length) continue;
    for (const f of v.fires) {
      const data = { ship: v.id, place: f.place };
      if (!f.found && world.t >= f.findAt) {
        f.found = true;
        const quarters = atQuarters(world, v);
        f.foughtFrom = world.t + (quarters ? 0 : TURN_UP_S);
        out.push({ t: world.t, type: "FireFound", significance: 2, data: { ...data, quarters } });
      }
      const men = f.foughtFrom !== undefined && world.t >= f.foughtFrom ? FIREMEN * (f.spreading ? 2 : 1) : 0;
      f.size = fireGrows(f.size, men, dt);
      if (!f.spreading && f.size >= FIRE_SPREADING) {
        f.spreading = true;
        out.push({ t: world.t, type: "FireSpreading", significance: 2, data });
      }
      if (f.size >= FIRE_LOST) {
        v.burnt ??= world.t;
        out.push({ t: world.t, type: "FireLost", significance: 3, data });
      }
      if (f.size <= 0) out.push({ t: world.t, type: "FireOut", significance: 1, data });
    }
    v.fires = v.fires.filter((f) => f.size > 0 && f.size < FIRE_LOST);
  }
  return out;
}
