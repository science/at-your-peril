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
 * - **A course afire** (T125, fighting sail; docs/references/fighting-sail.md: the Rose's broadside "set fire to [the
 *   privateer's] foresail" in 1795, the Racehorse set the Astrea's mainsail on fire in 1811, the Temeraire's foresail
 *   caught at Trafalgar). Each gun fired may set alight a course set in her own ship, or in a ship within musket shot of
 *   her (COURSE_FIRE_PER_GUN). The sail is lost; the fire is aloft, seen at once, and fought by men taken from the sail
 *   trimmers (a work party, parties.ts), who come back when it is out. It starts at a size of one to three: past the
 *   firemen's six it grows, and at FIRE_SPREADING it has come down on deck, a fire like any other.
 *
 * Wet, a course is less likely to take fire (T137, Q8; wet-sails.ts): the sails are wetted as she clears for action.
 *
 * Left for later: smoke, flooding the magazine, the men taken from the guns, the surgeon's burns, the umpires' ruling
 * of fire in the sham fight.
 */
import * as Maths from "../core/maths.ts";
import { Rng } from "../core/rng.ts";
import { atQuarters } from "./quarters.ts";
import { MUSKET_SHOT } from "./convoy.ts";
import { drawParty, releaseParty } from "./parties.ts";
import { sailsWet, WET_FIRE_FACTOR } from "./wet-sails.ts";
import type { Shot } from "./firing.ts";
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
  /** Burning in a course aloft (T125): the sail's id. Spreading, it comes down on deck and this is cleared. */
  aloft?: string;
  /** The course it began in (T125), kept when it comes down on deck: other ships' fires are told by it (seen.ts). */
  sail?: string;
}

/**
 * The chance that a gun fired sets alight one course set close to it: one of her own, or of a ship within musket shot
 * (T125). ESTIMATE, to the coordinator's figure of about one close fight in five fought under courses with a course afire:
 * at 0.0005 the first command's scripted fights, the sloop under her courses throughout, had one in 8 of 80 (handoff, T125).
 */
export const COURSE_FIRE_PER_GUN = 0.001;
/** Where a course afire is fought from. */
const COURSE_PLACE: Record<string, FirePlace> = { "fore-course": "forward", "main-course": "amidships" };
const ALOFT_SIZE = { least: 1, most: 3 };

/** A ball lodged is often found and dug out before it catches; one through her seldom stays in her timbers. */
export const FIRE_CHANCE = { lodged: 0.15, through: 0.03 };
export const FIRE_SPREADING = 4;
export const FIRE_LOST = 8;
export const FIREMEN = 6;
const GROWTH = Maths.log(1.5) / 180;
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

/** The courses set in her: those a gun fired close by may set alight. */
function setCourses(v: Vessel): string[] {
  return Object.keys(COURSE_PLACE).filter((id) => { const s = v.ship.sails[id]; return !!s && s.stage === "set" && !s.lost && !s.split; });
}

/** Her course `id` takes fire: the sail lost, a fire aloft seen at once, men from the sails to fight it. */
export function courseAfire(world: World, v: Vessel, id: string, size: number): GameEvent {
  v.ship.sails[id]!.split = true;
  const f: Fire = { place: COURSE_PLACE[id]!, size, started: world.t, findAt: world.t, found: true, foughtFrom: world.t, aloft: id, sail: id };
  (v.fires ??= []).push(f);
  drawParty(world, v, `fire:${id}`, FIREMEN, "trimmers");
  return { t: world.t, type: "CourseAfire", significance: 2, data: { ship: v.id, sail: id, name: v.cls.sails.find((s) => s.id === id)?.name ?? id } };
}

/**
 * Each ship's guns fired this step (`fired`, by ship id): a course set in her, or in a ship within musket shot of her,
 * may take fire (T125). On each ship's own dice for it, so that no other chance in the game is moved.
 */
export function coursesNearGuns(world: World, fired: Map<string, number>): GameEvent[] {
  const out: GameEvent[] = [];
  for (const [by, guns] of fired) {
    const from = world.ships.find((v) => v.id === by);
    if (!from || guns <= 0) continue;
    for (const v of world.ships) {
      if (v !== from && (v.cls.boat || Maths.hypot(v.ship.x - from.ship.x, v.ship.y - from.ship.y) > MUSKET_SHOT)) continue;
      for (const id of setCourses(v)) {
        const dice = courseDice(world, v);
        if (!dice.chance(1 - Maths.pow(1 - courseFireChance(world, v), guns), "fire.course")) continue;
        out.push(courseAfire(world, v, id, ALOFT_SIZE.least + (ALOFT_SIZE.most - ALOFT_SIZE.least) * dice.next()));
      }
    }
  }
  return out;
}

/** The chance that one gun fired close by sets alight a course of hers: less with her sails wet (T137, Q8). */
export function courseFireChance(world: World, v: Vessel): number {
  return COURSE_FIRE_PER_GUN * (sailsWet(world, v) ? WET_FIRE_FACTOR : 1);
}

/** The guns fired in these events, live or blank (the flash and the wad are the same). */
export function gunsIn(events: GameEvent[]): number {
  let n = 0;
  for (const e of events) if (e.type === "ShotsFired") n += (e.data!.shots as Shot[]).length;
  return n;
}

function courseDice(world: World, v: Vessel): Rng {
  world.umpires ??= {};
  return (world.umpires[`course-fire:${v.id}`] ??= new Rng(seedFor(world.rng, `course-fire:${v.id}`)));
}

/** One step of every fire aboard every ship. */
export function stepFires(world: World, dt: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const v of world.ships) {
    if (!v.fires?.length) continue;
    for (const f of v.fires) {
      const data = { ship: v.id, place: f.place, ...(f.sail ? { sail: f.sail } : {}) };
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
        out.push({ t: world.t, type: "FireSpreading", significance: 2, data: { ...data, ...(f.aloft ? { aloft: f.aloft } : {}) } });
        if (f.aloft) { releaseParty(v, `fire:${f.aloft}`); delete f.aloft; }
      }
      if (f.size >= FIRE_LOST) {
        v.burnt ??= world.t;
        out.push({ t: world.t, type: "FireLost", significance: 3, data });
      }
      if (f.size <= 0) {
        out.push({ t: world.t, type: "FireOut", significance: 1, data });
        if (f.aloft) releaseParty(v, `fire:${f.aloft}`);
      }
    }
    v.fires = v.fires.filter((f) => f.size > 0 && f.size < FIRE_LOST);
  }
  return out;
}
