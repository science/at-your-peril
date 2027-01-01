/**
 * What our people make of the patrol lugger from the deck, by night (docs/design/the-patrol-lugger.md): what they see of
 * her lights or of herself, and no more. Her range is a guess, drawn anew each time she is sighted; how near she will
 * pass is reckoned from that guess and from the way she is drawing. Whether she has seen us they can only judge by what
 * she does.
 */
import { ropeOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { bearingTo } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { byGuess, eyeOf, LANTERN_RANGE, lightClarity, seeing, vesselTarget } from "./clarity.ts";
import { bestFrench, friendsByNight, liesBetween, SHIFTED, watchAshore } from "./patrol-boat.ts";
import { closestToWind } from "../crew/helmsman.ts";
import { chartedDepth } from "../coast/coast.ts";
import { errandBoat } from "./landing.ts";
import { makingFor } from "./level-orders.ts";
import { friendsAgain, stepWatchHouse } from "./patrol-shore.ts";
import { stepPatrolCounsel } from "./patrol-counsel.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { streamAt } from "../coast/streams.ts";
import { knownOf } from "./known.ts";
import { patrolOf, patrolVessel } from "./patrol.ts";
import { ours, rngOf, type GameEvent, type Vessel, type World } from "./world.ts";

export interface PatrolWatch {
  /** She has been told of once: what she is, and the first lieutenant's counsel. */
  told?: true;
  /** This sight of her: since when, what of her is seen, and the guess at her range as a share of the truth. */
  sight?: { since: number; hull: boolean; /** No light on her when last seen. */ dark?: boolean; guess: number; reported?: true; /** The course she was last said, or seen, to stand on steadily; and one she has since come to, and when. */ stood: number; turning?: { heading: number; since: number }; nearest: number; by?: true };
  /** Her lights gone out or shut in: since when. */
  gone?: number;
  /** How near they last said she would pass, and when. */
  passing?: { band: Band; t: number };
  /** The nearness they now judge, not yet said: since when. */
  judging?: { band: Band; since: number };
  /** When she was last said to have altered toward us. */
  altered?: number;
  /** The first lieutenant has offered the three lights to the boat, and spoken of the boat's looking for us where we were. */
  boatOffered?: number;
  shiftTold?: true;
  /** How far off that place he last said she was carried (nautical miles, a whole number doubled each time). */
  setTold?: number;
  /** She has hove to by us, challenged us or been satisfied by us: when. */
  met?: number;
  /** Our boat seen coming off, or her lantern seen: she has left the beach. */
  boatSeen?: true;
  /** Where her lantern last bore (deg): a light to her is shown toward it. */
  boatLight?: number;
  /** One light in answer to her lantern, last asked for: with the ship here (m), her lantern bearing so (deg), the lugger between or not; and her lanterns seen since, nothing having changed. */
  lightAsked?: { x: number; y: number; bearing: number; between: boolean; since: number };
  /** That she lies between us and the boat, and would see a lantern first, has been said. */
  between?: true;
}

/** How near she will pass: on top of us, within a few cables, half a mile or so, or well clear. */
export type Band = "aboard" | "close" | "half-mile" | "clear";
const BAND_ORDER: readonly Band[] = ["aboard", "close", "half-mile", "clear"];
const bandOf = (m: number): Band => (m < 1.5 * CABLE ? "aboard" : m < 4 * CABLE ? "close" : m < 7.5 * CABLE ? "half-mile" : "clear");

/** They have watched her this long before they say what she is and how she stands (s). ESTIMATE. */
const MAKES_HER = 30;
/** They judge how near she will pass when she would be up with us within this (s), and not again within this unless it is nearer (s). ESTIMATES. */
const JUDGE_WITHIN = 1500, JUDGE_AGAIN = 420, JUDGES_IN = 60;
/** Her lights unseen this long are gone (s). */
const GONE_AFTER = 20;
/** She has altered: her head this far from where it was (deg), and toward us. */
const ALTERED = 25;
/** Her head is steady while it stays within this (deg); steady on us so long (s), she is coming at us. ESTIMATES. */
const STEADY = 10, POINTS_AT = 10;
/** She has turned back, or away: her new course so far from the old (deg), held as long as they take to judge how near she will pass. */
const TURNED = 45;

const relOf = (world: World, p: { x: number; y: number }) => norm180(bearingTo(ours(world).ship, p) - ours(world).ship.heading);

/** Each step of the night: the friends, the passengers ashore, and our watch on her (every second). */
export function stepPatrolNight(world: World): GameEvent[] {
  if (Math.floor(world.t) !== world.t) return [];
  friendsByNight(world);
  friendsAgain(world);
  watchAshore(world);
  return [...stepWatchHouse(world), ...watchHer(world), ...stepPatrolCounsel(world)];
}

/** Her track by ours over the ground, the range by guess: how soon she is nearest (s), how near (m), and how far north of us then. */
function trackOf(world: World, v: Vessel, guess: number): { soon: number; cpa: number; north: number } {
  const me = ours(world), a = groundVelocity(v.ship, streamAt(world, v.ship)), b = groundVelocity(me.ship, streamAt(world, me.ship));
  const x = (v.ship.x - me.ship.x) * guess, y = (v.ship.y - me.ship.y) * guess, e = a.east - b.east, no = a.north - b.north, sp2 = e * e + no * no;
  const soon = sp2 > 0.1 ? -(x * e + y * no) / sp2 : -1;
  return { soon, cpa: Maths.hypot(x + e * Math.max(0, soon), y + no * Math.max(0, soon)), north: y + no * soon };
}

/** The lugger's business with us at this moment, for whoever is asked what he would advise: what our deck can see and hear. */
export interface Coming {
  how: "challenge" | "hail" | /** Dark, and coming at us: she has made us out. */ "seen" | /** Her lights up, and her road over us. */ "in-her-road" | /** She has had our answer. */ "knows-us";
  /** Lying at an anchor; or stopped, or nearly. */
  riding: boolean;
  lying: boolean;
  lights: boolean;
  minutes: number;
  range: number;
  /** Who would answer her in French. */
  french?: string;
  /** Out of her road: a course that takes us clear on our own side of it, which we can lie and which has water (deg). */
  course?: number;
}

/** She has her business with us now: a challenge or a hail not answered, or in sight and coming at us or close by us. Null otherwise. */
export function luggerComing(world: World): Coming | null {
  const n = world.patrol, v = patrolVessel(world), w = n?.watch, now = w?.sight;
  if (!n || !v || coastUp(n) || world.service?.ended) return null;
  const me = ours(world), r = Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y), track = trackOf(world, v, now?.guess ?? 1), french = bestFrench(world)?.who;
  const all = { riding: !!me.crew.moored, lying: !!me.crew.moored || me.ship.u < 2 * KNOT, lights: me.lights !== "darkened", minutes: Math.max(1, Math.round(track.soon / 60)), range: byGuess(r * (now?.guess ?? 1)), ...(french ? { french } : {}) };
  if (n.challenge && !n.challenge.answer) return { how: n.challenge.how === "hail" ? "hail" : "challenge", ...all };
  if (!now?.reported || w!.gone !== undefined || track.soon <= 0 || track.soon > JUDGE_WITHIN) return null;
  const straight = Math.abs(norm180(bearingTo(v.ship, me.ship) - v.ship.heading)) < 20, band = bandOf(track.cpa);
  if (!straight && band !== "aboard" && band !== "close") return null;
  if (patrolOf(v)!.satisfied) return { how: "knows-us", ...all };
  if (now.dark) return { how: "seen", ...all };
  const course = outOfHerRoad(world, v);
  return { how: "in-her-road", ...all, ...(course !== null ? { course } : {}) };
}

