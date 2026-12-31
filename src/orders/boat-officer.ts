/**
 * The officer of the boat (docs/design/the-boat-ahead.md, model 3): a midshipman in the cutter
 * with her crew, commanding her by rule. No AI.
 *
 * - "Away the cutter." Still on the boat rope he makes the sail the wind allows. When it draws
 *   he casts off, sheers off to leeward until he is clear of the side, and then sails his
 *   course: a few legs, each a reach, laid from the dice as he casts off. The captain is not
 *   told the course.
 *   A cable short of each turn he makes the signal for it with the preparative above it; at the
 *   turning point he hauls the preparative down and puts his helm over. If the ship has not
 *   answered he stands on up to a minute first, and the rest of his course moves with him.
 * - At the end of it he lowers his sails and lies to, his crew holding her with the oars.
 * - "Recall the cutter." The ship hoists the recall. When he sees it he answers it, leaves
 *   whatever he is doing and comes back. He makes first for a
 *   gate to leeward of the ship (round her stern, well clear of it, if he is to windward of
 *   her). The gate lies off her quarter or off her bow, whichever lets him run in on a reach:
 *   beside a ship hove to it is ahead of her, and he comes in on the other tack. From the gate
 *   he runs in toward his place under her lee, letting fly his sheets to slow as he closes. Within a heaving line's reach of his
 *   place, at little more than the ship's own speed, a line is hove to him and the boat is
 *   hauled alongside. He will not come alongside a ship with way on her: he stands by under her
 *   lee, and the captain is told.
 *
 * He steers through the pilot's code (crew/pilot.ts) and works his sails through the master's
 * (crew/master.ts), as the frigate's officers do. His chance is the boat's own, so nothing he
 * does moves the world's dice.
 */
import * as Maths from "../core/maths.ts";
import { eyeOf, LANTERN_RANGE, lightClarity, lightNow, shipSees, vesselTarget } from "./clarity.ts";
import { lightsShow } from "../weather/light.ts";
import { compassWords, norm180 } from "../core/angles.ts";
import { tackleOf } from "./anchors.ts";
import { byEye, rangeWords } from "../core/distance.ts";
import { numberWords } from "../core/words.ts";
import { bearingTo, headingToMake } from "../core/relative.ts";
import type { Rng } from "../core/rng.ts";
import type { Pt } from "../core/shapes.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { boatWorkScale, stoveChance, toHoistIn } from "../crew/boats.ts";
import { makeSail } from "../crew/master.ts";
import { followRoute, keep, navigateTo } from "../crew/pilot.ts";
import { sailsInHandToRead } from "../crew/sail-handling.ts";
import { inHer } from "./in-the-boat.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import type { Env } from "../sailing/step.ts";
import { bodyToWorld, worldToBody } from "../ship/outline.ts";
import { isSet } from "../ship/ship.ts";
import type { ShipClass } from "../ship/types.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { roundVessels, type Clearing } from "./clear-way.ts";
import { ALONGSIDE_GAP, boatName, boatOfficerName, boatParty, boatVessel, crewToPut, FIRST_CUTTER, HAUL_IN, prizeCrewFor, prizeMenOf } from "./boats.ts";
import {
  answerTo, executeHoist, GLASS, haulDown, hoistsFlying, hoistsOf, inSight, legible, makeHoist, MOST_POINTS, NOTICE_TIME, numberFor, READ_TIME,
  signalFor, type Hoist, type Signal,
} from "./signals.ts";
import type { GameEvent } from "./types.ts";
import { casualtiesOf, loseFrom } from "./damage.ts";
import { menOut } from "./rulings.ts";
import { prizesInHand, stepFlags, type PrizeStep } from "./prizes.ts";
import { struckState } from "./struck-known.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { DT, ours, removeVessel, rngOf, type Vessel, type World } from "./world.ts";
import { streamAt } from "../coast/streams.ts";
import { AT_WORK, type AtWork, commandAtWork, heldAtSide } from "./boat-at-work.ts";
import { longPull, row, setOf } from "./oars.ts";
import { breakOff, carriesNow, MUFFLED, partyOf, stepLanding, type Landing } from "./landing.ts";
import { boatByNight, type BoatNight } from "./patrol-boat.ts";
import { boatOnCliffNight } from "./cliff-boat.ts";
import { dropAim, keepAim } from "./kept.ts";
import { boatSeesUs } from "./seeing-done.ts";
import { wayAsked } from "./officers.ts";
import { stepLayingOut, type LayingOut } from "./laying-out.ts";
import { clearTo, clearWide } from "./clear-water.ts";
import { noRoomToLieTo, outByLine } from "./channel.ts";
import { SHOVE_MOST } from "./ground.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
import { shoalRoute } from "./shoal-route.ts";
import { FATHOM } from "./lead.ts";

/** The officer of a boat, if she has one (a ship's captain is no boat's officer). */
export function boatOfficerOf(v: Vessel | undefined | null): BoatOfficer | null {
  const c = v?.officer;
  return c?.kind === "boat" ? c : null;
}

/**
 * "possessing": going to a struck vessel to take possession of her; "lying-by": lying to beside a prize,
 * waiting for the ship's signal (the-convoy-and-the-summons.md, 5).
 */
/** "in-tow": her last prize crew gone aboard a prize, the empty boat towed astern of her (UAT, 2026-12-11; a stand-in for towing.md). */
export type BoatDuty = "making-sail" | "leading" | "lying-to" | "returning" | "possessing" | "lying-by" | "in-tow" | "weathering" | "landing" | "laying-out" | "at-work";

export interface BoatOfficer extends Clearing {
  /** His kind of commander (orders/commander.ts). */
  kind: "boat";
  /** The struck vessels he goes on to, in the order they were given him, once he has put a prize crew aboard his first (T83, item 5). */
  next?: string[];
  duty: BoatDuty;
  /** When the duty began (s). */
  since: number;
  /** The turning points of his course, in order (m). At the last he lies to. Empty until he casts off. */
  course: Pt[];
  /** The point he is making for, an index into `course`; its length when the course is run. */
  leg: number;
  /** The sail plan he has ordered. */
  plan: string;
  /** He has got clear of the ship's side since casting off; until then he sheers off on `sheer` (deg true). */
  clear: boolean;
  sheer: number;
  /** Recalled with way on the ship: he stands by, and has told the captain so; since when (s). */
  standingOff: boolean;
  /** When it was last said that she cannot come alongside (s): not said again within the half hour (T218). */
  standingSaid?: number;
  standingSince?: number;
  /** Coming alongside: he has made his gate and is running in to his place. */
  runIn: boolean;
  /**
   * Coming back on a coast with ground between him and the ship (NB14): his way round it, laid by the master's
   * search among the shoals, the point of it he makes for, where he was making for when it was laid, and when he
   * last looked at the water ahead.
   */
  /** His way round the ground to what he makes for, and when he last looked; no points when he looked and found none; `off`, the one point is deeper water to look from again. */
  round?: { points: Pt[]; leg: number; for: Pt; looked: number; off?: true };
  /** Beating home on a coast with ground near her tacks, she is pulling up the clear water (NB20). */
  homeOars?: true;
  /** Bilged on the ground (NB15): she is lost, and he commands her no more; since when (s). */
  wrecked?: number;
  /** When the ship was told she was lost (s): seen or heard to strike. */
  wreckTold?: number;
  /** When he looked to be back alongside, as he named it when sent (s; NB15). */
  due?: number;
  /** When the ship begins to miss her, by the same reckoning with an allowance for the beach (s; landing.ts, `missedAt`). */
  overdueAt?: number;
  /** How far off the place she was sent to the ship lay when she left, by the reckoning (m): what the ship has drifted since is told from it. */
  leftAt?: number;
  /** When the ship missed her, overdue (s). */
  overdueTold?: number;
  /** The way in he has chosen (kept unless the other becomes much the better). */
  wayIn?: WayIn;
  /** A course given him (a test's); else it is laid from the boat's dice as he casts off. */
  given?: Pt[];
  /** Where his course begins: where he lay when he cast off (m). */
  from?: Pt;
  /** The signal he has made for the point he makes for: its serial among the boat's hoists. */
  signal?: number;
  /** He has reached the point and stands on, his signal not yet answered: since when (s). */
  reached?: number;
  /** The course he stands on while he waits (deg true). */
  standOn?: number;
  /** His answering pendant for the ship's recall (a serial). */
  answer?: number;
  /**
   * When the captain ordered him back (s), by flag or hail: from then she is meant to be close to the
   * ship, whether or not he has read it yet (recalling-the-boat.md, R6).
   */
  recalled?: number;
  /** The ship's recall as he has seen it flying: its serial, and when he will have had his look at it with the glass (s). */
  recall?: { serial: number; lookAt: number; gunAt?: number };
  /** The ship's interrogative likewise, and whether he has done with it. */
  asked?: { serial: number; lookAt: number; done?: boolean };
  /** The leg whose signal he has made again at the ship's asking: once for each turn. */
  repeatedLeg?: number;
  /** The vessel he is going to take possession of, or lies by having taken her. */
  prize?: string;
  /** Men still in the boat for prize crews (her `prizeMenOf` when she goes away to take one; T174, item 1). */
  men?: number;
  /** In tow: the prize she is towed astern of. */
  towedBy?: string;
  /** In tow: how far astern of the middle of her tow she lies now (m): less by degrees, when one that lay between is gone (T289). */
  astern?: number;
  /** Pulling the last stretch to his prize under oars, her sails down (ticket T24). */
  oars?: boolean;
  /** Coming alongside, he has run in to the ship's side under sail and missed it. */
  missed?: true;
  /** In irons under sail (T41): since when she has lain head to wind with no way; then the heading her oars pull her head to. */
  irons?: { since: number; to?: number };
  /**
   * In tow astern of us and sent (T36): what she is to do once hauled up alongside and manned, a prize to take or a
   * course to sail; or, recalled, only to lie alongside (`stay`). She is hauled up when the ship has no more than
   * TOO_MUCH_WAY on her.
   */
  send?: { prize?: string; course?: Pt[]; stay?: true };
  /** Hauled up from tow to be sent: no sail is made until her people are down the side into her, at `manned` (s). */
  hauled?: true;
  manned?: number;
  /** In tow astern of us, or away, in a sea she is at risk in (`seaRisk`): when the sea's dice are next thrown for her (s; T36, T42). */
  seaAt?: number;
  /** Swamped (T42): her people bail her out until then (s), lying where she is; then she comes back to the ship. */
  bailing?: number;
  /**
   * In a dangerous sea and not making for the ship (T44, duty "weathering"): making for a prize's lee, to lie in tow
   * under it, or running before the sea; by his choice, `seaRoute`.
   */
  weather?: { route: "prize" | "run"; vessel?: string };
  /** In a dangerous sea (T44): the serial of his signal of distress, her ensign union down. */
  distress?: number;
  /** The ship's signal to take another vessel, as he has seen it flying: its serial, and when he will have read it (s). */
  told?: { serial: number; lookAt: number };
  /**
   * What the ship has signalled or hailed him to do (T38): lie to, steer a course, or keep his distance from a
   * vessel. He does it in place of his errand, which he keeps, until another signal or the annul.
   */
  signalled?: BoatSignalled;
  /** Keeping his distance: whether he is standing away just now (else lying to). */
  away?: boolean;
  /** The ship's signal to him (a "prize" hoist with his pendant), as he has seen it flying; and those he has answered. */
  reading?: { serial: number; lookAt: number };
  answered?: number[];
  /** Coming toward the ship to make out a signal he cannot read, a gun fired or a lantern shown with it (T247): its serial. */
  toRead?: number;
  /** What he has to report at the next step. */
  say: Said[];
  /** Laying out one of the ship's anchors (laying-out.ts, duty "laying-out"; anchoring.md, Decided here 23). */
  layingOut?: LayingOut;
  /** The jolly boat at the soldiers' errand or showing the light at the bar (boat-at-work.ts, duty "at-work"). */
  work?: AtWork;
  /** Landing people on a beach or taking them off (landing.ts, duty "landing"). */
  landing?: Landing;
  /** What he has in his head of a night with a patrol about (patrol-boat.ts). */
  night?: BoatNight;
  /** Her oars muffled: pulling a tenth slower, and quietly (landing.ts). */
  muffled?: boolean;
}

/** Prize crews go aboard within this of her side's point (m): the boat is alongside. */
const ALONGSIDE_PRIZE = 15;
/** Within this of that point he lets fly his sheets to come alongside slowly (m). */
const SLOW_FOR_PRIZE = 60;
/** Within SLOW_FOR_PRIZE he lets fly while his way is more than this (m/s). */
const PRIZE_WAY = 1.2;
/** He comes alongside her lee side this far out from it (m). */
const PRIZE_GAP = 4;
/**
 * Under oars (ticket T24; the playtest found boats circling a prize to windward for an hour): her side within
 * OARS_FROM and too near the wind to fetch under sail (OARS_UP_WIND of its eye), he lowers his sails and pulls;
 * beyond OARS_LEAVE he makes sail again. Off the wind he sails, as before. A boat's lugs lie some five points (56 deg)
 * from the wind: within 50 deg of it she cannot fetch at all. How she is
 * pulled and turned is in oars.ts. She eases off to come alongside at OARS_EASE metres a second for every metre off (ESTIMATE). OARS_TURN and OARS_TAU are for
 * two oars helping her out of irons, under sail.
 */
const OARS_FROM = 4 * CABLE, OARS_LEAVE = 5 * CABLE, OARS_UP_WIND = 50;
const OARS_TURN = 10, OARS_TAU = 5, OARS_EASE = 0.05;

export type PossessAnswer = { ok: true; how: "away" | "signal" | "from-tow" } | { ok: false; why: "not afloat" | "in hand" | "stove" | "away" | "hauling in" | "on her way" | "no men" | "returning" | "hoisted" };

/** A report for the captain, to be stamped with the time of the step it is made in. */
export type Said = Omit<GameEvent, "t">;

/** A signal of ours a boat away carries out (T38). "Close" is the recall; the annul puts her back to her errand. */
export type BoatSignalled = { kind: "heave-to" } | { kind: "course"; heading: number; run?: BoatRun } | { kind: "keep-from"; vessel: string; miles?: number }
  /** Lying by a vessel (T155, item 3): a cable off her, on our side; `told`, the first lieutenant has said she struck with no prize crew left. */
  | { kind: "lie-by"; vessel: string; told?: true }
  /**
   * Following us (T174, item 2): a cable and a half astern of us. `up`: she has come up with us since the signal, or
   * since the officer of the watch last said she drops astern; he says it only of a boat that was with us.
   */
  | { kind: "follow"; up?: true; gone?: true };
/**
 * A course with a distance (T155, item 2): the point that far along it from where she lay when she had the order, and
 * the distance, in miles, for the words. She makes for the point and lies on her oars there.
 */
export interface BoatRun { to: Pt; miles: number }
/** She has run her distance within this of the point (m). */
const RUN_DONE = 25;

/** A boat's distance in words (T155): "six cables", "a mile", "two miles". */
export function boatDistanceWords(miles: number): string {
  const cables = Math.round(miles * 10);
  if (cables < 10 || cables % 10) return `${numberWords(cables)} cable${cables === 1 ? "" : "s"}`;
  return cables === 10 ? "a mile" : `${numberWords(cables / 10)} miles`;
}
/** The steps of a signal a boat reads: those of a prize master's book that a boat can carry out. */
export const BOAT_STEPS: ReadonlySet<PrizeStep["kind"]> = new Set(["heave-to", "course", "close", "follow", "keep-from", "lie-by", "annul"]);
/**
 * Following us (T174, item 2): her station is FOLLOW_ASTERN astern of us in our wake, made for as a station lying by a
 * vessel is. Come up within CAUGHT_UP of us and then beyond DROPPING, the officer of the watch says she cannot keep up,
 * once until she comes up again. ESTIMATES: "a cable or two astern" (the user), half a mile (the ticket).
 */
const FOLLOW_ASTERN = 1.5 * CABLE, READING_ASTERN = 0.7 * CABLE, DROPPING = NAUTICAL_MILE / 2, CAUGHT_UP = 3 * CABLE;
/**
 * Lying by a vessel (T155, item 3): her station is LIE_BY off the vessel, on the side toward us; at least ESCORT_CLEAR
 * from an escort that has not struck (half as much again as `MUSKET_SHOT`, convoy.ts, a cable). She makes for it when
 * she is more than STATION_SLACK from it, and lies on her oars once within STATION_HERE. ESTIMATES.
 */
const LIE_BY = CABLE, ESCORT_CLEAR = 1.5 * CABLE, STATION_SLACK = 0.4 * CABLE, STATION_HERE = 40;
/** Keeping her distance, she stands away until this much further off before she lies to again (m). */
const KEEP_CLEAR = 0.1 * NAUTICAL_MILE;
/** A boat keeps from a vessel a mile, with no distance signalled (as a prize does). */
export const BOAT_KEEP_MILES = 1;

export type AwayAnswer = { ok: true; fromTow?: true } | { ok: false; why: "not afloat" | "in hand" | "stove" | "away" | "hauling in" };
/** `hailed`: she was within hail, called back by speaking trumpet, and has answered (recalling-the-boat.md, R4). */
export type RecallAnswer = { ok: true; hailed?: true; lantern?: true; veered?: string; hauled?: "now" | "way-off" | "rope"; room?: string } | { ok: false; why: "not away" | "returning" | "hoisted" | "in tow" };

