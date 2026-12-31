/**
 * The land made out (docs/design/night-and-boats.md, NB12; T89): the watch reports the land when it is first made
 * out, and again when it is made out after being lost to sight for half an hour (at dusk the land fades; standing in
 * at night it is made out again close, a dark shore against the sky). The master answers where a place lies, from
 * his reckoning ("where is the cove?"), and where the batteries and the bay's named places lie, from his chart (T91:
 * "The battery on the cape bears south by east, two miles and a half, by account, sir.").
 *
 * The land is looked for along rays from the ship: on each, the first ground above the water now, and the highest
 * ground within a kilometre behind it (a cliff behind a beach), seen by the one rule of sight (`clarity.ts`).
 */
import * as Maths from "../core/maths.ts";
import { waypointName } from "./waypoints.ts";
import { channelStage } from "./channel.ts";
import { ENTRY_NOWHERE, entryUnlaid } from "./channel-entry.ts";
import { markInTheDark } from "./channel-sight.ts";
import { compassWords, norm180, norm360 } from "../core/angles.ts";
import { byEye, distanceWords } from "../core/distance.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { aboutWords, knotsWords } from "../core/words.ts";
import { chartedAtLeast, depthAt, tideHeight } from "../coast/coast.ts";
import { BAY_OF_SAINT_BRIEUC, PLACES, placeAt } from "../coast/places.ts";
import type { Battery } from "./battery.ts";
import { eyeOf, lightNow, POSTS, seeingFrom, type Post } from "./clarity.ts";
import { reckonedOf, doubtWords } from "./dead-reckoning.ts";
import { lastSeenLantern } from "./lanterns.ts";
import { landShuts } from "./night-sight.ts";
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
  const sx = Maths.sin((deg * Math.PI) / 180), sy = Maths.cos((deg * Math.PI) / 180), tide = tideHeight(world, world.t, from), highest = 2 * (world.coast?.tide?.z0 ?? 0);
  for (let m = RAY_STEP; m <= reach; m += RAY_STEP) {
    const at = { x: from.x + sx * m, y: from.y + sy * m };
    // Deep water is passed over by the least depth about it (coast.ts, chartedAtLeast): most of a ray is.
    if (chartedAtLeast(world, at) + tide >= 0 || depthAt(world, at) >= 0) continue;
    let top = { ...at, height: -depthAt(world, at) };
    for (let k = m + RAY_STEP; k <= m + INLAND; k += RAY_STEP) {
      const p = { x: from.x + sx * k, y: from.y + sy * k }, h = -depthAt(world, p);
      if (h > top.height) top = { ...p, height: h };
    }
    // A sand that the tide has left, with nothing behind it that stands above high water, is no land (T284: "the land, right astern, close", of a bank to seaward, with the beach ahead).
    if (top.height + tide <= highest) continue;
    return { edge: m, top };
  }
  return null;
}

/** Who aboard, if anyone, makes out ground `top`: the deck first, then the masthead. */
function seenBy(world: World, top: { x: number; y: number; height: number }): Post | undefined {
  const me = ours(world);
  return POSTS.find((p) => seeingFrom(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, p) }, { id: "land", ...top }).clarity > 0);
}

/** The ground behind a landing place stands so high at the least (m, ESTIMATE): what is looked for of it from the sea. */
const PLACE_STANDS = 10;

