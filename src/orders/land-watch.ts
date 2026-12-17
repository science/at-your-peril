/**
 * The land made out (docs/design/night-and-boats.md, NB12; T89): the watch reports the land when it is first made
 * out, and again when it is made out after being lost to sight for half an hour (at dusk the land fades; standing in
 * at night it is made out again close, a dark shore against the sky). The master answers where a place lies, from
 * his reckoning ("where is the cove?").
 *
 * The land is looked for along rays from the ship: on each, the first ground above the water now, and the highest
 * ground within a kilometre behind it (a cliff behind a beach), seen by the one rule of sight (`clarity.ts`).
 */
import { compassWords, norm180, norm360 } from "../core/angles.ts";
import { byEye, distanceWords } from "../core/distance.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { depthAt } from "../coast/coast.ts";
import { eyeOf, lightNow, POSTS, seeingFrom, type Post } from "./clarity.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { lastSeenLantern } from "./lanterns.ts";
import { ours, type GameEvent, type World } from "./world.ts";
import { lightsShow } from "../weather/light.ts";

/** What the watch has made of the land: when it was last in sight (game time). */
export interface LandWatch { lastSeen?: number; bearing?: number }

/** How often the watch looks for the land (s), and how long it must be lost before it is reported again (s). */
export const LOOK_EVERY = 30;
export const LOST_FOR = 1800;
/** The rays: one every this many degrees, out to this far, in steps of this (m). */
const RAY_EVERY = 5;
const RAY_REACH = 15 * NAUTICAL_MILE;
const RAY_STEP = 100;
/** Behind the water's edge, how far inland the highest ground is looked for (m). */
const INLAND = 1000;
/** The tallest ground looked for (m): beyond where ground this high is seen, no ray is followed. */
const TALLEST = 120;

/** On one ray from `from`: where the land begins, and its highest ground behind (m above the water now), or null. */
function landOnRay(world: World, from: { x: number; y: number }, deg: number, reach = RAY_REACH): { edge: number; top: { x: number; y: number; height: number } } | null {
  const sx = Math.sin((deg * Math.PI) / 180), sy = Math.cos((deg * Math.PI) / 180);
  for (let m = RAY_STEP; m <= reach; m += RAY_STEP) {
    const at = { x: from.x + sx * m, y: from.y + sy * m };
    if (depthAt(world, at) >= 0) continue;
    let top = { ...at, height: -depthAt(world, at) };
    for (let k = m + RAY_STEP; k <= m + INLAND; k += RAY_STEP) {
      const p = { x: from.x + sx * k, y: from.y + sy * k }, h = -depthAt(world, p);
      if (h > top.height) top = { ...p, height: h };
    }
    return { edge: m, top };
  }
  return null;
}

/** Who aboard, if anyone, makes out ground `top`: the deck first, then the masthead. */
function seenBy(world: World, top: { x: number; y: number; height: number }): Post | undefined {
  const me = ours(world);
  return POSTS.find((p) => seeingFrom(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, p) }, { id: "land", ...top }).clarity > 0);
}

/** How far off the tallest ground could be made out now (m): no ray need go further. Short at night, long by day. */
function sightReach(world: World): number {
  const me = ours(world).ship;
  for (let d = 500; d <= RAY_REACH; d += 500) if (!seenBy(world, { x: me.x, y: me.y + d, height: TALLEST })) return d;
  return RAY_REACH;
}

/** The land our watch can make out now: its nearest edge's true bearing and distance, the arc it spans, and who saw it. */
export function landInSight(world: World): { nearest: number; edge: number; from: number; to: number; by: Post } | null {
  const me = ours(world), heading = me.ship.heading, reach = sightReach(world);
  let best: { nearest: number; edge: number; by: Post } | null = null, lo = Infinity, hi = -Infinity;
  for (let deg = 0; deg < 360; deg += RAY_EVERY) {
    const ray = landOnRay(world, me.ship, deg, reach);
    if (!ray) continue;
    const by = seenBy(world, ray.top);
    if (!by) continue;
    const rel = norm180(deg - heading);
    lo = Math.min(lo, rel);
    hi = Math.max(hi, rel);
    if (!best || ray.edge < best.edge) best = { nearest: deg, edge: ray.edge, by };
  }
  return best && { ...best, from: norm360(heading + lo), to: norm360(heading + hi) };
}