/** The reaching band: how far off the wind every leg lies (deg). ships-boats.md: she is at her best on a reach. */
const BAND: [number, number] = [70, 140];
/** How long a leg is (cables), and how many there are. */
const LEG_CABLES: [number, number] = [3, 5];
const LEGS = 4;
/** The least alteration of course at a turn (deg): two points, so that each turn is worth a signal. */
const MIN_TURN = 22.5;
/** He has reached a turning point within this (m). */
const ARRIVAL = 20;
/** Beating up to a point, how far he stands either side of the wind's line through it (m). */
const LANE = 150;

/** A point of the compass (deg). */
const POINT = 11.25;
/** He makes the signal for a turn when the turning point is this near (m): about a cable. */
const SIGNAL_AHEAD = CABLE;
/** At the turning point with his signal unanswered he stands on this long (s), then turns anyway. */
const WAIT_FOR_ANSWER = 60;
/** A signal carried out comes down this long after its preparative (s). */
const SIGNAL_DOWN_AFTER = 30;
/** A signal made again after the turn flies this long (s), or this long once it is answered. */
const REPEAT_UP = 60, REPEAT_ANSWERED = 10;

/** Casting off, he sheers this far off the ship's heading, to leeward (deg), until he is this far from her (m). */
const SHEER = 35;
const CLEAR = 60;
/**
 * Sent to a prize, she is clear of the side once this much water (m) lies between her hull and ours (T47: sheering
 * on until she was `CLEAR` of the ship's centre, the cutter stood two minutes away from the Deux Frères while the
 * sloop came round after her). Then she turns for her prize at once, passing astern of the ship by T39's rule.
 * ESTIMATE: two of her own lengths, room for the ship to swing without touching her.
 */
export const SIDE_CLEAR = 20;

/** The water (m) between a boat's hull and the ship's, taking the ship as her centreline from stern to stem. */
export function waterBetween(me: Vessel, boat: Vessel): number {
  const at = worldToBody(me.ship, boat.ship);
  return Maths.hypot(Math.max(0, Math.abs(at.x) - me.cls.hull.lwl / 2), at.y) - me.cls.hull.beam / 2 - boat.cls.hull.beam / 2;
}
/**
 * Casting off under oars (T40), she is first shoved off the side, square to it and keeping her heading, at this
 * speed (m/s), until this much water (m) lies between her side and ours: room to turn without her quarter
 * swinging into us. Then she pulls off the lee quarter, `SHEER` off the reverse of the ship's heading, until `SIDE_CLEAR`.
 */
const SHOVE_SPEED = 0.6, SHOVE_ROOM = 4;

/**
 * In irons (T41): her head inside her close-hauled angle with less way than this (m/s, half a knot), for `IRONS_OARS`
 * seconds, and her crew put out oars and pull her head round, to this far beyond close-hauled (deg); then she sails on.
 * T42: the oars go out as soon as she lies there (3 s, not 20: "never stuck in irons", the user, 2026-12-13). Going
 * about, her own oar takes her through the wind first (crew/manoeuvres.ts); this is the guard.
 */
const IRONS_WAY = 0.25, IRONS_OARS = 3, IRONS_OFF = 10, IRONS_PULL = 0.5;

/** Lying to on her oars, her way along her keel dies away with this time constant (s). */
const OARS_HOLD = 3;

/** The cutter's sail by the wind (ships-boats.md, sail limits): the mean wind (kn) at which he takes each step down. */
const PLANS = ["both lugs", "reefed main lug", "double-reefed lugs", "double-reefed fore lug"];
const REEF_AT = [17, 22, 28];
/** He shakes a reef out when the wind has fallen this far under the limit that made him take it (kn). */
const SHAKE_OUT_UNDER = 2;

/**
 * Coming alongside. Under the ship's lee, within a heaving line's reach of his place (m), at no more than this
 * over the ship's own speed (m/s), a line is hove to him: his bowman takes a turn with it, the sails come
 * down, and the boat is hauled in to her place (boats.ts).
 */
export const HEAVE = 25;
export const HEAVE_SPEED = 1.5;
/**
 * Within this of the ship (m) she is hailed by speaking trumpet instead of signalled to, and answers at once:
 * a cable, cautious for a trumpet in force 3 or 4 (recalling-the-boat.md, R4; the project's estimate).
 */
export const HAIL = CABLE;
/** Seconds from a gun fired with our recall to her officer taking it as the recall (T147, 6; ESTIMATES): he looks to the ship. */
export const GUN_HEEDED: readonly [number, number] = [20, 60];
/**
 * The way he allows himself (m/s over the ship's) by the distance still to go: this much at his place, and
 * more by this factor for each metre further off. With her sheets flying a boat's way falls off by about
 * 0.028 of itself for each metre run (measured: 5.1 to 3.0 knots in 36 m), so this is a little inside what she can do.
 */
const WAY_AT_PLACE = 0.8;
const WAY_PER_METRE = 0.022;
/** Steering for a drifting mark, he allows for her drift over the time he will take, at most this (s), reckoned at no less than this closing speed (m/s). */
const LEAD_MOST = 30;
const LEAD_SLOWEST = 0.5;
/**
 * The run in to his place is a reach, as near this far off the wind (deg) as the way the ship lies allows, so
 * that he can both lie it and check his way. It meets the line of her side from leeward at between the least
 * and the most angle (deg): a ship lying to yaws through 15 or 20 degrees, and on a flatter run in her bow
 * swings across his path. The gate it starts from is this far from his place (m), and is made within the
 * last (m). He keeps to the way in he has chosen unless the other is better by the margin (deg).
 */
const RUN_IN_OFF_WIND = 82;
const MEET_LEAST = 14;
const MEET_MOST = 60;
const RUN_IN = 120;
const GATE_REACHED = 20;
const KEEP_WAY_IN = 25;
/** To windward of her he passes this far astern of her stern (m). */
const ROUND_STERN = 25;
/**
 * Until he runs in he keeps this far to leeward of her centre line (m), or as far as the gate lies less a
 * margin if that is nearer. Nearer than that he bears away, steering for a point this far further out and
 * as far along her as the gate lies.
 */
const KEEP_OUT = 40;
const BEAR_AWAY = 50;
/**
 * And only within this of her (m; ESTIMATE, about two of her lengths). Further off there is nothing to keep clear of,
 * and the line of her keel is no more than a line: beating up to a ship head to wind he crosses it on every board, and
 * bore away at each crossing till he had lost all he had made (T180).
 */
const KEEP_OUT_WITHIN = 100;
/**
 * Beating up to the gate he stands no further than this either side of the wind's line through it (m), or than this
 * share of the way still to go (ESTIMATE): in 80 m a boat goes about every minute and a half (T180).
 */
const RETURN_LANE = 80, RETURN_LANE_SHARE = 0.25;
/** Coming back on a coast he looks again at the water between him and the ship this often (s). ESTIMATE. */
const ROUND_EVERY = 15;
/** He lays his way round again when what he makes for has moved this far from where it was (m). ESTIMATE. */
const ROUND_STALE = 300;
/** A point of his way round is made when he is this close to it (m). */
const ROUND_MADE = 40;
/** Within this of what he makes for he comes straight on (m). ESTIMATE. */
const ROUND_NEAR = 300;
/**
 * He looks ahead: if the way he has over the ship would bring him, within this many seconds, inside a box
 * round her hull this much larger than it fore and aft and on each side (m), he turns away, to leeward of
 * her (to windward of her, down her side toward her stern). Running in he must enter the box, and does so
 * as long as his way is no more than this many times what the distance allows, or this (m/s) if that is more.
 */
const LOOK_AHEAD = 20;
const BOX_FORE_AFT = 15;
const BOX_ABEAM = 12;
const RUN_IN_TOO_FAST = 2;
const RUN_IN_WAY_LEAST = 1.2;
/** Running in, this far past his place (m) he has overshot, and goes round again. */
const OVERSHOT = 10;
/** He will not come alongside with more way on the ship than this (kn), and comes in again when it has fallen to the second. */
/** How long before he says again that she cannot come alongside (s). */
const STANDING_AGAIN = 1800;
export const TOO_MUCH_WAY = 2;
/**
 * The most way on the ship (kn) that a boat will hook on to her at. In a slight sea he comes up under the lee of a ship going easily, takes a rope from well forward and rides to it;
 * as the sea gets up the boat sheers and surges on the rope, and he will have no more than TOO_MUCH_WAY. ESTIMATES (the user's play, 2026-12-29: "if I could slow to 2.5 knots while staying on course").
 */
const EASY_WAY = 3, SLIGHT_SEA = 0.6, SEA_UP = 1.25;
/** A speed is kept to within about so much (kn): she is not sheered off from for a gust. */
export const ABOUT = 0.25;
export function hooksOnAt(world: World): number {
  const up = (world.sea.waveHeight - SLIGHT_SEA) / (SEA_UP - SLIGHT_SEA);
  return EASY_WAY - Math.ceil(2 * Math.max(0, Math.min(1, up))) / 2;
}
/**
 * To a ship going faster than this (kn) through the water he does not run in from the gate, which is laid for a ship lying to: he ranges up from her lee quarter on her own course, so far
 * out from her side (m, more than the box he keeps clear of and less than a line is hove), and is thrown the rope from forward. ESTIMATES.
 */
const RANGES_UP_AT = 1.5, RANGES_OUT = 18;
/** Under more way than this (kn) she is emptied slower, and by so much: those who come up out of her must wait for the boat to come in to the side again. ESTIMATES. */
const RIDES_AT = 1, EMPTIES_SLOWER = 1.5;
export const emptiesSlower = (world: World): number => (!ridingToAnchor(ours(world)) && toKnots(Math.abs(ours(world).ship.u)) > RIDES_AT ? EMPTIES_SLOWER : 1);
/** Standing by: this far out on the lee quarter (m). */
const STAND_BY = 50;

/**
 * A course for the boat from where she lies: LEGS reaches, all with the wind on the side given
 * (+1 starboard, as norm180(wind − heading) has it), each BAND off the wind and LEG_CABLES long.
 * Each turn is a whole number of points, MIN_TURN at least, so that the signal book has a signal
 * for it. The turning points, in order.
 */
export function layCourse(rng: Rng, from: Pt, windFrom: number, side: 1 | -1): Pt[] {
  const out: Pt[] = [];
  let at = from, twa = rng.range(BAND[0], BAND[1]);
  for (let i = 0; i < LEGS; i++) {
    if (i > 0) {
      const turns: number[] = [];
      for (let k = Math.round(MIN_TURN / POINT); k <= MOST_POINTS; k++) {
        for (const sign of [1, -1]) if (twa + sign * k * POINT >= BAND[0] && twa + sign * k * POINT <= BAND[1]) turns.push(sign * k);
      }
      twa += turns[Math.min(turns.length - 1, Math.floor(rng.range(0, turns.length)))]! * POINT;
    }
    const heading = ((windFrom - side * twa) * Math.PI) / 180, length = rng.range(LEG_CABLES[0], LEG_CABLES[1]) * CABLE;
    at = { x: at.x + length * Maths.sin(heading), y: at.y + length * Maths.cos(heading) };
    out.push(at);
  }
  return out;
}

/**
 * The signal for the point `k` of a course begun at `from`: the alteration there in whole points and its
 * hand, or "my course is completed" at the last.
 */
export function signalAt(course: Pt[], from: Pt, k: number): Signal {
  if (k >= course.length - 1) return { kind: "course-completed" };
  const before = bearingTo(k > 0 ? course[k - 1]! : from, course[k]!), after = bearingTo(course[k]!, course[k + 1]!);
  const turn = norm180(after - before);
  return { kind: "alter-course", hand: turn >= 0 ? "starboard" : "larboard", points: Math.max(1, Math.min(MOST_POINTS, Math.round(Math.abs(turn) / POINT))) };
}

/** The most way a boat coming alongside allows herself (m/s over the ship's) with this far still to go (m). */
export function wayFor(left: number): number {
  return WAY_AT_PLACE * Maths.exp(WAY_PER_METRE * Math.max(0, left - HEAVE));
}

/** The sail plan for a mean wind (kn). Given the plan he has, a reef stays in until the wind is well under its limit. */
export function planFor(windKn: number, now?: string): string {
  let n = REEF_AT.filter((k) => windKn >= k).length;
  let have = now ? PLANS.indexOf(now) : -1;
  while (have > n && windKn <= REEF_AT[have - 1]! - SHAKE_OUT_UNDER) have--;
  if (have > n) n = have;
  return PLANS[n]!;
}

/**
 * He steers for the point of his course he is at. A leg is a course and a distance, not a mark to be fetched
 * at any cost: if the wind has headed him he sails as near it as she will lie, on the tack he is on, and
 * never tacks, for a boat that tacks on her course comes back across the bows of the ship following her.
 */
function steerLeg(boat: Vessel, o: BoatOfficer, env: Env): void {
  steerFor(boat, o.course[o.leg]!, env);
}

/** Steer for a point: straight for it if she will lie it, else close-hauled on the tack she is on. */
function steerFor(boat: Vessel, point: Pt, env: Env): void {
  const to = bearingTo(boat.ship, point);
  const off = norm180(env.wind.dir - to), close = boat.crew.weatherliness.closeHauledTwa;
  const side = norm180(env.wind.dir - boat.ship.heading) >= 0 ? 1 : -1;
  boat.crew.route = null;
  if (boat.crew.manoeuvre) return;
  if (Math.abs(off) < close || Math.sign(off) !== side) keep(boat.crew, { kind: "wind", twa: side * close });
  else keep(boat.crew, { kind: "course", heading: to });
}

/**
 * How far he has still to run on his leg (m): the leg's length less what he has made along it, or his distance
 * from the point if that is less. Headed, he may pass well to leeward of the point: the leg is run all the same.
 */
function legLeft(boat: Vessel, o: BoatOfficer): number {
  const k = o.leg, point = o.course[k]!, from = k > 0 ? o.course[k - 1]! : o.from ?? point;
  const dx = point.x - from.x, dy = point.y - from.y, length = Maths.hypot(dx, dy);
  const off = Maths.hypot(boat.ship.x - point.x, boat.ship.y - point.y);
  if (length <= 0) return off;
  return Math.min(off, length - ((boat.ship.x - from.x) * dx + (boat.ship.y - from.y) * dy) / length);
}

/**
 * Leading: a cable short of each point he makes the signal for it, with the preparative. At the point he
 * hauls the preparative down and turns, if the ship has answered; if not he stands on up to a minute, then
 * turns anyway, and the rest of his course moves with him. At the last point he lowers his sails.
 */
function lead(world: World, boat: Vessel, o: BoatOfficer, env: Env, said: Said[]): void {
  const me = ours(world), k = o.leg, point = o.course[k]!;
  const signal = o.signal === undefined ? null : hoistsOf(boat).find((h) => h.serial === o.signal) ?? null;
  const left = legLeft(boat, o);
  if (!signal && left < SIGNAL_AHEAD) {
    o.signal = makeHoist(world, boat, { kind: "signal", number: numberFor(signalAt(o.course, o.from ?? point, k)), preparative: true }).serial;
  }
  if (o.reached === undefined) {
    if (left >= ARRIVAL) { steerLeg(boat, o, env); return; }
    o.reached = world.t; // at the point: he stands on as he heads until he may turn
    o.standOn = Math.round(boat.ship.heading);
  }
  const up = !!signal && signal.up <= world.t;
  const answered = up && !!answerTo(world, signal!) && inSight(world, me, boat);
  if (signal && !answered && !(up && world.t - Math.max(o.reached, signal.up) >= WAIT_FOR_ANSWER)) {
    const close = boat.crew.weatherliness.closeHauledTwa, off = norm180(env.wind.dir - o.standOn!);
    if (Math.abs(off) < close) keep(boat.crew, { kind: "wind", twa: Math.sign(off || 1) * close });
    else keep(boat.crew, { kind: "course", heading: o.standOn! });
    return;
  }
  // The executive: the preparative comes down as the helm goes over. Where he turns is the turning point.
  if (signal) executeHoist(world, signal);
  const dx = boat.ship.x - point.x, dy = boat.ship.y - point.y;
  for (let j = k; j < o.course.length; j++) o.course[j] = { x: o.course[j]!.x + dx, y: o.course[j]!.y + dy };
  o.leg = k + 1;
  delete o.signal;
  delete o.reached;
  delete o.standOn;
  if (o.leg < o.course.length) steerLeg(boat, o, env);
  else {
    o.duty = "lying-to";
    o.since = world.t;
    setSail(world, boat, "bare poles");
    said.push({ type: "BoatLyingTo", significance: 2, data: named(world, boat.id) });
  }
}

/** The officer of the boat while he has her away, or is taking her away or bringing her back; else null. */
export function officerOf(world: World, id: string = FIRST_CUTTER): BoatOfficer | null {
  return boatOfficerOf(boatVessel(world, id));
}

const windKn = (world: World) => toKnots(world.wind.meanSpeed);
const named = (world: World, id: string) => ({ boat: id, name: boatName(ours(world).cls, id) });
const setSail = (world: World, boat: Vessel, plan: string) => makeSail(boat.crew, boat.ship, boat.cls, plan, windKn(world));

