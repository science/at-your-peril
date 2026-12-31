/**
 * The last load in the launch (docs/design/the-wounded-first.md; the user, 2026-12-30: "possibly some of the healthier ones can be put in the launch and sailed with sailors alongside the ship all
 * the way to Jersey"): up with the ship outside the bar, with sound men in her and nothing more for her to fetch, she is not emptied. She drops astern on her painter with them in her, and they
 * are counted with those brought off. With any of the hurt in her she is emptied as ever: they are not to lie a night in an open boat. Wanted for anything else, she is hauled up and they are
 * had out of her first. Nobody puts it to the captain beforehand.
 */
import { setLater } from "../crew/boats.ts";
import { LAUNCH, manAtSide } from "./boat-at-work.ts";
import { outsideTheBar } from "./channel.ts";
import { ferryLeft, onBeach, setShuttle, shuttleOf, soldiersOf, tooShoalFor, type Shuttle } from "./ferry.ts";
import type { ShoreParty } from "./landing.ts";
import { ours, type World } from "./world.ts";

/** How many of them lie in the launch astern, brought off and not up the side. */
export const inLaunch = (world: World): number => soldiersOf(world)?.ferried?.towed ?? 0;

/** Up with the ship with her load: they may stay in her. */
export const staysInHer = (world: World, p: ShoreParty, id: string, b: Shuttle): boolean =>
  id === LAUNCH && !!b.load && !b.hurt && !b.then && outsideTheBar(world) && (onBeach(world) === 0 || tooShoalFor(world, p, id));

/** Hauled up to the ship's side, for them to come up out of her; and what is to be done with her then, "in" for the beach again. */
export function haveThemUp(world: World, then: "stowed" | "alongside" | "tow" | "in"): void {
  const f = soldiersOf(world)!.ferried!, had = shuttleOf(f, LAUNCH), b = ours(world).boats;
  if (!had) {
    const v = manAtSide(world, true, LAUNCH);
    setShuttle(f, LAUNCH, { stage: "emptying", x: v.ship.x, y: v.ship.y });
  }
  const s = shuttleOf(f, LAUNCH)!;
  if (then === "in") { delete s.then; setLater(b, LAUNCH); } else { s.then = "home"; setLater(b, LAUNCH, then, world.t); }
}

/** Whether there is anything more that she could fetch. */
export const fetchesMore = (world: World): boolean => { const p = soldiersOf(world); return !!p && p.where === "ashore" && ferryLeft(world) > 0 && onBeach(world) > 0 && !tooShoalFor(world, p, LAUNCH); };
