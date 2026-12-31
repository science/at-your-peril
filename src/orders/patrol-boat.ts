/**
 * Our boat and the friends ashore on a night with a patrol about (docs/design/the-patrol-lugger.md). They work from what
 * they can see from where they are, by the same rule of sight as everyone.
 *
 * The friends cover their light while they see the lugger, and are gone for the night once the alarm is given.
 *
 * The boat's officer:
 * - seeing the lugger come down on him, pulls out of her track and lies on his oars till she is by;
 * - on the beach, stays there while she is near, or while the ship has warned him (three lights: danger, lie close), for
 *   three quarters of an hour at most; one light and he comes off;
 * - with the alarm given and his passengers still in the boat, brings them back;
 * - coming home, pulls for where he left the ship, not for where she is: he knows no better till he sees her, or a light
 *   from her. Not finding her he lies there, and shows a lantern to seaward now and then.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, type Pt } from "../core/relative.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import { eyeOf, LANTERN_RANGE, lightClarity, seeing, seeingFrom, vesselTarget } from "./clarity.ts";
import { pull, type BoatOfficer, type Said } from "./boat-officer.ts";
import { clearTo } from "./clear-water.ts";
import { AIM_ARC, FLASH_GAP, GROUP_EVERY, lastSeenLantern } from "./lanterns.ts";
import { knownOf } from "./known.ts";
import { CLEAR_INLAND_S, noteShown, patrolVessel, SATISFIED, shownSeen } from "./patrol.ts";
import { sightOf } from "./sight.ts";
import { officerAway, boatOfficerName } from "./boats.ts";
import { Rng } from "../core/rng.ts";
import { ours, seedFor, type Vessel, type World } from "./world.ts";

/** What her officer has in his head of the night. */
export interface BoatNight {
  /** Where he looks for the ship (m): where he left her, or where she has shown him one light since. */
  home: Pt;
  /** Warned by three lights from the ship: when. */
  warned?: number;
  /** Keeping the beach: since when. */
  keeping?: number;
  /** Lying close, out of the lugger's way: since when, and where. */
  close?: { since: number; at: Pt; last: number };
  /** Where he left the ship and she is not there: since when, and when he last showed his lantern. */
  waiting?: { since: number; shown?: number };
}

/** The code agreed: three lights from the ship, danger, lie close. */
export const LIE_CLOSE = 3;
/** Warned, he lies close so long with nothing more seen (s); and keeps the beach at most so long (s). ESTIMATES. */
export const WARNED_S = 1500, KEEPS_BEACH_S = 2700;
/** She comes down on him: she would pass within this (m), and be up with him within this (s). ESTIMATES. */
const TOO_NEAR = 500, SOON = 1500;
/** Within this of her he lies still rather than pull (m). ESTIMATE. */
const LIES_STILL = 900;
/** He lies there so long after she has ceased to come down on him (s). ESTIMATE. */
const CLOSE_AWHILE = 90;
/** From the beach he waits for her to be further off than this (m). ESTIMATE. */
const NOT_WHILE_WITHIN = 1.2 * NAUTICAL_MILE;
/** Within this of where he left the ship he looks for her there (m), and shows his lantern this often (s). ESTIMATES. */
const THEREABOUTS = 80, SHOWS_EVERY = 300;

/** The ship moved this far from where the boat left her (m), the boat may not find her. */
export const SHIFTED = 3 * CABLE;

const seesOf = (v: Vessel, id: string): boolean => { const k = knownOf(v, id); return !!k && (k.deck || k.masthead); };

/** The lugger as his people have her now, and how near she will pass him if she holds on; null if they have not. */
function comingDown(world: World, boat: Vessel): { r: number; cpa: number; soon: number; clear: Pt } | null {
  const v = patrolVessel(world);
  if (!v || !seesOf(boat, v.id)) return null;
  const her = sightOf(world, boat, v)!, s = boat.ship, x = her.x - s.x, y = her.y - s.y, sp2 = her.east ** 2 + her.north ** 2;
  const soon = sp2 > 0.05 ? -(x * her.east + y * her.north) / sp2 : 0;
  const px = x + her.east * Math.max(0, soon), py = y + her.north * Math.max(0, soon), cpa = Maths.hypot(px, py);
  return { r: Maths.hypot(x, y), cpa, soon, clear: { x: -px, y: -py } };
}

/**
 * One step of her officer's mind on the night, before his errand's own step: true if it is all he does this step (he is
 * lying close, or looking for the ship).
 */