/** "Away the cutter": she makes sail on her boat rope, casts off, and stands away on her course (`course` for a test; else laid from her dice). */
export function awayBoat(world: World, id: string = FIRST_CUTTER, course?: Pt[]): AwayAnswer {
  const me = ours(world), b = me.boats.boats[id];
  if (me.boats.work?.boat === id) return { ok: false, why: "in hand" };
  if (b?.stage === "stove") return { ok: false, why: "stove" };
  const boat = boatVessel(world, id);
  if (!b || b.stage !== "afloat" || !boat) return { ok: false, why: "not afloat" };
  const towing = boatOfficerOf(boat);
  if (towing?.duty === "in-tow" && towing.towedBy === me.id) {
    sendFromTow(world, boat, towing, course ? { course } : {});
    return { ok: true, fromTow: true };
  }
  if (me.boatRope?.vessel === id && me.boatRope.to) return { ok: false, why: "hauling in" }; // she has the line, and is not yet in her place
  if (boat.officer || me.boatRope?.vessel !== id) return { ok: false, why: "away" };
  const plan = planFor(windKn(world));
  boat.officer = { kind: "boat", duty: "making-sail", since: world.t, course: [], leg: 0, plan, clear: false, sheer: 0, standingOff: false, runIn: false, say: [] };
  if (course) boat.officer.given = course;
  setSail(world, boat, plan);
  return { ok: true };
}

/**
 * "Send the cutter to lie by the Marie-Jeanne" with the cutter alongside on her boat rope (T155, item 3): she casts off
 * as for any errand, with her prize crews, and lies by the vessel by our order as if signalled.
 */
export function sendToLieBy(world: World, vessel: string, id: string = FIRST_CUTTER): AwayAnswer {
  const r = awayBoat(world, id);
  if (!r.ok || r.fromTow) return r;
  const o = boatVessel(world, id)!.officer as BoatOfficer;
  o.signalled = { kind: "lie-by", vessel };
  o.men = prizeMenOf(ours(world).cls, id);
  return r;
}

/**
 * "Send the cutter to take possession of her" (the-convoy-and-the-summons.md, 5). On her boat rope she
 * makes sail and goes to the vessel named, and nowhere else. Lying by a prize she has taken, the ship
 * hoists "take possession of the vessel indicated" (her pendant over 80), and her officer goes when he
 * has read it. Whether the vessel has struck is not his to know: alongside one that has not, nothing is taken.
 */
export function possess(world: World, prize: string, id: string = FIRST_CUTTER): PossessAnswer {
  const boat = boatVessel(world, id), o = boatOfficerOf(boat);
  if (o) {
    if (o.duty === "in-tow" && o.towedBy === ours(world).id) {
      sendFromTow(world, boat!, o, { prize });
      return { ok: true, how: "from-tow" };
    }
    if (o.duty === "returning") return { ok: false, why: "returning" };
    if (o.prize !== undefined && (o.men ?? 0) <= 0) return { ok: false, why: "no men" };
    if (o.duty !== "lying-by") return { ok: false, why: o.duty === "possessing" || o.duty === "making-sail" ? "on her way" : "away" };
    if (hoistsOf(ours(world)).some((h) => (h.kind === "possess" || h.kind === "recall") && h.down === undefined)) return { ok: false, why: "hoisted" };
    makeHoist(world, ours(world), { kind: "possess", indicated: prize, dice: boat!, boat: id });
    keepAim(world, { about: id, want: "told", prize, owner: "signal-midshipman" });
    return { ok: true, how: "signal" };
  }
  const r = awayBoat(world, id);
  if (!r.ok) return r;
  const n = boatVessel(world, id)!.officer as BoatOfficer;
  n.prize = prize;
  n.men = prizeMenOf(ours(world).cls, id);
  return { ok: true, how: "away" };
}

/** The point beside her lee side that he comes alongside at. */
function prizeSide(world: World, her: Vessel, boat: Vessel): Pt {
  const lee = norm180(world.wind.meanDir - her.ship.heading) >= 0 ? -1 : 1; // the wind on her starboard side: her lee is to larboard
  return bodyToWorld(her.ship, 0, lee * (her.cls.hull.beam / 2 + boat.cls.hull.beam / 2 + PRIZE_GAP));
}

/** Going to his prize: steer for her lee side, letting fly as he closes; alongside, her prize crew go aboard her (`crewToPut`). */
function goToPrize(world: World, boat: Vessel, o: BoatOfficer, env: Env, said: Said[]): void {
  const her = world.ships.find((v) => v.id === o.prize);
  if (!her) { lieBy(world, boat, o); return; }
  const at = prizeSide(world, her, boat), off = Maths.hypot(boat.ship.x - at.x, boat.ship.y - at.y);
  if (off <= ALONGSIDE_PRIZE) {
    // Her prize crew by her class (T174): three for a small merchant, five else; all the boat has left if too few would pull.
    const put = crewToPut(o.men ?? prizeMenOf(ours(world).cls, boat.id), prizeCrewFor(her.cls));
    o.men = (o.men ?? prizeMenOf(ours(world).cls, boat.id)) - put.men;
    const last = put.last, men = put.men;
    said.push({ type: "PrizeBoarded", significance: 0, data: { ...named(world, boat.id), vessel: her.id, men, officer: boatOfficerName(ours(world).cls, boat.id), ...(last ? { last: true } : {}) } });
    const on = last ? [] : (o.next ?? []).filter((id) => world.convoy?.vessels.some((x) => x.id === id && x.state === "struck"));
    delete o.next;
    if (last) takeInTow(world, boat, o, her);
    else if (on.length) { o.prize = on[0]; if (on.length > 1) o.next = on.slice(1); o.since = world.t; }
    else lieBy(world, boat, o);
    return;
  }
  // A vessel in his way, his own ship among them, he passes clear of (T23: seed 2's jolly boat ran across our bows),
  // under oars as under sail.
  const way = roundVessels(world, boat, at, [her.id], o) ?? at;
  if ((off <= OARS_FROM && upWind(world, boat, at)) || (o.oars && off <= OARS_LEAVE)) { pull(world, boat, o, way, off); return; }
  if (o.oars) { o.oars = false; setSail(world, boat, o.plan); }
  // The pilot beats up to her if she lies to windward (a boat's legs in working up are reaches, and never need it).
  boat.crew.route = null;
  if (!boat.crew.manoeuvre) navigateTo(boat.crew, boat.ship, env, way, LANE, boat.cls);
  // Closing her he lets fly to check his way, and hauls aft again if she loses it (to windward of her she would stop short).
  sheets(boat, off < SLOW_FOR_PRIZE && boat.ship.u > PRIZE_WAY);
}

/** Whether a point lies too near the wind for her to fetch it under sail: within OARS_UP_WIND of the wind's eye. */
function upWind(world: World, boat: Vessel, at: Pt): boolean {
  return Math.abs(norm180(bearingTo(boat.ship, at) - world.wind.meanDir)) < OARS_UP_WIND;
}

/**
 * Pulling for her side under oars, sails down: she is turned toward `at` (her side, or a point clear of a vessel in
 * the way) and driven by her oars, easing as `off`, her distance from the prize's side, closes (ticket T24).
 */
export function pull(world: World, boat: Vessel, o: BoatOfficer, at: Pt, off: number, fixed = !!o.landing || ridingToAnchor(ours(world))): void {
  const s = boat.ship;
  if (!o.oars) {
    o.oars = true;
    boat.crew.route = null;
    boat.crew.manoeuvre = null;
    setSail(world, boat, "bare poles");
  } else if (Object.values(sailsInHandToRead(boat.crew.sails, s, boat.cls)).some((x) => x.stage === "set")) setSail(world, boat, "bare poles"); // called back off a landing she had made sail, and was pulled with it set
  // Laden with an anchor and its cable she goes no faster than they let her (laying-out.ts).
  const oars = Math.min(o.layingOut?.pace ?? Infinity, longPull(world, boat) * (o.muffled ? MUFFLED : 1));
  // For a mark that stands still (the shore, a ship at her anchor) he keeps it on against what is behind it, and lays her
  // head up into the stream (T224) and the wind; a ship adrift goes with the water as his boat does. Going round ground, where to be set off her line is to be
  // on the rocks, he lays off by the way she has and not the best she could make (T242, P7: laden, she had half of it, and a cross tide set her down on them).
  const has = o.round?.points.length ? Math.min(oars, Math.max(s.u, oars / 2)) : oars;
  const near = Maths.hypot(at.x - s.x, at.y - s.y) < 1.5, straight = near ? s.heading : bearingTo(s, at);
  const want = fixed && !near ? headingToMake(straight, has, setOf(s, streamAt(world, s))) : straight;
  keep(boat.crew, { kind: "course", heading: want }); // the coxswain's helm with the oars, and not on the course she last sailed
  row(world, boat, want, near && off < 1.5 ? 0 : Math.min(oars, OARS_EASE * off + 0.3), inHer(world, boat).count);
}

/**
 * Off the side under oars (T40): shoved off square to the ship's side, keeping her heading, until `SHOVE_ROOM` lies
 * between her side and ours; then pulling out on `o.sheer`, off the lee quarter, until she is clear of the side (`SIDE_CLEAR`).
 */
export function pullOff(world: World, boat: Vessel, o: BoatOfficer, me: Vessel): void {
  const s = boat.ship, at = worldToBody(me.ship, s);
  const out = Math.sign(at.y) || 1, room = Math.abs(at.y) - me.cls.hull.beam / 2 - boat.cls.hull.beam / 2;
  if (room < SHOVE_ROOM && Math.abs(at.x) < me.cls.hull.lwl / 2 + boat.cls.hull.lwl / 2) {
    // Out from our side, in her own axes: her bow and her starboard hand.
    const h = ((me.ship.heading - s.heading) * Math.PI) / 180;
    s.u = -SHOVE_SPEED * out * Maths.sin(h);
    s.v = SHOVE_SPEED * out * Maths.cos(h);
    s.r = 0;
    s.rudder = s.rudderCmd = 0;
    return;
  }
  pull(world, boat, o, bodyToWorld({ x: s.x, y: s.y, heading: o.sheer }, CLEAR, 0), Infinity, false);
}

/** A painter shortened in from the taffrail by two or three hands (m/s; ESTIMATE). */
const SHORTEN = 1;
/** The painter's length from the prize's stern to the boat's stem, in tow (m; ESTIMATE). */
export const TOW_PAINTER = 15;

/**
 * Her last prize crew gone aboard, nobody is left to sail the boat: Mr Lisle takes her in tow astern of his
 * prize (UAT, 2026-12-11). Until towing is built (towing.md) she is held a painter's length astern of the
 * prize, on her heading and at her speed (`holdInTow`), and her sails are down.
 */
function takeInTow(world: World, boat: Vessel, o: BoatOfficer, her: Vessel): void {
  o.duty = "in-tow";
  o.towedBy = her.id;
  o.since = world.t;
  delete o.astern;
  boat.crew.route = null;
  setSail(world, boat, "bare poles");
  holdTow(world, boat, her);
}

/**
 * A boat in tow lies a painter's length astern of her tow, and astern of every boat taken in tow by her before
 * (T58): the jolly boat on her own painter astern of the cutter, each a painter and a boat's length further aft. One of
 * them gone, those astern of her are hauled up to their new places by degrees (T289).
 */
function holdTow(world: World, boat: Vessel, her: Vessel): void {
  const mine = boatOfficerOf(boat);
  let place = her.cls.hull.lwl / 2 + TOW_PAINTER, before = true;
  for (const v of world.ships) {
    if (v === boat) { before = false; continue; }
    const o = boatOfficerOf(v);
    if (o?.duty === "in-tow" && o.towedBy === her.id && mine && (o.since < mine.since || (o.since === mine.since && before))) place += v.cls.hull.lwl + TOW_PAINTER;
  }
  const aft = mine?.astern === undefined ? place : Math.max(place, mine.astern - SHORTEN * DT);
  if (mine) mine.astern = aft;
  const p = bodyToWorld(her.ship, -aft, 0);
  const b = boat.ship;
  b.x = p.x;
  b.y = p.y;
  b.heading = her.ship.heading;
  b.u = her.ship.u;
  b.v = her.ship.v;
  b.r = her.ship.r;
  b.rudder = b.rudderCmd = 0;
}

export type VeerAnswer = { ok: true } | { ok: false; why: "not afloat" | "already" | "away" };

/**
 * "Take the cutter in tow" (towing.md Q6; the user, 2026-12-11): our boat veered astern on her painter, held
 * there as a boat in tow astern of a prize is. She must lie alongside on her boat rope, or within hail with
 * little way between us and nobody sailing her away; else she is recalled first. "Recall the cutter" hauls
 * her up alongside again (recallBoat).
 */
export function veerAstern(world: World, id: string = FIRST_CUTTER): VeerAnswer {
  const boat = boatVessel(world, id), me = ours(world);
  if (!boat) return { ok: false, why: "not afloat" };
  const o = boatOfficerOf(boat);
  if (o?.duty === "in-tow") return o.towedBy === me.id ? { ok: false, why: "already" } : { ok: false, why: "away" };
  const onRope = me.boatRope?.vessel === id && !me.boatRope.to;
  if (!onRope) {
    const a = groundVelocity(boat.ship, streamAt(world, boat.ship)), b = groundVelocity(me.ship, streamAt(world, me.ship));
    const near = Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) <= VEER_RANGE && Maths.hypot(a.east - b.east, a.north - b.north) <= VEER_SPEED;
    if (!near || (o && o.duty !== "lying-to")) return { ok: false, why: "away" };
  }
  if (me.boatRope?.vessel === id) me.boatRope = null; // hauled up as far as she was, too
  if (me.boats.landAfter?.boat === id) me.boats.landAfter = null; // she was coming up to take a party in (T218)
  const officer: BoatOfficer = o ?? { kind: "boat", duty: "in-tow", since: world.t, course: [], leg: 0, plan: "bare poles", clear: false, sheer: 0, standingOff: false, runIn: false, say: [] };
  boat.officer = officer;
  takeInTow(world, boat, officer, me);
  return { ok: true };
}

/**
 * Each step, every boat in tow is held astern of her prize (called after the ships have moved). One astern of us
 * (T36) that has been sent is hauled up alongside once the ship has little enough way on her; one still in tow drags
 * a little at our stern, and in force 5 or more may swamp. What our officers say of it is returned.
 */
export function holdInTow(world: World): Said[] {
  const me = ours(world), said: Said[] = [], towing: string[] = [];
  for (const v of me.boats.veered ?? []) said.push({ type: "BoatVeered", significance: 2, data: { ...named(world, v.boat), back: true, room: named(world, v.room).name } });
  delete me.boats.veered;
  for (const boat of [...world.ships]) {
    const o = boatOfficerOf(boat);
    // Lying by a prize she is made fast astern of her by her painter, as the plan has her (the convoy and the
    // summons, section 5; the user's seed 27205: holding with her oars she drifted 18 cables off in a forenoon),
    // until a signal sends her on or calls her back.
    if (o?.duty === "lying-by" && !o.signalled && o.prize) {
      const prize = world.ships.find((v) => v.id === o.prize);
      if (prize) holdTow(world, boat, prize);
      continue;
    }
    if (o?.duty !== "in-tow") continue;
    if (o.towedBy === me.id) {
      if (o.send && !me.boatRope && !inTheWay(world, boat.id) && mayHaulUp(me)) { haulUp(world, boat, o); continue; }
      if (swamps(world, boat, o)) {
        me.boats.boats[boat.id]!.stage = "stove";
        removeVessel(world, boat.id);
        said.push({ type: "BoatSwamped", significance: 3, data: named(world, boat.id) });
        continue;
      }
      towing.push(boat.id);
    }
    const her = world.ships.find((v) => v.id === o.towedBy);
    if (her) holdTow(world, boat, her);
  }
  dragAstern(me, towing);
  return said;
}

/**
 * A boat towed empty astern, her drag at our stern (cdA, m²; ESTIMATE, towing.md "A boat in tow astern"): the
 * cutter's, about 200 N at five knots, from her wetted hull with its wave-making and her sheering on the painter.
 * Another boat's by her length squared.
 */
export const TOWED_DRAG = 0.06;
const TOWED_DRAG_FT = 25;
/** In force 5 or more the sea's dice are thrown for a boat in tow this often (s; ESTIMATE): the hoisting's chance each time. */
export const TOW_SEA_EVERY = 1800;

const towedDrag = (cls: ShipClass, id: string) => TOWED_DRAG * ((cls.boats?.find((b) => b.id === id)?.lengthFt ?? TOWED_DRAG_FT) / TOWED_DRAG_FT) ** 2;

/** Our boats in tow drag at our stern, along the keel, and no others. */
function dragAstern(me: Vessel, towing: string[]): void {
  const s = me.ship, ids = new Set(towing.map((id) => `towed-${id}`));
  if (!s.dragging && !ids.size) return;
  const kept = (s.dragging ?? []).filter((d) => !d.id.startsWith("towed-") || ids.has(d.id));
  for (const id of towing) {
    if (!kept.some((d) => d.id === `towed-${id}`)) kept.push({ id: `towed-${id}`, x: -me.cls.hull.lwl / 2, y: 0, cdA: towedDrag(me.cls, id), keel: true });
  }
  s.dragging = kept;
}

/**
 * A boat in tow is empty, with nobody to bail her or meet the sea, and is at risk by `seaRisk` from force 5: she may
 * swamp, or her painter part. With men in her (launch-full.ts) they bail, and one of them steers: ESTIMATE, and she is not at risk.
 */
const swamps = (world: World, boat: Vessel, o: BoatOfficer): boolean =>
  !inHer(world, boat).count && seaDice(world, boat, o, seaRisk(windKn(world), { empty: true }), "boat swamped in tow");

