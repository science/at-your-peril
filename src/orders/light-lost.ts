/**
 * What the friends' light says of how far off it she is, by its coming in sight and by its going out of it (the newcomer's
 * landing at seed 8, 2026-12-26: seen once, at two miles and a half, by a master who had her at one and a quarter; he said
 * nothing of the distance, and when she stood out of its reach nobody spoke of it for two hours and a half).
 *
 * A bearing gives no distance. But a light carries only so far, and seamen used that: a light just raised is about at its
 * reach, and so is one just sunk.
 * - Come in sight after a signal of it was missed, while he has her well inside its reach: the master says that he doubts his
 *   distance (`DistanceDoubted`). He does not move her: it may have been missed for another cause.
 * - Not seen for two whole signals together: the first lieutenant says so, with where it bore, and what to do if she ought to
 *   see it still (`LightLost`). Told once, till it is seen again.
 */
import * as Maths from "../core/maths.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { compassWords } from "../core/angles.ts";
import { rangeWords } from "../core/distance.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { lightsShow } from "../weather/light.ts";
import { eyeOf, LANTERN_RANGE, lightClarity, lightNow } from "./clarity.ts";
import { reckonedOf, widenDoubt } from "./dead-reckoning.ts";
import { goneHome, GROUP_EVERY, type Lantern } from "./lanterns.ts";
import { makingFor } from "./level-orders.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** Inside this share of the light's reach by his reckoning, she should have raised it sooner. */
const WELL_INSIDE = 0.75;
/** Unseen for two of its signals (s), and a minute's grace to be sure of the second. Reckoned when asked: lanterns.ts and this file read each other. */
const lostAfter = (): number => 2 * GROUP_EVERY + 60;

/** How far off the light he has her (m). */
function reckonedOff(world: World, l: Lantern): number {
  const r = reckonedOf(world);
  return Maths.hypot(l.x - r.x, l.y - r.y);
}

/** Whether the air is clear enough for such a light to be seen nearly at its full reach. */
function clearAir(world: World, l: Lantern): boolean {
  const me = ours(world), at = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "masthead") };
  return lightClarity(world, at, { x: at.x, y: at.y + 0.95 * LANTERN_RANGE, range: LANTERN_RANGE, height: l.height }) > 0;
}

/** After the watch on the lanterns: what it means that one has been raised or lost. `events` are the step's. */
export function watchLightsReach(world: World, events: readonly GameEvent[]): GameEvent[] {
  const said: GameEvent[] = [];
  if (world.service?.ended) return said;
  for (const l of world.lanterns ?? []) {
    const w = l.watch;
    if (w?.reported === undefined || w.at === undefined) continue;
    if (w.at === world.t) {
      const first = events.some((e) => e.type === "ShoreLight" && e.data?.id === l.id && !e.data.again), late = world.t - Math.max(l.from, l.looked ?? l.from) >= GROUP_EVERY;
      // Covered by its people with somebody about (a lugger, a lantern on the cliff), it was late for no fault of the reckoning.
      const raised = l.hushed === undefined && (w.lost || (first && late)), off = reckonedOff(world, l);
      delete w.lost;
      if (!raised || world.pilot || off >= WELL_INSIDE * LANTERN_RANGE || !clearAir(world, l)) continue;
      widenDoubt(world, LANTERN_RANGE - off);
      said.push({ t: world.t, type: "DistanceDoubted", significance: 1, data: { off } });
    } else if (!w.lost && world.t - Math.max(w.at, l.hushed ?? 0) > lostAfter() && l.answered === undefined && l.met === undefined && !goneHome(l, world.t) && lightsShow(lightNow(world))) {
      w.lost = true;
      said.push({ t: world.t, type: "LightLost", significance: makingFor(world) ? 1 : 2, data: { words: lostWords(world, l) } });
    }
  }
  return said;
}

/** From this share of its reach on, by his reckoning, it is no wonder that she does not see it. */
const ABOUT_ITS_REACH = 0.9;

/** Their light lost to sight, as the first lieutenant puts it: since when, where it bore, and what he would do about it. */
export function lostWords(world: World, l: Lantern): string {
  const w = l.watch!, off = reckonedOff(world, l), going = makingFor(world);
  const said = `We've lost their light, sir: it's not been seen since ${aboutTimeWords(w.at!)}, when it bore ${compassWords(w.bearing!)}. By the master's reckoning we're ${rangeWords(Math.max(CABLE, off) / NAUTICAL_MILE)} off`;
  if (off >= ABOUT_ITS_REACH * LANTERN_RANGE) return `${said}, and it carries two miles and a half at most.${going ? "" : " Shall we stand in for it? (take us closer to the land)"}`;
  return `${said}, and should see it still: we may be farther off than we think.${going ? "" : " Shall we stand in closer? (take us closer to the land)"}`;
}
