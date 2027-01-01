/**
 * Officers who notice (docs/design/officers-who-notice.md). The master watches how the ship is
 * sailing. When the course or the wind has changed and the sail no longer suits, he gives the
 * captain time to see to it himself, then asks.
 *
 * A finding is something an officer would notice, from the ship as he knows her: his own ship
 * exactly, the mean wind (not each gust), and the orders in force. Its clock starts at the latest
 * material change (the course or the wind's direction two points from where he last judged them,
 * a new point of sail, a change of force, a sail order completed), or when the finding first
 * appears if that is later. It must hold for its grace
 * period before he speaks.
 *
 * Every officer here is the competent baseline: he always notices what is real, never what is not,
 * and his judgement of sail is the master's (judgement.ts). Later, each officer's attributes will
 * lower this in specific places (the crew RPG, roadmap.md).
 */
import { ropesOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { sandChecks } from "./channel-sand.ts";
import { hisAffair, sternChecks } from "./shift-berth.ts";
import { struckLeftNear } from "./convoy.ts";
import { lightNow } from "./clarity.ts";
import { lightsShow } from "../weather/light.ts";
import { stayChecks } from "./wreck.ts";
import { causeOf } from "./balance.ts";
import { rouseSpares, shiftable } from "./spares.ts";
import { bendTimes, menToBend, sparesBelow, STILL_FACTOR } from "../crew/bending.ts";
import { foeOf, pressing } from "./pressing.ts";
import { nearestFoe, refitSeconds, refitWanted } from "./refit.ts";
import { broadsideAt, reachOf } from "./tactics.ts";
import { knownOf, spokenName } from "./known.ts";
import { goodWork } from "./gun-range.ts";
import { herBoatFacts } from "./her-boat.ts";
import { damageAloft } from "../crew/balance.ts";
import { untold } from "./damage.ts";
import { couldLie, stoppedOnPurpose } from "./fuller.ts";
import { ABOUT, boatOfficerOf, HAIL, hooksOnAt, ridingToAnchor, TOO_MUCH_WAY, whereSeen } from "./boat-officer.ts";
import { comingBackNow, NO_NEARER } from "./seeing-done.ts";
import { aimAbout, ANCHORS } from "./kept.ts";
import { judgedSpeech, type Due } from "./judged.ts";
import { boatName } from "./boats.ts";
import { freeIn, LONG_SCOPE_KN, tackleOf } from "./anchors.ts";
import { cableSlack, LEAST_WIND_KN, lies } from "./lay-back.ts";
import { GLASS, inSight, legible } from "./signals.ts";
import { leavingBoat, looksForHer, type BoatLeft } from "./leaving-boat.ts";
import { hookOnWhen, SAFE_WAY } from "../crew/boats.ts";
import { norm180, norm360, POINT } from "../core/angles.ts";
import { hauledFrom, isSet, presetArea, presetNames, presetPlan, presetSet, sectionName, spankerName } from "../ship/ship.ts";
import { abackStress } from "../sailing/rig-loads.ts";
import { TRIM_GROUPS, type TrimGroupId } from "../ship/types.ts";
import { envOf } from "./world.ts";
import { ABACK_TWA } from "./deck.ts";
import { NAUTICAL_MILE, CABLE, KNOT, toKnots } from "../core/units.ts";
import { BECALMED, beaufortForce, probableWaveHeight } from "../weather/beaufort.ts";
import { stormPlaces } from "../ship/storm.ts";
import { makeSail } from "../crew/master.ts";
import { chanceOfStaying } from "../crew/manoeuvres.ts";
import { answersHelm, chooseCourse, inIrons, MUCH_WEATHER_HELM } from "../crew/under-way.ts";
import { conOf } from "./con.ts";
import { heldSails } from "./sails-kept.ts";
import { reckoningSeed } from "./reckoning.ts";
import { sailsInHand } from "../crew/sail-handling.ts";
import type { Telemetry } from "../sailing/step.ts";
import type { OrderSpec, GameEvent } from "./types.ts";
import { designWindKn, judgeSail, presetWithin, recommendSail, withinStress, sailTerms, spareWounded, steeredTwa, type SailCeiling, type SailJudgement } from "./judgement.ts";
import { nameOfSails } from "../ship/groups.ts";
import { noticed, ofKind, specOf, type FindingKind, type Nature, type OfficerRole } from "./findings.ts";
import { forgetHisOrders, givesWay, lapse, PRIORITY, putAgain, saidOver, setAside, type Aside } from "./heard.ts";
import { leaveWanted } from "./kergoat-leave.ts";
import { answerChecks, goneChecks, lightsChecks, surfChecks, watchSurf } from "./surf-counsel.ts";
import { tellPlan, watchTomorrow } from "./night-signal.ts";
import { idleGunsChecks, wrongShipChecks } from "./wrong-ship.ts";
import { closingFoe, createLieutenant, lieutenantChecks, type LieutenantState } from "./lieutenant.ts";
import { FIGHTING_SAIL_WAIT, HALF_MILE } from "./fighting-sail.ts";
// orders.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { issueOrders } from "./orders.ts";
import { createMidshipman, signalChecks, type MidshipmanState } from "./midshipman.ts";
import type { Vessel, World } from "./world.ts";
import { ours } from "./world.ts";
import { atQuarters, enemiesInSight } from "./quarters.ts";
import { guideChecks } from "./channel-lead.ts";
import { outsideChecks } from "./channel-lie-outside.ts";
import { setChecks, standOffOrders } from "./channel-set.ts";
import { questionLine } from "./to-the-line.ts";
import { broadsideChecks } from "./field-broadside.ts";
import { byTheSands, noRoomToLieTo, paceChecks, sailsSet } from "./channel.ts";
import { letGoChecks, upInTheWind, WAY_TO_COME_UP } from "./round-up.ts";
import { questionRowing } from "./sweeps-moves.ts";
import { mooring, sailAtAnchorChecks } from "./moor.ts";
import { waypointChecks } from "./waypoints.ts";
import { courseAgainChecks, turnAgreed, turnDeclined } from "./course-again.ts";
import { FATIGUE_AFTER, SAILS_DRAWING_KN, sweepsOut, turnsAtAnchor, underSweeps } from "./sweeps.ts";
import { wantedOut } from "./firing.ts";
import { colours, nationOf, NATION_NAMES, type Nation } from "./colours.ts";
import type { GunSide, ShotKind } from "../ship/guns.ts";
import { streamAt } from "../coast/streams.ts";
import { anchorChecks, lyingFast } from "./anchor-watch.ts";
import { streamAgainst } from "./tide-set.ts";
import { standInChecks } from "./stand-in-offer.ts";
import { callChecks } from "./call-offer.ts";
import { boatsReadyChecks } from "./boats-ready.ts";
import { launchChecks } from "./launch-offer.ts";
import { idleChecks, seatsChecks } from "./seats.ts";
import { fourNextChecks } from "./before-light.ts";
import { closesAgain } from "./dodge.ts";
import { offing, pilotageChecks, standingInUnsure } from "./pilotage.ts";
import { pilotChecks } from "./pilot-counsel.ts";
import { noteCall } from "./pilots-word.ts";
import { enemyFireChecks } from "./enemy-fire.ts";

/** The kinds of finding, who speaks of each and what is at stake in it: one table, findings.ts. */
export { SIGNAL_KINDS } from "./findings.ts";
export type { FindingKind, Nature, OfficerRole } from "./findings.ts";
export type PointOfSail = "close-hauled" | "reaching" | "large" | "running";

/**
 * Seconds an officer gives the captain before he asks: the user's figures (2026-12-03). A check
 * may set its own (the first lieutenant's checks time themselves from the forecast).
 */
export const GRACE: Record<Nature, number> = { danger: 180, harm: 120, objective: 120, strain: 60, opportunity: 300 };

export interface Finding {
  kind: FindingKind;
  role: OfficerRole;
  nature: Nature;
  /** When it was first seen, unbroken since. */
  since: number;
  /** When he will ask, if nothing changes: the grace period from the later of `since` and the latest material change. */
  dueAt: number;
  /** The grace period that clock runs for (s). */
  grace: number;
  /** The facts behind his words (present/text.ts words them): the point of sail, the tack, the plan proposed. */
  facts: Record<string, string>;
  /** The order he would propose; null if he has none, and only mentions it (a `Remark`). */
  proposal: OrderSpec | null;
  /** What it is about, within its kind (matterOf): a no about one buoy or one sail plan is not a no about another. */
  matter?: string;
  /** How bad it is, 0 upward: a matter that has grown worse since he raised it may be raised again at once. */
  level?: number;
}

/**
 * When an officer may raise a matter again that the captain has not acted on (decisions.md,
 * 2026-12-04). The first time he waits `after` (s); each further time `factor` times as long, up
 * to `cap`. `after: Infinity` is once only. A matter that has grown worse (a higher `level`) may be
 * raised at once, whatever the wait. A matter gone for `forget` (s) is forgotten, and if it comes
 * back it is new. Discipline sets these: an officer reports, recommends, then obeys, and he
 * repeats himself only for the ship's safety.
 */
export interface Reask { after: number; factor: number; cap: number; forget: number }
export const REASK: Record<Nature, Reask> = {
  /** Danger to the ship: the reef ahead. */
  danger: { after: 120, factor: 2, cap: 480, forget: 600 },
  /** Harm to her sailing or her gear: studding sails forward of the beam, headed. */
  harm: { after: 600, factor: 2, cap: 1800, forget: 600 },
  /** The captain's own aims: the wrong hand, overstanding, the time allowed. */
  objective: { after: Infinity, factor: 1, cap: Infinity, forget: 300 },
  /** Strain on the spars. */
  strain: { after: 300, factor: 2, cap: 1200, forget: 600 },
  /** More sail she could carry. */
  opportunity: { after: 900, factor: 2, cap: 3600, forget: 1800 },
};

/** A matter he has raised: how often, when last and how bad it was then, and since when it has been gone. */
export interface Raised {
  kind: FindingKind;
  nature: Nature;
  raises: number;
  at: number;
  level: number;
  goneSince: number | null;
  /** The captain said he knows of it and means it: a longer wait, and only a greater worsening counts. */
  noted?: boolean;
  /** The captain said to say no more of it: never again while it lasts. */
  silenced?: boolean;
  /**
   * The captain said yes, at `at`: his order is given a minute (REASK_GAP) to take effect before the
   * matter may be raised again, and then it is raised as new (P9 matches: asked again the next moment,
   * the ship not yet turned).
   */
  accepted?: boolean;
  /** What he proposed then: while she is under it yet he does not ask for it again (`underItYet`). */
  did?: OrderSpec;
}

/**
 * The captain's answer to a question (command/replies.ts reads it from his words): yes; no;
 * noted ("I know it, I mean to pass close"); silence about this matter ("say no more of it");
 * silence about every matter of its kind ("don't trouble me with such things"), until he says
 * the officers may speak freely. None of them silences the officer of the watch's cry.
 */
export type ReplyKind = "yes" | "no" | "noted" | "silence" | "silence-kind";
export const REPLY_KINDS: ReplyKind[] = ["yes", "no", "noted", "silence", "silence-kind"];
/** After "noted": the wait is this many times as long, and the matter must grow this many levels worse. */
const NOTED_WAIT = 4, NOTED_LEVELS = 2;

/** What a finding is about within its kind: its object, else the plan proposed, else the tack. */
export const matterOf = (f: Pick<Finding, "kind" | "facts" | "matter">): string =>
  `${f.kind}|${f.matter ?? f.facts.object ?? f.facts.proposed ?? f.facts.tack ?? ""}`;

/** How long after he last raised it he may raise it again, if it has not grown worse (s). Infinity: not by time. */
export function reaskWait(r: Pick<Raised, "nature" | "raises" | "noted" | "silenced"> & { kind?: FindingKind }, inAction = false): number {
  if (r.silenced) return Infinity;
  // At quarters he says a thing once, unless it grows worse; only danger to the ship is said again (quarters.md).
  if (inAction && r.nature !== "danger") return Infinity;
  const p = (r.kind && specOf(r.kind).reask) || REASK[r.nature];
  return Math.min(p.cap, p.after * Maths.pow(p.factor, Math.max(0, r.raises - 1))) * (r.noted ? NOTED_WAIT : 1);
}

/** Never the same matter twice inside this (s), however fast it grows worse. */
export const REASK_GAP = 60;

/** Whether our ship is doing yet what an officer proposed and the captain agreed to: steering the course, lying hove to, or under the very order. */
function underItYet(world: World, did: OrderSpec): boolean {
  const { crew, order } = ours(world), helm = crew.helm.order;
  if (did.kind === "steer") {
    // The hands wearing or tacking her to that very course are at it (mission-1-newcomer.md: asked again a minute after the yes, in the middle of the wear).
    if (order?.status === "active" && order.spec.kind === "steer" && order.spec.heading === did.heading) return true;
    return helm.kind === "course" && Math.abs(norm180(helm.heading - did.heading)) < 1 && !(crew.manoeuvre && !crew.manoeuvre.done);
  }
  if (did.kind === "heave-to") return crew.manoeuvre?.kind === "heave-to";
  return order?.status === "active" && order.spec.kind === did.kind && JSON.stringify(order.spec) === JSON.stringify(did);
}

/**
 * He may raise this now: never raised, or grown worse, or the wait is over. Told yes, not while she is doing what he asked for: the first lieutenant asked
 * each minute whether to steer after the convoy, and she was steering after it (a captain who says yes to everything, 2026-12-28). A danger he
 * speaks of again if what would serve has changed.
 */
function mayRaise(world: World, f: Finding, t: number, inAction: boolean): boolean {
  const o = world.officers;
  if (o.silenced.includes(f.kind)) return false;
  const r = o.memory[matterOf(f)];
  if (!r) return true;
  if (r.silenced) return false;
  if (r.accepted) {
    if (t < r.at + REASK_GAP) return false;
    const same = f.nature !== "danger" || JSON.stringify(f.proposal) === JSON.stringify(r.did);
    return !(r.did && same && (f.level ?? 0) <= r.level && underItYet(world, r.did));
  }
  const worse = (f.level ?? 0) >= r.level + (r.noted ? NOTED_LEVELS : 1);
  return t >= r.at + reaskWait(r, inAction) || (worse && t >= r.at + REASK_GAP);
}

/**
 * Said, and nothing asked (T261, the user, 2026-12-28): that a ship will rake us, when the captain has been asked of her in this
 * fight and has not said yes. He holds on, and knows what it costs. A fight is one beat to quarters (`Quarters.rakes`).
 * So too after a yes, while his order to close brings her back under the fire (`closesAgain`); and when it is this ship or another (`either`).
 */
function onlySaid(world: World, f: Pick<Finding, "kind" | "matter" | "facts">): boolean {
  if (f.kind !== "rake-coming") return false;
  const had = ours(world).quarters?.rakes?.[f.matter ?? ""];
  return had === "asked" || !!f.facts.either || (had === "turned" && closesAgain(ours(world)));
}
/** Whether he puts it as a question: he has something to propose, and has not had his answer to it for good. */
export const puts = (world: World, f: Finding): boolean => !!f.proposal && !onlySaid(world, f);

/** A matter told and not taken up, that a judge may think worth saying again: not one the captain has said he knows of, or will hear no more of. */
function mayBeSaidAgain(o: Officers, f: Finding): boolean {
  const r = o.memory[matterOf(f)];
  return !!r && !r.accepted && !r.noted && !r.silenced && !o.silenced.includes(f.kind);
}
/** A finding come due, as a judge is given it (judged.ts). */
function dueOf(o: Officers, f: Finding): Due {
  const r = o.memory[matterOf(f)];
  return { role: f.role, kind: f.kind, nature: f.nature, facts: f.facts, proposal: f.proposal, matter: matterOf(f), raises: r?.raises ?? 0, ...(r ? { at: r.at, onceOnly: reaskWait(r) === Infinity } : {}) };
}

/** The matters he has raised: still present ones are kept, ones gone for long enough forgotten. */
function keepMemory(o: Officers, t: number): void {
  const present = new Set(o.findings.map(matterOf));
  for (const [key, r] of Object.entries(o.memory)) {
    if (present.has(key)) { r.goneSince = null; continue; }
    r.goneSince ??= t;
    if (t - r.goneSince >= (specOf(r.kind).forget ?? REASK[r.nature].forget)) delete o.memory[key];
  }
}

export interface Officers {
  /** The enemies whose fire the captain would not beat to quarters for, and whether she was on the ground when he last said so (lieutenant.ts). */
  noQuarters?: { by: string[]; aground: boolean };
  /** Where she lay when the boat now away on an errand went in (leaving-boat.ts). */
  boatLeft?: BoatLeft;
  /** Standing in unsure of her place (T206, pilotage.ts): his doubt when he last asked to sound his way in (m), and how often it has grown since. */
  unsure?: { doubt: number; level: number; /** The order he sounds in under, told yes (its id). */ sounding?: number };
  /** She was hove to by an order given since the level began, and lies so yet (T178 part 3, the master's offer to anchor). */
  hoveByOrder?: true;
  /** The course inside the wind that the master last questioned, and when. */
  notLain?: { course: number; at: number };
  /** Since when she has lain hove to, the manoeuvre done (anchor-watch.ts). */
  layToAt?: number;
  /** What he last made of the chart about her as a place to wait (anchor-watch.ts, every WAIT_LOOK): the land near, and open to the sea. */
  waitLook?: { t: number; near: boolean; open: boolean };
  /** False in a copy of the world sailed for par: nobody there to ask. */
  enabled: boolean;
  /** Each foe the officer of the quarters has said is within range, and the beat to quarters he said it in (K6d). */
  reachTold?: Record<string, number>;
  /** The latest material change, or the latest moment the crew was busy (no clock runs then). */
  changedAt: number;
  /** The latest change of course or wind, as opposed to of sail. */
  conditionsAt: number;
  /** When the captain last ordered a sail plan: under the same conditions it is his choice. */
  captainSailAt: number;
  /** The latest helm or sail order of ours seen in force, and when (T89: more sail asked again after a new order). */
  ordersSeen?: { id: number; at: number };
  /** When the first lieutenant last asked whether to hoist our own colours before firing (the-first-command.md): told no, he fires. */
  coloursAskedAt?: number;
  /** The course he last saw her steered on (deg true), and its point of sail; the mean wind's direction then. */
  course: number;
  windDir: number;
  pointOfSail: PointOfSail;
  /** The apparent wind angle (deg, unsigned) and the busiest spar's stress, smoothed over the gusts. */
  awa: number | null;
  stress: number | null;
  findings: Finding[];
  /** The question put to the captain and not yet answered: one at a time. */
  inquiry: Inquiry | null;
  /** Questions put aside unanswered for a graver one, to be put again (heard.ts). */
  aside?: Aside[];
  /** The last question dropped with no answer, and when (heard.ts). */
  lapsed?: Aside;
  /** The matters raised and not acted on, by matterOf: he does not repeat himself before REASK allows. */
  memory: Record<string, Raised>;
  /** Kinds of finding the captain will hear no more of, until he says the officers may speak freely. */
  silenced: FindingKind[];
  /** The captain's course order as the master first saw it, and whether she could lie it then: if not, she was never headed on it (under-way.md, U3). */
  courseLay: { order: number; inside: boolean } | null;
  /** Weather helm she carries (degrees of rudder turning her from the wind), smoothed over the yaws (U5). */
  weatherHelm: number | null;
  /**
   * The master's sail work by his judgement: under "all the sail she can carry", or under a plan the captain named, which
   * is then his ceiling (T160). When he last judged the sail (he judges again only after a material change); the plan
   * he last chose; the sails the captain has ordered singly, which he leaves as ordered.
   */
  carrying: {
    judgedAt: number; ceiling?: SailCeiling; plan?: string; held?: string[];
    /** A spar complained and he took sail in (T229): when, and the most of its rating he will strain any spar to until `until`. */
    eased?: { at: number; until: number; stress: number };
  } | null;
  /** The masts wounded and not fished when he last looked (T28): a change is new conditions for the sail. */
  wounded?: string;
  /** An enemy we chase beyond our guns (T185, chase.ts `watchLosing`): the least range yet (m) and when, and the range when the master said she can't be caught. */
  losing?: { vessel: string; least: number; at: number; told?: number };
  /** The same chase judged every half hour: the range as the half hour began; `told`, that we are no nearer her (chase.ts). */
  noNearer?: { vessel: string; range: number; at: number; told?: true };
  /** Whether she was at quarters when he last looked, and when the retreat was last beaten (T33). */
  quartered?: boolean;
  retreatAt?: number;
  /** The first lieutenant's reckoning and memory (lieutenant.ts). */
  lieutenant: LieutenantState;
  /** The lookout's and the signal midshipman's dealings with other vessels' hoists (midshipman.ts). */
  midshipman: MidshipmanState;
}

/** A question put to the captain: the finding as it stood when he asked. */
export interface Inquiry {
  kind: FindingKind;
  role: OfficerRole;
  nature: Nature;
  facts: Record<string, string>;
  proposal: OrderSpec;
  at: number;
  /** matterOf the finding. */
  matter: string;
  /**
   * A question about the captain's own orders (questionOrders): the orders as he gave them, carried
   * out on any answer but yes. Such a question belongs to no finding, and only an answer or another
   * order closes it.
   */
  orders?: OrderSpec[];
  /**
   * Offered in answer to the captain's own words ("prepare boarders", not at quarters), not raised
   * from a finding: it stands until he answers, gives another order, or it is done some other way.
   */
  offered?: true;
  /** How often it has been put aside unanswered for a graver one (heard.ts). */
  aside?: number;
}

/** Two points of a change in the course steered is a new situation. */
const COURSE_CHANGE = 2 * POINT - 1e-6;
/** Smoothing time for the apparent wind and the strain (s): longer than a gust, shorter than a grace. */
const SMOOTHING = 20;
/** Studding sails stop drawing with the apparent wind forward of this (deg); back abaft STUDDING_OFF to clear. */
const STUDDING_ON = 95, STUDDING_OFF = 100;
/** Sail taken in for a spar that complained: to this share of the strain, for this long (s); and if one complains again after this (s), again (ESTIMATES). */
const EASED_TO = 0.6, EASED_FOR = 1800, EASE_AGAIN = 240;
/** Pressed hard above this fraction of the busiest spar's rating; clear below PRESSED_OFF. */
const PRESSED_ON = 0.85, PRESSED_OFF = 0.8;
/** Near breaking: a level worse than pressed hard. */
const PRESSED_WORSE = 0.95;
/** Speed a larger plan must gain before he offers it (kn). */
const MORE_SAIL_GAIN = 0.5;
/** Flogging canvas: the master speaks a minute after he sees it, the danger being quick (working-the-sails.md, R6). */
const FLOGGING_GRACE = 60;
/** Flogging canvas at risk above this ratio of wind to its limit at the top of the force; clear below FLOGGING_OFF. */
const FLOGGING_ON = 1, FLOGGING_OFF = 0.97;
/** Under the standing order, seconds after a material change before he judges the sail afresh: she settles first. */
const SETTLE = 30;
/** The wind forward of this (degrees off her head), studding sails do her no good (T128). */
const ABEAM = 90;
/** Under the standing order, seconds the wind must keep abaft before he sets studding sails for it (T128, ESTIMATE). */
const STUDDING_SETTLE = 180;

export function createOfficers(world: World): Officers {
  const course = intendedCourse(world);
  return {
    enabled: true, changedAt: world.t, conditionsAt: world.t, captainSailAt: -Infinity,
    course, windDir: meanWindDir(world), pointOfSail: pointOfSailOf(Math.abs(steeredTwa(world)), ours(world).crew.weatherliness.closeHauledTwa, null),
    awa: null, stress: null, findings: [], inquiry: null, memory: {}, silenced: [], carrying: null, courseLay: null, weatherHelm: null,
    lieutenant: createLieutenant(world),
    midshipman: createMidshipman(),
  };
}

/** The heading he means her to steer: the helm order's, not each yaw of the ship. */
function intendedCourse(world: World): number {
  const helm = ours(world).crew.helm.order;
  if (helm.kind === "course") return helm.heading;
  if (helm.kind === "wind") return norm360(world.wind.meanDir + world.wind.veer - helm.twa);
  return ours(world).ship.heading;
}

/** The point of sail, kept until the course is clearly into the next one (3° either side of a boundary). */
function pointOfSailOf(absTwa: number, closeHauled: number, prev: PointOfSail | null): PointOfSail {
  const of = (a: number): PointOfSail => (a < closeHauled + POINT ? "close-hauled" : a < 112.5 ? "reaching" : a < 157.5 ? "large" : "running");
  if (prev && (of(absTwa - 3) === prev || of(absTwa + 3) === prev)) return prev;
  return of(absTwa);
}

/** A change of force is material at once; a shift of the wind's direction, like a course change, at two points. */
const FORCE_REPORTS = ["WindRising", "WindFalling"];

const meanWindDir = (world: World) => norm360(world.wind.meanDir + world.wind.veer);

/** Remembered as raised now, which is what keeps him from saying it again too soon (`mayRaise`). Its matter. */
function raised(o: Officers, f: Finding, t: number): string {
  const matter = matterOf(f), before = o.memory[matter];
  o.memory[matter] = { kind: f.kind, nature: f.nature, raises: before?.accepted ? 1 : (before?.raises ?? 0) + 1, at: t, level: f.level ?? 0, goneSince: null };
  return matter;
}

/** What he says of it, asking nothing. A word for the helm (`FindingSpec.helm`) stops a fast run. */
function remarked(world: World, f: Finding, t: number): GameEvent {
  raised(world.officers, f, t);
  noteCall(world, f);
  if (f.kind === "rake-coming" && f.facts.either) { // one answer for the two of them: he asks of neither again in this fight
    askedOnce(world, f);
    askedOnce(world, { kind: f.kind, matter: f.facts.eitherId });
  }
  return { t, type: "Remark", significance: specOf(f.kind).helm ? 2 : 1, data: { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts } };
}

/** Whether what an open question asks is still to be answered: its cause there yet, and the thing not done some other way. One about the captain's own orders stands until he answers it. */
export function stands(world: World, q: Inquiry): boolean {
  const o = world.officers, me = ours(world), m = me.crew.manoeuvre;
  if (!q.orders && !q.offered && !o.findings.some((f) => f.kind === q.kind)) return false;
  // Either of two enemies may rake us (T171, 4): his question is about the one, and goes with her.
  if (q.kind === "rake-coming" && !q.orders && !q.offered && !o.findings.some((f) => f.kind === "rake-coming" && matterOf(f) === q.matter)) return false;
  if (q.offered && q.kind === "to-quarters" && me.quarters) return false; // the drum has beaten
  if (q.offered && q.kind === "false-colours" && (q.facts.struck || q.facts.alarm) && colours(me) === nationOf(me)) return false; // ours hoisted by order
  if (q.offered && q.kind === "run-out" && q.proposal.kind === "guns" && wantedOut(me, q.proposal.side)) return false; // run out by order
  if (q.kind === "leave-aboard" && !leaveWanted(world)) return false; // answered (kergoat-leave.ts)
  if (q.kind === "way-on-for-boat" && wayNoMatter(world)) return false; // heaving to, the way off her, or the boat on her rope
  if (q.kind === "hook-on-with-way" && !waitingToHookOn(world)) return false; // hooked on, or the hoisting given up
  if (q.kind === "aback-strain" && !me.backing) return false; // the yards backed, or the order given up
  if (q.kind === "nothing-aback" && (m !== null || Math.abs(norm180(envOf(world).wind.dir - me.ship.heading)) <= ABACK_TWA)) return false; // rounding to, or the wind no longer aft
  return true;
}

/** One step of the officers' watch, after the world has stepped. Returns what they say: an `Inquiry`, or nothing. */
export function stepOfficers(world: World, events: GameEvent[], tel: Telemetry, dt: number): GameEvent[] {
  const o = world.officers;
  if (!o.enabled) return [];
  const t = world.t;
  const close = ours(world).crew.weatherliness.closeHauledTwa;

  const a = (k: number | null, x: number) => (k === null ? x : k + (x - k) * Math.min(1, dt / SMOOTHING));
  o.awa = a(o.awa, Math.abs(tel.awa));
  o.stress = a(o.stress, Math.max(0, ...Object.values(tel.sectionStress)));
  {
    const me = ours(world).ship, side = norm180(world.wind.meanDir + world.wind.veer - me.heading) >= 0 ? 1 : -1;
    o.weatherHelm = a(o.weatherHelm, -me.rudder * side);
  }

  // Material changes restart every clock.
  const course = intendedCourse(world);
  const twa = steeredTwa(world);
  const pos = pointOfSailOf(Math.abs(twa), close, o.pointOfSail);
  const windDir = meanWindDir(world);
  const newCourse = Math.abs(norm180(course - o.course)) >= COURSE_CHANGE || pos !== o.pointOfSail;
  const newWind = Math.abs(norm180(windDir - o.windDir)) >= COURSE_CHANGE || events.some((e) => FORCE_REPORTS.includes(e.type));
  // A mast wounded, or one fished, changes the sail he would carry (T28).
  const me = ours(world), hurt = Object.keys(me.ship.wounded ?? {}).filter((id) => !me.repairs?.fished?.includes(id)).sort().join(",");
  const newMast = hurt !== (o.wounded ?? "");
  o.wounded = hurt;
  // The captain's latest helm or sail order, kept after it is done (a course order steadied on is cleared from her).
  const latest = Math.max(me.order?.id ?? 0, me.sailOrder?.id ?? 0);
  if (latest > (o.ordersSeen?.id ?? 0)) o.ordersSeen = { id: latest, at: t };
  const newConditions = newCourse || newWind || newMast;
  if (newConditions) { o.course = course; o.pointOfSail = pos; o.windDir = windDir; }
  if (newConditions) o.conditionsAt = t;
  if (newConditions || events.some((e) => e.type === "SailPlanSet")) {
    o.changedAt = t;
    // A question about the sail no longer fits the situation. One about the course and the objectives
    // does: a wind shift or a sail set does not change them.
    // Nor does it make flogging canvas safe: that question closes when the canvas is.
    if (o.inquiry && !o.inquiry.orders && specOf(o.inquiry.kind).closedBy === "conditions") lapse(world);
  }
  // Nothing is raised while sail is being made or taken in, or in stays: the clock waits.
  const m = ours(world).crew.manoeuvre;
  if (ours(world).crew.sails.plan !== null || (m !== null && !m.done)) o.changedAt = t;

  const said: GameEvent[] = [...sparesSentUp(world), ...reachReports(world), ...watchSurf(world), ...watchTomorrow(world), ...tellPlan(world)];
  // Under "all the sail she can carry" the master shifts sail himself, once something material has changed and the
  // sail work in hand is done. One plan he does not let the hands finish: studding sails going up with the wind come
  // forward of the beam (T128: they went on going up for five minutes after "full and by"); he judges again half a
  // minute after the change, against the plan being made. Not in stays.
  const plan = ours(world).crew.sails.plan, busy = plan !== null || (m !== null && !m.done);
  const studdingForward = plan !== null && Math.abs(twa) < ABEAM
    && ours(world).cls.sails.some((x) => x.studding && plan[x.id]?.stage === "set");
  const settled = studdingForward ? !(m !== null && !m.done) && t >= o.conditionsAt + SETTLE : !busy && t >= o.changedAt + SETTLE;
  // A spar complains while he has the sails (T229, the user's topgallant mast), and goes on straining: he takes sail in, and does not only say
  // that he is afraid for it. Not with the hands already at the sails: work in hand, the captain's or his own, is finished first (T6's raking pass).
  const complains = Object.values(world.watch.overpressed).some(Boolean);
  if (carryingSail(world) && o.carrying && complains && !busy && o.stress! > PRESSED_OFF && !(o.carrying.eased && t < o.carrying.eased.at + EASE_AGAIN)) {
    const shift = shiftSail(world, { ease: true });
    o.carrying.judgedAt = t;
    if (shift && shift !== "later") said.push({ t, type: "SailShifted", significance: 1, data: { role: "master", ...shift, pointOfSail: pos } });
  } else if (carryingSail(world) && o.carrying && m?.kind !== "heave-to" && o.conditionsAt > o.carrying.judgedAt && settled) {
    const shift = shiftSail(world, { studdingAfter: o.conditionsAt + STUDDING_SETTLE });
    if (shift !== "later") o.carrying.judgedAt = t;
    if (shift && shift !== "later") said.push({ t, type: "SailShifted", significance: 1, data: { role: "master", ...shift, pointOfSail: pos } });
  }

  // Hove to, she is stopped on purpose: nothing about her sailing to notice. The first lieutenant
  // still minds the objectives: the clock may be running.
  // At quarters the captain's fighting sail is his own choice: more sail she could carry is not raised.
  // Nor with a boat in the tackles, lying alongside on her boat rope, or recalled and coming back: she is stopped on purpose.
  // Nor jogging under short sail till it is light, with nobody seen yet (picket.ts).
  const inAction = atQuarters(world) || (!!world.picket && !knownOf(ours(world), world.picket.her));
  // Nor laid aback to stop her, nor with every sail spilled by order: she is slowed on purpose.
  // Nor waiting to let go an anchor as soon as its cable is bent, or for a slipped cable's end (T247): sail made would carry her off it.
  const stopped = !!ours(world).stopping || !!aimAbout(world, ANCHORS) || tackleOf(ours(world)).some((a) => a.work?.kind === "recover") || TRIM_GROUPS.every((g) => ours(world).ship.trim[g].mode === "luff");
  const boatsOut = !!ours(world).boats.work || ropesOf(ours(world)).length > 0 || world.ships.slice(1).some((v) => boatOfficerOf(v)?.duty === "returning")
    || !!world.kept?.some((a) => a.want === "alongside"); // recalled, and not yet answering (T247): more sail would take us from her
  // At anchor or aground she is not sailing: nothing of her sail or her course, only the anchor watch (anchor-watch.ts).
  const fast = lyingFast(ours(world));
  const seen = [...(m?.kind === "heave-to" || fast || upInTheWind(ours(world)) ? [] : checks(world, twa)), ...canvasChecks(world, tel), ...lieutenantChecks(world, events), ...signalChecks(world), ...(upInTheWind(ours(world)) ? [] : ironsChecks(world)), ...boatChecks(world), ...surfChecks(world), ...goneChecks(world), ...answerChecks(world), ...lightsChecks(world),
    ...sternChecks(world), ...broadsideChecks(world), ...letGoChecks(world), ...sailAtAnchorChecks(world), ...paceChecks(world), ...waypointChecks(world), ...courseAgainChecks(world), ...guideChecks(world), ...boatsReadyChecks(world), ...launchChecks(world), ...seatsChecks(world), ...idleChecks(world), ...fourNextChecks(world), ...sandChecks(world), ...outsideChecks(world), ...setChecks(world), ...spareChecks(world), ...sparesUpChecks(world), ...sparesAloftChecks(world), ...stormChecks(world), ...refitChecks(world), ...castChecks(world), ...(stopped || boatsOut || fast || upInTheWind(ours(world)) ? [] : handlingChecks(world)), ...stayChecks(world), ...anchorChecks(world), ...standInChecks(world), ...callChecks(world), ...pilotageChecks(world), ...pilotChecks(world), ...enemyFireChecks(world), ...wrongShipChecks(world), ...idleGunsChecks(world), ...sweepsChecks(world, stopped || boatsOut || fast || m?.kind === "heave-to")]
    .filter((f) => !hisAffair(world, f.kind)) // her berth being shifted
    .filter((f) => !((inAction || boatsOut || stopped) && f.nature === "opportunity"));
  o.findings = seen.map(({ due, notBefore, grace: own, ...f }) => {
    const since = o.findings.find((x) => x.kind === f.kind)?.since ?? t;
    const grace = own ?? GRACE[f.nature];
    if (due !== undefined) return { ...f, since, grace: Math.max(0, due - since), dueAt: due };
    return { ...f, since, grace, dueAt: Math.max(notBefore ?? -Infinity, Math.max(since, o.changedAt) + grace) };
  });
  keepMemory(o, t);
  // A question whose cause has gone (the captain saw to it himself) is dropped unasked-for.
  if (o.inquiry && !stands(world, o.inquiry)) lapse(world);
  // Asked to haul up the courses and given no answer (T137, Q6, the user's interview, 2026-12-20): two minutes on, with
  // the enemy closing inside half a mile, the master does it himself, as the captain's yes would, and says so.
  if (o.inquiry?.kind === "fighting-sail" && t - o.inquiry.at >= FIGHTING_SAIL_WAIT && (closingFoe(world)?.range ?? Infinity) <= HALF_MILE) {
    const { facts } = o.inquiry;
    const specs = answerQuestion(world, "yes");
    if (specs?.length) issueOrders(world, specs);
    if (o.carrying?.ceiling?.name === "fighting sail") o.carrying.ceiling.own = true;
    said.push({ t, type: "FightingSailTaken", significance: 2, data: { role: "master", fore: facts.fore ?? "no", light: facts.light ?? "no" } });
  }
  const due = o.findings
    // The captain below wounded (--nerve): what an officer would propose is the first lieutenant's to decide, not put to him.
    .filter((f) => t >= f.dueAt && mayRaise(world, f, t, inAction) && !(world.wounded && puts(world, f)))
    .sort((p, q) => PRIORITY[p.nature] - PRIORITY[q.nature] || Number(!!specOf(q.kind).presses) - Number(!!specOf(p.kind).presses) || Number(p.kind === "lights-showing") - Number(q.kind === "lights-showing"));
  // With a question open: what matters more takes its place, what asks nothing is said over it, and the rest waits (heard.ts). Only what he may raise now: one he was told no
  // about would close the question and leave it to be asked afresh the next step, and the next (T115: the prize's offer asked 899 times in twenty minutes).
  // And the ground, a danger grown worse, is put again over his own unanswered question of it: he had said twenty minutes, and nothing after, till she was in seven feet of water (played on the page, 2026-12-29).
  const open = o.inquiry, worse = (x: Finding) => x.kind === open!.kind && x.nature === "danger" && specOf(x.kind).about === "pilotage" && (x.level ?? 0) > (o.memory[open!.matter]?.level ?? 0);
  const over = open ? due.find((x) => puts(world, x) && (givesWay(open, x) || worse(x))) : undefined;
  if (open && !over) {
    const word = due.find((x) => !puts(world, x) && saidOver(open, x));
    return word ? [...said, remarked(world, word, t)] : said;
  }
  if (over && over.kind !== open!.kind) setAside(world);
  // That there is nothing to do is said last, when no other question is due or soon will be (call-offer.ts).
  let f = over ?? due.find((x) => x.kind !== "call-offered") ?? due[0];
  if (world.judging && !over) { // put to a judge (judged.ts; T247, A7)
    const told = o.findings.filter((x) => t >= x.dueAt && x.proposal && !world.wounded && !inAction && !due.includes(x) && mayBeSaidAgain(o, x));
    const ordered = f ? [f, ...due.filter((x) => x !== f)] : [];
    const pick = judgedSpeech(world, ordered.map((x) => dueOf(o, x)), told.map((x) => dueOf(o, x)));
    f = [...ordered, ...told].find((x) => matterOf(x) === pick);
  }
  const again = putAgain(world, f);
  if (again) return [...said, { t, type: "Inquiry", significance: specOf(again.kind).stops === false ? 1 : 2, data: { kind: again.kind, role: again.role, nature: again.nature, facts: again.facts, proposal: again.proposal } }];
  if (!f || (f.kind === "call-offered" && o.findings.some((x) => x !== f && x.proposal && x.dueAt <= t + SOON && mayRaise(world, x, t, inAction)))) return said;
  // Nothing to propose: he mentions it, and asks nothing.
  if (!puts(world, f)) return [...said, remarked(world, f, t)];
  const matter = raised(o, f, t);
  o.inquiry = { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal!, at: t, matter };
  if (o.aside) o.aside = o.aside.filter((a) => a.q.matter !== matter);
  delete o.lapsed;
  askedOnce(world, f);
  const asks: GameEvent = { t, type: "Inquiry", significance: specOf(f.kind).stops === false ? 1 : 2, data: { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal } };
  // The master's offer to anchor in the open (T178 part 3): the first lieutenant would have the cable buoyed. Yes does both.
  return [...said, asks, ...(f.kind === "anchor-to-wait" && f.facts.open ? [{ t, type: "BuoyAdvised", significance: 1, data: {} } as GameEvent] : [])];
}

/**
 * The captain asks the master what he would advise (under-way.md, U6). The question already put to
 * the captain stands, whoever put it; otherwise the master's own matter that matters most, asked now
 * without waiting out its grace, as though it had come due; otherwise null: he has nothing to advise. (A pilot aboard, his
 * matters are among them, and he answers for them.)
 */
export function adviseCaptain(world: World): Inquiry | null {
  const o = world.officers, t = world.t;
  if (o.inquiry) return o.inquiry;
  const f = o.findings.filter((x) => (x.role === "master" || x.role === "pilot") && x.proposal).sort((p, q) => PRIORITY[p.nature] - PRIORITY[q.nature])[0];
  if (!f?.proposal) return null;
  const matter = matterOf(f), before = o.memory[matter];
  o.memory[matter] = { kind: f.kind, nature: f.nature, raises: (before?.raises ?? 0) + 1, at: t, level: f.level ?? 0, goneSince: null };
  o.inquiry = { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal, at: t, matter };
  askedOnce(world, f);
  return o.inquiry;
}

/** The master shifts sail by his own judgement: under "all she'll bear", or under a plan the captain named (T160). */
const carryingSail = (world: World) => { const w = conOf(world).sailWork; return w === "carry-sail" || w === "plan"; };

/** The captain orders all the sail she can carry: the master sets what he judges best now. */
export function startCarrying(world: World): void {
  world.officers.carrying = { judgedAt: world.t };
  shiftSail(world);
}

/**
 * Set the master's judgement of sail, if it is not set already. Returns the change, or null; or "later" when it would
 * set studding sails before `studdingAfter` (T128: he does not send the topmen aloft with the booms for a short board).
 */
function shiftSail(world: World, opts: { studdingAfter?: number; ease?: true } = {}): { from: string | null; to: string; smaller: boolean; spare?: string } | "later" | null {
  // No sail at all, by the captain's order: there is nothing under it for him to choose (2026-12-26: he set the storm staysails five minutes after "take in all sail").
  const under = world.officers.carrying?.ceiling;
  if (under && Object.keys(under.allowed).length === 0) return null;
  const free = recommendSail(world);
  // The plan the hands are making, if they are making one by name; else the plan she is under.
  const crew = ours(world).crew, cls = ours(world).cls, c = world.officers.carrying;
  // Under the captain's plan, from the plan he last chose: the sails the captain holds singly make her plan no preset.
  const from = c?.ceiling && c.plan ? c.plan : crew.sails.plan !== null && crew.sails.target !== null ? crew.sails.target : presetSet(ours(world).ship, cls);
  // His table names less than she is under: he goes by it. If it called this plan safe and a spar complains for all that, he takes the
  // table for too bold today, and eases her well under it for a while.
  const now = free.plans.find((p) => p.preset === from), less = free.plans.find((p) => p.preset === free.preset)!;
  if (opts.ease && c) c.eased = { at: world.t, ...(now && less.area < now.area ? { until: world.t, stress: Infinity } : { until: world.t + EASED_FOR, stress: EASED_TO * (now?.maxStress ?? free.maxStress) }) };
  // He will not himself carry what he would warn the captain of (PRESSED_ON): his table is of a steady wind, and she has gusts, and
  // is slow to gather way before the wind. A plan the captain named is carried as he named it, till a spar complains.
  const most = c?.eased && world.t < c.eased.until ? c.eased.stress : c?.ceiling ? Infinity : PRESSED_ON;
  const j = withinStress(free, most);
  if (from === j.preset) return null;
  const studding = (p: string | null) => p !== null && cls.sails.some((x) => x.studding && presetPlan(cls, p)[x.id]?.set);
  if (opts.studdingAfter !== undefined && world.t < opts.studdingAfter && studding(j.preset) && !studding(from)) return "later";
  const area = (p: string | null) => (p === null ? Infinity : j.plans.find((x) => x.preset === p)?.area ?? Infinity);
  makeSail(ours(world).crew, ours(world).ship, ours(world).cls, j.preset, toKnots(world.wind.meanSpeed), heldSails(world));
  if (c?.ceiling) c.plan = j.preset;
  const smaller = area(j.preset) < area(from), spare = smaller ? sparedMast(world, j.preset) : null;
  return { from, to: j.preset, smaller, ...(spare ? { spare } : {}) };
}

/**
 * The wounded mast that makes him shorten to `to`, when the wind alone would let her carry more (T81, 8: "She'll not
 * bear more with the wind on the quarter" in force 3, when it was the wounded mainmast). Null when the wind is cause.
 */
function sparedMast(world: World, to: string): string | null {
  const v = ours(world), { cls, ship } = v;
  if (!spareWounded(v, toKnots(world.wind.meanSpeed), steeredTwa(world))) return null;
  const terms = sailTerms(world);
  const names = presetNames(cls).filter((p) => !terms || presetWithin(cls, p, terms));
  const free = judgeSail(cls, { windKn: toKnots(world.wind.meanSpeed), twa: steeredTwa(world), closeHauledTwa: v.crew.weatherliness.closeHauledTwa, ...(terms ? { allowed: names } : {}) });
  if (presetArea(cls, free.preset) <= presetArea(cls, to)) return null;
  const fished = v.repairs?.fished ?? [];
  const mast = Object.keys(ship.wounded ?? {}).filter((id) => !fished.includes(id)).map((id) => cls.sections.find((x) => x.id === id)?.mast).find(Boolean);
  return mast ?? null;
}

/**
 * The captain answers the question put to him (true is yes, false no). Yes: the officer's
 * proposal, for the caller to issue as the captain's order, and the matter is closed. Otherwise
 * nothing, and the officer lets it be as the reply allows (ReplyKind, REASK). Either way the
 * question is closed.
 */
export function answerInquiry(world: World, reply: boolean | ReplyKind): OrderSpec | null {
  return answerQuestion(world, reply)?.[0] ?? null;
}

/**
 * As answerInquiry, with every order the answer calls for. To a question about the captain's own
 * orders (questionOrders), yes is the officer's proposal in place of the first of them, and any
 * other answer is the orders as the captain gave them.
 */
export function answerQuestion(world: World, reply: boolean | ReplyKind): OrderSpec[] | null {
  const o = world.officers, q = o.inquiry;
  const kind: ReplyKind = reply === true ? "yes" : reply === false ? "no" : reply;
  o.inquiry = null;
  delete o.lapsed;
  if (!q) return null;
  const r = o.memory[q.matter];
  if (kind === "yes") {
    if (sails(q.proposal)) forgetHisOrders(world);
    turnAgreed(world, q);
    const rakes = ours(world).quarters?.rakes;
    if (q.kind === "rake-coming" && rakes && q.proposal.kind === "steer" && q.proposal.rake) rakes[q.proposal.rake] = "turned";
    o.memory[q.matter] = { kind: q.kind, nature: specOf(q.kind).nature, level: 0, raises: 0, ...r, goneSince: null, at: world.t, accepted: true, did: q.proposal };
    // An officer's offer to work a sail, taken, keeps any station he holds (21's nerve playtest, 2026-12-19).
    const proposal: OrderSpec = q.proposal.kind === "handle-sail" ? { ...q.proposal, byOfficer: true } : q.proposal;
    if (q.kind === "set-to-leeward") return standOffOrders(world, proposal);
    return [proposal, ...(q.orders?.slice(1) ?? [])];
  }
  turnDeclined(world, q);
  if (world.judging) world.judging.refused = { kind: q.kind, at: world.t };
  // Told no to making for the place, he leaves her to the captain, and the first lieutenant's reminder of it comes by the hour.
  if (q.kind === "stand-in-offered" && world.levelOrders) world.levelOrders.toward = true;
  if (q.kind === "to-quarters" && q.facts.by) o.noQuarters = { by: [...(o.noQuarters?.by ?? []), q.facts.by], aground: !!ours(world).ship.aground };
  // He is answered on it as it stands now: the shoal nearer than when he spoke, he asked again in the same second as the no (a newcomer's play, 2026-12-30).
  if (r) r.level = Math.max(r.level, o.findings.find((f) => matterOf(f) === q.matter)?.level ?? 0);
  if (r && kind === "noted") r.noted = true;
  if (r && kind === "silence") r.silenced = true;
  if (kind === "silence-kind" && !o.silenced.includes(q.kind)) o.silenced.push(q.kind);
  return q.orders ?? null;
}

/**
 * The master hears the captain's orders before they are put in hand, and questions a tack he
 * judges she will not stay through (out-of-irons.md, the user's input): "I think we'll end up in
 * irons if we tack now." He judges it from the mean wind, allowing for its gusts and shifts
 * (chanceOfStaying, ten tries). A tack she will more likely stay through than not, but that he
 * cannot promise, he lets go ahead and says so (the-first-command.md, "Missing stays"): "I can't
 * promise she'll stay, sir, in this swell."
 * Returns the question, now open; or his doubt, a Remark to be said as the orders are carried out;
 * or null. Neither is said of a tack the captain has insisted on, nor while a manoeuvre is in hand,
 * nor once he has been told not to.
 */
/** How many times the master sails a tack the captain orders through in his head (chanceOfStaying). */
const TACK_TRIES = 10;
/**
 * Below this chance he cannot promise she will stay, and says so. Judged in ten tries, it is two
 * misses or more: in a heavy swell, tacks he judged at 0.8 or 0.9 missed about one in four, and
 * those he judged certain about one in eight (the-first-command.md, "Missing stays").
 */
const DOUBT_BELOW = 0.85;
/** A sea this many times the height the wind would raise is a swell left by other weather (a head sea that stops her). */
const SWELL_OVER = 2, SWELL_LEAST = 1.5;
const LIGHT_AIR_KN = 7, LITTLE_WAY_KN = 2;

/**
 * What tells most against her staying, as the master would name it: little way on her, a swell that
 * will stop her, or a light air. Empty when it is none of these, only the wind's flukes.
 */
function stayingAgainst(world: World): "way" | "sea" | "light" | "" {
  const kn = toKnots(world.wind.meanSpeed), h = world.sea.waveHeight;
  if (toKnots(ours(world).ship.u) < LITTLE_WAY_KN) return "way";
  if (h >= SWELL_LEAST && h > SWELL_OVER * probableWaveHeight(kn)) return "sea";
  return kn < LIGHT_AIR_KN ? "light" : "";
}

/** What chance he gives her of staying, put about as she is. It draws nothing from the world's dice. */
function stayingChance(world: World): number {
  const v = ours(world), env = { wind: { dir: meanWindDir(world), speed: world.wind.meanSpeed }, waveHeight: world.sea.waveHeight, current: streamAt(world, v.ship) };
  return chanceOfStaying(v.ship, v.crew.helm, v.cls, env, v.crew.weatherliness.closeHauledTwa, reckoningSeed(world), v.crew.boat, { wind: world.wind.params, samples: TACK_TRIES });
}
/** "Can we tack at this speed?": as he would judge the order. */
export const wouldStay = (world: World): "yes" | "doubt" | "no" => { const chance = stayingChance(world); return chance >= DOUBT_BELOW ? "yes" : chance >= 0.5 ? "doubt" : "no"; };

export function questionOrders(world: World, specs: OrderSpec[]): GameEvent | null {
  const o = world.officers, first = specs[0], v = ours(world);
  if (specs.length === 1 && turnsAtAnchor(v, first)) return null; // the sweeps turn her where she lies
  const riding = first ? questionAtAnchor(world, first, specs) : null;
  if (riding) return riding;
  const line = questionLine(world, specs);
  if (line) return line;
  const row = questionRowing(world, specs);
  if (row) return row;
  if (first?.kind === "steer") return questionCourse(world, first, specs);
  if (!o.enabled || first?.kind !== "tack" || first.regardless || o.silenced.includes("will-miss-stays")) return null;
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return null;
  const chance = stayingChance(world);
  if (chance >= DOUBT_BELOW) return null;
  const facts = { chance: chance.toFixed(1), way: toKnots(v.ship.u) < 2 ? "little" : "some" };
  const his = ofKind("will-miss-stays");
  if (chance >= 0.5) return { t: world.t, type: "Remark", significance: 1, data: { ...his, facts: { ...facts, doubt: "yes", why: stayingAgainst(world) } } };
  const proposal: OrderSpec = { kind: "wear" };
  o.inquiry = {
    ...his, facts, proposal, at: world.t, matter: matterOf({ kind: his.kind, facts }),
    orders: [{ kind: "tack", regardless: true }, ...specs.slice(1)],
  };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/** The orders that would sail her somewhere (T93, item 4; T223). Named sails set, taken in, filled or backed are work done at anchor. */
const SAILS_HER: ReadonlySet<OrderSpec["kind"]> = new Set<OrderSpec["kind"]>(["steer", "full-and-by", "tack", "wear", "heave-to", "refit", "make-for", "chase", "sail-course", "round",
  "beat-to", "bring-to", "keep-station", "match-course", "lay-aboard", "keep-speed", "carry-sail"]);
export const sails = (x: OrderSpec): boolean => (x.kind === "make-sail" ? x.preset !== "bare poles" : SAILS_HER.has(x.kind));

/** A speed asked for at anchor of no more than this (kn) is a little way wanted on her, not a passage. ESTIMATE. */
const SLOW_KN = 2;

/** The anchors she rides to, none being weighed or its cable slipped: she is leaving those already. */
const ridingTo = (v: Vessel) => tackleOf(v).filter((a) => a.where === "down" && !a.lead && !(a.work?.kind === "heave" && a.work.weigh) && a.work?.kind !== "slip");

/**
 * Sail or helm ordered while she rides to an anchor (T93, item 4; the user's UAT: topsails set and a course steered
 * with the anchor down, and nobody said a word): the master says so and offers to weigh first. Yes weighs, the orders
 * waiting on it (`weighThen`); any other answer leaves her at anchor, but that sail ordered is set (session.ts). It is no
 * warning but the answer to the order (T223, the user: "Explain and offer to weigh (or buoy)"), so it is the same however
 * often the order is given, and is not silenced. A slow speed while her cable is slack is taken for the captain's wish to
 * draw it taut (the user, the same day): he offers to lay her back on it. Not aground, nor of an anchor laid out to heave on.
 */
function questionAtAnchor(world: World, first: OrderSpec, specs: OrderSpec[]): GameEvent | null {
  const o = world.officers, v = ours(world);
  if (!o.enabled || v.ship.aground || !sails(first)) return null;
  const down = ridingTo(v);
  // Her cable being slipped already: the course or sail is given again the moment she is free (anchors.ts).
  if (!down.length && tackleOf(v).some((a) => a.work?.kind === "slip")) v.afterWeigh = specs;
  if (!down.length) return null;
  const slack = down.every(cableSlack), slow = first.kind === "keep-speed" && first.kn <= SLOW_KN;
  const back = slack && slow && !v.layingBack && !v.comingTo && toKnots(world.wind.meanSpeed) >= LEAST_WIND_KN;
  const lie = lies(world, v);
  const facts: Record<string, string> = back ? { back: "yes", ...(toKnots(world.wind.meanSpeed) < LONG_SCOPE_KN ? { sail: "yes" } : {}) } : {
    minutes: String(Math.max(1, Math.round(Math.max(...down.map((a) => freeIn(world, a))) / 60))),
    ...(v.layingBack ? { laying: "yes" } : {}), ...(slack ? { slack: "yes" } : {}), ...(lie ? { lies: lie } : {}), ...(slow ? { slow: "yes" } : {}),
    ...(down.every((a) => a.buoyed) ? { buoyed: "yes" } : {}),
  };
  const his = ofKind("riding-sail"), proposal: OrderSpec = { kind: "anchor", deck: { kind: "anchor", what: back ? "lay-back" : "weigh" } };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: matterOf({ kind: his.kind, facts }), orders: specs };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/** So long after he questioned a course (s), the same ordered again is the captain's answer to him. */
const SAID_AGAIN = 300;
/** The course he has lately questioned, or has taken for the nearest she will lie, ordered again. */
function orderedAgain(world: World, heading: number): boolean {
  const q = world.officers.notLain, now = ours(world).order, taken = now?.status === "active" && now.spec.kind === "full-and-by" ? now.spec.wanted : undefined;
  return [q && world.t - q.at <= SAID_AGAIN ? q.course : undefined, taken].some((c) => c !== undefined && Math.abs(norm180(c - heading)) < 1);
}
/** Her sail is off her, or coming off at the captain's word, and she has way enough to be steered up to a course inside the wind. */
export function headsUp(world: World, heading: number): boolean {
  const v = ours(world), sail = v.sailOrder?.spec, off = Math.abs(norm180(meanWindDir(world) - heading));
  return off < couldLie(v) && (!sailsSet(v) || (sail?.kind === "make-sail" && sail.preset === "bare poles")) && v.ship.u >= WAY_TO_COME_UP && !v.ship.aground && !v.crew.moored && !underSweeps(v);
}
/** A course inside the wind, steered under sail or with what way she has: her way will be off her there. */
export function insideTheWind(world: World, heading: number): boolean {
  const v = ours(world);
  return !underSweeps(v) && !v.crew.moored && !v.ship.aground && Math.abs(norm180(meanWindDir(world) - heading)) < couldLie(v);
}

/**
 * A course ordered inside the closest she will lie (under-way.md, U4): the master names the nearest she
 * will go and offers it, full and by on that tack. Yes gives that; any other answer, or the same course again, steers the course
 * as ordered, and he does not ask again of it. Judged in the mean wind.
 */
function questionCourse(world: World, first: Extract<OrderSpec, { kind: "steer" }>, specs: OrderSpec[]): GameEvent | null {
  const o = world.officers, v = ours(world);
  // In the middle of a tack too (T226, the user's UAT): the wind is where it is, whatever the hands are about.
  if (!o.enabled || first.regardless || o.silenced.includes("cannot-lie")) return null;
  if (underSweeps(v)) return null; // pulled and not sailed, she goes where she is pointed
  const close = v.crew.weatherliness.closeHauledTwa, wind = meanWindDir(world);
  const off = norm180(wind - first.heading);
  if (Math.abs(off) >= couldLie(v)) return null; // one she could lie he steers, with a warning if her sail asks for more (fuller.ts)
  // With the way she has on her, and no sail to lie by, he means her head to go there. And ordered again over the question, he has heard the master, and means it (the user, 2026-12-31: "west", three times, and three times refused).
  if (headsUp(world, first.heading) || orderedAgain(world, first.heading)) return null;
  const side = off > 0 || (off === 0 && norm180(wind - v.ship.heading) >= 0) ? 1 : -1;
  const tack = side > 0 ? "starboard" : "larboard";
  const facts = { course: String(first.heading), nearest: String(norm360(wind - side * close)), tack, ahead: Math.abs(off) < POINT ? "yes" : "no" };
  // The distance he gave is kept, full and by (T266); an offing is the master's own, on the course he chose for it.
  const proposal: OrderSpec = { kind: "full-and-by", tack, ...(first.distanceNm !== undefined && !first.seaward ? { distanceNm: first.distanceNm } : {}) };
  const his = ofKind("cannot-lie");
  o.notLain = { course: first.heading, at: world.t };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: matterOf({ kind: his.kind, facts }), orders: [{ ...first, regardless: true }, ...specs.slice(1)] };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/**
 * A course ordered inside the wind that rounds to the nearest she will lie (T91, fault 23): the master takes it as full
 * and by on that tack without asking, the course refused being the course he would offer. The orders as they stand
 * otherwise. Judged as questionCourse judges, in the mean wind. Close by the pilot's sands he does so for any course inside the wind but dead into it, and says
 * so: asked, she ran on by the old course while the question stood, and was on the bank before it was answered (scripts/channel-nights.ts, 2026-12-28).
 */
export function takeNearest(world: World, specs: OrderSpec[]): OrderSpec[] {
  const o = world.officers, v = ours(world), first = specs[0];
  if (first?.kind !== "steer" || first.seaward || first.regardless || !o.enabled || o.silenced.includes("cannot-lie") || turnsAtAnchor(v, first) || underSweeps(v)) return specs;
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return specs;
  const close = v.crew.weatherliness.closeHauledTwa, wind = meanWindDir(world);
  const off = norm180(wind - first.heading);
  if (Math.abs(off) >= couldLie(v) || Math.abs(off) < POINT) return specs;
  const side = off > 0 ? 1 : -1;
  const point = (deg: number) => Math.round(norm360(deg) / POINT) % 32;
  const same = point(first.heading) === point(wind - side * close), now = norm180(wind - v.ship.heading);
  if (!same && !(byTheSands(world) && Math.sign(now) === side)) return specs;
  if (headsUp(world, first.heading) || (!same && orderedAgain(world, first.heading))) return specs;
  return [{ kind: "full-and-by", tack: side > 0 ? "starboard" : "larboard", nearest: norm360(wind - side * close), ...(same ? {} : { wanted: first.heading }), ...(first.distanceNm !== undefined ? { distanceNm: first.distanceNm } : {}) }, ...specs.slice(1)];
}

/** Out of irons (out-of-irons.md, I4): she has lain in irons this long since she missed stays, and he tells the captain (s). */
export const OUT_OF_COMMAND = 600;

/**
 * Ten minutes after she missed stays, not yet round, the master tells the captain what he is doing
 * to get her out. He has no proposal: getting her out is his work in hand. He says it again as
 * REASK allows for harm.
 */
function ironsChecks(world: World): Seen[] {
  const m = ours(world).crew.manoeuvre;
  if (!m || m.done || m.inIrons === undefined) return [];
  const facts = { phase: m.phase, minutes: String(Math.round(m.inIrons / 60)) };
  return [noticed("in-irons", { due: world.t - m.inIrons + OUT_OF_COMMAND, matter: "", facts, proposal: null })];
}

/**
 * The captain asked after the boarders with the ship not at quarters (alongside-by-hand.md, A7):
 * the first lieutenant offers to beat to quarters, and yes does it.
 */
export function offerQuarters(world: World, matter = "boarders asked after"): void {
  world.officers.inquiry = {
    ...ofKind("to-quarters"), facts: {}, proposal: { kind: "quarters", beat: "to" },
    at: world.t, matter, offered: true,
  };
}

/**
 * Men ordered to work and the hands to spare all at work (T131): the first lieutenant asks before he takes the `short`
 * still wanted from the guns' crews, saying how many pairs it would leave without a crew. Yes gives `then`, the same
 * order with its men from the guns (the pumps to their number in all, or the repair).
 */
export function offerMenFromGuns(world: World, r: { short: number; pairs: number; madeUp?: number; trimmers: number }, then: OrderSpec, matter: string): void {
  world.officers.inquiry = {
    ...ofKind("men-from-guns"), facts: { take: String(r.short), pairs: String(r.pairs), ...(r.madeUp ? { madeUp: String(r.madeUp) } : {}), ...(r.trimmers ? { trimmers: "yes" } : {}) },
    proposal: then, at: world.t, matter, offered: true,
  };
}

/**
 * The captain ordered fire with no gun run out (every-order-understood.md, O1): the first lieutenant
 * offers to run out `side`, and then to fire as ordered. Not at quarters, he offers to beat to quarters.
 */
export function offerRunOut(world: World, side: GunSide, then: "as-they-bear" | "broadside" | "by-broadside" | "held"): void {
  world.officers.inquiry = {
    ...ofKind("run-out"), facts: { side }, proposal: { kind: "guns", work: "run-out", side, then },
    at: world.t, matter: "fire with none run out", offered: true,
  };
}

/**
 * A shot ordered and the guns loaded with another (T91, fault 13): the first lieutenant says so and offers to draw it
 * and load with the shot ordered, now or as she clears for action (`clearing`). `all`: every gun ordered holds it.
 */
export function offerDraw(world: World, o: { shot: ShotKind; side?: GunSide; held?: ShotKind; count: number; all: boolean; clearing: boolean }): void {
  world.officers.inquiry = {
    ...ofKind("draw-shot"),
    facts: { shot: o.shot, count: String(o.count), all: o.all ? "yes" : "no", clearing: o.clearing ? "yes" : "no", ...(o.held ? { held: o.held } : {}) },
    proposal: { kind: "draw", shot: o.shot, ...(o.side ? { side: o.side } : {}) },
    at: world.t, matter: "another shot in the guns", offered: true,
  };
}

/** Asked once, he does not ask again for this long (s): the captain knows what colours fly. */
export const COLOURS_ASK_AGAIN = 600;

/**
 * The captain ordered fire under false colours (the-first-command.md, "False colours"): the first
 * lieutenant asks whether to hoist our own first. Yes hoists them and fires; no fires under the
 * colours flying. Asked within COLOURS_ASK_AGAIN, he does not ask: returns false and the guns fire.
 */
export function offerOwnColours(world: World, flying: Nation | null, then: { how: "as-they-bear" | "broadside" | "by-broadside" | "held" | "warning"; side?: GunSide; target?: string } | { how: "chasers"; port?: "bow" | "stern"; target?: string }): boolean {
  const o = world.officers;
  if (o.coloursAskedAt !== undefined && world.t - o.coloursAskedAt < COLOURS_ASK_AGAIN) return false;
  o.coloursAskedAt = world.t;
  // No colours at all (the-convoy-orders.md, 1): "no", and she fires as she is.
  const show = flying ?? "none";
  o.inquiry = {
    ...ofKind("false-colours"), facts: { colours: flying ? NATION_NAMES[flying] : "no" }, proposal: { kind: "colours", show: "own", then },
    orders: [{ kind: "colours", show, then }], at: world.t, matter: "fire under false colours", offered: true,
  };
  return true;
}

/**
 * A vessel has struck to us while we show colours not our own, or none (the user's UAT, 2026-12-10): she
 * surrendered to a King's ship, and is taken possession of under the King's colours. The first lieutenant
 * says so and offers to hoist ours. No answer but yes hoists them; until they fly she is not taken.
 */
export function offerColoursToTakeHer(world: World, name: string, then?: { how: "possess"; target: string; boat: string } | { how: "lay-aboard"; target: string; name: string } | { how: "hail"; target: string }): GameEvent | null {
  const o = world.officers;
  if (!o.enabled) return null;
  const his = ofKind("false-colours"), facts = { struck: name };
  const proposal: OrderSpec = { kind: "colours", show: "own", ...(then ? { then } : {}) };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: matterOf({ kind: his.kind, facts }), offered: true };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/**
 * A summons by hail under colours not our own (T155, item 5): the first lieutenant asks to hoist our own first, and then
 * to hail her to strike.
 */
export function offerColoursToSummon(world: World, name: string, target: string): GameEvent | null {
  const o = world.officers;
  if (!o.enabled) return null;
  const flying = colours(ours(world)), facts = { summon: name, colours: flying === null ? "no" : flying === "french" ? "French" : "false" };
  const his = ofKind("false-colours");
  const proposal: OrderSpec = { kind: "colours", show: "own", then: { how: "hail", target, strike: true } };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: matterOf({ kind: his.kind, facts }), offered: true };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/**
 * A vessel struck and not yet ours, and no boat of ours to send to her (T62): the first lieutenant offers to hail her
 * to send her own boat across, with her captain (a merchant's master) and his papers. Offered in answer to the
 * captain's words (where are the boats, a boat in the water, possession, boarding or laying her aboard); his own
 * notice of it is lieutenant.ts's `her-boat-offered`. Returns whether he offered.
 */
export function offerHerBoat(world: World, id: string): boolean {
  const o = world.officers, cv = world.convoy?.vessels.find((x) => x.id === id), v = world.ships.find((x) => x.id === id);
  if (!o.enabled || !v || cv?.state !== "struck" || cv.herBoat) return false;
  o.inquiry = { ...ofKind("her-boat-offered"), facts: herBoatFacts(world, id), proposal: { kind: "hail-boat", vessel: id }, at: world.t, matter: id, offered: true };
  return true;
}

/**
 * The day to be left with a struck escort close by and not boarded (T147, 8): the first lieutenant asks first, "The
 * Furet lies under our lee, sir, struck and not boarded. Leave her?" Yes ends the day as the offer does. Returns
 * whether he asked.
 */
export function offerLeaveStruck(world: World): boolean {
  const o = world.officers, near = struckLeftNear(world);
  if (!o.enabled || !near) return false;
  const prizes = world.convoy!.vessels.filter((x) => x.state === "taken").length;
  o.inquiry = {
    ...ofKind("make-for-port"), facts: { prizes: String(prizes), left: near.name, lee: near.lee ? "yes" : "no", cables: String(near.cables) },
    proposal: { kind: "make-for-port" }, at: world.t, matter: `leave ${near.id}`, offered: true,
  };
  return true;
}

/**
 * She lies beyond hail of us, hailed for her boat (T62): the master offers to close her to half a cable, where a
 * hail carries.
 */
export function offerCloseToHail(world: World, id: string): boolean {
  const o = world.officers, v = world.ships.find((x) => x.id === id);
  if (!o.enabled || !v) return false;
  const name = spokenName(world, id) ?? v.ship.name, me = ours(world);
  o.inquiry = {
    ...ofKind("close-to-hail"), facts: { name, cables: String(Math.round(Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y) / CABLE)) },
    proposal: { kind: "keep-station", target: id, name, mode: "close", until: CABLE / 2 }, at: world.t, matter: `close ${id}`, offered: true,
  };
  return true;
}

/**
 * A merchant has given the alarm while we fly French colours (the-merchant-masters.md, MM5): the first
 * lieutenant says the ruse is done, the convoy and its escorts told what we are, and offers to hoist our own.
 */
export function offerColoursOnAlarm(world: World, name: string): GameEvent | null {
  const o = world.officers;
  if (!o.enabled) return null;
  const his = ofKind("false-colours"), facts = { alarm: name };
  const proposal: OrderSpec = { kind: "colours", show: "own" };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: matterOf({ kind: his.kind, facts }), offered: true };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/** The captain ordered fire before beating to quarters: the first lieutenant offers to beat to quarters. */
export function offerQuartersToFire(world: World, then?: { how: "as-they-bear" | "broadside" | "by-broadside" | "held"; side?: GunSide }): void {
  world.officers.inquiry = {
    ...ofKind("to-quarters"), facts: {}, proposal: { kind: "quarters", beat: "to", ...(then ? { then } : {}) },
    at: world.t, matter: "fire before quarters", offered: true,
  };
}

/** The ship's way no longer keeps a boat from coming alongside: she is heaving to or hove to, the way is off her, or the boat has our line. */
function wayNoMatter(world: World): boolean {
  const me = ours(world);
  return lyingFast(me) || me.crew.manoeuvre?.kind === "heave-to" || Math.abs(toKnots(me.ship.u)) <= hooksOnAt(world) + ABOUT || ropesOf(me).length > 0;
}

/** A boat is being hoisted in and the hands have not yet hooked on. */
function waitingToHookOn(world: World): boolean {
  const w = ours(world).boats.work;
  return w?.kind === "hoist-in" && w.step === 0;
}

/**
 * The captain recalls a boat (recovering-the-boat.md). She will not come alongside a ship with more than
 * two knots of way on, and the ship's way is the master's affair:
 * - keeping station on that boat, he gives the station up and heaves to for her, of himself: to go on
 *   keeping station on a boat that is coming back is to be led about by her;
 * - otherwise, with too much way on, he says so and offers to heave to (yes does it);
 * - heaving to or hove to already, or with little way on, he has nothing to say.
 * `haul`: the boat is in tow astern of us, to be hauled up alongside (T36), not coming back of herself.
 * The order to heave to is for the caller to give (orders.ts gives orders; this module is below it).
 */
export function wayAtRecall(world: World, boat: string, name: string, haul?: "haul"): "heave-to" | "asked" | null {
  const me = ours(world), o = world.officers;
  if (me.crew.manoeuvre?.kind === "heave-to" || noRoomToLieTo(world)) return null;
  if (me.crew.station?.conned && me.crew.station.target.id === boat) return "heave-to";
  const way = Math.abs(toKnots(me.ship.u));
  if (!o.enabled || way <= (haul ? TOO_MUCH_WAY : hooksOnAt(world) + ABOUT) || o.silenced.includes("way-on-for-boat")) return null;
  // Asked now, the first lieutenant's own question about heaving to for her waits its re-ask time (R8).
  o.memory[`boat-coming-back|coming ${boat}`] = { kind: "boat-coming-back", nature: "objective", raises: 1, at: world.t, level: 0, goneSince: null };
  o.inquiry = {
    ...ofKind("way-on-for-boat"), facts: { way: way.toFixed(2), name, most: String(hooksOnAt(world)), ...(haul ? { haul: "yes" } : {}) }, proposal: { kind: "heave-to" },
    at: world.t, matter: `recall ${boat}`, offered: true,
  };
  return "asked";
}

/**
 * A boat ordered hoisted out to a prize with more way on the ship than she can be lowered in (the play of seed 27205,
 * 2026-12-18: the cutter swayed out three quarters of an hour unremarked): the master asks once whether to heave to or
 * wait. A plain hoist out (`now`, T147 fault 5, the user's option (a)) is asked the same, with a third answer, to lower
 * her now and take the risk. Returns whether he asked.
 */
export function wayAtLowering(world: World, boat: string, name: string, now = false): boolean {
  const me = ours(world), o = world.officers;
  const way = Math.abs(toKnots(me.ship.u));
  // Standing her off a danger, he does not offer to heave to: the boat waits for the way to come off (ce, after 75's note).
  // At anchor it is the tide going by her, and heaving to is no help (a playtest, 2026-12-26).
  if (!o.enabled || way <= SAFE_WAY || lyingFast(me) || me.crew.manoeuvre?.kind === "heave-to" || o.silenced.includes("way-on-for-boat") || standingOffDanger(me)) return false;
  o.inquiry = {
    ...ofKind("way-on-for-boat"), facts: { way: way.toFixed(2), name, lower: "yes", ...(now ? { now: "yes", boat } : {}) }, proposal: { kind: "heave-to" },
    at: world.t, matter: `lower ${boat}`, offered: true,
  };
  return true;
}

/** A boat lies waiting at the end of her course this long (s) before the first lieutenant offers to recall her (R2). */
export const BOAT_WAITING = 180;
/** From the recall this long (s), time for her to answer it and turn, before he asks to heave to for her (R8). */
export const COMING_BACK = 60;
/** Under this way (knots) the ship is as good as lying to for her boat: nothing to ask (R8). */
const LYING_STILL_KN = 0.5;

/** The ship hove to or heaving to, laid aback to stop her, or every sail spilled, or with next to no way on her. */
function lyingToForHer(world: World): boolean {
  const me = ours(world);
  // Riding to an anchor (or fast aground) she lies where the boat can come to her (NB21; 4b: asked every few minutes).
  // Her last anchor coming up under bare poles (the user's game, 2026-12-27), she only drifts, and the boat can come to her.
  const bare = !Object.values(me.ship.sails).some(isSet) && Math.abs(toKnots(me.ship.u)) <= TOO_MUCH_WAY;
  return lyingFast(me) || bare || me.crew.manoeuvre?.kind === "heave-to" || !!me.stopping || TRIM_GROUPS.every((g) => me.ship.trim[g].mode === "luff")
    || Math.abs(toKnots(me.ship.u)) <= LYING_STILL_KN;
}

/** The tack she would heave to on as she heads now (the heave-to keeps her side to the wind), and her lee side then. */
function heaveToSide(world: World): { tack: "starboard" | "larboard"; lee: "starboard" | "larboard" } {
  const fromStarboard = norm180(envOf(world).wind.dir - ours(world).ship.heading) >= 0;
  return fromStarboard ? { tack: "starboard", lee: "larboard" } : { tack: "larboard", lee: "starboard" };
}

/**
 * The boat and the ship waiting on each other (recalling-the-boat.md):
 * - the first lieutenant's: a boat lying to at the end of her course, in sight and not recalled, for
 *   BOAT_WAITING (R2). He offers to hail her alongside within hail, else to make her recall;
 * - the master's: a boat recalled, standing by under the lee for our way (R3), asked again three minutes
 *   after she began to (his first offer is at the recall: `wayAtRecall`);
 * - the first lieutenant's: a boat recalled, coming back, and the ship not lying to for her (R8). He says
 *   the side she will come to if we heave to as we head, and offers it. Not once she stands by: that is R3.
 */
/** The master filling and standing her off a danger at the captain's yes: her heaving to must wait until she is clear. */
function standingOffDanger(v: Vessel): boolean {
  return !!v.crew.underWay && v.order?.spec.kind === "under-way" && v.order.spec.standOff === true;
}

/** Up with a boat we run down to (m): two cables. */
const UP_WITH_HER = 2 * CABLE;
/** Running down to a boat of ours that could not come to us, and not up with her yet. */
function runsDownTo(me: Vessel, boat: Vessel): boolean {
  return me.crew.station?.vessel === boat.id && Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) > UP_WITH_HER;
}