/**
 * The sea is an open boat's danger (T42; the user, 2026-12-13: "The issue with these boats is heavy seas and being
 * swamped: they are open boats"). ESTIMATE (ships-boats.md section 6). A boat away, manned, is at risk from force 6
 * (two reefs is the most she carries, and the hoisting is risky). She is at risk from force 5 if she is running
 * before the sea (the wind within RUNNING_OFF of her stern), where a steep sea may fill her over the stern or broach
 * her. An empty boat in tow (T36) is at risk from force 5 as well: nobody is in her to bail or to meet the sea.
 */
export function seaRisk(windKn: number, how: { empty?: boolean } = {}): boolean {
  return beaufortForce(windKn) >= (how.empty ? SEA_RISK_FORCE - 1 : SEA_RISK_FORCE);
}
export const SEA_RISK_FORCE = 6;
/**
 * Her heading to the sea, and the sea's dice (T44; the user, 2026-12-14: "beating up to the ship would be more
 * dangerous than running down"): the chance of the sea's dice is multiplied by this for her heading, by how far off
 * the wind she lies (deg). ESTIMATE: an open boat beating into a steep sea ships it green over the bow at every
 * plunge; on a reach the seas come at her beam, as T42 figured it; running before it, slowly, she rises to them.
 */
export function seaFactor(offWind: number): number {
  return offWind < BEATING_OFF ? 1.5 : offWind < RUNNING_FROM ? 1 : 0.5;
}
/** Nearer the wind than this (deg) she is beating into the sea: a route that asks it is not taken (T44). */
const BEATING_OFF = 80;
/** Further off the wind than this (deg) she is running before the sea (T44). */
const RUNNING_FROM = 135;
/** Her speed through a heavy sea under her storm canvas, reaching and running (knots; ESTIMATE: kept slow, to ride the seas). */
const SEA_SPEED = { reach: 4, run: 3 };
/**
 * Running before the sea for shelter that is nowhere, he must reckon to be at risk this long (hours; ESTIMATE: a
 * blow of force 6 or 7 at sea seldom eases in less, and the ship must find him).
 */
const RUN_HOURS = 2;
/**
 * A route to shelter with a greater chance than this of her swamping on the way is too dangerous, and he runs
 * before the sea instead (ESTIMATE: about one chance in three; a prudent officer would not take a worse one, but
 * running for hours is no better, and leaves his people far from the ship).
 */
export const TOO_DANGEROUS = 0.3;

/** The sea she is in: the mean wind's speed (knots) and where it blows from (deg). */
export interface Sea { windKn: number; windDir: number }
/** A shelter from the sea: our ship, or a prize of ours to lie under. */
export interface Shelter { id: string; kind: "ship" | "prize"; at: Pt }
/** His choice of route in a dangerous sea, and its chance of her swamping. */
export interface SeaRoute { route: "ship" | "prize" | "run"; vessel?: string; danger: number }

/**
 * The chance of her swamping on a route `miles` long, `offWind` degrees off the wind (T44): the sea's dice thrown
 * each TOW_SEA_EVERY she is at risk, at the hoisting's chance times her heading's `seaFactor`. Null for a route
 * that would have her beat into the sea.
 */
export function routeDanger(sea: Sea, offWind: number, miles: number): number | null {
  if (offWind < BEATING_OFF) return null;
  const hours = miles / (offWind >= RUNNING_FROM ? SEA_SPEED.run : SEA_SPEED.reach);
  return chanceOver(sea, offWind, hours);
}

/** The chance of her swamping in `hours` at risk, `offWind` degrees off the wind. */
function chanceOver(sea: Sea, offWind: number, hours: number): number {
  const p = Math.min(1, stoveChance(sea.windKn, 0) * seaFactor(offWind));
  return 1 - Maths.pow(1 - p, (hours * 3600) / TOW_SEA_EVERY);
}

/**
 * His choice of route in a dangerous sea (T44), by a coded rule, the same for the same situation: of the ship and
 * the prizes, the shelter with the least danger on the way that he can reach without beating into the sea and
 * whose danger is not over TOO_DANGEROUS (the ship before a prize when they are equal); else he runs before the sea,
 * the last choice, under the least sail that keeps her safe.
 */
export function seaRoute(sea: Sea, from: Pt, shelters: readonly Shelter[]): SeaRoute {
  let best: SeaRoute | null = null;
  for (const h of shelters) {
    const off = Math.abs(norm180(bearingTo(from, h.at) - sea.windDir));
    const danger = routeDanger(sea, off, Maths.hypot(h.at.x - from.x, h.at.y - from.y) / NAUTICAL_MILE);
    if (danger === null || danger > TOO_DANGEROUS) continue;
    if (!best || danger < best.danger || (danger === best.danger && h.kind === "ship" && best.route !== "ship")) best = { route: h.kind, vessel: h.id, danger };
  }
  return best ?? { route: "run", danger: chanceOver(sea, 180, RUN_HOURS) };
}

/** Swamped, her people bail her out in this long (s; ESTIMATE: a tub of a ton or two of water, eight men with buckets and the bailer, and the sea coming aboard as they work). */
export const BAIL_TIME = 300;
/** Swamped, each of her people is lost with this chance (ESTIMATE: thrown out as she fills; most hold to her gunwale, for she floats). */
const MAN_LOST = 0.05;

/**
 * While she is at risk (`danger`) the sea's dice are thrown for her every TOW_SEA_EVERY, the first time that long
 * after the risk began, at the chance the sea gives of a boat stove in hoisting her (crew/boats.ts): the hoisting's
 * dice, with the boat's own random stream.
 */
function seaDice(world: World, boat: Vessel, o: BoatOfficer, danger: boolean, why: string, factor = 1): boolean {
  if (!danger) { delete o.seaAt; return false; }
  if (o.seaAt === undefined) { o.seaAt = world.t + TOW_SEA_EVERY; return false; }
  if (world.t < o.seaAt) return false;
  o.seaAt = world.t + TOW_SEA_EVERY;
  return rngOf(world, boat).chance(Math.min(1, stoveChance(windKn(world), 0) * factor), why);
}

/** Running before the sea he carries the least sail that keeps her ahead of the seas and answering her helm (T44). */
const RUN_PLAN = "double-reefed fore lug";

/**
 * A boat away in a sea (T42, T44). At risk by `seaRisk`, her officer first hoists the signal of distress, her ensign
 * union down, and chooses his route by `seaRoute`: the ship (with signal 71, "too much sea for the boat: I am
 * returning to you"), a prize's lee, or running before the sea. While she is at risk the sea's dice are thrown for
 * her, by her heading to the sea (`seaFactor`); swamped, `swampBoat`. The sea gone down below the risk, his signal
 * comes down and he comes back to the ship.
 */
function meetTheSea(world: World, boat: Vessel, o: BoatOfficer, env: Env): Said[] {
  if (o.duty === "in-tow") return []; // thrown for in holdInTow
  if (o.duty === "making-sail" || ours(world).boatRope?.vessel === boat.id) { delete o.seaAt; return []; }
  const danger = seaRisk(windKn(world));
  if (danger && o.distress === undefined && o.bailing === undefined) chooseRoute(world, boat, o);
  if (!danger && o.distress !== undefined) {
    haulDownDistress(world, boat, o);
    if (o.duty === "weathering") obeyRecall(world, boat, o, null);
  }
  const factor = seaFactor(Math.abs(norm180(env.wind.dir - boat.ship.heading)));
  return seaDice(world, boat, o, danger, "boat swamped away", factor) ? swampBoat(world, boat) : [];
}

/** At risk: his route chosen and taken, his signal of distress hoisted (none if he is hauled in under our lee). */
function chooseRoute(world: World, boat: Vessel, o: BoatOfficer): void {
  const me = ours(world);
  const shelters: Shelter[] = [{ id: me.id, kind: "ship", at: { x: me.ship.x, y: me.ship.y } }];
  for (const v of prizesInHand(world)) shelters.push({ id: v.id, kind: "prize", at: { x: v.ship.x, y: v.ship.y } });
  const r = seaRoute({ windKn: windKn(world), windDir: world.wind.meanDir }, boat.ship, shelters);
  delete o.weather;
  if (r.route === "ship") {
    if (o.duty !== "returning") obeyRecall(world, boat, o, null);
    if ((o.duty as BoatDuty) !== "returning") return; // within a heaving line's throw: hauled in
  } else {
    for (const h of hoistsOf(boat)) if (h.kind === "signal") haulDown(world, h);
    delete o.signal;
    delete o.signalled;
    delete o.away;
    delete o.irons;
    delete o.oars;
    o.duty = "weathering";
    o.since = world.t;
    o.clear = true;
    o.weather = r.route === "prize" ? { route: "prize", vessel: r.vessel! } : { route: "run" };
    o.plan = r.route === "run" ? RUN_PLAN : planFor(windKn(world), o.plan);
    boat.crew.route = null;
    setSail(world, boat, o.plan);
  }
  o.distress = makeHoist(world, boat, { kind: "distress" }).serial;
  if (r.route === "ship" && !hoistsOf(boat).some((h) => h.kind === "signal" && h.down === undefined)) {
    o.signal = makeHoist(world, boat, { kind: "signal", number: numberFor({ kind: "returning" }), preparative: true }).serial;
  }
}

function haulDownDistress(world: World, boat: Vessel, o: BoatOfficer): void {
  for (const h of hoistsOf(boat)) if (h.kind === "distress" && h.down === undefined) haulDown(world, h);
  delete o.distress;
}

/**
 * Weathering a dangerous sea (T44): running before it, as slowly as is safe, on the mean wind; or making for his
 * prize's lee side, where she is taken in tow astern of her and his people go aboard her. Her prize gone, he runs.
 */
function weatherTheSea(world: World, boat: Vessel, o: BoatOfficer, env: Env): void {
  const w = o.weather;
  const her = w?.route === "prize" ? world.ships.find((v) => v.id === w.vessel) : undefined;
  if (w?.route === "prize" && !her) {
    o.weather = { route: "run" };
    o.plan = RUN_PLAN;
    setSail(world, boat, o.plan);
  }
  if (!her) { steerCourse(boat, (world.wind.meanDir + 180) % 360, env); return; }
  const at = prizeSide(world, her, boat);
  if (Maths.hypot(boat.ship.x - at.x, boat.ship.y - at.y) <= SHELTER_REACH) {
    haulDownDistress(world, boat, o);
    delete o.weather;
    delete o.seaAt;
    takeInTow(world, boat, o, her);
    return;
  }
  if (!boat.crew.manoeuvre) navigateTo(boat.crew, boat.ship, env, at, RETURN_LANE);
}

/** Within this of her lee side (m) a line is hove to him from the prize's deck, and he is under her lee (T44; ESTIMATE). */
const SHELTER_REACH = 40;

/** What he is doing in a heavy sea, for the status and the god view: "running before the sea under a double-reefed fore lug". */
export function weatherWords(world: World, o: BoatOfficer): string | null {
  if (o.duty !== "weathering" || !o.weather) return null;
  if (o.weather.route === "run") return `running before the sea under ${o.plan.startsWith("double") ? "a " : ""}${o.plan}`;
  const her = world.ships.find((v) => v.id === o.weather!.vessel);
  return `making for the ${her?.ship.name ?? "prize"}'s lee in a heavy sea`;
}

/**
 * Swamped (T42): she fills and lies with her gunwale awash. Her errand is lost; her sails come down while her people
 * bail her out (`BAIL_TIME`), each lost with the chance MAN_LOST (counted with the ship's killed); then she comes back
 * to the ship. What the lookout reports is returned.
 */
export function swampBoat(world: World, boat: Vessel): Said[] {
  const o = boatOfficerOf(boat);
  if (!o) return [];
  const dice = rngOf(world, boat);
  let lost = 0;
  for (let i = menOut(boat); i < boat.cls.complement; i++) if (dice.chance(MAN_LOST, "man lost from a swamped boat")) lost++;
  if (lost) {
    casualtiesOf(ours(world)).killed += lost;
    // Gone from their stations too (T297); with the umpires, `out` is the men they rule out, and these are counted by themselves.
    if (world.damage === "real") loseFrom(ours(world), boatParty(boat.id), lost);
  }
  for (const h of hoistsOf(boat)) if (h.kind === "signal") haulDown(world, h);
  delete o.signal;
  delete o.signalled;
  delete o.irons;
  delete o.oars;
  delete o.weather;
  o.duty = "returning";
  o.since = world.t;
  o.clear = true;
  o.standingOff = false;
  o.runIn = false;
  delete o.missed;
  delete o.wayIn;
  o.bailing = world.t + BAIL_TIME;
  boat.crew.route = null;
  boat.crew.manoeuvre = null;
  setSail(world, boat, "bare poles");
  return [{ type: "BoatSwampedAway", significance: 3, data: { ...named(world, boat.id), lost } }];
}

/**
 * Seconds for her crew, and a prize crew if she takes one, to go down the side into a boat hauled up from tow, for an
 * average crew in smooth water (ESTIMATE, ships-boats.md section 6): her masts were stepped and her rudder shipped
 * before she was veered astern, so it is only the men. Lengthened by the sea and a poor crew as the hoisting is.
 */
export const MAN_FROM_TOW = 30;

/**
 * Little enough way on the ship for a boat to be hauled up from astern. At anchor, or aground, what goes by her is the tide, and it will not come off her for any order: a boat is hauled
 * up through it (the user's play, 2026-12-29: "when the way is off the ship", of a ship at anchor).
 */
export const mayHaulUp = (me: Vessel): boolean => ridingToAnchor(me) || !!me.ship.aground || toKnots(Math.abs(me.ship.u)) <= TOO_MUCH_WAY;

/** Room for her at the boat rope at the captain's word: nobody there, or a boat with nothing to wait there for, who is veered astern for her (clearRope). */
export function placeFor(world: World, id: string): boolean {
  const { boatRope, boats } = ours(world), lies = boatRope?.vessel;
  return !lies || lies === id || (!ropeBusy(world, id) && ![boats.landAfter?.boat, boats.seatAfter?.boat, ...toHoistIn(boats), boats.towWhenIn].includes(lies));
}

/**
 * Sent from tow (T36): to take a prize or to sail a course. She is hauled up alongside on her boat rope (now, or
 * when the way is off the ship), manned, and then makes sail and casts off as from her boat rope.
 */
function sendFromTow(world: World, boat: Vessel, o: BoatOfficer, send: { prize?: string; course?: Pt[] }): void {
  o.send = send;
  const me = ours(world);
  if (mayHaulUp(me) && placeFor(world, boat.id)) haulUp(world, boat, o);
}

/** The painter is led forward along the lee side and she is hauled up to her place; she will be manned there. */
function haulUp(world: World, boat: Vessel, o: BoatOfficer): void {
  const send = o.send ?? {};
  takeLine(world, boat);
  if (send.stay) return; // recalled: she lies alongside
  const plan = planFor(windKn(world));
  boat.officer = { kind: "boat", duty: "making-sail", since: world.t, course: [], leg: 0, plan, clear: false, sheer: 0, standingOff: false, runIn: false, say: [], hauled: true };
  if (send.course) boat.officer.given = send.course;
  if (send.prize) { boat.officer.prize = send.prize; boat.officer.men = prizeMenOf(ours(world).cls, boat.id); }
}

/** About how long making sail from the boat rope takes her, once manned (s; measured, T36: 24 s in force 3). For the words. */
const SAIL_FROM_ROPE = 25;

/**
 * About how long a boat in tow astern of us takes, sent, to be hauled up, manned and away (s), as things are: for the
 * first lieutenant's answer. The haul is out to the quarter and up the side at the rate the line is hauled in.
 */
export function fromTowSeconds(world: World, boat: Vessel): number {
  const me = ours(world), { b, marks } = besideHer(world, boat);
  const haul = (Math.abs(marks.place.y - b.y) + Math.abs(marks.place.x - b.x)) / HAUL_IN;
  return haul + MAN_FROM_TOW * boatWorkScale(me.ship.crew, windKn(world)) + SAIL_FROM_ROPE;
}

/** Whether a boat in tow astern of us has been sent, or recalled, and waits for the way to come off the ship to be hauled up. */
export function waitingToHaulUp(world: World, id: string): boolean {
  const o = officerOf(world, id);
  return o?.duty === "in-tow" && o.towedBy === ours(world).id && !!o.send;
}

/** The hauling up of a boat in tow astern stopped (belayed): she lies on her painter as she did, dropped astern again if she was on her way up the side. False if she was not being hauled up. */
export function holdInTowOnly(world: World, id: string): boolean {
  const me = ours(world), o = officerOf(world, id), rope = me.boatRope;
  if (o?.duty === "in-tow" && o.towedBy === me.id && o.send) { delete o.send; dropAim(world, id); return true; }
  if (rope?.vessel !== id || !rope.to || (!rope.via && !o?.hauled)) return false;
  boatVessel(world, id)!.officer = null;
  return veerAstern(world, id).ok;
}

/** Whether a boat of ours lies under our lee: within hail of us, and to leeward. */
export function underOurLee(world: World, boat: Vessel): boolean {
  const b = worldToBody(ours(world).ship, boat.ship);
  return Maths.hypot(b.x, b.y) <= HAIL && b.y * lying(world).lee > 0;
}

/**
 * Where a boat of ours lies from us, as our people see her when she is spoken of: under our lee, close by, or so far off (nautical
 * miles, as the eye judges it); or out of sight.
 */
