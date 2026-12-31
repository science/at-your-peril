/**
 * Keeping her off the place she was sent to (the user's journals of mission 2, docs/review/where-the-night-goes.md). The
 * captain says "make for the cove"; the master brings her there and heaves her to. Where a stream runs that he knows of,
 * she does not lie there: he fills when she is set three cables from her place, by his reckoning, and works her up to it
 * again, and so on till the captain gives another order. He says so the first time.
 *
 * Where the place lies to windward he works her in boards, standing off and on: a board off the land, then one in, and
 * never nearer the land than her place. (Found in play: beating straight back, she stood in on the one tack till the lead
 * put her about, and then did it again.) Set a mile from it in spite of him, he says that he cannot keep her there, and
 * what would serve (tide-set.ts); and offers to anchor till the stream turns, if there is ground (anchor-watch.ts).
 *
 * He lets her lie where the captain hove her to himself, at anchor, with our answer to their light seen or a boat away.
 */
import * as Maths from "../core/maths.ts";
import { angleDiff, norm180 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { boatVessel } from "./boats.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { orderedPlace } from "./level-orders.ts";
import { issueOrders } from "./orders.ts";
import { carriesHer, knowsTheSet, stemsUs } from "./tide-set.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** Set this far from where he hove her to (m, by his reckoning), he works her back: the drift he is held to (landing-aims.ts, HELD_DRIFT). */
const SET_OFF = 3 * CABLE;
/** Standing off, he goes about when she is this far outside her place; standing in, when this far inside it (m, ESTIMATES). */
const OUTSIDE = 4 * CABLE, INSIDE = CABLE;
/** Put about by the lead on the way in, he stands off this far before he tries it again (m, ESTIMATE). */
const CLEAR = 5 * CABLE;
/** Set this far from her place in spite of him (m, ESTIMATE), he cannot keep her there. */
const LOST = NAUTICAL_MILE;

type Pt = { x: number; y: number };

/** The place he keeps her off, as he was sent to it, and where he hove her to for it (on his chart). */
export interface KeepOff {
  spec: OrderSpec & { kind: "make-for" };
  x: number;
  y: number;
  /** The order he works her back under now (its id): done, it is no news to the captain. */
  back?: number;
  /** The board she is on, working back. */
  board?: "off" | "in";
  /** Put about by the lead on the way in: where, on his chart. */
  clear?: Pt;
  /** The ship is his to keep there (con.ts): the stream he knows of would carry her off, or has. */
  holds?: true;
  /** He has said that he will keep her there. */
  told?: true;
}

/** Hove to off the place he was sent to: he will keep her there. */
export function keepOffFrom(world: World, spec: KeepOff["spec"]): void {
  const was = world.keepOff?.spec.target === spec.target ? world.keepOff : undefined, r = reckonedOf(world);
  world.keepOff = { spec, x: was?.x ?? r.x, y: was?.y ?? r.y, ...(was?.holds || carriesHer(world) ? { holds: true as const } : {}), ...(was?.told ? { told: true as const } : {}) };
}

/** Stopped by the lead on the way in (shoal-stop.ts): he stands off, and means to go on. */
export function standsClear(world: World, keeps: KeepOff): void {
  const r = reckonedOf(world);
  world.keepOff = { ...keeps, clear: { x: r.x, y: r.y }, board: "off", back: ours(world).order!.id };
}

/** Whether `order` is his own, to work her back to her place, and not the captain's. */
export const worksBack = (world: World, order: number): boolean => world.keepOff?.back === order;

/** He works her with an order of his own, and not the captain's, which would end his keeping her there. */
function works(world: World, k: KeepOff, spec: OrderSpec, board: "off" | "in"): void {
  issueOrders(world, [spec], ours(world));
  world.keepOff = { ...k, board, holds: true, back: ours(world).order!.id };
  if (board === "in") delete world.keepOff.clear;
}

const bearing = (from: Pt, to: Pt): number => (Maths.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI;

/** Close-hauled on the tack that takes her farther off the land: `seaward` the way from the place out to where she lies for it. */
function boardOff(world: World, seaward: number): OrderSpec {
  const wind = world.wind.meanDir, close = ours(world).crew.weatherliness.closeHauledTwa;
  // The wind on her starboard side, she heads to the left of it.
  return { kind: "full-and-by", tack: angleDiff(wind - close, seaward) <= angleDiff(wind + close, seaward) ? "starboard" : "larboard" };
}

/** Our answer seen, or a boat away or in the water: she is to lie where the boat left her, and he does not work her back. */
export function letsHerLie(world: World): boolean {
  return !!ours(world).cls.boats?.some((b) => boatVessel(world, b.id)) || (world.lanterns ?? []).some((l) => l.answered !== undefined);
}

/** Each step: set off her place, he fills and works her up to it again. */
export function keepHerOff(world: World): GameEvent[] {
  const k = world.keepOff, me = ours(world), m = me.crew.manoeuvre;
  if (!k || me.deepSea) return [];
  // Any order of the captain's for the helm has ended it already (orders.ts); so does an anchor, or her filled and stood on.
  if (me.crew.moored || me.comingTo || (!k.board && m?.kind !== "heave-to")) { delete world.keepOff; return []; }
  const r = reckonedOf(world), x = r.x - k.x, y = r.y - k.y, set = Maths.hypot(x, y), place = orderedPlace(world, k.spec.target);
  if (!place) return [];
  const seaward = bearing(place, k), rad = (seaward * Math.PI) / 180, outside = x * Maths.sin(rad) + y * Maths.cos(rad);
  // Her place in the wind's eye: she can only beat up to it.
  const beats = Math.abs(norm180(bearing(r, k) - world.wind.meanDir)) < me.crew.weatherliness.madeGoodTwa;
  if (k.board) {
    if (m && !m.done) return [];
    if (k.board === "off") {
      if (outside >= OUTSIDE && (!k.clear || Maths.hypot(r.x - k.clear.x, r.y - k.clear.y) >= CLEAR)) works(world, k, k.spec, "in");
    } else if (beats && outside < -INSIDE) works(world, k, boardOff(world, seaward), "off");
    return set >= LOST && !world.tideSet?.stemTold ? stemsUs(world, { keep: k.spec.name }) : [];
  }
  if (!m?.done || !knowsTheSet(world) || world.officers.inquiry || me.quarters || set < SET_OFF) return [];
  // The boat's work begins with our light seen ashore, and not with theirs seen: till then she must lie near enough for a lantern to carry.
  if (letsHerLie(world)) return [];
  if (beats && outside < OUTSIDE) works(world, { ...k, told: true }, boardOff(world, seaward), "off");
  else works(world, { ...k, told: true }, k.spec, "in");
  return k.told ? [] : [{ t: world.t, type: "WorksBack", significance: 1, data: { name: k.spec.name, off: set, toward: bearing(k, r) } }];
}