/** A light alone in the dark is known for hers: the watch has said whose the two lights are. */
export const knownByLights = (world: World, id: string): boolean => world.patrol?.id === id && !!world.patrol.watch?.told;

/** The coast roused, and our people know it: they heard the gun, or saw the rockets. */
export const coastUp = (n: NonNullable<World["patrol"]>): boolean => !!n.roused && !n.roused.unheard;
/**
 * The friends are not on the beach, for all our people can tell: they went home at the alarm, and come down again only at their second hour and on a quiet coast,
 * when their light would be seen again.
 */
export function friendsHome(world: World): boolean {
  const n = world.patrol, b = n?.before;
  return !!n && (coastUp(n) || (!!b && !n.roused && (!!b.over || !b.again || !world.lanterns?.some((l) => l.watch?.reported !== undefined))));
}
/** Gone by, she is coming up with us again only if she would be nearest so long from now (s): not for our swinging at our anchor. */
const COMES_AGAIN = 300;
/** The boat left her this near a berth (m): it is named as the place to make for. */
const BY_BERTH = 5 * CABLE;

/** Water enough for so far ahead (m), by the chart, with this under her keel at the lowest (m). */
const LOOK_AHEAD = [250, 500, 750, 1000], KEEL_ROOM = 2;
/** Square off her track on the side of it where we lie, or as near that as the wind and the chart let us; null with no such course. */
function outOfHerRoad(world: World, v: Vessel): number | null {
  const me = ours(world), side = Math.sign(norm180(bearingTo(v.ship, me.ship) - v.ship.heading)) || 1;
  const wind = world.wind.meanDir + world.wind.veer, close = closestToWind(me.crew.weatherliness.closeHauledTwa, { wind: { ...world.wind, dir: wind, speed: world.wind.meanSpeed } } as never);
  const rad = Math.PI / 180, point = 11.25;
  for (const off of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
    const h = Math.round(norm360(v.ship.heading + side * 90 + off * point) / point) * point % 360;
    if (Math.abs(norm180(h - wind)) < close) continue;
    if (LOOK_AHEAD.every((m) => chartedDepth(world, { x: me.ship.x + m * Maths.sin(h * rad), y: me.ship.y + m * Maths.cos(h * rad) }) >= me.cls.hull.draught + KEEL_ROOM)) return h;
  }
  return null;
}