export function whereSeen(world: World, boat: Vessel): { where: "lee" | "near" | "off" | "unseen"; nm?: number } {
  const me = ours(world), r = Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y);
  if (!shipSees(world, me, vesselTarget(boat))) return { where: "unseen" };
  return r > HAIL ? { where: "off", nm: byEye(r / NAUTICAL_MILE) } : { where: underOurLee(world, boat) ? "lee" : "near" };
}

/** Within this of the prize that tows her (m; hail), and with this little way between the two (m/s), her painter can be veered down to us. */
export const VEER_RANGE = CABLE;
const VEER_SPEED = 0.8;

/** He lowers his sails and lies by her, made fast astern of her by the painter (holdInTow holds her there). */
function lieBy(world: World, boat: Vessel, o: BoatOfficer): void {
  o.duty = "lying-by";
  o.since = world.t;
  boat.crew.route = null;
  for (const g of TRIM_GROUPS) boat.ship.trim[g].mode = "auto";
  setSail(world, boat, "bare poles");
}

/** Our signals flying to a boat, other than the recall. */
const signalsTo = (world: World, id: string): Hoist[] => hoistsOf(ours(world)).filter((h) => h.kind === "prize" && h.down === undefined && !!h.to?.includes(id));

/**
 * "Recall the cutter". On her boat rope she is hailed: her sails come down and she lies as she lay. Away,
 * the recall is hoisted (the cutter's pendant over the weft), and she obeys it when her officer sees it.
 */
export function recallBoat(world: World, id: string = FIRST_CUTTER, how: { quiet?: true } = {}): RecallAnswer {
  const r = recall(world, id);
  // Kept till she is alongside (T247); a recall flying already is the same order, given again.
  if (r.ok && boatOfficerOf(boatVessel(world, id))) keepAim(world, { about: id, want: "alongside", owner: "first-lieutenant", ...how });
  return r;
}

function recall(world: World, id: string): RecallAnswer {
  const boat = boatVessel(world, id), o = boatOfficerOf(boat);
  if (!boat || !o) return { ok: false, why: "not away" };
  // On her way back, and told nothing since (T246): told to follow us or to lie to, she is not coming, and is recalled like any other.
  if (o.duty === "returning" && !o.signalled && !signalsTo(world, id).length) return { ok: false, why: "returning" };
  if (o.duty === "in-tow" && o.towedBy === ours(world).id) {
    // In tow astern of us (T36): hauled up alongside on her boat rope, now or when the way is off the ship.
    const me = ours(world), lies = me.boatRope?.vessel;
    if (mayHaulUp(me) && placeFor(world, id)) { takeLine(world, boat); return { ok: true, hauled: "now", ...(lies ? { room: lies } : {}) }; }
    o.send = { stay: true };
    return { ok: true, hauled: mayHaulUp(me) ? "rope" : "way-off" };
  }
  if (o.duty === "in-tow") {
    // Laid within hail of her prize with the way off both, the prize crew veer her down to us on her painter
    // (the user, 2026-12-11): we take her line as we do a returning boat's.
    const her = world.ships.find((v) => v.id === o.towedBy), me = ours(world);
    if (!her || Maths.hypot(her.ship.x - me.ship.x, her.ship.y - me.ship.y) > VEER_RANGE) return { ok: false, why: "in tow" };
    const a = groundVelocity(her.ship, streamAt(world, her.ship)), b = groundVelocity(me.ship, streamAt(world, me.ship));
    if (Maths.hypot(a.east - b.east, a.north - b.north) > VEER_SPEED || toKnots(Math.abs(me.ship.u)) > TOO_MUCH_WAY) return { ok: false, why: "in tow" };
    takeLine(world, boat);
    return { ok: true, veered: her.id };
  }
  if (o.duty === "making-sail") { // not yet cast off: her sails come down again, and she lies as she lay
    boat.officer = null;
    setSail(world, boat, "bare poles");
    return { ok: true };
  }
  if (hoistsOf(ours(world)).some((h) => h.kind === "recall" && h.down === undefined)) return { ok: false, why: "hoisted" };
  for (const h of signalsTo(world, id)) haulDown(world, h); // the captain's last word is the one that flies
  o.recalled = world.t;
  const me = ours(world).ship;
  if (Maths.hypot(boat.ship.x - me.x, boat.ship.y - me.y) <= HAIL) {
    obeyRecall(world, boat, o, null);
    return { ok: true, hailed: true };
  }
  const h = makeHoist(world, ours(world), { kind: "recall", dice: boat, boat: boat.id });
  // By night she reads no flags, and is shown a light; not on the nights that have lights of their own agreed with the boat (T246).
  if (!lightsShow(lightNow(world)) || world.patrol || world.cliff) return { ok: true };
  h.lantern = true;
  return { ok: true, lantern: true };
}

/** The boat can see the lantern shown to her with our recall (T246). */
export function seesLantern(world: World, boat: Vessel, recall: Hoist): boolean {
  const me = ours(world);
  return !!recall.lantern && lightClarity(world, { x: boat.ship.x, y: boat.ship.y, eye: eyeOf(boat, "deck") }, { x: me.ship.x, y: me.ship.y, range: LANTERN_RANGE, height: eyeOf(me, "deck") }) > 0;
}

/**
 * The ship has asked for his signal again. One not yet carried out he hauls down and makes afresh, with
 * the preparative, and his wait for the answer begins again from when it flies: once for each turn, or a
 * ship could hold him on his course for ever. With none in hand he makes his last signal again, without
 * the preparative, to say what it was.
 */
function repeatSignal(world: World, boat: Vessel, o: BoatOfficer): void {
  const made = hoistsOf(boat).filter((h) => h.kind === "signal"), last = made[made.length - 1];
  if (!last) return;
  if (o.signal === last.serial && last.executed === undefined && last.down === undefined) {
    if (o.repeatedLeg === o.leg) return;
    o.repeatedLeg = o.leg;
    haulDown(world, last);
    o.signal = makeHoist(world, boat, { kind: "signal", number: last.number!, preparative: true, repeat: true }).serial;
  } else if (last.down !== undefined) makeHoist(world, boat, { kind: "signal", number: last.number!, repeat: true });
}

/**
 * He has seen the recall, or been hailed (`recall` null): his answering pendant goes up for a flag, his own
 * signal comes down, and he comes back. Lying already within a heaving line's throw of her lee side, he
 * makes no sail: a line is hove to him and he is hauled in (recalling-the-boat.md, R5).
 */
export function obeyRecall(world: World, boat: Vessel, o: BoatOfficer, recall: Hoist | null): void {
  if (o.landing) breakOff(world, boat, o);
  if (recall) o.answer = makeHoist(world, boat, { kind: "answer", answers: recall }).serial;
  for (const h of hoistsOf(boat)) if (h.kind === "signal") haulDown(world, h);
  const lay = lyingBySignal(o);
  delete o.signal;
  delete o.reached;
  delete o.recall;
  delete o.signalled;
  delete o.away;
  if (inReachOfALine(world, boat) && !ropeBusy(world, boat.id)) { takeLine(world, boat); return; }
  if (lay || o.duty === "lying-to" || o.duty === "lying-by") setSail(world, boat, o.plan);
  o.duty = "returning";
  o.since = world.t;
  o.clear = true;
  o.standingOff = false;
  o.runIn = false;
  delete o.missed;
  delete o.wayIn;
  boat.crew.route = null;
}

/** Whether a boat away from the ship is meant to be close to her just now: shoving off, recalled, or coming back. */
export function meantClose(v: Vessel): boolean {
  const o = boatOfficerOf(v);
  return !!o && (!o.clear || o.recalled !== undefined || o.duty === "returning" || o.duty === "at-work");
}

/** Where she lies from the ship, for coming alongside: her body axes, the ship's lee side, and her place under it. */
function besideHer(world: World, boat: Vessel, prefer?: WayIn) {
  const me = ours(world), { lee, shipTwa } = lying(world); // from the mean wind: a gust that veers must not move his marks
  const marks = alongsideMarks(me.cls.hull.beam / 2 + boat.cls.hull.beam / 2, lee, shipTwa, prefer);
  return { b: worldToBody(me.ship, boat.ship), lee, marks, half: me.cls.hull.lwl / 2, beam: me.cls.hull.beam / 2 };
}

/**
 * Whether she lies where a line can be hove to her as she is: under the lee, clear of the side by no more
 * than a heaving line's throw, abreast of the hull between stem and stern, nearly still beside her, and the
 * ship with no more way on than a boat may come alongside at.
 */
function inReachOfALine(world: World, boat: Vessel): boolean {
  const me = ours(world), { b, lee, half, beam } = besideHer(world, boat);
  const out = b.y * lee, clear = out - beam - boat.cls.hull.beam / 2;
  const mine = groundVelocity(boat.ship, streamAt(world, boat.ship)), hers = groundVelocity(me.ship, streamAt(world, me.ship));
  const over = Maths.hypot(mine.east - hers.east, mine.north - hers.north);
  return clear > 0 && clear <= HEAVE && Math.abs(b.x) <= half && over < HEAVE_SPEED && toKnots(Math.abs(me.ship.u)) <= hooksOnAt(world) + ABOUT;
}

/**
 * There is one place on the boat rope. A boat lying there with nothing in hand is veered astern on her painter for the one coming in, and no longer let go
 * (a newcomer's evening, 2026-12-27: the launch came in from laying out the kedge, and the cutter was lost). False where the boat there is busy: the other waits.
 */
export function clearRope(world: World, comer: string): boolean {
  const me = ours(world), lies = me.boatRope?.vessel;
  if (!lies || lies === comer || !boatVessel(world, lies)) return true;
  if (ropeBusy(world, comer)) return false;
  const land = me.boats.landAfter?.boat === lies ? me.boats.landAfter : null;
  if (!veerAstern(world, lies).ok) return false;
  // Lying there for people to go in her, she is hauled up again for them when there is room.
  if (land) { me.boats.landAfter = land; officerOf(world, lies)!.send = { stay: true }; }
  (me.boats.veered ??= []).push({ boat: lies, room: comer });
  return true;
}

/** The jolly boat or the launch lies under the lee, where a boat on the boat rope has her place: manned to go away, or her people coming up out of her (boat-at-work.ts). */
const inTheWay = (world: World, comer: string): boolean => AT_WORK.some((id) => {
  const v = id === comer ? null : boatVessel(world, id);
  return heldAtSide(v) && Math.sign(boatOfficerOf(v)!.work!.side!.y) === lying(world).lee;
});

/** Whether the boat on the boat rope is one that cannot be moved: taking people in, or with people sitting in her, making sail to go, or still being hauled in. */
export const ropeBusy = (world: World, comer: string): boolean => {
  const me = ours(world), rope = me.boatRope;
  return inTheWay(world, comer) || !!rope && rope.vessel !== comer && (!!rope.to || !!boatOfficerOf(boatVessel(world, rope.vessel)) || me.boats.work?.boat === rope.vessel || me.boats.seats?.boat === rope.vessel);
};

/** The line is hove and caught: she is hauled in from where she lies to her place, and her sails come down. */
function takeLine(world: World, boat: Vessel, prefer?: WayIn): void {
  clearRope(world, boat.id);
  const me = ours(world), { b, marks, half } = besideHer(world, boat, prefer);
  me.boatRope = { vessel: boat.id, x: b.x, y: b.y, to: marks.place, yaw: norm180(boat.ship.heading - me.ship.heading) };
  // Astern of her (a boat in tow): hauled out to her lee quarter first, clear of the stern, then up along the side.
  if (b.x < -half) me.boatRope.via = { x: b.x, y: marks.place.y };
  boat.officer = null;
  boat.crew.manoeuvre = null;
  boat.crew.route = null;
  for (const g of TRIM_GROUPS) boat.ship.trim[g].mode = "auto";
  setSail(world, boat, "bare poles");
}

/** One step of the officer's command, before his boat is stepped. What he reports is for the captain. */
export function commandBoat(world: World, boat: Vessel, env: Env): Said[] {
  const o = boatOfficerOf(boat);
  if (!o) return [];
  if (o.wrecked !== undefined) return []; // lost on the ground (NB15)
  const said = o.say.splice(0);
  const me = ours(world);
  if (o.duty === "at-work") { commandAtWork(world, boat, o); return said; }
  // A night with a patrol lugger about (patrol-boat.ts): lying close out of her way, or looking for the ship where he left her.
  if (world.patrol && (o.duty === "landing" || o.duty === "returning") && !o.signalled && boatByNight(world, boat, o, said)) return said;
  // The night of the lanterns on the cliff path (cliff-boat.ts): lying close, or coming off with whoever is still in her.
  if (world.cliff && o.duty === "landing" && !o.signalled && boatOnCliffNight(world, boat, o)) return said;
  // Landing people on a beach or taking them off (night-and-boats.md, model 7): the errand is hers alone.
  if (o.duty === "landing") {
    // Off the sand he has eyes for the ship: called back past a hail, the flag flew for him till he had landed them and nobody said a word of it (played by a newcomer, 2026-12-30).
    const party = o.landing && partyOf(world, o.landing.party);
    if (!world.patrol && !world.cliff && (party?.kind === "passengers" || party?.ferried) && ["clearing", "pulling", "lying-off"].includes(o.landing!.stage)) readRecall(world, boat, o);
    if (boat.officer === o && o.landing) said.push(...stepLanding(world, boat, o));
    return said;
  }
  // Laying out an anchor (Decided here 23): her errand alone, swamped or not (laying-out.ts).
  if (o.duty === "laying-out") { said.push(...stepLayingOut(world, boat, o)); return said; }
  // Touched and held, a little short of water (NB20; 4b: the raid's cutter sat on drying rock two hours, 8 cm short
  // when she took it): her people go over the side and shove her off toward the deeper water. More than that short,
  // she lies where she is until the water rises to her (NB21; 4b: held, her way home was searched for every step,
  // and the game ran fifty times slower).
  if (boat.ship.aground) { if (boat.ship.aground.lacking <= SHOVE_MOST) shoveOff(world, boat); return said; }
  // Swamped (T42): she lies where she is while her people bail her out, her oars holding her; then she comes back.
  if (o.bailing !== undefined) {
    if (world.t < o.bailing) { boat.ship.u *= Maths.exp(-DT / OARS_HOLD); return said; }
    delete o.bailing;
    setSail(world, boat, o.plan);
  }
  // Hauled up from tow (T36): along the side on the line, then her people go down into her; only then is sail made.
  if (o.hauled) {
    const rope = me.boatRope;
    if (rope?.vessel !== boat.id) { delete o.hauled; delete o.manned; }
    else if (rope.to) return said;
    else if (o.manned === undefined) { o.manned = world.t + MAN_FROM_TOW * boatWorkScale(me.ship.crew, windKn(world)); return said; }
    else if (world.t < o.manned) return said;
    else { delete o.hauled; delete o.manned; o.plan = planFor(windKn(world)); setSail(world, boat, o.plan); }
  }
  if (o.duty !== "lying-to" && o.duty !== "lying-by" && o.duty !== "in-tow" && !lyingBySignal(o)) {
    const plan = planFor(windKn(world), o.plan);
    if (plan !== o.plan) {
      o.plan = plan;
      setSail(world, boat, plan);
    }
  }
  if (o.duty === "making-sail") {
    const rope = me.boatRope;
    // Her prize within a pull, she shoves off at once under oars, and makes no sail (ticket T24).
    const her = o.prize ? world.ships.find((v) => v.id === o.prize) : undefined;
    const pullFor = !!her && Maths.hypot(her.ship.x - boat.ship.x, her.ship.y - boat.ship.y) <= OARS_FROM && upWind(world, boat, her.ship);
    if (!rope || rope.vessel !== boat.id) boat.officer = null; // she is no longer on her boat rope: nothing to cast off
    else if (pullFor || boat.cls.presets[o.plan]!.every((e) => isSet(boat.ship.sails[e.sail]!))) {
      const lee = Math.sign(rope.y) || 1; // the side of the ship she lies on; the wind is on the other
      me.boatRope = null;
      o.duty = o.prize ? "possessing" : "leading";
      o.since = world.t;
      o.sheer = me.ship.heading + lee * SHEER;
      o.from = { x: boat.ship.x, y: boat.ship.y };
      // Sent to a prize she has no course of turning points: she goes to the vessel named (the user's UAT, 2026-12-10).
      if (!o.prize) o.course = o.given ?? layCourse(rngOf(world, boat), o.from, world.wind.meanDir, lee > 0 ? -1 : 1);
      // Pulling (T24), her sails stay down and her oars take her off the side, out and aft off the lee quarter, before
      // she turns for her prize (T40: she turned for her at once, with our hull between them, and scraped down our side).
      if (pullFor) {
        o.oars = true;
        boat.crew.route = null;
        boat.crew.manoeuvre = null;
        setSail(world, boat, "bare poles");
        o.sheer = me.ship.heading + lee * (180 - SHEER);
      }
      said.push({ type: "BoatAway", significance: 1, data: named(world, boat.id) });
    }
  }
  // A signal of ours, read or hailed: he carries it out in place of his errand (T38), or of coming back (T45).
  const busy = o.duty === "leading" || o.duty === "possessing" || o.duty === "lying-to" || o.duty === "lying-by" || o.duty === "returning" || o.duty === "weathering";
  if (busy) watchSignal(world, boat, o, said);
  if (busy && o.signalled) obeySignal(world, boat, o, env, said);
  else if (o.duty === "leading") {
    if (!o.clear) {
      if (Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) < CLEAR) keep(boat.crew, { kind: "course", heading: o.sheer });
      else o.clear = true;
    } else lead(world, boat, o, env, said);
  }
  if (o.duty === "possessing" && !o.signalled) {
    if (!o.clear) {
      if (waterBetween(me, boat) >= SIDE_CLEAR) o.clear = true;
      else if (o.oars) pullOff(world, boat, o, me);
      else {
        // Sheering off the side she lies on, from the ship's head as it is now: a ship coming round toward her would
        // otherwise turn onto her course and run with her (T47).
        o.sheer = me.ship.heading + (Math.sign(worldToBody(me.ship, boat.ship).y) || 1) * SHEER;
        keep(boat.crew, { kind: "course", heading: o.sheer });
      }
    } else goToPrize(world, boat, o, env, said);
  }
  // Lying by a prize: the ship's signal to take another, seen and read as the recall is; he answers it and goes.
  if (o.duty === "lying-by") {
    const told = hoistsFlying(me, world.t).find((h) => h.kind === "possess" && (h.boat ?? boat.id) === boat.id);
    if (!told) delete o.told;
    else if (o.told?.serial !== told.serial) {
      const dice = rngOf(world, boat);
      if (called(world, me, boat, told)) o.told = { serial: told.serial, lookAt: world.t + Math.round(dice.range(NOTICE_TIME[0], NOTICE_TIME[1])) + Math.round(dice.range(READ_TIME[0], READ_TIME[1])) };
    } else if (world.t >= o.told.lookAt) {
      if (legible(world, me, boat, GLASS).ok) {
        makeHoist(world, boat, { kind: "answer", answers: told });
        said.push(goToTake(world, boat, o, told));
      } else comeToRead(world, boat, o, told, said);
    }
  }
  // A signal carried out comes down a little after its preparative. ("My course is completed" flies until answered.)
  for (const h of hoistsOf(boat)) {
    if (h.kind !== "signal" || h.down !== undefined || h.executed === undefined || world.t - h.executed < SIGNAL_DOWN_AFTER) continue;
    if (signalFor(h.number!)?.kind !== "course-completed" || answerTo(world, h)) haulDown(world, h);
  }
  // The recall. He sees a hoist at the ship's masthead some seconds after it flies, if she is near enough for
  // her flags to be noticed by eye; then he puts his glass on it, and obeys it once he can read it from where he is.
  if (o.duty === "leading" || o.duty === "lying-to" || o.duty === "possessing" || o.duty === "lying-by" || o.duty === "weathering" || (o.duty === "returning" && o.signalled)) {
    readRecall(world, boat, o);
  }
  // "Repeat": the ship's interrogative, seen and read as the recall is. He makes his signal again.
  if (o.duty === "leading" || o.duty === "lying-to") {
    const ask = hoistsFlying(me, world.t).find((h) => h.kind === "interrogative");
    if (!ask) delete o.asked;
    else if (o.asked?.serial !== ask.serial) {
      const dice = rngOf(world, boat);
      if (inSight(world, me, boat)) o.asked = { serial: ask.serial, lookAt: world.t + Math.round(dice.range(NOTICE_TIME[0], NOTICE_TIME[1])) + Math.round(dice.range(READ_TIME[0], READ_TIME[1])) };
    } else if (!o.asked.done && world.t >= o.asked.lookAt && legible(world, me, boat, GLASS).ok) {
      o.asked.done = true;
      repeatSignal(world, boat, o);
    }
  }
  // A signal made again after his turn (no preparative) comes down when it is answered, or after a minute.
  for (const h of hoistsOf(boat)) {
    if (!h.repeat || h.kind !== "signal" || h.down !== undefined || h.preparative || h.executed !== undefined || h.up > world.t) continue;
    if (world.t - h.up >= REPEAT_UP || (answerTo(world, h) && world.t - h.up >= REPEAT_ANSWERED)) haulDown(world, h);
  }
  // Lying to, her crew hold her with the oars: what way the wind gives her along her keel is taken off, and
  // she only drifts to leeward. (Under bare poles alone she drives astern at a knot, down her own wake and
  // onto a ship following her.) Going to a prize the last half mile is pulled (`pull`, ticket T24).
  if (((o.duty === "lying-to" || o.duty === "lying-by") && !o.signalled) || lyingBySignal(o)) boat.ship.u *= Maths.exp(-DT / OARS_HOLD);
  if (o.duty === "returning" && !o.signalled) said.push(...comeAlongside(world, boat, o, env));
  if (o.duty === "weathering" && !o.signalled) weatherTheSea(world, boat, o, env);
  said.push(...meetTheSea(world, boat, o, env));
  outOfIrons(world, boat, o, env);
  return said;
}