export function boatByNight(world: World, boat: Vessel, o: BoatOfficer, said: Said[]): boolean {
  const n = world.patrol!, me = ours(world), l = o.landing, s = boat.ship;
  const b = (o.night ??= { home: { x: me.ship.x, y: me.ship.y } });
  if (l?.stage === "embarking" || l?.stage === "clearing") b.home = { x: me.ship.x, y: me.ship.y };
  const eye = { x: s.x, y: s.y, eye: eyeOf(boat, "deck") };
  const shown = n.shown.find((x) => x.from === "ship" && world.t - x.t < 1 && shownSeen(world, eye, x));
  if (shown) {
    b.home = { x: me.ship.x, y: me.ship.y };
    delete b.waiting; // he knows where she lies, and shows no more lanterns unless he comes there and she is gone
    if (shown.count === LIE_CLOSE) b.warned = world.t; else { delete b.warned; delete b.keeping; }
  }
  if (b.warned !== undefined && world.t - b.warned > WARNED_S) delete b.warned;
  const her = comingDown(world, boat);
  if (l) {
    const laden = l.how === "land" && !l.done;
    // The coast roused with the passengers still in the boat: there is no landing them now.
    if (n.roused && laden && (l.stage === "pulling" || l.stage === "lying-off")) { l.gaveUp = true; l.alarmed = true; l.stage = "standing-out"; }
    if (l.stage === "embarking" || l.stage === "clearing") return false;
    if (l.stage === "shoving-off" && !n.roused && ((her && her.r < NOT_WHILE_WITHIN) || b.warned !== undefined)) {
      b.keeping ??= world.t;
      if (world.t - b.keeping < KEEPS_BEACH_S) { l.stage = "beached"; l.at = { x: s.x, y: s.y }; }
      return false;
    }
    if (l.stage !== "pulling" && l.stage !== "standing-out" && l.stage !== "lying-off" && l.stage !== "shoving-off") return false;
  }
  const threat = !!her && her.soon > 0 && her.soon < SOON && her.cpa < TOO_NEAR;
  if (threat || (b.close && her && her.r < NOT_WHILE_WITHIN && world.t - b.close.last < CLOSE_AWHILE)) {
    b.close ??= { since: world.t, at: { x: s.x, y: s.y }, last: world.t };
    if (threat) b.close.last = world.t;
    const d = Maths.hypot(her!.clear.x, her!.clear.y), inshore = { x: s.x, y: s.y - 300 };
    const aim = d > 40 ? { x: s.x + (her!.clear.x / d) * 300, y: s.y + (her!.clear.y / d) * 300 } : inshore;
    if (threat && her!.r > LIES_STILL && clearTo(world, s, aim, boat.cls.hull.draught)) { pull(world, boat, o, aim, 300); b.close.at = { x: s.x, y: s.y }; }
    else pull(world, boat, o, b.close.at, Maths.hypot(b.close.at.x - s.x, b.close.at.y - s.y));
    return true;
  }
  // Warned, and he sees nothing of her: he goes on if the beach is the nearer, and else lies where he is.
  if (b.warned !== undefined && !her) {
    const place = world.shorePlaces?.[0], nearBeach = !!l && !l.done && !!place && Maths.hypot(place.x - s.x, place.y - s.y) < 1200;
    if (!nearBeach) {
      const at = (b.close ??= { since: world.t, at: { x: s.x, y: s.y }, last: world.t }).at;
      pull(world, boat, o, at, Maths.hypot(at.x - s.x, at.y - s.y));
      return true;
    }
  }
  delete b.close;
  if (o.duty !== "returning") return false;
  // The ship herself made out in the dark, and not a light he cannot put a name to.
  if (seesOf(boat, me.id) && seeing(world, boat, "deck", vesselTarget(me)).hull > 0) {
    delete b.waiting;
    const d = Maths.hypot(me.ship.x - s.x, me.ship.y - s.y);
    if (d < 250) return false; // his own way alongside
    pull(world, boat, o, me.ship, Infinity);
    return true;
  }
  const off = Maths.hypot(b.home.x - s.x, b.home.y - s.y);
  pull(world, boat, o, b.home, off, true);
  if (off > THEREABOUTS && !b.waiting) return true;
  const w = (b.waiting ??= { since: world.t });
  if (world.t - (w.shown ?? w.since) >= SHOWS_EVERY && !(her && her.r < NOT_WHILE_WITHIN)) {
    w.shown = world.t;
    const light = { x: s.x, y: s.y, height: eyeOf(boat, "deck") };
    noteShown(world, { ...light, count: 1, from: "boat" });
    if (lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") }, { ...light, range: LANTERN_RANGE }) > 0) {
      const asks = asksForLight(world, bearingTo(me.ship, s));
      if (asks) said.push({ type: "NightPatrol", significance: asks === "again" ? 1 : 2, data: { what: "boat-light", who: "officer-of-the-watch", stop: asks !== "again", rel: norm180(bearingTo(me.ship, s) - me.ship.heading), name: boat.ship.name, ...(asks === "again" ? { again: true } : luggerBetween(world) ? { between: true } : {}) } });
    }
  }
  return true;
}

/**
 * Her lantern seen, bearing so: whether the watch asks for one light in answer. Asked once, it is not asked again, done or not, until something has changed: the ship
 * or the boat is elsewhere, or the lugger has come between or gone (the rule of first-lieutenant.md; he asked it seven times running). Till then her lantern is
 * told and no more ("again"), the second time, the fourth, the eighth; null: not told.
 */