function watchHer(world: World): GameEvent[] {
  const n = world.patrol!, w = (n.watch ??= {}), v = patrolVessel(world), me = ours(world), events: GameEvent[] = [], t = world.t;
  const tell = (significance: 1 | 2 | 3, who: string, data: Record<string, unknown>) => events.push({ t, type: "NightPatrol", significance, data: { who, ...data } });
  shiftWarning(world, w, tell);
  const back = world.ships.find((b) => b.officer?.kind === "boat" && b.officer.duty === "returning"), kb = back && knownOf(me, back.id);
  if (back && kb && (kb.deck || kb.masthead) && !w.boatSeen && !ropeOf(me, back.id)) { w.boatSeen = true; tell(2, "officer-of-the-watch", { what: "boat-seen", rel: relOf(world, back.ship), name: back.ship.name }); }
  if (!boatOut(world)) { delete w.boatLight; delete w.lightAsked; }
  if (!v) return events;
  const target = vesselTarget(v), s = [seeing(world, me, "deck", target), seeing(world, me, "masthead", target)];
  const k = knownOf(me, v.id), light = s.some((x) => x.light > 0), hull = s.some((x) => x.hull > 0), r = Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y);
  if (!k || (!light && !hull)) {
    if (w.sight?.reported && !coastUp(n)) {
      w.gone ??= t;
      if (t - w.gone === GONE_AFTER) {
        // Put out, or shut in by the land, or only drawn out of sight: they cannot tell the first two apart.
        const eye = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "masthead") };
        const open = lightClarity(world, eye, { x: v.ship.x, y: v.ship.y, range: LANTERN_RANGE, height: eyeOf(v, "deck") }) > 0;
        if (w.sight.dark) tell(2, "officer-of-the-watch", { what: "lost-dark", stop: false, rel: relOf(world, v.ship) });
        else if (open || r < 0.8 * LANTERN_RANGE) tell(2, "officer-of-the-watch", { what: "lights-gone", stop: open, rel: relOf(world, v.ship), near: r < 1.2 * NAUTICAL_MILE });
        else tell(1, "officer-of-the-watch", { what: "drawn-off", rel: relOf(world, v.ship) });
      }
    }
    if (w.gone !== undefined && t - w.gone > GONE_AFTER) { delete w.sight; delete w.passing; delete w.altered; }
    return events;
  }
  delete w.gone;
  const now = (w.sight ??= { since: t, hull, guess: rngOf(world, me).range(0.7, 1.35), stood: v.ship.heading, nearest: r });
  now.dark = !light;
  // Known by the lights the orders told of: her rig, her guns and whose she is are nothing new.
  k.made = { rig: t, character: t, force: t, colours: { nation: "french", t }, ...k.made };
  // Her track and ours over the ground, the range by guess.
  const { soon, cpa, north } = trackOf(world, v, now.guess);
  const rel = relOf(world, v.ship), range = byGuess(r * now.guess);
  const answered = patrolOf(v)?.satisfied ? { answered: true } : {}; // she bid us good night: our people heard it
  if (!now.reported) {
    if (t - now.since < MAKES_HER) return events;
    now.reported = true;
    now.stood = v.ship.heading;
    if (coastUp(n)) return events;
    const between = liesBetween(world, v.ship);
    tell(2, "officer-of-the-watch", { what: w.told ? "again" : "sighted", stop: true, rel, range, course: v.ship.heading, dark: !light, boat: boatOut(world) && !(between && w.between), ...(between ? { between: true } : {}) });
    if (between && errandBoat(world)) w.between = true;
    w.told = true;
    if (soon <= 0 || soon > JUDGE_WITHIN) return events;
  }
  if (n.challenge) w.met = t;
  if (coastUp(n) || n.challenge) return events;
  if (w.met !== undefined && t - w.met < 1200) { now.stood = v.ship.heading; delete now.turning; return events; } // she has done with us, and goes her way
  if (now.hull !== hull) { now.hull = hull; if (hull && light === false) tell(2, "officer-of-the-watch", { what: "hull", stop: true, rel, range }); }
  // Her head: steady since when, and since when it has been on us. A bow that only sweeps past us as she turns is not coming at us.
  const ways = bearingTo(v.ship, me.ship), offUs = Math.abs(norm180(ways - v.ship.heading)), changed = Math.abs(norm180(v.ship.heading - now.stood));
  if (!now.turning || Math.abs(norm180(v.ship.heading - now.turning.heading)) >= STEADY) now.turning = { heading: v.ship.heading, since: t };
  const steady = t - now.turning.since;
  if (steady >= POINTS_AT && offUs < 20 && changed >= ALTERED && v.ship.u > 0.7) {
    now.stood = v.ship.heading;
    if (w.altered === undefined || t - w.altered > 300) { w.altered = t; tell(2, "officer-of-the-watch", { what: "altered", stop: true, rel, range }); w.passing = { band: bandOf(cpa), t }; }
  }
  // She has turned at her leg's end, or whenever her commander pleases: said once she is steady on her new course.
  if (steady === JUDGES_IN) {
    const before = Math.abs(norm180(ways - now.stood)) < 90, comes = offUs < 90;
    now.stood = v.ship.heading;
    if (changed >= TURNED && comes !== before) {
      tell(comes ? 2 : 1, "officer-of-the-watch", { what: "turned", stop: comes && (!patrolOf(v)?.satisfied || !!errandBoat(world)), comes, rel, range, course: v.ship.heading });
      delete w.passing; // how near she will pass is to be judged again
      delete w.judging;
    }
  }
  if (!now.by && soon > 0 && soon < JUDGE_WITHIN) {
    const band = bandOf(cpa);
    if (w.judging?.band !== band) w.judging = { band, since: t };
    const nearer = !w.passing || BAND_ORDER.indexOf(band) < BAND_ORDER.indexOf(w.passing.band);
    if (t - w.judging.since >= JUDGES_IN && (nearer || (band !== w.passing!.band && t - w.passing!.t > JUDGE_AGAIN)) && !(w.altered !== undefined && t - w.altered < 120)) {
      w.passing = { band, t };
      const seaward = north > 0;
      tell(band === "clear" ? 1 : 2, "first-lieutenant", { what: "passing", stop: band === "aboard" || band === "close", band, minutes: Math.max(1, Math.round(soon / 60)), side: seaward ? "seaward" : "inshore", lights: me.lights !== "darkened", riding: !!me.crew.moored, ...(band === "aboard" && !me.crew.moored ? { course: outOfHerRoad(world, v) } : {}), sails: vesselTarget(me).night?.bare === undefined, ...answered });
    }
  }
  now.nearest = Math.min(now.nearest, r);
  if (!now.by && r > now.nearest + 1.5 * CABLE && soon <= 0 && r > 2 * CABLE && now.nearest < 1.5 * NAUTICAL_MILE) {
    now.by = true;
    delete w.passing;
    tell(2, "officer-of-the-watch", { what: "by", stop: false, rel, range, nearest: byGuess(now.nearest * now.guess), ...(w.altered !== undefined && t - w.altered < 2400 ? { altered: true } : {}), ...answered });
  }
  if (now.by && soon > COMES_AGAIN) delete now.by, now.nearest = r;
  return events;
}