/**
 * At a speed he keeps by the captain's order, and slow enough for a boat to hook on as she goes (boat-officer.ts, `hooksOnAt`), nobody asks him to stop for her while she gains on us: he
 * holds his course and his speed (the user, 2026-12-29).
 */
function takesHerInPassing(world: World, boat: Vessel): boolean {
  const me = ours(world);
  return !!me.crew.speed && Math.abs(toKnots(me.ship.u)) <= hooksOnAt(world) + ABOUT && comingBackNow(world, boat.id).state !== "stuck";
}

function boatChecks(world: World): Seen[] {
  const me = ours(world), out: Seen[] = [], leaving = leavingBoat(world);
  if (leaving) out.push(leaving);
  for (const boat of world.ships.slice(1)) {
    const bo = boatOfficerOf(boat);
    if (!bo || bo.duty === "at-work") continue;
    const name = boatName(me.cls, boat.id);
    // Lying to because he told her to, or told to do another thing since, she is not waiting for the recall (T247).
    if (bo.duty === "lying-to" && bo.recalled === undefined && !bo.signalled && aimAbout(world, boat.id)?.want !== "told" && inSight(world, me, boat)) {
      const hail = Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) <= HAIL ? "yes" : "no";
      out.push(noticed("boat-waiting", { matter: `waiting ${boat.id}`, due: bo.since + BOAT_WAITING, facts: { name, hail }, proposal: { kind: "recall-boat", boat: boat.id } }));
    }
    // Coming back, or recalled where she can read the recall: one she cannot read brings her nowhere (playtest
    // 2026-12-11: four miles off, he asked six times).
    const reads = bo.recalled !== undefined && inSight(world, me, boat) && legible(world, me, boat, GLASS).ok;
    // Neither officer asks while she lies to or stands away by our signal (T45): we stopped her to pass ahead of her.
    // Nor while the master stands her off a danger (the landing at seed 7: yes to each in turn, and she drifted ashore).
    // By night with the patrol lugger about (patrol-watch.ts) nobody aboard knows she is coming off till she is seen.
    if (world.patrol && !inSight(world, me, boat)) continue;
    // Nor while we run down to her at the captain's yes, till we are up with her (seed 12, 2026-12-28: "run down to her?", "heave to?", a yes to each, by turns till past ten).
    if (runsDownTo(me, boat)) continue;
    // Nor while she stands in to look for a boat long overdue that nobody sees: "stand in closer?", "heave to?", a yes to each (the week played, 2026-12-28).
    if (looksForHer(world, boat)) continue;
    // Nor among the pilot's sands: she comes out after us, and is waited for outside.
    if (noRoomToLieTo(world)) continue;
    if ((bo.duty === "returning" || reads) && !bo.standingOff && !bo.signalled && !lyingToForHer(world) && !standingOffDanger(me) && !takesHerInPassing(world, boat)) {
      out.push(noticed("boat-coming-back", { matter: `coming ${boat.id}`, due: (bo.recalled ?? bo.since) + COMING_BACK, facts: { name, ...heaveToSide(world) }, proposal: { kind: "heave-to" } }));
    } else {
      const stuck = noNearer(world, boat.id);
      if (stuck) out.push(stuck);
    }
    if (bo.duty === "returning" && bo.standingOff && !bo.signalled && bo.standingSince !== undefined && !wayNoMatter(world)) {
      const way = Math.abs(toKnots(me.ship.u));
      out.push(noticed("way-on-for-boat", { matter: `standing ${boat.id}`, due: bo.standingSince + BOAT_WAITING, facts: { way: way.toFixed(2), name, most: String(hooksOnAt(world)), standing: "yes", ...whereFacts(world, boat) }, proposal: { kind: "heave-to" } }));
    }
  }
  return out;
}