function asksForLight(world: World, bearing: number): "ask" | "again" | null {
  const w = (world.patrol!.watch ??= {}), { x, y } = ours(world).ship, was = w.lightAsked;
  w.boatLight = bearing;
  const between = luggerBetween(world);
  if (!was || was.between !== between || Maths.hypot(x - was.x, y - was.y) > SHIFTED || Math.abs(norm180(bearing - was.bearing)) > AIM_ARC) {
    w.lightAsked = { x, y, bearing, between, since: 1 };
    return "ask";
  }
  was.since++;
  return Number.isInteger(Maths.log2(was.since)) ? "again" : null;
}

/** The friends at the head of the cove: their light covered while they see her, and taken away when the coast is roused. */
export function friendsByNight(world: World): void {
  const v = patrolVessel(world), n = world.patrol!;
  for (const l of world.lanterns ?? []) {
    if (l.met !== undefined) continue;
    if (n.roused) { l.met = world.t; continue; }
    if (!v || world.t < l.from) continue;
    const into = (world.t - l.from) % GROUP_EVERY;
    if (into < l.flashes * FLASH_GAP && !(l.hushed !== undefined && world.t < l.hushed)) continue; // a group once begun is shown whole
    if (seeingFrom(world, { x: l.x, y: l.y, eye: l.height }, vesselTarget(v)).clarity > 0) l.hushed = world.t + 120;
  }
}

/** The passengers ashore: whether the soldiers were on them before they were clear of the beach. */
export function watchAshore(world: World): void {
  const n = world.patrol!, p = world.shoreParties?.find((x) => x.id === world.service?.party);
  if (p?.where !== "ashore") return;
  n.landed ??= { t: world.t, overtaken: false };
  n.landed.overtaken = !!n.roused && n.roused.soldiers < n.landed.t + CLEAR_INLAND_S;
}

/** Where a light to the boat is shown (deg): toward her own lantern once it has been seen, for she is off the beach; else toward the friends' light. */
const aimToBoat = (world: World): number | undefined => world.patrol?.watch?.boatLight ?? lastSeenLantern(world)?.watch?.bearing;

/** Whether a lantern shown to the boat would be seen from her too: she lies within the arc of it. */
export function liesBetween(world: World, her: { x: number; y: number }): boolean {
  const aim = aimToBoat(world);
  return aim !== undefined && Math.abs(norm180(bearingTo(ours(world).ship, her) - aim)) <= AIM_ARC;
}

/** The lugger in our people's sight now, and lying between us and the shore. */
function luggerBetween(world: World): boolean {
  const w = world.patrol?.watch, v = patrolVessel(world);
  return !!v && !!w?.sight?.reported && w.gone === undefined && liesBetween(world, v.ship);
}

/** Three lights toward the boat: danger, lie close. False if no light has been seen to show them toward. */
export function warnBoat(world: World, count = LIE_CLOSE): boolean {
  const aim = aimToBoat(world), me = ours(world);
  if (aim === undefined) return false;
  noteShown(world, { x: me.ship.x, y: me.ship.y, height: eyeOf(me, "deck"), count, aim, from: "ship" });
  return true;
}

/** An answer in lights to her challenge: any light but the right one, which we have not, brings her within hail. */
export function answerInLights(world: World): boolean {
  const ch = world.patrol?.challenge;
  if (ch?.how !== "lights" || ch.answer) return false;
  ch.answer = { t: world.t, good: false };
  return true;
}

export type HailAnswer = { who: string; how: "fluent" | "poor" } | "none" | "not within hail" | "not hailed";

/** Whoever aboard speaks French best: the count, if he is still aboard, like the Frenchman he is. */
export function bestFrench(world: World): { who: string; how: "fluent" | "poor" } | undefined {
  const me = ours(world);
  if (world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ship")) return { who: "The count", how: "fluent" };
  const away = new Set((me.cls.boats ?? []).filter((b) => officerAway(world, b.id)).map((b) => boatOfficerName(me.cls, b.id)));
  const aboard = (world.people ?? []).filter((p) => p.french && !away.has(p.short));
  return [...aboard].sort((a, b) => Number(b.french === "fluent") - Number(a.french === "fluent")).map((p) => ({ who: p.short, how: p.french! }))[0];
}

/** Our answer to his hail in French, by whoever aboard speaks it best. */
export function answerHail(world: World): HailAnswer {
  const ch = world.patrol!.challenge;
  if (!ch) return "not hailed";
  if (ch.how !== "hail") return "not within hail";
  const best = bestFrench(world);
  if (!best) return "none";
  const dice = new Rng(seedFor(world.rng, `patrol:hail:${Math.round(ch.t)}`));
  ch.answer = { t: world.t, good: dice.next() < SATISFIED[best.how] };
  return best;
}