/** Whether our deck makes out a place on the shore by day: near enough and clear enough for the ground behind it, and no land between. */
export function placeInSight(world: World, place: { x: number; y: number }): boolean {
  if (!world.coast || lightsShow(lightNow(world))) return false;
  const me = ours(world), eye = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") }, top = { x: place.x, y: place.y, height: Math.max(0, -depthAt(world, place)) + PLACE_STANDS };
  return seeingFrom(world, eye, { id: "place", ...top }).hull > 0 && !landShuts(world, eye, top);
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

/** She is making for a place on the shore by the captain's order. */
const standingIn = (world: World): boolean => { const o = ours(world).order; return !!world.shorePlaces?.length && o?.status === "active" && o.spec.kind === "make-for"; };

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
  // In the pilot's channel it is the beach that she has lain under all night: "the land, on the larboard quarter, close", as she weighed from it (T284).
  const stage = channelStage(world), told = again && (world.t - w.lastSeen! <= LOST_FOR || stage === "pool" || stage === "line");
  Object.assign(w, { lastSeen: world.t, bearing: seen.nearest });
  if (told) return [];
  const heading = ours(world).ship.heading;
  return [{
    t: world.t, type: "LandSighted", significance: standingIn(world) ? 1 : 2, // looked for, it does not stop the clock
    data: { by: seen.by, rel: norm180(seen.nearest - heading), from: seen.from, to: seen.to, nm: seen.edge / NAUTICAL_MILE, again, dark: lightsShow(lightNow(world)) },
  }];
}