/** Where a boat kept off by our way lies as our people see her, and, some way off, how long she has gained nothing on us. */
function whereFacts(world: World, boat: Vessel): Record<string, string> {
  const { where, nm } = whereSeen(world, boat), now = comingBackNow(world, boat.id);
  return { where, ...(nm !== undefined ? { nm: String(nm) } : {}), ...(now.state === "stuck" ? { minutes: String(Math.round((world.t - now.since) / 60)) } : {}) };
}

/** A question put this short a time ago (s) is the same breath. */
const JUST_ASKED = 120;
/** The master has just asked whether to heave to for this boat, and has no answer yet: he has said it for the first lieutenant too (T247). */
export function wayAsked(world: World, boat: string): boolean {
  const q = world.officers.inquiry;
  return !!q && world.t - q.at < JUST_ASKED && q.kind === "way-on-for-boat" && q.matter === `recall ${boat}`;
}

/**
 * A boat of ours coming back to us that has gained nothing for some minutes (T247): set down by the tide or the wind, or we are
 * going away from her. Who asks it was already asked to heave to for her (`boat-coming-back`) is not heard on top of it. With way on the ship,
 * he would heave to; lying still, he would run down to her; at anchor he can only say so. Out of sight, he can say only that she should be
 * with us and is not seen, and there is no running down to her.
 */