/** He looks for our recall, and puts his glass on it (above); or hears the gun fired with it. */
function readRecall(world: World, boat: Vessel, o: BoatOfficer): void {
  const me = ours(world);
  const recall = hoistsFlying(me, world.t).find((h) => h.kind === "recall" && (h.boat ?? boat.id) === boat.id);
  if (!recall) delete o.recall;
  else if (o.recall?.serial !== recall.serial) {
    const dice = rngOf(world, boat);
    if (inSight(world, me, boat) || seesLantern(world, boat, recall)) o.recall = { serial: recall.serial, lookAt: world.t + Math.round(dice.range(NOTICE_TIME[0], NOTICE_TIME[1])) + Math.round(dice.range(READ_TIME[0], READ_TIME[1])) };
  } else if (world.t >= o.recall.lookAt && (legible(world, me, boat, GLASS).ok || seesLantern(world, boat, recall))) obeyRecall(world, boat, o, recall);
  // A gun fired with it (T147, 6): heard, he looks to the ship and takes it as the recall, unread or not, so long as he
  // can see her (the ship, if not her flags; T247); some seconds to turn his glass on her (GUN_HEEDED).
  const reading = boat.officer === o && (o.duty !== "returning" || !!o.signalled); // not obeyed just now
  if (reading && recall?.gun !== undefined && (inSight(world, me, boat) || boatSeesUs(world, boat))) {
    const r = (o.recall ??= { serial: recall.serial, lookAt: Infinity });
    r.gunAt ??= recall.gun + Math.round(rngOf(world, boat).range(GUN_HEEDED[0], GUN_HEEDED[1]));
    if (world.t >= r.gunAt) obeyRecall(world, boat, o, recall);
  }
}

/**
 * Out of irons (T41): a boat under sail on her errand that lies head to wind with no way for `IRONS_OARS` seconds
 * (a tack that would not go, or headed with no way on her) has her head pulled round by her oars, onto the tack she
 * was going about to, or else off the side the wind is on, until she lies `IRONS_OFF` beyond close-hauled; then
 * her sails draw and she goes on as before. (Found at seed 1 in the first command: the cutter lay in irons by her
 * own ship, which turned onto her.)
 */
function outOfIrons(world: World, boat: Vessel, o: BoatOfficer, env: Env): void {
  const s = boat.ship, close = boat.crew.weatherliness.closeHauledTwa, off = norm180(env.wind.dir - s.heading);
  const sailing = (o.duty === "leading" || o.duty === "possessing" || o.duty === "returning" || o.duty === "weathering") && !o.oars && !o.signalled
    && boat.cls.presets[o.plan]!.some((e) => isSet(s.sails[e.sail]!));
  if (!sailing) { delete o.irons; return; }
  if (o.irons?.to === undefined) {
    if (Math.abs(off) >= close || s.u >= IRONS_WAY) { delete o.irons; return; }
    o.irons ??= { since: world.t };
    if (world.t - o.irons.since < IRONS_OARS) return;
    const m = boat.crew.manoeuvre, side = m && m.kind !== "heave-to" ? Math.sign(m.targetTwa) || 1 : Math.sign(off || 1);
    o.irons.to = (env.wind.dir - side * Math.max(close + IRONS_OFF, m && m.kind !== "heave-to" ? Math.abs(m.targetTwa) : 0) + 720) % 360;
    // The tack given up, her sheets are trimmed for the course again (a tack leaves a lug backed or let fly).
    for (const g of Object.values(s.trim)) g.mode = "auto";
  }
  const dh = norm180(o.irons.to - s.heading);
  if (Math.abs(off) >= close + IRONS_OFF / 2 && Math.abs(dh) < IRONS_OFF) {
    delete o.irons;
    keep(boat.crew, { kind: "course", heading: Math.round(s.heading) });
    return;
  }
  boat.crew.manoeuvre = null;
  boat.crew.route = null;
  keep(boat.crew, { kind: "course", heading: o.irons.to });
  s.heading = (s.heading + Math.max(-OARS_TURN * DT, Math.min(OARS_TURN * DT, dh)) + 360) % 360;
  s.u += (IRONS_PULL - s.u) * (1 - Maths.exp(-DT / OARS_TAU));
  s.v *= Maths.exp(-DT / OARS_HOLD);
  s.r = 0;
  s.rudder = s.rudderCmd = 0;
}

export type BoatSignalAnswer = { ok: true; hailed: boolean } | { ok: false; why: "not away" | "on the rope" | "in tow" | "cannot" };

/**
 * A signal to a boat of ours away (T38): within hail she is hailed and does it at once; beyond, her pendant goes
 * up over the steps' flags, and she reads it as she reads the recall. A signal still flying to her comes down
 * first: this one replaces it. A boat on her way back obeys it too (T45: hove to, the ship can pass ahead of her);
 * one on the boat rope or in tow does not.
 */
export function signalBoat(world: World, id: string, steps: readonly PrizeStep[]): BoatSignalAnswer {
  const boat = boatVessel(world, id), o = boatOfficerOf(boat), me = ours(world);
  if (!boat || (!o && me.boatRope?.vessel !== id)) return { ok: false, why: "not away" };
  if (!o || o.duty === "making-sail") return { ok: false, why: "on the rope" };
  if (o.duty === "in-tow") return { ok: false, why: "in tow" };
  if (!steps.length || !steps.every((x) => BOAT_STEPS.has(x.kind))) return { ok: false, why: "cannot" };
  for (const h of hoistsOf(me)) if (h.down === undefined && ((h.kind === "prize" && h.to?.includes(id)) || (h.kind === "recall" && (h.boat ?? id) === id))) haulDown(world, h);
  if (Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) <= HAIL) {
    carryOutSignal(world, boat, steps, null);
    keepAim(world, { about: id, want: steps[0]!.kind === "close" ? "alongside" : "told", step: steps[0]!, owner: "first-lieutenant" });
    return { ok: true, hailed: true };
  }
  makeHoist(world, me, { kind: "prize", flags: ["cutter-pendant", ...stepFlags(world, steps, true)], dice: boat, to: [id], boat: id, steps: [...steps] });
  keepAim(world, { about: id, want: "told", step: steps[0]!, owner: "signal-midshipman" });
  return { ok: true, hailed: false };
}

/** What a boat was signalled or hailed to do, in words for the status and the god view: "lying to by our signal". */
export function signalledWords(world: World, o: BoatOfficer): string | null {
  const sg = o.signalled;
  if (!sg) return null;
  if (sg.kind === "heave-to") return "lying to by our signal";
  if (sg.kind === "lie-by") return `lying by the ${world.ships.find((v) => v.id === sg.vessel)?.ship.name ?? "vessel"} by our signal`;
  if (sg.kind === "follow") return o.toRead !== undefined ? "closing us to make out our signal" : "following in our wake by our signal";
  if (sg.kind === "course") return sg.run ? `making ${boatDistanceWords(sg.run.miles)} ${compassWords(sg.heading)} by our signal` : `steering ${compassWords(sg.heading)} by our signal`;
  const from = world.ships.find((v) => v.id === sg.vessel), miles = sg.miles ?? BOAT_KEEP_MILES;
  const who = !from ? "the vessel" : from === ours(world) ? "us" : `the ${from.ship.name}`;
  return `keeping ${miles === 1 ? "a mile" : miles > 1 ? `${miles} miles` : rangeWords(miles)} from ${who} by our signal`;
}

/** Lying to by our signal: hove to, or keeping his distance and clear by it. */
const lyingBySignal = (o: BoatOfficer) => o.signalled?.kind === "heave-to" || ((o.signalled?.kind === "keep-from" || o.signalled?.kind === "lie-by") && !o.away);

/** His sails down and his crew at the oars, holding her: lying to. */
function lieTo(world: World, boat: Vessel): void {
  boat.crew.route = null;
  boat.crew.manoeuvre = null;
  for (const g of TRIM_GROUPS) boat.ship.trim[g].mode = "auto";
  setSail(world, boat, "bare poles");
}

/**
 * A signal of ours to a boat (T38): the first step she can carry out, at once (hailed, or read with his glass).
 * Heave to, she lies to; a course, she steers it; keep distance, she keeps clear of the vessel by it; close is the
 * recall; the annul puts her back to her errand. `hoist`: the signal she read, which she answers; null when hailed.
 */
export function carryOutSignal(world: World, boat: Vessel, steps: readonly PrizeStep[], hoist: Hoist | null): void {
  const o = boatOfficerOf(boat), step = steps.find((x) => BOAT_STEPS.has(x.kind));
  if (!o || !step) return;
  delete o.toRead;
  if (step.kind === "close") {
    delete o.signalled;
    o.recalled = world.t;
    obeyRecall(world, boat, o, hoist);
    return;
  }
  if (hoist) makeHoist(world, boat, { kind: "answer", answers: hoist });
  // A newer word than any recall, and than the hour her officer looked to be back (T246).
  delete o.recalled;
  delete o.recall;
  if (step.kind !== "annul") { delete o.due; delete o.overdueAt; }
  const was = o.signalled;
  if (step.kind === "annul") {
    if (!was) return;
    delete o.signalled;
    delete o.away;
    boat.crew.route = null;
    // Back to her errand: under sail to her prize or along her course; lying by or lying to, she lies to again.
    // Coming back to the ship (T45), she comes on, finding her way in to the lee side afresh.
    if (o.duty === "returning") {
      o.standingOff = false;
      o.runIn = false;
      delete o.wayIn;
      setSail(world, boat, o.plan);
    } else if (o.duty === "possessing" || o.duty === "leading") setSail(world, boat, o.plan);
    else lieTo(world, boat);
    return;
  }
  if (step.kind === "heave-to") o.signalled = { kind: "heave-to" };
  else if (step.kind === "course") {
    const rad = (step.heading * Math.PI) / 180, d = (step.miles ?? 0) * NAUTICAL_MILE;
    o.signalled = step.miles === undefined ? { kind: "course", heading: step.heading }
      : { kind: "course", heading: step.heading, run: { to: { x: boat.ship.x + d * Maths.sin(rad), y: boat.ship.y + d * Maths.cos(rad) }, miles: step.miles } };
  }
  else if (step.kind === "keep-from") o.signalled = { kind: "keep-from", vessel: step.vessel, ...(step.miles !== undefined ? { miles: step.miles } : {}) };
  else if (step.kind === "follow") {
    o.signalled = { kind: "follow" };
    delete o.away;
    return;
  }
  else if (step.kind === "lie-by") {
    o.signalled = { kind: "lie-by", vessel: step.vessel };
    o.men ??= prizeMenOf(ours(world).cls, boat.id);
    delete o.away;
    return;
  }
  else return;
  delete o.away;
  if (o.signalled.kind === "heave-to") lieTo(world, boat);
  else if (o.signalled.kind === "course") setSail(world, boat, o.plan);
}

/** The ship's signal to him, seen and read as the recall is: noticed some seconds after it flies, then read with his glass. */
function watchSignal(world: World, boat: Vessel, o: BoatOfficer, said: Said[]): void {
  const me = ours(world);
  const h = hoistsFlying(me, world.t).filter((x) => x.kind === "prize" && x.to?.includes(boat.id) && !o.answered?.includes(x.serial)).at(-1);
  if (!h) { delete o.reading; return; }
  if (o.reading?.serial !== h.serial) {
    const dice = rngOf(world, boat);
    if (called(world, me, boat, h)) o.reading = { serial: h.serial, lookAt: world.t + Math.round(dice.range(NOTICE_TIME[0], NOTICE_TIME[1])) + Math.round(dice.range(READ_TIME[0], READ_TIME[1])) };
    return;
  }
  if (world.t < o.reading.lookAt) return;
  if (!legible(world, me, boat, GLASS).ok) { comeToRead(world, boat, o, h, said); return; }
  (o.answered ??= []).push(h.serial);
  delete o.reading;
  const close = h.steps?.some((x) => x.kind === "close");
  carryOutSignal(world, boat, h.steps ?? [], h);
  if (!close) said.push({ type: "BoatAnswersSignal", significance: 1, data: named(world, boat.id) });
}

/** He takes the signal to possess another prize, read or hailed to him, and makes sail for her: a new errand. */
export function goToTake(world: World, boat: Vessel, o: BoatOfficer, told: Hoist): Said {
  o.prize = told.indicated;
  delete o.signalled;
  delete o.toRead;
  delete o.told;
  o.duty = "possessing";
  o.since = world.t;
  setSail(world, boat, o.plan);
  return { type: "BoatTakesSignal", significance: 1, data: { ...named(world, boat.id), vessel: told.indicated, prize: world.ships.find((v) => v.id === told.indicated)?.ship.name } };
}