/** Our boat out on the night's errand, and not back on her rope alongside: three lights would tell her something. */
function boatOut(world: World): boolean {
  const b = errandBoat(world);
  return !!b && !ropeOf(ours(world), b.id);
}

/** Where the boat will look for the ship, and how it lies from her (m); the berth nearest to it, to be made for. Null with no boat away on a night errand. */
export function boatsHome(world: World): { name: string; dx: number; dy: number; off: number; berth?: string } | null {
  const me = ours(world), b = world.ships.find((v) => v.officer?.kind === "boat" && v.officer.night), o = b?.officer;
  if (!b || o?.kind !== "boat" || ropeOf(me, b.id) || (o.wrecked !== undefined && o.wreckTold !== undefined)) return null;
  const home = o.night!.home, dx = home.x - me.ship.x, dy = home.y - me.ship.y, away = (p: { x: number; y: number }) => Maths.hypot(p.x - home.x, p.y - home.y);
  const berth = [...(world.patrol?.berths ?? [])].sort((p, q) => away(p) - away(q))[0];
  return { name: b.ship.name, dx, dy, off: Maths.hypot(dx, dy), ...(berth && away(berth) < BY_BERTH ? { berth: berth.name } : {}) };
}

/**
 * The ship got under way with her boat in: the boat will look for her where she lay. Said once; and again when she has
 * gone, or been carried, a mile from it, then two, then four (a newcomer lay hove to four hours and drifted ten miles,
 * and nobody told them), unless she is making for a place already.
 */
function shiftWarning(world: World, w: PatrolWatch, tell: (s: 1 | 2 | 3, who: string, d: Record<string, unknown>) => void): void {
  const h = boatsHome(world);
  if (!h || h.off < SHIFTED) return;
  if (!w.shiftTold) { w.shiftTold = true; tell(1, "first-lieutenant", { what: "shifted", name: h.name }); return; }
  const next = w.setTold ? w.setTold * 2 : 1;
  if (h.off < next * NAUTICAL_MILE || makingFor(world) || ours(world).ship.aground || world.service?.ended) return;
  w.setTold = next;
  tell(2, "first-lieutenant", { what: "set-off", stop: true, name: h.name, dx: h.dx, dy: h.dy, berth: h.berth });
}