export function noNearer(world: World, id: string): Seen | null {
  const me = ours(world), boat = world.ships.find((v) => v.id === id), bo = boatOfficerOf(boat);
  if (!boat || bo?.duty !== "returning" || bo.signalled || bo.bailing !== undefined || boat.ship.aground) return null;
  const now = comingBackNow(world, id);
  const unseen = now.state === "unseen";
  if (now.state !== "stuck" && !(unseen && world.t - now.since >= NO_NEARER)) return null;
  // Kept off by our way, she is the master's to speak of (boatChecks); at anchor, or with too little way for him to speak, she is told of here.
  if (bo.standingOff && (!wayNoMatter(world) || me.crew.manoeuvre?.kind === "heave-to")) return null;
  const way = Math.abs(toKnots(me.ship.u)) > TOO_MUCH_WAY, name = boatName(me.cls, id), fast = ridingToAnchor(me) || standingOffDanger(me), by = Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) <= UP_WITH_HER;
  // Told to a moment ago, she has way on her yet: he asked it again as the topsail was backed (a newcomer's play, 2026-12-30).
  if (way && lyingToForHer(world)) return null;
  const proposal: OrderSpec | null = fast || ((unseen || by) && !way) ? null : way ? { kind: "heave-to" }
    : { kind: "keep-station", target: id, name: `the ${name}`, mode: "station", at: { astern: CABLE } };
  const facts: Record<string, string> = { name, minutes: String(Math.round((world.t - now.since) / 60)), remedy: proposal === null ? "" : way ? "heave-to" : "close", ...(unseen ? { unseen: "yes" } : {}), ...(!unseen && fast ? { fast: againstHer(world, boat) ? "tide" : world.channel ? "sands" : "yes" } : {}) };
  return noticed("boat-no-nearer", { matter: `no nearer ${id}`, due: now.since + NO_NEARER, facts, proposal });
}