/** He notices our hoist: he sees the flags, or the lantern shown with it, or hears the gun and looks to the ship. */
const called = (world: World, me: Vessel, boat: Vessel, h: Hoist): boolean => inSight(world, me, boat) || seesLantern(world, boat, h) || (h.gun !== undefined && boatSeesUs(world, boat));

/**
 * A signal he cannot make out, and a gun fired with it that he hears, or a lantern shown with it that he sees (T247): he takes
 * it that he is wanted, and stands toward the ship till he can read her, or she can hail him.
 */
function comeToRead(world: World, boat: Vessel, o: BoatOfficer, h: Hoist, said: Said[]): void {
  if (o.toRead === h.serial) return;
  const wanted = (h.gun !== undefined && world.t >= h.gun + GUN_HEEDED[0] && boatSeesUs(world, boat)) || seesLantern(world, boat, h);
  if (!wanted) return;
  o.toRead = h.serial;
  o.signalled = { kind: "follow" };
  delete o.away;
  said.push({ type: "BoatComesToRead", significance: 1, data: named(world, boat.id) });
}

/** One step of a signal in hand: lie to, steer the course, or keep the distance. */
function obeySignal(world: World, boat: Vessel, o: BoatOfficer, env: Env, said: Said[]): void {
  const sg = o.signalled!;
  if (sg.kind === "heave-to") return;
  if (sg.kind === "course" && sg.run) { runCourse(world, boat, o, sg.run, env, said); return; }
  if (sg.kind === "lie-by") { keepBy(world, boat, o, sg, env, said); return; }
  if (sg.kind === "follow") { followUs(world, boat, o, sg, env, said); return; }
  if (sg.kind === "course") { steerCourse(boat, sg.heading, env); return; }
  const from = world.ships.find((v) => v.id === sg.vessel);
  const r = from ? Maths.hypot(boat.ship.x - from.ship.x, boat.ship.y - from.ship.y) : Infinity;
  const miles = (sg.miles ?? BOAT_KEEP_MILES) * NAUTICAL_MILE;
  if (from && r < miles && !o.away) { o.away = true; setSail(world, boat, o.plan); }
  else if (o.away && r >= miles + KEEP_CLEAR) { o.away = false; lieTo(world, boat); }
  if (o.away && from) steerCourse(boat, bearingTo(from.ship, boat.ship), env);
}

/**
 * A course and a distance (T155, item 2): she makes for its end as she makes for a prize's side, pulling where it lies
 * too near the wind to fetch under sail, and there lies on her oars, as hove to by our signal, and says so.
 */
function runCourse(world: World, boat: Vessel, o: BoatOfficer, run: BoatRun, env: Env, said: Said[]): void {
  const off = Maths.hypot(boat.ship.x - run.to.x, boat.ship.y - run.to.y);
  if (off <= RUN_DONE) {
    o.signalled = { kind: "heave-to" };
    o.oars = false;
    lieTo(world, boat);
    said.push({ type: "BoatCourseRun", significance: 1, data: { ...named(world, boat.id), miles: run.miles } });
    return;
  }
  makeFor(world, boat, o, run.to, run.to, env);
}

/**
 * Making for a point as she makes for a prize's side (`goToPrize`): under oars where it lies too near the wind to fetch
 * under sail, else sailing, letting fly as she closes it. `way`: the point she steers for now, clear of vessels between.
 */
function makeFor(world: World, boat: Vessel, o: BoatOfficer, at: Pt, way: Pt, env: Env): void {
  const off = Maths.hypot(boat.ship.x - at.x, boat.ship.y - at.y);
  if ((off <= OARS_FROM && upWind(world, boat, at)) || (o.oars && off <= OARS_LEAVE)) { pull(world, boat, o, way, off); return; }
  if (o.oars) { o.oars = false; setSail(world, boat, o.plan); }
  boat.crew.route = null;
  if (!boat.crew.manoeuvre) navigateTo(boat.crew, boat.ship, env, way, LANE, boat.cls);
  sheets(boat, off < SLOW_FOR_PRIZE && boat.ship.u > PRIZE_WAY);
}

/** Her station lying by a vessel (T155): a cable off her toward us, and kept out of musket shot of any escort unstruck. */
export function lieByStation(world: World, her: Vessel): Pt {
  const me = ours(world), toUs = Maths.atan2(me.ship.x - her.ship.x, me.ship.y - her.ship.y);
  const at = { x: her.ship.x + LIE_BY * Maths.sin(toUs), y: her.ship.y + LIE_BY * Maths.cos(toUs) };
  for (const x of world.convoy?.vessels ?? []) {
    const e = x.role === "escort" ? world.ships.find((v) => v.id === x.id) : undefined;
    if (!e || struckState(world, e)) continue;
    const dx = at.x - e.ship.x, dy = at.y - e.ship.y, r = Maths.hypot(dx, dy);
    if (r >= ESCORT_CLEAR) continue;
    // Pushed out along the line from the escort, or square to the line to her if he lies on it.
    const ux = r > 1 ? dx / r : Maths.cos(toUs), uy = r > 1 ? dy / r : -Maths.sin(toUs);
    at.x = e.ship.x + ux * ESCORT_CLEAR;
    at.y = e.ship.y + uy * ESCORT_CLEAR;
  }
  return at;
}

/**
 * Lying by a vessel by our signal (T155, item 3): she keeps her station there, at the boat's pace, lying on her oars when
 * she is on it, and never goes alongside her. When she strikes, the cutter boards her of herself if she has a prize crew
 * left, and the first lieutenant says so; with none, he says that, and she lies by her still.
 */
function keepBy(world: World, boat: Vessel, o: BoatOfficer, sg: Extract<BoatSignalled, { kind: "lie-by" }>, env: Env, said: Said[]): void {
  const her = world.ships.find((v) => v.id === sg.vessel);
  if (!her) { delete o.signalled; delete o.away; lieTo(world, boat); return; }
  if (struckState(world, her) === "struck") {
    const name = world.ships.find((v) => v.id === her.id)!.ship.name;
    if ((o.men ?? prizeMenOf(ours(world).cls, boat.id)) > 0) {
      said.push({ type: "BoatBoardsStruck", significance: 1, data: { ...named(world, boat.id), vessel: her.id, prize: name } });
      delete o.signalled;
      delete o.away;
      o.prize = her.id;
      o.duty = "possessing";
      o.since = world.t;
      o.clear = true;
      if (!o.oars) setSail(world, boat, o.plan);
      return;
    }
    if (!sg.told) {
      sg.told = true;
      said.push({ type: "BoatNoPrizeCrew", significance: 1, data: { ...named(world, boat.id), vessel: her.id, prize: name } });
    }
  }
  const at = lieByStation(world, her), off = Maths.hypot(boat.ship.x - at.x, boat.ship.y - at.y);
  if (!o.away && off > STATION_SLACK) { o.away = true; setSail(world, boat, o.plan); }
  if (o.away && off <= STATION_HERE) { o.away = false; o.oars = false; lieTo(world, boat); }
  if (!o.away) return;
  // Out of musket shot of an escort on her way, and clear of every vessel between, the one she lies by among them.
  const way = pastEscorts(world, boat, at);
  makeFor(world, boat, o, at, roundVessels(world, boat, way, [], o) ?? way, env);
}

/**
 * Following us (T174, item 2): she makes for her station in our wake, under oars or sail as the wind serves, and lies on
 * her oars there while we lie still; outsailed and more than half a mile astern, the officer of the watch says so.
 */
function followUs(world: World, boat: Vessel, o: BoatOfficer, sg: Extract<BoatSignalled, { kind: "follow" }>, env: Env, said: Said[]): void {
  const me = ours(world).ship, h = (me.heading * Math.PI) / 180;
  const astern = o.toRead !== undefined ? READING_ASTERN : FOLLOW_ASTERN; // near enough to be hailed
  const at = { x: me.x - astern * Maths.sin(h), y: me.y - astern * Maths.cos(h) };
  const off = Maths.hypot(boat.ship.x - at.x, boat.ship.y - at.y), r = Maths.hypot(boat.ship.x - me.x, boat.ship.y - me.y);
  if (r < CAUGHT_UP) sg.up = true;
  else if (r > DROPPING && sg.up) {
    delete sg.up;
    said.push({ type: "BoatDroppingAstern", significance: 1, data: named(world, boat.id) });
  }
  // Told to follow on her way back to us, she takes it that we wait for her when the ship, having gone on, is stopped (T246).
  if (me.u > PRIZE_WAY) sg.gone = true;
  else if (sg.gone && o.duty === "returning" && shipStopped(world)) {
    carryOutSignal(world, boat, [{ kind: "annul" }], null);
    said.push({ type: "BoatComesIn", significance: 1, data: named(world, boat.id) });
    return;
  }
  if (!o.away && off > STATION_SLACK) { o.away = true; setSail(world, boat, o.plan); }
  if (o.away && off <= STATION_HERE && me.u < PRIZE_WAY) { o.away = false; o.oars = false; lieTo(world, boat); }
  if (!o.away) return;
  makeFor(world, boat, o, at, roundVessels(world, boat, at, [], o) ?? at, env);
}

/** The ship lies hove to or at anchor: a boat can come alongside. */
const shipStopped = (world: World): boolean => { const v = ours(world); return v.crew.manoeuvre?.kind === "heave-to" || ridingToAnchor(v); };

/**
 * The point she makes for on her way to `at`, kept out of musket shot of every escort unstruck (T155): within it, straight
 * away from him; with him near her line to it, a point abreast of him on her side of it, ESCORT_CLEAR and a fifth off.
 */
function pastEscorts(world: World, boat: Vessel, at: Pt): Pt {
  const b = boat.ship;
  for (const x of world.convoy?.vessels ?? []) {
    const e = x.role === "escort" ? world.ships.find((v) => v.id === x.id) : undefined;
    if (!e || struckState(world, e)) continue;
    const ex = e.ship.x - b.x, ey = e.ship.y - b.y, r = Maths.hypot(ex, ey);
    if (r < ESCORT_CLEAR) return { x: b.x - (ex / (r || 1)) * ESCORT_CLEAR, y: b.y - (ey / (r || 1)) * ESCORT_CLEAR };
    const dx = at.x - b.x, dy = at.y - b.y, len = Maths.hypot(dx, dy);
    if (len < 1) continue;
    const along = (ex * dx + ey * dy) / len, across = (ex * dy - ey * dx) / len;
    if (along <= 0 || along >= len || Math.abs(across) >= ESCORT_CLEAR) continue;
    // Abreast of him, on the side of her line away from him: he lies `across` along (ux, uy) from it.
    const side = across > 0 ? 1 : -1, ux = dy / len, uy = -dx / len;
    return { x: e.ship.x - side * ux * 1.2 * ESCORT_CLEAR, y: e.ship.y - side * uy * 1.2 * ESCORT_CLEAR };
  }
  return at;
}

/** Steer a course: as near it as she will lie, close-hauled on the tack she is on if it is inside that. */
function steerCourse(boat: Vessel, heading: number, env: Env): void {
  const off = norm180(env.wind.dir - heading), close = boat.crew.weatherliness.closeHauledTwa;
  boat.crew.route = null;
  if (boat.crew.manoeuvre) return;
  if (Math.abs(off) < close) keep(boat.crew, { kind: "wind", twa: (Math.sign(off) || 1) * close });
  else keep(boat.crew, { kind: "course", heading });
}

/** Let fly or haul aft every sheet. Left alone while he tacks or wears: the manoeuvre works them. */
function sheets(boat: Vessel, fly: boolean): void {
  if (boat.crew.manoeuvre) return;
  for (const g of TRIM_GROUPS) {
    const t = boat.ship.trim[g];
    if (fly && t.mode === "auto") t.mode = "luff";
    else if (!fly && t.mode === "luff") t.mode = "auto";
  }
}

/** Which way he runs in along the ship's side: toward her bow (heading much as she heads), or toward her stern. */
export type WayIn = "fore" | "aft";

export interface AlongsideMarks {
  /** His place under the lee, and the gate he runs in from, in the ship's body axes (m, +x forward, +y to starboard). */
  place: Pt;
  gate: Pt;
  way: WayIn;
  /** The run in: its direction in the ship's body axes (a unit vector), and how far off the wind it lies (deg). */
  track: Pt;
  twa: number;
}

/**
 * Where a boat coming alongside steers. `halfBeams` is half the ship's beam and half the boat's
 * (m); `lee` is +1 when the ship's lee side is starboard; `shipTwa` is how far off the wind the
 * ship lies (deg, 0 to 180).
 *
 * The boat must reach her place from leeward, and she cannot sail close to the wind. Beside a
 * ship lying close to the wind (hove to, about 60 degrees off it) no course toward her bow will
 * do: the only reach that meets her lee side comes from ahead, on the other tack, toward her
 * stern, and the boat rounds to as she catches the rope. Beside a ship lying broad off the wind
 * the boat runs up from astern. Of the two ways in, each tried at every angle to the ship's side
 * from MEET_LEAST to MEET_MOST, he takes the one nearest RUN_IN_OFF_WIND off the wind.
 */
export function alongsideMarks(halfBeams: number, lee: 1 | -1, shipTwa: number, prefer?: WayIn): AlongsideMarks {
  const wind = -lee * shipTwa; // where the wind comes from, off the ship's head (+ to starboard)
  let best: { way: WayIn; psi: number; twa: number; score: number } | null = null;
  for (const way of ["fore", "aft"] as const) {
    for (let meet = MEET_LEAST; meet <= MEET_MOST; meet++) {
      const psi = way === "fore" ? -lee * meet : 180 + lee * meet; // his heading off the ship's head
      const twa = Math.abs(norm180(wind - psi));
      const score = Math.abs(twa - RUN_IN_OFF_WIND) - (way === prefer ? KEEP_WAY_IN : 0);
      if (!best || score < best.score - 1e-9) best = { way, psi, twa, score };
    }
  }
  const a = (best!.psi * Math.PI) / 180, track = { x: Maths.cos(a), y: Maths.sin(a) };
  const place = { x: 0, y: lee * (halfBeams + ALONGSIDE_GAP) };
  return { place, gate: { x: place.x - RUN_IN * track.x, y: place.y - RUN_IN * track.y }, way: best!.way, track, twa: best!.twa };
}

/** How the ship lies to the mean wind, for a boat coming alongside: her lee side (+1 starboard) and how far off the wind she heads (deg). */
function lying(world: World): { lee: 1 | -1; shipTwa: number } {
  const lies = norm180(world.wind.meanDir - ours(world).ship.heading);
  return { lee: lies > 0 ? -1 : 1, shipTwa: Math.abs(lies) }; // the wind on the starboard side: the lee is larboard
}

/** For the god view: where a boat recalled is steering, on the sea (m): her place under the lee and the gate she runs in from. */
export function returnMarks(world: World, boat: Vessel): { place: Pt; gate: Pt; runIn: boolean } | null {
  const o = boatOfficerOf(boat);
  if (o?.duty !== "returning") return null;
  const me = ours(world), { lee, shipTwa } = lying(world);
  const m = alongsideMarks(me.cls.hull.beam / 2 + boat.cls.hull.beam / 2, lee, shipTwa, o.wayIn);
  return { place: bodyToWorld(me.ship, m.place.x, m.place.y), gate: bodyToWorld(me.ship, m.gate.x, m.gate.y), runIn: o.runIn };
}

/** Recalled: one step of coming back to the ship's lee side and catching the boat rope. */
/**
 * Coming back on a coast (NB14; T90's UAT, the raid's cutter bilged on the Cap d'Erquy steering straight for the
 * ship): the point he steers for to go round the ground between him and `to`, or null when the water between is
 * clear and he goes straight. His way round is laid by the master's search (`shoalRoute`, a fathom under her), and
 * laid again when what he makes for has moved or the water to his next point is no longer clear; he makes for the
 * furthest point of it he can reach in clear water. No way round to be found, he goes straight as before, and looks
 * again after ROUND_EVERY as he does with a way laid: he searched every step before, at a quarter of a second each
 * (mission 2's agent UAT, 2026-12-18: six minutes for half an hour of the raid).
 */
export function wayRound(world: World, boat: Vessel, o: BoatOfficer, to: Pt): Pt | null {
  const s = boat.ship, draught = boat.cls.hull.draught;
  if (Maths.hypot(to.x - s.x, to.y - s.y) < ROUND_NEAR) { delete o.round; return null; }
  const channel = outByLine(world, s, to);
  if (channel) { delete o.round; return channel; }
  const was = o.round;
  if (was && world.t - was.looked < ROUND_EVERY) {
    if (!was.points.length) return null;
    const p = was.points[was.leg]!;
    if (Maths.hypot(p.x - s.x, p.y - s.y) < ROUND_MADE && was.leg < was.points.length - 1) was.leg++;
    return was.points[was.leg]!;
  }
  if (clearWide(world, s, to, draught)) { delete o.round; return null; }
  if (!was || !was.points.length || (was.off && Maths.hypot(was.points[0]!.x - s.x, was.points[0]!.y - s.y) < ROUND_MADE) || Maths.hypot(was.for.x - to.x, was.for.y - to.y) > ROUND_STALE || !clearWide(world, s, was.points[was.leg]!, draught)) {
    const laid = shoalRoute(world, boat, s, to) ?? shoalRoute(world, boat, s, to, THIN);
    // Among shoals, with no way to be laid from where she is: out to deeper water first, and he looks again there (T242, P7: at the edge of a drying flat the raid's cutter went on and off the sand from seven until midnight).
    // Coming back only: sent in, she gets off what she touches by herself (landing.ts), and would go here from pool to pool.
    const deep = laid || o.landing || !hemmedIn(world, s, draught) ? null : offGround(world, s, draught);
    if (deep && Maths.hypot(deep.x - s.x, deep.y - s.y) > ROUND_MADE) { o.round = { points: [deep], leg: 0, for: { x: to.x, y: to.y }, looked: world.t, off: true }; return deep; }
    if (!laid || laid.points.length < 2) { o.round = { points: [], leg: 0, for: { x: to.x, y: to.y }, looked: world.t }; return null; }
    o.round = { points: laid.points, leg: 0, for: { x: to.x, y: to.y }, looked: world.t };
  } else was.looked = world.t;
  const r = o.round!;
  for (let k = r.points.length - 1; k > r.leg; k--) if (clearWide(world, s, r.points[k]!, draught)) { r.leg = k; break; }
  return r.points[r.leg]!;
}