/** The watch on the land after a step: reported when made out, and again when made out after being lost to sight. */
export function watchTheLand(world: World, dt: number): GameEvent[] {
  if (!world.coast || Math.floor(world.t / LOOK_EVERY) === Math.floor((world.t - dt) / LOOK_EVERY)) return [];
  const w = (world.landWatch ??= {});
  // In sight lately: the bearing it was last seen on is looked at first, and if it is there no more is needed.
  if (w.lastSeen !== undefined && w.bearing !== undefined && world.t - w.lastSeen <= LOST_FOR) {
    const ray = landOnRay(world, ours(world).ship, w.bearing);
    if (ray && seenBy(world, ray.top)) { w.lastSeen = world.t; return []; }
  }
  const seen = landInSight(world);
  if (!seen) return [];
  const again = w.lastSeen !== undefined;
  const told = again && world.t - w.lastSeen! <= LOST_FOR;
  Object.assign(w, { lastSeen: world.t, bearing: seen.nearest });
  if (told) return [];
  const heading = ours(world).ship.heading;
  return [{
    t: world.t, type: "LandSighted", significance: 2,
    data: { by: seen.by, rel: norm180(seen.nearest - heading), from: seen.from, to: seen.to, nm: seen.edge / NAUTICAL_MILE, again, dark: lightsShow(lightNow(world)) },
  }];
}

/** The nearest land to a point by the chart as the tide stands (m away and its true bearing), or null within the rays' reach. */
function nearestLand(world: World, from: { x: number; y: number }): { m: number; deg: number } | null {
  let best: { m: number; deg: number } | null = null;
  for (let deg = 0; deg < 360; deg += RAY_EVERY) {
    const ray = landOnRay(world, from, deg);
    if (ray && (!best || ray.edge < best.m)) best = { m: ray.edge, deg };
  }
  return best;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const bearingTo = (a: { x: number; y: number }, b: { x: number; y: number }) => norm360((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI);
const away = (m: number) => distanceWords(byEye(m / NAUTICAL_MILE));

/** Words that name the landing place when the level has one. */
const PLACE_WORDS = new Set(["beach", "landing place", "landing"]);
/** Words that name the land itself. */
const LAND_WORDS = new Set(["land", "shore", "coast"]);

/**
 * "Where is the cove?" (T89): the master answers from his reckoning, a bearing and a distance, "by account". The land
 * is the nearest by the chart from where he reckons her; the light is the bearing it was last seen on.
 */
export function whereAnswer(world: World, of: string): string {
  const at = reckonedOf(world);
  if (of === "light" || of === "lantern") {
    const l = lastSeenLantern(world);
    return l ? `The light bore ${compassWords(l.watch!.bearing!)} when it last showed, sir.` : "We've seen no light yet, sir.";
  }
  if (LAND_WORDS.has(of)) {
    if (!world.coast) return "There's no land within reach of us, sir.";
    const n = nearestLand(world, at);
    return n ? `The nearest land bears ${compassWords(n.deg)}, ${away(n.m)}, by account, sir.` : "There's no land within fifteen miles of us by account, sir.";
  }
  const places = world.shorePlaces ?? [];
  const p = places.find((q) => q.id === of || q.name.toLowerCase().replace(/^the /, "") === of) ?? (PLACE_WORDS.has(of) && places.length === 1 ? places[0] : undefined);
  if (!p) return `I have no ${of} on the chart, sir.`;
  const m = Math.hypot(p.x - at.x, p.y - at.y);
  return `${cap(p.name)} bears ${compassWords(bearingTo(at, p))}, ${away(m)}, by account, sir.`;
}