/** The stream where a boat is sets her away from us, half a knot of it or more: she must pull against it till it slackens. */
function againstHer(world: World, boat: Vessel): boolean {
  const c = streamAt(world, boat.ship), me = ours(world).ship, dx = me.x - boat.ship.x, dy = me.y - boat.ship.y;
  return toKnots((dx * c.east + dy * c.north) / (Maths.hypot(dx, dy) || 1)) <= -0.5;
}

/** A matter put to the captain now, at his order, whatever its clock (T247): the question stands as if it had come due. */
export function askNow(world: World, f: Seen): void {
  const o = world.officers, matter = matterOf(f), before = o.memory[matter];
  o.memory[matter] = { kind: f.kind, nature: f.nature, raises: (before?.raises ?? 0) + 1, at: world.t, level: f.level ?? 0, goneSince: null };
  if (f.proposal) o.inquiry = { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal, at: world.t, matter };
}

/**
 * The captain orders a boat away from the ship hoisted in, laid aboard or grappled (recalling-the-boat.md,
 * R7): the first lieutenant says she is not alongside, or that she comes to us, and offers to recall her.
 * Nothing is offered if she is on her way back already, or our recall is flying. Returns whether he offered.
 */
export function offerRecall(world: World, boat: string, why: "not-alongside" | "own-boat" | "no-men"): boolean {
  const me = ours(world), v = world.ships.find((x) => x.id === boat), bo = boatOfficerOf(v);
  if (!v || !bo || (bo.duty === "returning" && !bo.signalled) || bo.duty === "making-sail" || bo.recalled !== undefined) return false;
  const hail = Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y) <= HAIL ? "yes" : "no";
  world.officers.inquiry = {
    ...ofKind("boat-waiting"), facts: { name: boatName(me.cls, boat), hail, why }, proposal: { kind: "recall-boat", boat },
    at: world.t, matter: `offered ${boat}`, offered: true,
  };
  return true;
}

