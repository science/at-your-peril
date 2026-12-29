/**
 * Erquy when the coast has been warned, for a raid played by hand (docs/design/batteries.md, "A coast that was warned, played"). A raid left to
 * chance is two fifths less likely and twice as costly by the user's rule (storming.ts); here there is no factor. What the French have made ready
 * is on the ground, where a captain can see it and his officers speak of it, and the raid's own rules do the rest:
 *
 * - **The guard doubled, and awake:** as many soldiers again as the battery's gunners, for the defence of it (they serve no gun), and sentries who
 *   look for a party on the climb as those of an alarmed battery do. It is not alarmed: nobody has seen her, and a party not seen still comes upon them by surprise.
 * - **A picket on the strand,** which is where the village would have a boat land: they see her boats by day and may by night, fire on those
 *   landing, give the alarm, and fall back upon the battery.
 * - **The soldiers of the village under arms** at the end of it nearest the cape, and not in their billets.
 *
 * All the figures are ESTIMATES, chosen before the raid was measured with them and not altered since.
 */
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
  /** Our deck has made the picket out, and the captain has been told. */
  told?: true;
}

export const WARNED: { picket: Warned["picket"]; march: number } = { picket: { place: "strand", men: 12 }, march: 0.5 };

/** The soldiers put into a battery beside its gunners. */
export const doubled = (world: World, b: Battery): number => (world.raidGround?.warned ? b.gunners : 0);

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
  const off = Math.hypot(p.x - me.ship.x, p.y - me.ship.y), dark = lightsShow(lightNow(world));
  if (off > (dark ? FIRE_AT : MEN_AT)) return [];
  const made = dark ? lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") }, { x: p.x, y: p.y, range: FIRE_AT, height: 3 }) > 0 : placeInSight(world, p);
  if (!made) return [];
  w.told = true;
  return [{ t: world.t, type: "PicketSeen", significance: 2, data: { place: p.name, dark } }];
}