/** The water under her he will do with where there is no way with a fathom (m; ESTIMATE). */
const THIN = 0.5;

/** Her people shoving her off by hand (m/s; ESTIMATE), and how far round her they look for water she floats in (m). */
const SHOVE_RATE = 0.15, SHOVE_FEEL = [10, 20, 40, 80];

/**
 * One step of her people shoving her off the ground: toward the nearest water she floats in, looked for at widening
 * rings round her; with none within the widest, toward the deepest on it.
 */
function shoveOff(world: World, boat: Vessel): void {
  const s = boat.ship, floats = boat.cls.hull.draught + 0.1;
  let best: Pt | null = null;
  for (const r of SHOVE_FEEL) {
    let deepest = -Infinity;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8, p = { x: s.x + r * Maths.sin(a), y: s.y + r * Maths.cos(a) };
      const d = depthAt(world, p);
      if (d > deepest) { deepest = d; best = p; }
    }
    if (deepest >= floats) break;
  }
  const d = Maths.hypot(best!.x - s.x, best!.y - s.y), step = Math.min(1, (SHOVE_RATE * DT) / d);
  s.x += (best!.x - s.x) * step;
  s.y += (best!.y - s.y) * step;
  s.u = 0; s.v = 0; s.r = 0;
}

/** How far about her he looks for deeper water to get off the ground to (m; ESTIMATE). */
const DEEPER = [60, 120, 240];

/** Whether a boat lies on or among shoals: within DEEPER's second ring, water with less than a fathom under her, or ground that dries, as the master's search counts it (`shoalRoute`). */
function hemmedIn(world: World, s: Pt, draught: number): boolean {
  const thin = (p: Pt) => { const d = depthAt(world, p); return d < draught + FATHOM || d < tideHeight(world, world.t, p); };
  return [0, ...DEEPER.slice(0, 2)].some((r) => Array.from({ length: r ? 16 : 1 }, (_, k) => (k * Math.PI) / 8).some((a) => thin({ x: s.x + r * Maths.sin(a), y: s.y + r * Maths.cos(a) })));
}

/** The deepest water about a boat, no further off than it need be to have a fathom under her: she is taken to it from ground she has touched, or from water too thin to find a way in. */
export function offGround(world: World, s: Pt, draught: number): Pt {
  let best: Pt = { x: s.x, y: s.y }, deepest = -Infinity;
  for (const r of DEEPER) {
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8, p = { x: s.x + r * Maths.sin(a), y: s.y + r * Maths.cos(a) }, d = depthAt(world, p);
      if (d > deepest) { deepest = d; best = p; }
    }
    if (deepest >= draught + FATHOM) break;
  }
  return best;
}

/** How far along each tack she would sail she looks for ground, beating home on a coast (m). */
const BEAT_LOOK = 400;

/**
 * Beating home on a coast (NB20; 4b, raid-night seed 1: the straight line to the ship was clear, but her tack took
 * her off it onto rock): with the way she makes for to windward and ground within BEAT_LOOK along either tack, she
 * takes to her oars and pulls along the clear line; she makes sail again within ROUND_NEAR of the ship, or once the
 * way is off the wind. Getting off thin water she pulls whatever the wind, and she wants room beside each tack for
 * her leeway (T242, P7: a tack clear by a dozen metres set the raid's cutter down on the rocks). Whether she is pulling home.
 */
function oarsHome(world: World, boat: Vessel, o: BoatOfficer, aim: Pt, ship: Pt): boolean {
  const s = boat.ship, draught = boat.cls.hull.draught;
  const near = Maths.hypot(ship.x - s.x, ship.y - s.y) < ROUND_NEAR, off = !!o.round?.off, windward = off || upWind(world, boat, aim);
  if (o.homeOars) {
    if (!near && windward) return true;
    delete o.homeOars;
    o.oars = false;
    setSail(world, boat, o.plan);
    return false;
  }
  if (near || !windward) return false;
  const twa = boat.crew.weatherliness.closeHauledTwa, wind = world.wind.meanDir;
  const tackClear = (side: number) => {
    const h = ((wind + side * twa) * Math.PI) / 180;
    return clearWide(world, s, { x: s.x + BEAT_LOOK * Maths.sin(h), y: s.y + BEAT_LOOK * Maths.cos(h) }, draught);
  };
  if (!off && tackClear(1) && tackClear(-1)) return false;
  o.homeOars = true;
  return true;
}

/**
 * Whether she lies where she is, and drifts down to nobody: to an anchor of her own, one laid out by boat to heave her off among them, or fast on
 * the ground. Coming back under her lugs to a ship on the sands, the cutter beat about in shoal water within half a cable for forty minutes
 * (the second newcomer in the pilot's channel, 2026-12-28).
 */
export function ridingToAnchor(v: Vessel): boolean {
  return !!v.ship.aground || tackleOf(v).some((a) => a.where === "down");
}

/**
 * He pulls back to a ship riding to her anchor from as far as a boat is pulled in to a landing (m): a landing's
 * reckoned time (`dueBack`, landing.ts) is of both ways pulled. Set farther off than the second, he makes sail again.
 */
const RIDER_FROM = 2 * NAUTICAL_MILE, RIDER_LEAVE = 2.5 * NAUTICAL_MILE;

/**
 * To a ship lying hove to he pulls home from this far (m, ESTIMATE), half an hour's pull, if her place lies too near the wind to fetch; and whatever the
 * wind, from this near, once he has run in under sail and missed her side. Under way at the oars he keeps to them till she is this many times as far.
 * (Seed 12 of the landing, 2026-12-28: recalled, the cutter ran at the side at four knots under both lugs, missed it, and went round again, for an hour. From half a
 * mile dead to leeward she was an hour about it, in force 3, where she pulls it in twenty minutes.)
 */
const LYING_FROM = NAUTICAL_MILE, MISSED_FROM = 3 * CABLE, LYING_LEAVE = 1.5;
/** Whether our ship lies hove to, with no more way on than a boat may come alongside in. */
const liesTo = (world: World): boolean => ours(world).crew.manoeuvre?.kind === "heave-to" && toKnots(Math.abs(ours(world).ship.u)) <= TOO_MUCH_WAY;

/**
 * Coming back to a ship riding to her anchor (T141; the landing's 28th): she lies head to wind and drifts down to nobody,
 * so a boat to leeward cannot fetch her under sail, and beat up to her for hours while the stream set her away. With her
 * place too near the wind to fetch, he lowers his sails and pulls, as to a prize (T24), until he is alongside. To a ship
 * fast on the ground he pulls whatever the wind: there is shoal water all about her to tack in. Whether she is pulling so.
 */
function pullsToRider(world: World, boat: Vessel, o: BoatOfficer, place: Pt): boolean {
  const off = Maths.hypot(boat.ship.x - place.x, boat.ship.y - place.y);
  if (ridingToAnchor(ours(world)) && ((off <= RIDER_FROM && (upWind(world, boat, place) || !!ours(world).ship.aground)) || (o.oars && off <= RIDER_LEAVE))) { delete o.homeOars; return true; }
  const near = o.oars ? LYING_LEAVE : 1;
  if (liesTo(world) && (o.missed ? off <= MISSED_FROM * near : off <= LYING_FROM * near && (o.oars || upWind(world, boat, place)))) { delete o.homeOars; return true; }
  // Set away again, or the anchor weighed: under sail as before (pulling home along a coast is oarsHome's to end).
  if (o.oars && !o.homeOars) { o.oars = false; setSail(world, boat, o.plan); }
  return false;
}

function comeAlongside(world: World, boat: Vessel, o: BoatOfficer, env: Env): Said[] {
  const me = ours(world), T = me.ship, said: Said[] = [];
  // To a ship that lies fast in a stream he lays his course off up into it, under sail as under oars (T224).
  if (ridingToAnchor(me)) boat.crew.allowFor = streamAt(world, boat.ship);
  else delete boat.crew.allowFor;
  const { lee, shipTwa } = lying(world); // from the mean wind: a gust that veers must not move his marks
  const half = me.cls.hull.lwl / 2, beam = me.cls.hull.beam / 2;
  const marks = alongsideMarks(beam + boat.cls.hull.beam / 2, lee, shipTwa, o.wayIn);
  const { place, gate, track } = marks;
  o.wayIn = marks.way;
  const b = worldToBody(T, boat.ship);
  const way = toKnots(Math.abs(T.u)), busy = ropeBusy(world, boat.id);
  // Another boat in his place, and she not to be moved yet: he stands by, and nothing is said of the ship's way.
  if (busy) { o.standingOff = true; delete o.standingSince; }
  else if ((!o.standingOff || o.standingSince === undefined) && way > hooksOnAt(world) + ABOUT) {
    o.standingOff = true;
    o.standingSince = world.t;
    // Said as she lies: under our lee only when she is there (playtest 2026-12-11, twelve cables off; the corpus of A7). On the
    // night of the patrol lugger nobody aboard knows that she is coming off till she is seen.
    const at = whereSeen(world, boat);
    // At anchor her way through the water is the tide running past her, which no order takes off (the agent's UAT, 2026-12-19).
    const riding = ridingToAnchor(me);
    const again = o.standingSaid !== undefined && world.t - o.standingSaid < STANDING_AGAIN;
    const told = !again && !(world.patrol && at.where === "unseen");
    if (told) o.standingSaid = world.t;
    if (told && !wayAsked(world, boat.id)) said.push({ type: "BoatStandingOff", significance: 2, data: { ...named(world, boat.id), wayKn: way, most: hooksOnAt(world), ...(me.crew.speed && me.crew.speed.kn <= hooksOnAt(world) ? { coming: true } : {}), ...at, ...(riding ? { riding: true } : {}), ...(noRoomToLieTo(world) ? { sands: true } : {}) } });
  } else if (o.standingOff && !busy && way <= hooksOnAt(world) + ABOUT / 2) o.standingOff = false;

  const out = b.y * lee; // how far to leeward of the ship's centre line he is
  const off = Maths.hypot(b.x - place.x, b.y - place.y);
  const ranges = !o.standingOff && !ridingToAnchor(me) && !T.aground && me.crew.manoeuvre?.kind !== "heave-to" && toKnots(T.u) > RANGES_UP_AT;
  if (ranges) { o.runIn = false; delete o.missed; }
  else if (!o.runIn) o.runIn = Maths.hypot(b.x - gate.x, b.y - gate.y) < GATE_REACHED;
  // He has missed it, and goes round to the gate again: past his place, inside the line of her side, or driven off.
  else if ((b.x - place.x) * track.x + (b.y - place.y) * track.y > OVERSHOT || out < beam - 1 || off > RUN_IN + 30) { o.runIn = false; o.missed = true; }
  if (o.standingOff) o.runIn = false;
  // Making for the gate he keeps clear of her, for a boat tacking or turning under a ship's side is in her way:
  // to windward of her, he goes round her stern, well astern of it; close under her lee, or astern of her, he
  // bears away to leeward, toward the end of her the gate lies off, and comes up to the gate from there.
  const keepOut = Math.min(KEEP_OUT, lee * gate.y - 10);
  let aim = o.standingOff ? { x: -half, y: lee * STAND_BY }
    : o.runIn ? place
    : ranges && out >= 0 ? { x: 0, y: lee * (beam + RANGES_OUT) }
    : out < 0 && b.x > -(half + ROUND_STERN) ? { x: -(half + ROUND_STERN + 15), y: -lee * 15 }
    : out < keepOut && Maths.hypot(b.x, b.y) < KEEP_OUT_WITHIN ? { x: b.x + Math.sign(gate.x) * BEAR_AWAY, y: lee * (Math.max(out, 0) + BEAR_AWAY) }
    : gate;
  const mine = groundVelocity(boat.ship, streamAt(world, boat.ship)), hers = groundVelocity(T, streamAt(world, T));
  const ve = mine.east - hers.east, vn = mine.north - hers.north, over = Maths.hypot(ve, vn); // his way over hers
  // Looking ahead: would his way over hers take him into the box round her hull?
  const h = (T.heading * Math.PI) / 180;
  const vx = ve * Maths.sin(h) + vn * Maths.cos(h), vy = ve * Maths.cos(h) - vn * Maths.sin(h); // his way over hers, in her body axes
  let threat = false;
  for (let t = 0; t <= LOOK_AHEAD && !threat; t++) threat = Math.abs(b.x + vx * t) < half + BOX_FORE_AFT && Math.abs(b.y + vy * t) < beam + BOX_ABEAM;
  const toPlace = Maths.hypot(b.x - place.x, b.y - place.y);
  if (threat && o.runIn && over > Math.max(RUN_IN_WAY_LEAST, RUN_IN_TOO_FAST * wayFor(toPlace))) { o.runIn = false; o.missed = true; } // too fast to go on in
  const avoid = threat && !o.runIn;
  if (avoid) aim = out >= 0 ? { x: b.x, y: lee * (out + 100) } : { x: b.x - 100, y: b.y };
  let to = bodyToWorld(T, aim.x, aim.y);
  const dx = boat.ship.x - to.x, dy = boat.ship.y - to.y, r = Maths.hypot(dx, dy);
  const closing = r > 0 ? -(dx * ve + dy * vn) / r : 0;

  if ((o.runIn || ranges) && toPlace < HEAVE && out > beam + 1 && over < HEAVE_SPEED) {
    takeLine(world, boat, o.wayIn);
    return said;
  }

  // Running in, or standing by, he steers for where the mark will be when he reaches it: the ship is drifting.
  if (o.runIn || o.standingOff || ranges) {
    const lead = Math.min(LEAD_MOST, r / Math.max(closing, LEAD_SLOWEST));
    to = { x: to.x + hers.east * lead, y: to.y + hers.north * lead };
  }
  // On a coast, with ground between him and her, he goes round it (NB14).
  const round = world.coast && !avoid && !o.runIn ? wayRound(world, boat, o, to) : null;
  // To a ship riding to her anchor she pulls the last of it (T141).
  // With ground between them she pulls round it, and with the tide too strong to lie alongside she pulls up to stand
  // by (T218): her sails are struck, and left to sail she drifted, the pickup's cutter on to the rocks.
  if (pullsToRider(world, boat, o, bodyToWorld(T, place.x, place.y))) {
    if (round) { pull(world, boat, o, round, Infinity); return said; }
    if (o.standingOff) { pull(world, boat, o, to, r); return said; }
    const at = b.x > -(half + ROUND_STERN) && out < 0 ? { x: -(half + ROUND_STERN + 15), y: b.y } // up her weather side: back, and round her stern
      : b.x < -half && out < beam + 1 ? { x: -(half + 10), y: lee * (beam + 10) } // astern: her lee quarter, then up along the side
      : place;
    if (toPlace < HEAVE && out > beam + 1 && over < HEAVE_SPEED) { takeLine(world, boat, o.wayIn); return said; }
    pull(world, boat, o, bodyToWorld(T, at.x, at.y), toPlace);
    return said;
  }
  if (world.coast && !avoid && !o.runIn && !o.standingOff && oarsHome(world, boat, o, round ?? to, T)) {
    pull(world, boat, o, round ?? to, Infinity);
    return said;
  }
  // Running in he never tacks: headed off his place, he hugs the wind on the tack he is on, and the ship's drift
  // brings her down to him, or he passes her and goes round again.
  const side = norm180(env.wind.dir - boat.ship.heading) >= 0 ? 1 : -1;
  const headed = o.runIn && Math.abs(norm180(env.wind.dir - bearingTo(boat.ship, to))) < boat.crew.weatherliness.madeGoodTwa;
  if (boat.crew.manoeuvre) { /* a tack or wear in hand: let it finish */ }
  else if (avoid) keep(boat.crew, { kind: "course", heading: bearingTo(boat.ship, to) }); // the helm over, away from her: no tack
  else if (round) navigateTo(boat.crew, boat.ship, env, round, RETURN_LANE);
  else if (headed) keep(boat.crew, { kind: "wind", twa: side * boat.crew.weatherliness.closeHauledTwa });
  else navigateTo(boat.crew, boat.ship, env, to, Math.max(RETURN_LANE, RETURN_LANE_SHARE * r));
  // Slowing as he closes: the sheets fly whenever he has more way than the distance still to go allows. A boat
  // with her sheets flying loses her way slowly, so he begins before the gate. Standing by, the distance is to
  // his station; else to his place, by the gate if he has not made it.
  const left = o.runIn || o.standingOff || ranges ? r : Maths.hypot(b.x - gate.x, b.y - gate.y) + RUN_IN;
  sheets(boat, !avoid && (o.runIn || o.standingOff || ranges ? closing : over) > wayFor(left));
  return said;
}