/**
 * The captain orders a boat hoisted in, and the hands are at the tackles (recovering-the-boat.md). With
 * more way on the ship than is safe for a boat with a tackle on her, the first lieutenant will not hook
 * on until it is off, and asks whether that is the captain's wish: yes, or no answer, and he waits; no,
 * and he hooks on at once. Returns whether he asked.
 */
export function askHookOn(world: World, boat: string): boolean {
  const me = ours(world), o = world.officers, way = Math.abs(toKnots(me.ship.u));
  if (way <= SAFE_WAY || me.boats.work?.kind !== "hoist-in") return false;
  hookOnWhen(me.boats, "way-off");
  if (!o.enabled || o.silenced.includes("hook-on-with-way")) return false;
  o.inquiry = {
    ...ofKind("hook-on-with-way"), facts: { way: way.toFixed(2), ...(lyingFast(me) ? { tide: "yes" } : {}) }, proposal: { kind: "hook-on", boat, when: "way-off" },
    at: world.t, matter: `hoist in ${boat}`, orders: [{ kind: "hook-on", boat, when: "now" }],
  };
  return true;
}

/**
 * The captain orders yards backed in a wind where a mast would not stand it from ahead
 * (laying-aback.md, L2), and the master is already taking in what endangers it (`first`, the sails) or
 * shivering the yards in their place (`over`, the sections that would not stand even the topsails). He
 * says which mast, and asks whether that is the captain's wish: yes, or no answer, and he goes on;
 * no, and the yards are backed at once. Returns what he says of it, and whether he asked.
 */
export function askAback(world: World, groups: readonly TrimGroupId[], need: { first?: string[]; over?: string[] }): { mast: string; name: string; asked: boolean } {
  const me = ours(world), o = world.officers;
  const stress = abackStress(me.cls, me.ship, envOf(world, me.ship), groups);
  const worst = need.over?.length ? need.over : Object.keys(stress);
  let mast = sectionName(worst.reduce((a, b) => ((stress[b] ?? 0) > (stress[a] ?? 0) ? b : a)));
  const first = need.first ?? [];
  const names = first.map((id) => `the ${me.cls.sails.find((x) => x.id === id)!.name}`);
  // Several upper sails are named by their kind: "the topgallants", "the royal and the topgallants"; and their masts likewise.
  const royals = first.filter((id) => id.endsWith("-royal")).length, gallants = first.filter((id) => id.endsWith("-topgallant")).length;
  const alike = first.length > 1 && royals + gallants === first.length;
  const kinds = [royals > 1 ? "the royals" : royals ? "the royal" : "", gallants > 1 ? "the topgallants" : gallants ? "the topgallant" : ""].filter(Boolean);
  const name = alike ? kinds.join(" and ") : names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] ?? "";
  const over = !first.length;
  if (alike && new Set(first.map((id) => id.split("-")[0])).size > 1) mast = "topgallant masts";
  if (!o.enabled || o.silenced.includes("aback-strain")) return { mast, name, asked: false };
  o.inquiry = {
    ...ofKind("aback-strain"), facts: { mast, ...(over ? { over: "yes", many: groups.length > 1 ? "yes" : "" } : {}) },
    proposal: { kind: "back-sails", groups: [...groups], when: over ? "shiver" : "sail-in", name },
    at: world.t, matter: `back ${groups.join(" ")}`, orders: [{ kind: "back-sails", groups: [...groups], when: "now" }],
  };
  return { mast, name, asked: true };
}

/**
 * "Lay all aback" with the wind abaft the beam (laying-aback.md, L4): nothing will lie aback there, and
 * the master offers to round to, which is heaving to. Returns whether he asked.
 */
export function offerRoundTo(world: World): boolean {
  const o = world.officers;
  if (!o.enabled || o.silenced.includes("nothing-aback")) return false;
  o.inquiry = { ...ofKind("nothing-aback"), facts: { roundTo: "yes" }, proposal: { kind: "heave-to" }, at: world.t, matter: "round to", offered: true };
  return true;
}

/** The captain tells his officers they may speak freely again: every silenced kind is lifted. */
export function speakFreely(world: World): FindingKind[] {
  const lifted = world.officers.silenced;
  world.officers.silenced = [];
  return lifted;
}

/** The master's fighting sail is asked once a fight (T147, fault 2), and of a ship's raking us once unless told yes (T261): his quarters remember it. */
function askedOnce(world: World, f: Pick<Finding, "kind" | "matter">): void {
  const q = ours(world).quarters;
  if (f.kind === "fighting-sail" && q) q.sailAsked = true;
  if (f.kind === "rake-coming" && q && f.matter) (q.rakes ??= {})[f.matter] = "asked";
}

/** The captain says to turn away from the fire (T261), whether or not the master has it before him: the question of the ship raking us now, put for his yes; or false, there is none. */
export function askOfRake(world: World): boolean {
  const f = world.officers.findings.find((x) => x.kind === "rake-coming" && x.proposal);
  if (f) askNow(world, f);
  return !!f;
}

/** Another question due within this (s, ESTIMATE), it is not said yet that there is nothing to do. */
const SOON = 300;

/** The captain gave an order of his own instead: that closes any question (it stays raised, as if he had said no). */
export function closeInquiry(world: World): void {
  world.officers.inquiry = null;
  delete world.officers.lapsed;
  forgetHisOrders(world);
}

/**
 * A finding as a check sees it, before the clock is put on it. `grace` replaces the usual grace
 * period from the latest material change; `notBefore` holds it until then as well (a forecast
 * failure still far off); `due` sets the time outright.
 */
export type Seen = Omit<Finding, "since" | "dueAt" | "grace"> & { due?: number; notBefore?: number; grace?: number };

/**
 * Canvas shivering or hanging in its gear that will split in this wind: now, or at the top of the
 * force, judged from the mean wind as he judges the sail. Canvas let fly, or spilled while it is
 * clewed up, he leaves to the crew, who are at it already. A shivered sail he would fill, unless a
 * manoeuvre has the yards; canvas in its gear he would furl.
 */
