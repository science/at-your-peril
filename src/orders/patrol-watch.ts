/**
 * What our people make of the patrol lugger from the deck, by night (docs/design/the-patrol-lugger.md): what they see of
 * her lights or of herself, and no more. Her range is a guess, drawn anew each time she is sighted; how near she will
 * pass is reckoned from that guess and from the way she is drawing. Whether she has seen us they can only judge by what
 * she does.
 */
import { bearingTo } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { eyeOf, LANTERN_RANGE, lightClarity, seeing, vesselTarget } from "./clarity.ts";
import { friendsByNight, liesBetween, watchAshore } from "./patrol-boat.ts";
import { errandBoat } from "./landing.ts";
import { friendsAgain, stepWatchHouse } from "./patrol-shore.ts";
import { stepPatrolCounsel } from "./patrol-counsel.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { streamAt } from "../coast/streams.ts";
import { knownOf } from "./known.ts";
import { patrolOf, patrolVessel } from "./patrol.ts";
import { ours, rngOf, type GameEvent, type World } from "./world.ts";

export interface PatrolWatch {
  /** She has been told of once: what she is, and the first lieutenant's counsel. */
  told?: true;
  /** This sight of her: since when, what of her is seen, and the guess at her range as a share of the truth. */
  sight?: { since: number; hull: boolean; /** No light on her when last seen. */ dark?: boolean; guess: number; reported?: true; heading: number; nearest: number; by?: true };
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
  /** She has hove to by us, challenged us or been satisfied by us: when. */
  met?: number;
  /** Our boat seen coming off, or her lantern seen: she has left the beach. */
  boatSeen?: true;
  boatLight?: true;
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

const relOf = (world: World, p: { x: number; y: number }) => norm180(bearingTo(ours(world).ship, p) - ours(world).ship.heading);
/** A range by guess, in the words' own steps (nm): to the half mile over a mile, to the cable under it. */
const guessed = (m: number) => (m >= 1.25 * NAUTICAL_MILE ? Math.round((2 * m) / NAUTICAL_MILE) / 2 : Math.max(1, Math.round(m / CABLE)) / 10);

/** Each step of the night: the friends, the passengers ashore, and our watch on her (every second). */
export function stepPatrolNight(world: World): GameEvent[] {
  if (Math.floor(world.t) !== world.t) return [];
  friendsByNight(world);
  friendsAgain(world);
  watchAshore(world);
  return [...stepWatchHouse(world), ...watchHer(world), ...stepPatrolCounsel(world)];
}

function watchHer(world: World): GameEvent[] {
  const n = world.patrol!, w = (n.watch ??= {}), v = patrolVessel(world), me = ours(world), events: GameEvent[] = [], t = world.t;
  const tell = (significance: 1 | 2 | 3, who: string, data: Record<string, unknown>) => events.push({ t, type: "NightPatrol", significance, data: { who, ...data } });
  shiftWarning(world, w, tell);
  const back = world.ships.find((b) => b.officer?.kind === "boat" && b.officer.duty === "returning"), kb = back && knownOf(me, back.id);
  if (back && kb && (kb.deck || kb.masthead) && !w.boatSeen && me.boatRope?.vessel !== back.id) { w.boatSeen = true; tell(2, "officer-of-the-watch", { what: "boat-seen", rel: relOf(world, back.ship), name: back.ship.name }); }
  if (!v) return events;
  const target = vesselTarget(v), s = [seeing(world, me, "deck", target), seeing(world, me, "masthead", target)];
  const k = knownOf(me, v.id), light = s.some((x) => x.light > 0), hull = s.some((x) => x.hull > 0), r = Math.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y);
  if (!k || (!light && !hull)) {
    if (w.sight?.reported && !n.roused) {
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
  const now = (w.sight ??= { since: t, hull, guess: rngOf(world, me).range(0.7, 1.35), heading: v.ship.heading, nearest: r });
  now.dark = !light;
  // Known by the lights the orders told of: her rig, her guns and whose she is are nothing new.
  k.made = { rig: t, character: t, force: t, colours: { nation: "french", t }, ...k.made };
  // Her track and ours over the ground, the range by guess.
  const a = groundVelocity(v.ship, streamAt(world, v.ship)), b = groundVelocity(me.ship, streamAt(world, me.ship));
  const x = (v.ship.x - me.ship.x) * now.guess, y = (v.ship.y - me.ship.y) * now.guess, e = a.east - b.east, no = a.north - b.north, sp2 = e * e + no * no;
  const soon = sp2 > 0.1 ? -(x * e + y * no) / sp2 : -1, cpa = Math.hypot(x + e * Math.max(0, soon), y + no * Math.max(0, soon));
  const rel = relOf(world, v.ship), range = guessed(r * now.guess);
  const answered = patrolOf(v)?.satisfied ? { answered: true } : {}; // she bid us good night: our people heard it
  if (!now.reported) {
    if (t - now.since < MAKES_HER) return events;
    now.reported = true;
    now.heading = v.ship.heading;
    if (n.roused) return events;
    const between = liesBetween(world, v.ship);
    tell(2, "officer-of-the-watch", { what: w.told ? "again" : "sighted", stop: true, rel, range, course: v.ship.heading, dark: !light, boat: !!errandBoat(world) && !(between && w.between), ...(between ? { between: true } : {}) });
    if (between && errandBoat(world)) w.between = true;
    w.told = true;
    if (soon <= 0 || soon > JUDGE_WITHIN) return events;
  }
  if (n.challenge) w.met = t;
  if (n.roused || n.challenge) return events;
  if (w.met !== undefined && t - w.met < 1200) { now.heading = v.ship.heading; return events; } // she has done with us, and goes her way
  if (now.hull !== hull) { now.hull = hull; if (hull && light === false) tell(2, "officer-of-the-watch", { what: "hull", stop: true, rel, range }); }
  // She has come round toward us.
  const toUs = Math.abs(norm180(bearingTo(v.ship, me.ship) - v.ship.heading));
  if (Math.abs(norm180(v.ship.heading - now.heading)) >= ALTERED) {
    if (toUs < 20 && v.ship.u > 0.7 && (w.altered === undefined || t - w.altered > 300)) { w.altered = t; tell(2, "officer-of-the-watch", { what: "altered", stop: true, rel, range }); w.passing = { band: bandOf(cpa), t }; }
    now.heading = v.ship.heading;
  }
  if (soon > 0 && soon < JUDGE_WITHIN) {
    const band = bandOf(cpa);
    if (w.judging?.band !== band) w.judging = { band, since: t };
    const nearer = !w.passing || BAND_ORDER.indexOf(band) < BAND_ORDER.indexOf(w.passing.band);
    if (t - w.judging.since >= JUDGES_IN && (nearer || (band !== w.passing!.band && t - w.passing!.t > JUDGE_AGAIN)) && !(w.altered !== undefined && t - w.altered < 120)) {
      w.passing = { band, t };
      const seaward = y + no * soon > 0;
      tell(band === "clear" ? 1 : 2, "first-lieutenant", { what: "passing", stop: band === "aboard" || band === "close", band, minutes: Math.max(1, Math.round(soon / 60)), side: seaward ? "seaward" : "inshore", lights: me.lights !== "darkened", riding: !!me.crew.moored, sails: vesselTarget(me).night?.bare === undefined, ...answered });
    }
  }
  now.nearest = Math.min(now.nearest, r);
  if (!now.by && r > now.nearest + 1.5 * CABLE && soon <= 0 && r > 2 * CABLE && now.nearest < 1.5 * NAUTICAL_MILE) {
    now.by = true;
    delete w.passing;
    tell(2, "officer-of-the-watch", { what: "by", stop: false, rel, range, nearest: guessed(now.nearest * now.guess), ...(w.altered !== undefined && t - w.altered < 2400 ? { altered: true } : {}), ...answered });
  }
  if (now.by && soon > 60) delete now.by, now.nearest = r;
  return events;
}

/** The ship got under way with her boat in: the boat will look for her where she lay. Said once. */
function shiftWarning(world: World, w: PatrolWatch, tell: (s: 1 | 2 | 3, who: string, d: Record<string, unknown>) => void): void {
  const me = ours(world), b = world.ships.find((v) => v.officer?.kind === "boat" && v.officer.night), o = b?.officer;
  if (w.shiftTold || !b || o?.kind !== "boat" || o.wrecked !== undefined || me.boatRope?.vessel === b.id) return;
  if (Math.hypot(o.night!.home.x - me.ship.x, o.night!.home.y - me.ship.y) < 3 * CABLE) return;
  w.shiftTold = true;
  tell(1, "first-lieutenant", { what: "shifted", name: b.ship.name });
}