/** The nearest land to a point by the chart as the tide stands (m away and its true bearing), or null within the rays' reach. */
export function nearestLand(world: World, from: { x: number; y: number }): { m: number; deg: number } | null {
  let best: { m: number; deg: number } | null = null;
  for (let deg = 0; deg < 360; deg += RAY_EVERY) {
    const ray = landOnRay(world, from, deg);
    if (ray && (!best || ray.edge < best.m)) best = { m: ray.edge, deg };
  }
  return best;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const bearingTo = (a: { x: number; y: number }, b: { x: number; y: number }) => norm360((Maths.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI);
const away = (m: number) => distanceWords(byEye(m / NAUTICAL_MILE));

/** Words that name the landing place when the level has one. */
const PLACE_WORDS = new Set(["beach", "landing place", "landing"]);
/** Words that name the land itself. */
const LAND_WORDS = new Set(["land", "shore", "coast"]);

/**
 * "Where is the cove?" (T89): the master answers from his reckoning, a bearing and a distance, "by account". The land
 * is the nearest by the chart from where he reckons her; the light is the bearing it was last seen on. None is given of the pilot's marks after dark.
 */
export function whereAnswer(world: World, of: string): string {
  if (/^(?:the )?entry$/.test(of) && entryUnlaid(world)) return ENTRY_NOWHERE;
  const at = reckonedOf(world);
  if (of === "light" || of === "lantern") {
    const l = lastSeenLantern(world);
    return l ? `The light bore ${compassWords(l.watch!.bearing!)} when it last showed, sir.` : "We've seen no light yet, sir.";
  }
  if (LAND_WORDS.has(of)) {
    if (!world.coast) return "There's no land within reach of us, sir.";
    const n = nearestLand(world, at);
    return n ? `The nearest land bears ${compassWords(n.deg)}, ${away(n.m)}, by account, sir. ${doubtWords(world, false)}` : "There's no land within fifteen miles of us by account, sir.";
  }
  const places = [...(world.shorePlaces ?? []), ...(world.levelOrders?.places ?? []).filter((q) => !world.shorePlaces?.some((s) => s.id === q.id)), ...(world.waypoints ?? []).map((w) => ({ ...w, name: waypointName(w) }))];
  const p = places.find((q) => q.id === of || q.name.toLowerCase().replace(/^the /, "") === of.toLowerCase()) ?? (PLACE_WORDS.has(of) && world.shorePlaces?.length === 1 ? world.shorePlaces[0] : undefined)
    ?? batteriesAsked(world, of, at)?.[0] ?? namedPlace(world, of, at);
  if (!p) return `I have no ${of.split(" ").find((w) => BATTERY_WORDS.has(w)) ?? of} on the chart, sir.`;
  if (markInTheDark(world, p)) return `It's too dark to say where ${p.name} bears, sir. It's on the chart.`;
  // "Where are the batteries?": each of them.
  const all = /^(?:batteries|guns)$/.test(of) ? batteriesAsked(world, of, at)! : [p];
  const said = `${all.map((q, i) => `${i ? q.name : cap(q.name)} bears ${compassWords(bearingTo(at, q))}, ${away(Maths.hypot(q.x - at.x, q.y - at.y))}`).join("; ")}, by account, sir.`;
  // A mark of the captain's own is a place to be sailed to: how long it is, as she goes now, and as the rule on the chart has it.
  const w = all.length === 1 && "id" in p ? world.waypoints?.find((x) => x.id === p.id) : undefined;
  if (w) return [said, howLong(world, at, w), world.coast ? doubtWords(world, false) : ""].filter(Boolean).join(" ");
  // How far he would trust it, on a coast (the coordinator's follow-up, 2026-12-17).
  return world.coast ? `${said} ${doubtWords(world, false)}` : said;
}

/** The time to a place at her speed now, if she can lie the course for it; or that she cannot. Nothing with no way on her. */
function howLong(world: World, from: { x: number; y: number }, to: { x: number; y: number }): string {
  const v = ours(world), way = Maths.hypot(v.ship.u, v.ship.v), kn = toKnots(way);
  if (kn < 0.5) return "";
  if (Math.abs(norm180(bearingTo(from, to) - world.wind.meanDir)) < v.crew.weatherliness.closeHauledTwa) return "She can't lie it with the wind where it is, and must beat up to it.";
  return `${cap(aboutWords(Maths.hypot(to.x - from.x, to.y - from.y) / way))} at ${knotsWords(Math.round(kn * 2) / 2)}, as she goes now.`;
}

/** Words that ask after a battery, and those that name none in particular. */
const BATTERY_WORDS = new Set(["battery", "batteries", "gun", "guns", "fort"]);
const NAMING_NONE = new Set([...BATTERY_WORDS, "the", "on", "above", "at", "by", "in", "of", "french", "enemy", "enemy's", "heights", "height"]);

/**
 * The batteries asked after, by the words of their names ("the town battery", "the gun on the point"); "the battery"
 * alone, or a name he does not know, is the one the level's orders are for, else the nearest; "the batteries", all of
 * them, nearest first. Null when no battery is asked after or none is known.
 */
function batteriesAsked(world: World, of: string, at: { x: number; y: number }): Battery[] | null {
  const words = of.split(" ");
  const all = world.batteries ?? [];
  if (!words.some((w) => BATTERY_WORDS.has(w)) || !all.length) return null;
  const near = all.slice().sort((a, b) => Maths.hypot(a.x - at.x, a.y - at.y) - Maths.hypot(b.x - at.x, b.y - at.y));
  if (/^(?:batteries|guns)$/.test(of)) return near;
  const naming = words.filter((w) => !NAMING_NONE.has(w));
  const named = naming.length ? near.find((b) => naming.every((w) => b.name.toLowerCase().includes(w))) : undefined;
  const ordered = world.raidLevel && all.find((b) => b.id === world.raidLevel!.battery);
  return [named ?? ordered ?? near[0]!];
}

/** A name as the normaliser leaves a line: lower case, the accents and hyphens gone, without "the". */
const plainName = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " ").replace(/^the /, "");

/**
 * One of the bay's named places (places.ts), on its own chart only: by its name ("saint quay", "cap d'erquy") or a word
 * of it ("frehel"); "the cape", the nearest cape; "the point" or "the headland", the nearest cape or point.
 */
function namedPlace(world: World, of: string, at: { x: number; y: number }): { name: string; x: number; y: number } | null {
  if (world.coast?.name !== BAY_OF_SAINT_BRIEUC) return null;
  const all = PLACES.map((p) => ({ name: p.name, plain: plainName(p.name), ...placeAt(world, p.id) }));
  const near = (ps: typeof all) => ps.sort((a, b) => Maths.hypot(a.x - at.x, a.y - at.y) - Maths.hypot(b.x - at.x, b.y - at.y))[0] ?? null;
  if (of === "cape") return near(all.filter((p) => /^cap\b/.test(p.plain)));
  if (of === "point" || of === "headland") return near(all.filter((p) => /^(?:cap|pointe)\b/.test(p.plain)));
  return all.find((p) => p.plain === of) ?? near(all.filter((p) => p.plain.split(" ").includes(of)));
}