function canvasChecks(world: World, tel: Telemetry): Seen[] {
  const o = world.officers, { cls } = ours(world);
  const was = (k: FindingKind) => o.findings.some((f) => f.kind === k);
  const nowKn = toKnots(world.wind.meanSpeed + world.wind.gust), meanKn = toKnots(world.wind.meanSpeed);
  if (nowKn < 1) return [];
  const atTop = designWindKn(meanKn) / nowKn, atMean = meanKn / nowKn;
  // Canvas the hands are about to take in or set he leaves to them: only what is meant to stay as it is.
  const meant = sailsInHand(ours(world).crew.sails, ours(world).ship, cls);
  const stays = { shivering: "set", gear: "gear" } as const;
  const risky = (how: "shivering" | "gear", kind: FindingKind) => cls.sails.filter((spec) => {
    const c = tel.canvas[spec.id];
    return c?.flogging === how && meant[spec.id]!.stage === stays[how] && (c.rate > 0 || c.ratio * atTop > (was(kind) ? FLOGGING_OFF : FLOGGING_ON));
  });
  const out: Seen[] = [];
  const raise = (kind: FindingKind, sails: typeof cls.sails, proposal: Extract<OrderSpec, { kind: "fill" | "handle-sail" }>) => {
    const ids = sails.map((x) => x.id);
    // Worse when it is at risk in the mean wind now, not only in the gusts at the top of the force.
    const level = sails.some((x) => tel.canvas[x.id]!.ratio * atMean > 1) ? 1 : 0;
    const { name, plural } = nameOfSails(cls, ids);
    // His clock runs from when he saw it, not from the latest change: the hands at other work, or a
    // new sail order, do not make flogging canvas any safer.
    const since = o.findings.find((f) => f.kind === kind)?.since ?? world.t;
    out.push(noticed(kind, { due: since + FLOGGING_GRACE, level, matter: ids.join(","), facts: { sails: name, plural: plural ? "yes" : "no" }, proposal: { ...proposal, name } }));
  };
  const shaking = ours(world).crew.manoeuvre ? [] : risky("shivering", "shaking-canvas");
  if (shaking.length) raise("shaking-canvas", shaking, { kind: "fill", groups: [...new Set(shaking.map((x) => x.trim))], name: "" });
  const gear = risky("gear", "flogging-in-gear");
  if (gear.length) raise("flogging-in-gear", gear, { kind: "handle-sail", work: "furl", sails: gear.map((x) => x.id), name: "" });
  return out;
}

/** He gives the captain a minute and a half to see to a split sail before he asks to bend the spare (s): her balance, which is urgent, is asked first. */
const SPARE_GRACE = 90;

/**
 * The master on split sails with spares below (balance-and-spares.md, S4): with the sails the captain's, or
 * at quarters, where the topmen would come off the sails, he asks to bend them. With the sails his and
 * not at quarters he has them bent of himself (orders/spares.ts), and nothing is asked.
 */
function spareChecks(world: World): Seen[] {
  const v = ours(world);
  // A sail he has not yet reported shot away is not offered for (T81).
  const ids = shiftable(v).filter((id) => !untold(v, (f) => f.what === "sail" && f.sail === id));
  if (!ids.length) return [];
  const quarters = atQuarters(world, v);
  if (conOf(world, v).sails === "master" && !quarters) return [];
  const windKn = toKnots(world.wind.meanSpeed);
  const specs = ids.map((id) => v.cls.sails.find((s) => s.id === id)!);
  // The masts' work goes on side by side, a mast's sails one after another.
  const byMast = new Map<string, number>();
  for (const s of specs) { const t = bendTimes(s, v.cls, v.ship, windKn); byMast.set(s.mast, (byMast.get(s.mast) ?? 0) + Math.max(t.rouse, t.unbend) + t.bend); }
  const seconds = Math.max(...byMast.values());
  const men = specs.reduce((n, s) => n + menToBend(s, v.cls), 0);
  const { name, plural } = nameOfSails(v.cls, ids);
  const facts: Record<string, string> = { sails: name, plural: plural ? "yes" : "no", seconds: String(Math.round(seconds)) };
  if (quarters) facts.men = String(men);
  // At quarters the matter is the spell at quarters, not the sails (the play of seed 27205: asked again after a no as each
  // sail split, four times in six minutes): one offer covers every sail split since, and a no stands till the retreat.
  const matter = quarters ? `quarters ${v.quarters!.since}` : ids.join(",");
  return [noticed("spare-wanted", { grace: SPARE_GRACE, matter, facts, proposal: { kind: "bend", sails: ids, name } })];
}

/** The master offers the storm canvas in a whole gale and over (force 10), and the ordinary again at a strong breeze and under (force 6). */
export const STORM_FROM = 10, ORDINARY_AT = 6;
/** He gives the wind this long to be sure of it (s). */
const STORM_GRACE = 120;

/**
 * The master, a gale come on or gone by (C8; the user's answer to Q5): storm canvas bent in its places, or
 * the ordinary again. Asked by the mean wind's force; not while any of it is being shifted.
 */
function stormChecks(world: World): Seen[] {
  const v = ours(world);
  const places = stormPlaces(v.cls);
  if (!places.length || v.crew.bending?.jobs.some((j) => j.storm !== undefined)) return [];
  const force = beaufortForce(toKnots(world.wind.meanSpeed));
  const ordinary = places.filter((id) => !v.ship.sails[id]!.storm && !v.ship.sails[id]!.lost);
  if (force >= STORM_FROM && ordinary.length) return [noticed("storm-canvas", { grace: STORM_GRACE, matter: "on", facts: { storm: "yes" }, proposal: { kind: "bend", storm: true } })];
  if (force <= ORDINARY_AT && places.some((id) => v.ship.sails[id]!.storm)) return [noticed("storm-canvas", { grace: STORM_GRACE, matter: "off", facts: { storm: "no" }, proposal: { kind: "bend", storm: false } })];
  return [];
}

/** The first lieutenant offers to get the spare topsails up this long after the drum beats to quarters (s). */
const SPARES_UP_GRACE = 20;

/** A poor officer of the quarters trusts the printed tables, which give the guns about twice their reach (K6d; ESTIMATE). */
export const PRINTED_REACH = 2;

/**
 * The officer of the quarters' word on the range (K6d, the-ships-company-plan.md), by the second lieutenant's skill:
 * at par he says nothing, as before; a poor one says a foe is within range at the printed tables' reach and would open
 * fire; a good one says when she is truly within the broadside's reach. Once for each foe each time she beats to quarters.
 */
function reachReports(world: World): GameEvent[] {
  const skill = world.skills?.["second-lieutenant"] ?? 0, v = ours(world);
  if (!skill || !v.quarters) return [];
  const { m, kind } = goodWork(v, "round");
  const at = skill < 0 ? m * PRINTED_REACH : m, told = (world.officers.reachTold ??= {}), out: GameEvent[] = [];
  for (const o of world.ships) {
    const k = knownOf(v, o.id);
    if (!foeOf(world, v, o) || !k?.deck || told[o.id] === v.quarters.since) continue;
    if (Maths.hypot(o.ship.x - v.ship.x, o.ship.y - v.ship.y) > at) continue;
    told[o.id] = v.quarters.since;
    out.push({ t: world.t, type: "WithinReach", significance: 1, data: { role: "deck-lieutenant", name: spokenName(world, o.id) ?? o.ship.name, guns: kind?.carronade ? "carronades" : "guns", poor: skill < 0 } });
  }
  return out;
}

/** An enemy seen from the deck within a mile: she is the matter in hand, and nothing of routine is. */
const AT_HAND = NAUTICAL_MILE;
const foeAtHand = (world: World): boolean => { const v = ours(world); return world.ships.some((o) => foeOf(world, v, o) && !!knownOf(v, o.id)?.deck && Maths.hypot(o.ship.x - v.ship.x, o.ship.y - v.ship.y) <= AT_HAND); };

/** At quarters with an enemy seen, the spare topsails still in the sail room and none being got up (C5). */
function sparesWanted(world: World, v: Vessel): boolean {
  if (!v.quarters || v.crew.bending?.rousing?.length || !sparesBelow(v.cls, v.ship, v.crew.bending).length) return false;
  const seen = (id: string) => { const k = knownOf(v, id); return !!k && (k.deck || k.masthead); };
  return world.ships.some((o) => foeOf(world, v, o) && seen(o.id));
}

/**
 * A good first lieutenant (K6c, the-ships-company-plan.md) has the spare topsails got up himself, when a par one would
 * offer it, and says so: once, for they are then on their way up or in the tops.
 */
function sparesSentUp(world: World): GameEvent[] {
  const v = ours(world);
  if ((world.skills?.["first-lieutenant"] ?? 0) < 1 || !sparesWanted(world, v) || world.t - v.quarters!.since < SPARES_UP_GRACE) return [];
  return rouseSpares(world, v).length ? [{ t: world.t, type: "SparesSent", significance: 1, data: { role: "first-lieutenant" } }] : [];
}

/**
 * The first lieutenant clearing for action with an enemy in sight (balance-and-spares.md, C5; the user's
 * answer to Q13): the spare topsails are still in the sail room, and he offers to have them got up into the
 * tops, ready to bend. Asked once each time she beats to quarters.
 */
function sparesUpChecks(world: World): Seen[] {
  const v = ours(world);
  // With her close at hand it is too late for them, and the question would stand before the captain in place of the fight (lessons-stranger.md).
  if (!sparesWanted(world, v) || foeAtHand(world)) return [];
  // His foresight (K6c): a poor first lieutenant does not think of them; a good one has sent them up himself (sparesSentUp).
  if ((world.skills?.["first-lieutenant"] ?? 0) !== 0) return [];
  return [noticed("spares-below", { grace: SPARES_UP_GRACE, matter: `quarters:${v.quarters!.since}`, facts: {}, proposal: { kind: "bend", up: true } })];
}

/**
 * The first lieutenant offers to strike the spare topsails below no sooner than this after the retreat is beaten
 * (s; T48, the user, 2026-12-14: "ten minutes or more"). Another enemy may yet come on in that time.
 */
const SPARES_DOWN_AFTER = 10 * 60;

/**
 * Whether things have settled after an action, so that the spare topsails may go below (T48); if not, why not:
 * - "retreat": less than SPARES_DOWN_AFTER since the retreat was beaten;
 * - "guns": the decks not yet cleared: a gun not yet secured, or a chase gun still being shifted back to its port;
 * - "possession": a boat of ours being sent to a prize, on her way to one, or hauled up from tow to go;
 * - "prize": a vessel struck to us and not yet taken possession of (her people may yet think better of it).
 * Null when settled, or with no retreat beaten since she was last at quarters.
 */
export function unsettled(world: World): "retreat" | "guns" | "possession" | "prize" | null {
  const v = ours(world), o = world.officers;
  if (o.retreatAt === undefined) return null;
  if (world.t < o.retreatAt + SPARES_DOWN_AFTER) return "retreat";
  if (Object.values(v.guns?.state ?? {}).some((g) => !g.dismounted && (g.stage !== "secured" || g.shifting))) return "guns";
  const sending = world.ships.slice(1).some((b) => { const bo = boatOfficerOf(b); return bo?.duty === "possessing" || !!bo?.send?.prize; });
  if (v.boats.sendTo || sending) return "possession";
  if (world.convoy?.vessels.some((x) => x.state === "struck")) return "prize";
  return null;
}

/**
 * The first lieutenant, the retreat beaten with spare topsails still in the tops (T33): he offers to have them
 * struck down into the sail room once things have settled (T48, `unsettled`). Asked once each time the retreat
 * is beaten.
 */
function sparesAloftChecks(world: World): Seen[] {
  const v = ours(world), o = world.officers;
  if (o.quartered && !v.quarters) o.retreatAt = world.t;
  o.quartered = !!v.quarters;
  if (v.quarters || o.retreatAt === undefined || !Object.keys(v.ship.roused ?? {}).length || v.crew.bending?.striking?.length) return [];
  if (unsettled(world)) return [];
  return [noticed("spares-aloft", { due: world.t, matter: `retreat:${o.retreatAt}`, facts: {}, proposal: { kind: "bend", down: true } })];
}

/**
 * The captain orders the spare topsails struck below at quarters with an enemy in sight (T33): the first
 * lieutenant says they will be wanted aloft and asks whether that is the captain's wish; yes is the order.
 * Returns whether he asked.
 */
export function askStrikeSpares(world: World): boolean {
  const v = ours(world), o = world.officers;
  if (!v.quarters || !o.enabled || o.silenced.includes("spares-aloft")) return false;
  if (!Object.keys(v.ship.roused ?? {}).length && !v.crew.bending?.rousing?.length) return false;
  const seen = (id: string) => { const k = knownOf(v, id); return !!k && (k.deck || k.masthead); };
  const foe = world.ships.find((x) => foeOf(world, v, x) && seen(x.id));
  if (!foe) return false;
  o.inquiry = { ...ofKind("spares-aloft"), facts: { foe: foe.ship.name }, proposal: { kind: "bend", down: true }, at: world.t, matter: "strike at quarters", offered: true };
  return true;
}

/** The first lieutenant gives the captain this long to see the rig is cut before he offers to haul off (s). */
const REFIT_GRACE = 30;

/**
 * The first lieutenant, the rig badly cut and the enemy in sight and not pressing (balance-and-spares.md,
 * C6; the user's answer to Q14): he suggests hauling off to refit, with the time it would take hove to.
 */
/** Standing away to refit this long (s) and still within her reach, he says he will not get clear of her (T26). */
const REFIT_STALL = 5 * 60;

/**
 * While he refits (T26): hove to, an enemy he can see within her long reach, and he offers to stand away again
 * (the order given again: not clear of her, he stands away); standing away five minutes and still within it,
 * he says she follows.
 */
function refittingChecks(world: World, v: Vessel): Seen[] {
  const o = nearestFoe(world, v), order = v.order!;
  const k = o ? knownOf(v, o.id) : undefined;
  if (!o || !k || !(k.deck || k.masthead)) return [];
  const range = Maths.hypot(o.ship.x - v.ship.x, o.ship.y - v.ship.y);
  if (range > reachOf(o.cls).long) return [];
  const facts = { name: o.ship.name, range: String(Math.round(range)) };
  if (order.refit === "lying-to") return [noticed("refit-in-reach", { grace: 0, matter: "", facts, proposal: { kind: "refit" } })];
  if (world.t - (order.refitFrom ?? world.t) < REFIT_STALL) return [];
  return [noticed("refit-followed", { grace: 0, matter: "", facts, proposal: null })];
}

function refitChecks(world: World): Seen[] {
  const v = ours(world);
  if (v.order?.spec.kind === "refit" && v.order.status === "active") return refittingChecks(world, v);
  if (!v.quarters || v.order?.spec.kind === "refit" || pressing(world, v) || !refitWanted(world, v)) return [];
  const seen = (id: string) => { const k = knownOf(v, id); return !!k && (k.deck || k.masthead); };
  if (!world.ships.some((o) => foeOf(world, v, o) && seen(o.id))) return [];
  const seconds = Math.round(refitSeconds(world, v) * STILL_FACTOR);
  return [noticed("refit-wanted", { grace: REFIT_GRACE, matter: "", facts: { seconds: String(seconds) }, proposal: { kind: "refit" } })];
}

/** Under this much headway (m/s, half a knot) she has no way on her. */
const NO_WAY = 0.25;
/** So long after she is free of the ground he asks to cast her, no course being given (s); and one tack is clear of the land by so much more water on it (m, `offing`). ESTIMATES. */
const CAST_FOR = 600, CLEARER = 15;

