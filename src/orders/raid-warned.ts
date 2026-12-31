/**
 * Erquy when the coast has been warned, for a raid played by hand (docs/design/batteries.md, "A coast that was warned, played"). A raid left to
 * chance is two fifths less likely and twice as costly by the user's rule (storming.ts); here there is no factor. What the French have made ready
 * is on the ground, where a captain can see it and his officers speak of it, and the raid's own rules do the rest:
 *
 * - **The guard doubled, and awake:** as many soldiers again as the battery's gunners, for the defence of it (they serve no gun), and sentries who
 *   look for a party on the climb as those of an alarmed battery do. It is not alarmed: nobody has seen her, and a party not seen still comes upon them by surprise.
 * - **A picket on the strand,** which is where the village would have a boat land: they see her boats by day and may by night, fire on those
 *   landing, give the alarm, and fall back upon the battery.
 * - **The soldiers of the village under arms,** and not in their billets: they are up sooner by the time that it takes to turn out, a quarter of the whole.
 *
 * Our own people know all this before they go (`warnedWords`, raid-words.ts), and it tells on what they do (the user, 2026-12-29: twice the killed and wounded of a quiet
 * raid, and not four times):
 *
 * - **They do not fight it out.** Beaten off, they fall back at the first fire, and lose a third of what a party does that stays to dispute the bank.
 * - **They do not go in against the soldiers of the village** when those are up at the battery first and two to one: they turn back on the climb (`tooMany`).
 *
 * **After another raid** (the user, 2026-12-30; week-feint.ts), with the ship seen nowhere else since, the coast has not been warned, but every battery sits up for her. It is the half of the above, as it is by the figures in a raid
 * left to chance: half as many soldiers again as gunners, and awake. There is no picket, and the village's soldiers are in their billets. A party that knows it does as one that has been told of the double guard.
 *
 * All the figures are ESTIMATES. Those of the guard and the picket were chosen before the raid was measured; the soldiers' time and the third were chosen to come to the user's figure. The half was chosen before it was measured, and was not altered.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { lightsShow } from "../weather/light.ts";
import type { Battery } from "./battery.ts";
import { eyeOf, lightClarity, lightNow } from "./clarity.ts";
import { placeOf } from "./landing.ts";
import { placeInSight } from "./land-watch.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** What has been made ready. */
export interface Warned {
  /** The landing place that the picket is on, and its men. */
  picket: { place: string; men: number };
  /** The party has been beaten off from here before in the week, and the captain has sent it again (the user, 2026-12-30: "severe casualities and failure"): soldiers have been brought into the battery, and it stands to its guns. */
  again?: true;
  /** Our deck has made the picket out, and the captain has been told. */
  told?: true;
}

export const WARNED: { picket: Warned["picket"]; march: number } = { picket: { place: "strand", men: 12 }, march: 0.75 };

/** They are sitting up for her after another raid: where that was, by its name. */
export interface SittingUp { since: string }
/** And so many soldiers brought in where a party has been beaten off before, which is not told of a double guard and goes in to fight (ESTIMATE). */
const SITTING_GUARD = 0.5, BROUGHT_IN = 60;

/** The soldiers put into a battery beside its gunners: as many again on a coast that was warned, and half as many where they are sitting up for her. */
export const guardAdded = (world: World, b: Battery): number => (world.raidGround?.warned?.again ? BROUGHT_IN : world.raidGround?.warned ? b.gunners : world.raidGround?.sitting ? Math.round(b.gunners * SITTING_GUARD) : 0);
/** Whether the sentries keep awake and look for a party; and our own people know it, and will not fight it out. */
export const awaited = (g: { warned?: Warned; sitting?: SittingUp } | undefined): boolean => !!g?.warned || !!g?.sitting;

/** A party that has been told of the guard falls back at the first fire; one that is sent again to where it was beaten goes in to fight. */
export const fallsBack = (g: Parameters<typeof awaited>[0]): boolean => awaited(g) && !g?.warned?.again;

/** They turn back if there are so many against each of them, the soldiers of the village being up at the battery first (ESTIMATE: at two to one or less a leader would still try it). */
const TOO_MANY = 2;
export const tooMany = (guard: number, party: number): boolean => guard > TOO_MANY * party;

/** The picket sees boats landing where it lies: by day; in the dark; with the moon up; and in the dark, the first of the party to answer its sentry being French. */
const PICKET_SEES = { day: 0.95, dark: 0.5, moon: 0.8, answered: 0.5 };
export function picketSees(sit: { dark: boolean; moon: boolean }, royalists: boolean): number {
  return !sit.dark ? PICKET_SEES.day : (sit.moon ? PICKET_SEES.moon : PICKET_SEES.dark) * (royalists ? PICKET_SEES.answered : 1);
}

/** How far a dozen men on a beach are made out with a glass by day (m), and their fire by night. */
const MEN_AT = 2 * NAUTICAL_MILE, FIRE_AT = 4 * NAUTICAL_MILE;
/** How often he looks (s). */
const LOOKS = 5;

/** The picket made out from the deck, told once: the men by day, their fire by night. */
export function watchPicket(world: World): GameEvent[] {
  const g = world.raidGround, w = g?.warned;
  if (!w || w.told || world.forecast || world.t % LOOKS !== 0) return [];
  const p = placeOf(world, w.picket.place), me = ours(world);
  if (!p) return [];
  const off = Maths.hypot(p.x - me.ship.x, p.y - me.ship.y), dark = lightsShow(lightNow(world));
  if (off > (dark ? FIRE_AT : MEN_AT)) return [];
  const made = dark ? lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") }, { x: p.x, y: p.y, range: FIRE_AT, height: 3 }) > 0 : placeInSight(world, p);
  if (!made) return [];
  w.told = true;
  return [{ t: world.t, type: "PicketSeen", significance: 2, data: { place: p.name, dark } }];
}