/**
 * Weighed, or her cable slipped, cut or parted, and no course given (T234): she lies head to wind and gathers sternway, or pays off of herself under what sail is ordered, nobody conning her. He asks to cast her, on the tack with the
 * deeper water by it if the chart shows one, else the way her head is falling.
 */
function castChecks(world: World): Seen[] {
  const v = ours(world), { crew, ship } = v, m = crew.manoeuvre;
  if (v.weighedAt === undefined || world.t - v.weighedAt > CAST_FOR || crew.helm.order.kind !== "rudder" || crew.underWay || (m && !m.done) || conOf(world).helm !== "captain") return [];
  if (ship.aground || (v.anchors ?? []).some((a) => a.where === "down" && !a.lead)) return [];
  // Hove to by the captain's word she wants no course; nor with a boat of ours in sight coming off to her, which is what he has weighed for (the user's game, 2026-12-27).
  if (m?.kind === "heave-to" || world.ships.slice(1).some((b) => boatOfficerOf(b)?.duty === "returning" && inSight(world, v, b))) return [];
  const env = envOf(world), close = crew.weatherliness.closeHauledTwa;
  if (env.wind.speed < BECALMED) return [];
  const room = (tack: 1 | -1) => (world.coast ? offing(world, norm360(env.wind.dir - tack * close)) : 0), more = room(1) - room(-1);
  const clear = Math.abs(more) >= CLEARER, tack = (clear ? more > 0 : chooseCourse(ship, crew.helm.order, env, close).tack > 0) ? "starboard" : "larboard";
  const facts = { how: "weighed", ...(v.byCable ? { cable: "yes" } : {}), tack, ...(clear ? { clear: "yes" } : {}), ...(Math.abs(norm180(env.wind.dir - ship.heading)) < close ? { head: "yes" } : {}) };
  return [noticed("stalled", { grace: 5, facts, matter: `weighed ${v.weighedAt}`, proposal: { kind: "under-way", tack } })];
}

/** He gives the captain a minute before he offers to get her under way (s). */
const STALLED_GRACE = 60;

/**
 * The master on how she handles, the captain conning her (under-way.md, U3 and U5): she lies stalled
 * under orders that mean her to sail, and he offers to get her under way; or the sails are the
 * captain's, she is close-hauled and gripes up with her helm hard a-weather, and he asks to brail up
 * the spanker. Not while a manoeuvre is in hand, nor while he is getting her under way already.
 */
function handlingChecks(world: World): Seen[] {
  const v = ours(world), { crew, ship } = v, o = world.officers;
  const con = conOf(world);
  const m = crew.manoeuvre;
  if (con.helm !== "captain" || crew.underWay || (m && !m.done) || m?.kind === "heave-to") return [];
  if (ship.aground) return []; // held by the ground, not stalled: getting her under way will not serve (the-coast.md, CS5)
  const helm = crew.helm.order;
  if (helm.kind !== "course" && helm.kind !== "wind") return [];
  const env = envOf(world), close = crew.weatherliness.closeHauledTwa;
  if (env.wind.speed < BECALMED) return [];
  const twa = norm180(env.wind.dir - ship.heading);
  // In irons, or held inside the wind by a course she cannot lie: she will not sail so, whatever way she carries for a moment. But with way on
  // her and her head on that course she is only pinched: a brig sixty degrees off the wind at five knots was said to be in irons (2027-01-01).
  // (A course she could lie when it was given, and the wind has headed her, is "headed", with its own proposal.)
  const cannotLie = helm.kind === "course" && !answersHelm(ship, helm.heading) && o.courseLay?.inside === true && Math.abs(norm180(env.wind.dir - helm.heading)) < couldLie(v) - IRONS_MARGIN && Math.abs(twa) < couldLie(v) - IRONS_MARGIN;
  const irons = inIrons(ship, env, close) || cannotLie;
  // Stopped on purpose, he says nothing of it (under-way.md, U3): no canvas set to drive her, a yard laid aback
  // or waiting to be, or a boat of hers away (lying to for it).
  if (stoppedOnPurpose(world, v)) return [];
  if (irons || ship.u < NO_WAY) {
    const onto = chooseCourse(ship, helm, env, close);
    const tack = onto.tack > 0 ? "starboard" : "larboard";
    const how = irons ? "irons" : "still";
    return [noticed("stalled", { grace: STALLED_GRACE, facts: { how, tack }, proposal: { kind: "under-way", tack } })];
  }
  // Damaged aloft, the master's watch on her balance has a step he would take (balance-and-spares.md, B3).
  const step = con.sails === "captain" ? crew.balance?.pending : null;
  if (step) {
    const spec = v.cls.sails.find((x) => x.id === step.sail);
    const facts = { helm: step.side === "fore" ? "lee" : "weather", cause: causeOf(v.cls, ship, step.side).join("|"), balance: step.kind, name: step.label, foreAft: spec?.kind === "fore-aft" ? "yes" : "no" };
    const work = step.kind === "hand" ? "furl" : step.kind === "reef" ? "reef" : step.kind === "set" ? "set" : "clew-up";
    return [noticed("out-of-balance", { grace: GRIPING_GRACE, facts, proposal: { kind: "handle-sail", work, sails: [step.sail], name: `the ${step.label}` } })];
  }
  if (crew.balance && damageAloft(ship)) return []; // damaged, his watch on her balance speaks for her helm
  // Griping: close-hauled with the sails the captain's, the spanker drawing, and her helm hard a-weather.
  const spanker = v.cls.sails.find((s) => s.id === "spanker");
  const drawing = spanker && isSet(ship.sails.spanker!) && ship.trim.spanker.mode === "auto";
  if (con.sails === "captain" && drawing && Math.abs(twa) < close + POINT && (o.weatherHelm ?? 0) > MUCH_WEATHER_HELM) {
    return [noticed("griping", { grace: GRIPING_GRACE, facts: { tack: twa >= 0 ? "starboard" : "larboard" }, proposal: { kind: "shiver", groups: ["spanker"], name: `the ${spankerName(v.cls)}` } })];
  }
  return [];
}
const IRONS_MARGIN = 5; // degrees inside close-hauled


/**
 * The sweeps (sweeps.md, S6), for a class that has them. Out: the master offers to lay them in once the sails draw, and
 * the first lieutenant to relieve the men once they tire. In, becalmed (`still`: not stopped on purpose, at anchor or
 * aground): at quarters with an enemy's long guns reaching us where nothing of ours reaches her, the first lieutenant
 * offers to sweep down on her; else, with no way on, the master offers to get them out.
 */
function sweepsChecks(world: World, stopped: boolean): Seen[] {
  const v = ours(world);
  if (!v.cls.sweeps) return [];
  if (sweepsOut(v)) {
    const s = v.sweeps!;
    if (world.t < s.ready) return [];
    // Their clocks run from when it was seen, not from the latest change of sail or course: the station keeper making
    // and shortening sail in a breeze neither stops the sails drawing nor rests the men (found in the sweeps' demo).
    const since = (kind: FindingKind) => world.officers.findings.find((f) => f.kind === kind)?.since ?? world.t;
    if (v.ship.u > SAILS_DRAWING_KN * KNOT && !underSweeps(v)) return [noticed("sails-drawing", { due: since("sails-drawing") + GRACE.harm, facts: {}, proposal: { kind: "sweeps", work: "in" } })];
    // Lying at anchor or on the ground there is nothing for them to pull at (2026-12-28: asked for every hour of a night on the sand).
    if (world.t - s.fresh >= FATIGUE_AFTER && !v.crew.moored && !v.ship.aground) return [noticed("sweeps-tiring", { due: since("sweeps-tiring") + GRACE.harm, matter: String(s.fresh), facts: {}, proposal: { kind: "sweeps", work: "relieve" } })];
    return [];
  }
  if (stopped || v.ship.aground || envOf(world).wind.speed >= BECALMED) return [];
  if (atQuarters(world)) {
    // She has the range of us: her long guns reach us, and at that range her broadside outweighs ours (the Lougen's
    // long guns against the Seagull's carronades and her two sixes).
    const her = enemiesInSight(world).find((e) => {
      const r = Maths.hypot(e.ship.x - v.ship.x, e.ship.y - v.ship.y);
      return r <= reachOf(e.cls).long && broadsideAt(e.cls, r) > broadsideAt(v.cls, r);
    });
    if (her) return [noticed("out-ranged", { matter: her.id, facts: { name: her.ship.name }, proposal: { kind: "sweeps", work: "out" } })];
  }
  if (v.ship.u >= NO_WAY) return [];
  return [noticed("becalmed", { grace: STALLED_GRACE, facts: {}, proposal: { kind: "sweeps", work: "out" } })];
}
/** Griping up with her helm hard over, she will fly up into the wind within the minute: he asks quickly (s). */
const GRIPING_GRACE = 15;

/** What the competent master sees now. */
function checks(world: World, twa: number): Seen[] {
  const o = world.officers, { ship, cls } = ours(world);
  const was = (k: FindingKind) => o.findings.some((f) => f.kind === k);
  const out: Seen[] = [];
  const close = couldLie(ours(world));
  const tack = twa >= 0 ? "starboard" : "larboard";
  const facts = { pointOfSail: o.pointOfSail, tack };

  // Headed: under a course order, the wind has come inside the closest she will lie. A course she could
  // not lie when it was given was never headed: if she is stalled on it, that is another matter (U3).
  const order = ours(world).order;
  if (order?.spec.kind === "steer") {
    if (o.courseLay?.order !== order.id) o.courseLay = { order: order.id, inside: Math.abs(twa) < close };
    const inside = Math.abs(twa) < close - (was("headed") ? POINT / 4 : POINT / 2);
    if (inside && !o.courseLay.inside) out.push(noticed("headed", { facts, proposal: { kind: "full-and-by", tack } }));
  }

  // The sail plan: under "all she can carry" the master sees to it himself; the captain's own plan,
  // under the same conditions, is his choice.
  // Keeping station, holding a speed of our own or laying a vessel aboard, he works the sail for it himself.
  // Under a plan the captain named (T160) he shifts and reefs within it himself, and offers only more than it allows.
  const underPlan = conOf(world).sailWork === "plan";
  if ((carryingSail(world) && !underPlan) || ours(world).crew.station || ours(world).crew.speed || ours(world).crew.task?.kind === "alongside" || o.captainSailAt > o.conditionsAt) return out;
  let judged: SailJudgement | null = null;
  const judge = () => (judged ??= recommendSail(world, { free: underPlan }));
  const current = presetSet(ship, cls);
  const proposal = (preset: string): OrderSpec => ({ kind: "make-sail", preset });

  const studding = !underPlan && cls.sails.some((s) => s.studding && isSet(ship.sails[s.id]!));
  if (studding && o.awa! < (was("studding-forward-of-beam") ? STUDDING_OFF : STUDDING_ON)) {
    const rec = judge().preset;
    out.push(noticed("studding-forward-of-beam", { facts: { ...facts, proposed: rec }, proposal: proposal(rec) }));
  }

  // Pressed hard: straining now, or carrying more than will bear at the top of the force.
  if (!underPlan) {
    const j = current || o.stress! > PRESSED_OFF ? judge() : null;
    const now = j && current ? j.plans.find((p) => p.preset === current) : undefined;
    const straining = o.stress! > (was("pressed-hard") ? PRESSED_OFF : PRESSED_ON);
    const overRated = now !== undefined && now.maxStress > 1;
    if (j && (straining || overRated)) {
      const rec = j.plans.find((p) => p.preset === j.preset)!;
      if (j.preset !== current && (!now || rec.area < now.area)) {
        // Straining now is worse than more than she will bear at the top of the force; near breaking, worse again.
        const level = o.stress! > PRESSED_WORSE ? 2 : straining ? 1 : 0;
        out.push(noticed("pressed-hard", { level, facts: { ...facts, proposed: j.preset, why: straining ? "straining" : "gusts" }, proposal: proposal(j.preset) }));
      }
    }
  }

  // But a stream he knows of is against her, and that is a reason of need: he asks for the sail that would stem it, darkened or not.
  const stemming = current && !standingInUnsure(world) ? streamAgainst(world) : null;
  if (stemming) {
    const j = judge(), now = j.plans.find((p) => p.preset === current), rec = j.plans.find((p) => p.preset === j.preset)!;
    if (now && j.preset !== current && rec.area > now.area && rec.speedKn - now.speedKn >= MORE_SAIL_GAIN) {
      out.push(noticed("sail-for-stream", { due: world.t, matter: "more sail against the stream", facts: { ...facts, set: current!, proposed: j.preset, gainKn: (rec.speedKn - now.speedKn).toFixed(1), ...(stemming.stems(rec.speedKn * Math.min(1, toKnots(world.wind.meanSpeed) / j.designKn)) ? { stems: "yes" } : {}) }, proposal: proposal(j.preset) }));
    }
  }

  // Filled away from lying hove to by an order that named no sail, her courses hang in their gear as he hauled them up for it, and she goes the slower for as long as nobody speaks of them (a player beat to the pilot's
  // entry under eight sails for fifty minutes, 2027-01-01). She has the rest of a plan set, and will bear it whole: he asks to set them, once for each order.
  const without = !current && ours(world).crew.manoeuvre?.kind !== "heave-to" ? hauledFrom(ship, cls) : null;
  if (without && !underSweeps(ours(world)) && ours(world).lights !== "darkened" && !standingInUnsure(world)) {
    const j = judge(), whole = j.plans.find((p) => p.preset === without), rec = j.plans.find((p) => p.preset === j.preset)!, seen = o.ordersSeen;
    if (whole && rec.area >= whole.area) out.push(noticed("could-carry-more", { matter: `courses|orders ${seen?.id ?? 0}`, notBefore: (seen?.at ?? -Infinity) + GRACE.opportunity, facts: { ...facts, proposed: without, hauled: "yes" }, proposal: proposal(without) }));
  }

  // Darkened, standing in to be unseen (21's play of the pickup night), the master does not press for more sail.
  // Nor standing in unsure of her place (T206), nor rowed by order with her sails furled (the user's UAT, 2026-12-28).
  if (current && !stemming && !underSweeps(ours(world)) && ours(world).lights !== "darkened" && !standingInUnsure(world)) {
    const j = judge();
    const now = j.plans.find((p) => p.preset === current);
    const rec = j.plans.find((p) => p.preset === j.preset)!;
    if (now && j.preset !== current && rec.area > now.area && rec.speedKn - now.speedKn >= MORE_SAIL_GAIN) {
      // Asked once (findings.ts, ONCE): the matter is the plan in this force of wind under these orders of the captain's (T89).
      // A new order gives the captain the usual grace before he is asked, as a change of conditions does. At night a no
      // stands for the night, whatever the plan or the orders, until the force of the wind changes (the coordinator's
      // word, 2026-12-18: asked again after a change of course).
      const night = lightsShow(lightNow(world));
      const seen = o.ordersSeen, matter = night ? `night|force ${world.watch.windForce}` : `${j.preset}|force ${world.watch.windForce}|orders ${seen?.id ?? 0}`;
      const notBefore = (seen?.at ?? -Infinity) + GRACE.opportunity;
      out.push(noticed("could-carry-more", { matter, notBefore, facts: { ...facts, proposed: j.preset, gainKn: (rec.speedKn - now.speedKn).toFixed(1) }, proposal: proposal(j.preset) }));
    }
  }
  return out;
}


