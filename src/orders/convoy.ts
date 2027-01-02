/**
 * The scattered convoy of the first command (the-first-command.md, "The fight"): a first, coded form
 * of what each French vessel believes of the sloop and does about it, the merchants striking and being
 * taken, and the count kept for the end. It stands in for phase 2's steps E (the convoy), F's belief and
 * B, P (boats and prizes), which the plan puts after the user's UAT; the user asked for something
 * playable overnight (docs/review/first-command-overnight.md says what is stood in and how).
 *
 * Belief, by coded rules: a French master takes the sloop for a friend until something shows her an
 * enemy. Her British colours read within COLOURS_READ; any gun she fires, heard within HEARD; or her
 * British build seen through at close range: SEEN_THROUGH under French colours, and further with none
 * shown. An escort that knows her an enemy beats to quarters and her captain fights (captain.ts).
 *
 * The merchants follow the-merchant-masters.md: each master gathers on the gun-brig, or comes to the
 * sloop under French colours when she is nearer (MM2, MM3); sees through her by his character and his
 * own dice (merchant-master.ts, MM4); gives the alarm, then strikes under her guns (within STRIKE_RANGE,
 * run out and bearing) or runs for the fog, weighing each shot of hers that falls near him by the
 * research's odds. A struck vessel is taken when the sloop's boat comes alongside her and puts a prize
 * crew aboard, under the sloop's own colours (the-convoy-and-the-summons.md, 5; boat-officer.ts, `possess`).
 */
import * as Maths from "../core/maths.ts";
import { knownOf, spokenName } from "./known.ts";
import { slip, tackleOf } from "./anchors.ts";
import { takePrize } from "./prizes.ts";
import { noteOurShots, stepPress } from "./press.ts";
import { stepRetake } from "./retake.ts";
import { bearingTo, headingToMake, rangeTo } from "../core/relative.ts";
import { streamAt } from "../coast/streams.ts";
import { norm180, norm360, POINT } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { BECALMED, beaufortForce } from "../weather/beaufort.ts";
import { coasterSail } from "./coaster.ts";
import { captainOf } from "./captain.ts";
import { colours, falseColours, nationOf, showColours } from "./colours.ts";
import { boatBoundFor, boatToSend, isOurBoat, manPrize, shipPrizeOfficer } from "./boats.ts";
import { HAIL, officerOf } from "./boat-officer.ts";
import { stepHerBoats, type HerBoat } from "./her-boat.ts";
import { gunsOf } from "./guns.ts";
import { bears, ceaseFiring, setGunTarget } from "./firing.ts";
import { seesThrough, strikeChance, type Master, type MasterKind, type StrikeCause } from "./merchant-master.ts";
import { cheerSeen, doubtOf, gaveAway } from "./disguise.ts";
import { offerColoursOnAlarm, offerColoursToTakeHer } from "./officers.ts";
import { clearEquivalent, vesselTarget } from "./clarity.ts";
import { belay, issueOrder } from "./orders.ts";
import { endStation } from "../crew/station.ts";
import { CHALLENGE_RANGE, endChallenge, gainTime, makeChallenge, type Challenge } from "./private-signal.ts";
import { beatToQuarters } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
import { visibleAt } from "../weather/visibility.ts";
import { envOf, ours, seedFor, type Vessel, type World } from "./world.ts";
import { startBoxOff } from "../crew/manoeuvres.ts";
import { sightOf } from "./sight.ts";
import { hasStruck } from "./strike.ts";

export const COLOURS_READ = 2 * NAUTICAL_MILE; // an ensign made out by glass in daylight (ESTIMATE)
export const HEARD = 5 * NAUTICAL_MILE; // a gun heard over a quiet sea (ESTIMATE)
export const SEEN_THROUGH = 3 * CABLE; // an escort's officers, under French colours: her British build and cut of sail (ESTIMATE)
export const SEEN_THROUGH_NONE = 1 * NAUTICAL_MILE; // with no colours shown, a stranger is looked at harder (ESTIMATE)
export const COME_TO = 2.5 * NAUTICAL_MILE; // a merchant taking her for a friend closes her for news and protection
/**
 * How long a master takes, from his people's first reading of our French colours, before he bears up to come to us
 * (s; T114, the user's UAT: they came about the moment the flag went up). He takes up his glass, looks at her and at
 * the brig, and calls the hands. Drawn for each master between these (the coordinator's default, 2026-12-19; ESTIMATE).
 */
export const PONDER: readonly [number, number] = [180, 480];
/**
 * Her head come round this far from where it lay when she bore up, as our people see it, and they see her altering
 * towards us (T114: a point or two, as the watch on vessels judges a change of course; ESTIMATE).
 */
export const TURN_SEEN = 1.5 * POINT;
/** One that bore up and has not been seen to turn (she lay already near her new course) is told after this (s). */
export const STANDING_SEEN = 180;
/** Within this of our guns, run out and bearing, a master who knows us is overhauled (MM4; T143, the user: "strikes at 1/4 mile"). */
export const STRIKE_RANGE = 2.5 * CABLE;
/**
 * T151 (the user's interview, 2026-12-20): a struck merchant not yet taken possession of is held by any English vessel
 * within this, three quarters of a mile: the sloop, a boat of hers afloat, or a prize with our prize crew aboard...
 */
export const LEFT_RANGE = 0.75 * NAUTICAL_MILE;
/** ...and left so long with none, her master weighs running (s)... */
export const LEFT_FOR_S = 120;
/** ...weighing it again this often while she is left (s)... */
export const RUN_AGAIN_EVERY_S = 600;
/** ...and runs at each weighing with this chance, by his kind (ESTIMATES, the user's answer). Escorts never run. */
export const RUN_AGAIN: Record<MasterKind, number> = { timid: 0.25, ordinary: 0.5, stubborn: 0.75 };
/** The first lieutenant warns that she is not yet ours as the sloop draws out to this from her (T151), once for her. */
export const LEFT_WARN = 6 * CABLE;
export const ACROSS_BOWS = 1.5 * CABLE;
/** "She stands on" is not said again within this (s). */
const STOOD_ON_S = 20;
/**
 * Whether a shot has brought her to is seen only after a while (s): her report waits so long, and is not made if she
 * has struck by then (ticket T30: "stands on" and "has struck" in one minute). ESTIMATE.
 */
export const STOOD_ON_TELL = 60;
export const ESCAPED = 9 * NAUTICAL_MILE; // beyond sight, among the fog banks
/**
 * A merchant running that has lost the sloop this long (s) and is in the fog stops and lies to (ESTIMATE;
 * the-convoy-orders.md, 9). Short of the fog she runs on until she reaches it (T63).
 */
export const LOST_S = 300;
/**
 * She is in the fog when a ship can be made out no further than this from where she lies (m). STAND-IN: no
 * source to hand; two cables is about the length of a convoy's line close up, so in it she is hidden.
 */
export const IN_FOG = 2 * CABLE;
export const LOOK_EVERY = 10; // s
/** Musket shot: a hit inside it is point blank (about two hundred yards). */
export const MUSKET_SHOT = 1 * CABLE;
/** So many of her shot falling about a merchant at once is a broadside. */
export const BROADSIDE_NEAR = 3;
/** Plainly faster: the sloop's way more than hers by this, within a quarter mile (research: +20 to every figure). */
export const PLAINLY_FASTER = 1 * KNOT;
export const QUARTER_MILE = 0.25 * NAUTICAL_MILE;
/** An escort fighting within a mile, or the fog within half a mile, gives him hope: twenty less to every figure. */
export const ESCORT_HOPE = 1 * NAUTICAL_MILE;
export const FOG_HOPE = 0.5 * NAUTICAL_MILE;
const ODDS = 0.2;
/** A musket or swivel fired as the alarm is heard this far over a quiet sea (ESTIMATE; a great gun is HEARD). */
export const ALARM_HEARD = 1 * NAUTICAL_MILE;
/** The ensign is bent on and run up to the masthead in this long, and flies from then until she strikes (s). */
export const ALARM_UP = 30;
/** A merchant taking cover keeps this far beyond the gun-brig, on her far side from the sloop (MM6). */
export const COVER = 1.5 * CABLE;
/** She makes for cover only if her way there passes no nearer the sloop than this: beyond her carronades' reach. */
export const SHUN = 4 * CABLE;

export type Belief = "friend" | "enemy";
/**
 * "sheltering": a coaster's master has her in hand (coaster.ts, the anchorage's stranger, anchoring.md Decided here 20):
 * standing in, at anchor, weighing. The convoy leaves her sailing to him, and judges what she makes of us by her own
 * book's colours read; fired on, or knowing us, she is the convoy's like any merchant.
 */
export type MerchantState = "lying-to" | "in-company" | "gathering" | "closing" | "running" | "covering" | "struck" | "taken" | "escaped" | "sheltering";
/** The escort the scattered convoy gathers on: the gun-brig, the escort's commander (the-merchant-masters.md, MM2). */
export const GATHER_ON = "vigilante";
/**
 * T79 (the agent's UAT, 2026-12-16): a struck escort still to be taken possession of holds the day open while
 * she lies within this of the sloop (Decided here: the ticket's default, for the user to overrule)...
 */
export const POSSESSION_RANGE = 2 * NAUTICAL_MILE;
/** ...for up to this long after she struck, or while a boat, ours or hers, is on its way to her (s). */
export const POSSESSION_WAIT_S = 3600;

export interface ConvoyVessel {
  id: string;
  role: "escort" | "merchant";
  believes: Belief;
  /** Merchants: what she is doing. */
  state?: MerchantState;
  /** The escort she keeps company with (the merchant in company). */
  follows?: string;
  /** When she struck (T79: the day waits for an escort to be taken; T83 d: the first lieutenant reminds of her). */
  struckAt?: number;
  /** When she was taken. */
  takenAt?: number;
  /** Possession: since when the sloop has lain by her, struck. */
  byUsSince?: number | null;
  /** Summoned by hail to strike (T155, item 5): when her master gives his answer (s). */
  summonedAt?: number;
  /** Merchants: her master (the-merchant-masters.md, MM1). */
  master?: Master;
  /** Merchants: when she gave the alarm, her ensign at the masthead and a musket fired (MM4). */
  alarmAt?: number;
  /** Merchants: how many of the sloop's shot have fallen about her or struck her (MM4). */
  shotsNear?: number;
  /** When the first lieutenant last said she stands on (s). */
  stoodOnAt?: number;
  /** When her standing on is to be told (STOOD_ON_TELL after the shot), if she is still free then. */
  standsOnDue?: number;
  /** The warning shot that will be told fell wide of her (T81). */
  wide?: boolean;
  /** Merchants: our masthead has reported her alarm (MM5). */
  alarmTold?: boolean;
  /** Merchants: she has heard the guns open between an escort and the sloop (T70): no cover now, she runs for the fog. */
  gunsHeard?: boolean;
  /** Whether her master obeys each of the commodore's signals: drawn when he first sees it. */
  obeys?: Partial<Record<ConvoySignal, boolean>>;
  /** An escort: when she first knew the sloop an enemy, and since when she has lain close aboard her beaten (press.ts). */
  active?: { t: number; range: number };
  /** A prize of ours: since when an escort has lain within RETAKE_WITHIN of her; retaken, by whom (retake.ts). */
  under?: number;
  retakenBy?: string;
  /** Struck, and hailed to send her own boat across with her captain and papers (T62, her-boat.ts). */
  herBoat?: HerBoat;
  /** Running, she lost the sloop while in the fog, and lies to there (the-convoy-orders.md, 9; T63). */
  lostSloop?: boolean;
  /** An escort's shots counted, and when she last fired (press.ts: a sloop that does not answer her is slack). */
  shots?: number;
  firedAt?: number;
  alongsideSince?: number;
  /** An escort: when her boarders mustered to lay the sloop aboard (press.ts, T83). */
  mustered?: number;
  /** Merchants: her master's pause before bearing up to French colours (s, PONDER), drawn when first wanted (T114). */
  ponder?: number;
  /** Merchants: when she bore up to come to us, her head then, and whether our people have been told (T114). */
  boreUp?: { t: number; heading: number; told?: true };
  /** Merchants: come to us, our master keeping station on her close by, she holds her own course for him (T177). */
  holdsForUs?: true;
  /** Struck and not taken (T151): since when no English vessel has been within LEFT_RANGE, and when her master next weighs running. */
  leftSince?: number;
  weighAt?: number;
  /** She struck, was left, and made off (T151); and whether we were then fighting an escort. */
  ranAfterStriking?: true;
  ranWhile?: "engaged" | "left";
  /** The first lieutenant has warned that she is not yet ours (T151). */
  leftWarned?: true;
}

export interface Convoy {
  vessels: ConvoyVessel[];
  /** Where the merchants run to: the fog bank (world m). */
  fog: { x: number; y: number };
  /** When the fog closes and the day ends (game s). */
  endsAt: number;
  nextLook: number;
  /**
   * The sloop fired under colours not her own: French, or none with the French in sight (the-convoy-orders.md,
   * 1). The career ends, whatever follows (the plan, "False colours"). `firedUnder` says which.
   */
  firedUnderFalseColours: boolean;
  firedUnder?: "french" | "none";
  /** The end, once it has come: why. */
  ended: null | "all-done" | "fog" | "taken" | "blown-over" | "made-port";
  /**
   * The anchorage's blow (J6; T109, the user, 2026-12-18): a stranger's convoy only. `gale`, the mean wind has reached
   * force 7; `easedSince`, since then it has been down to force 4 and she has held (no anchor dragging, not on the
   * ground), unbroken. An hour of it, the first lieutenant offers to leave the rest of the day to the officers
   * (`leaveTheDayOffered`); the captain's yes ends it (`leaveTheDay`).
   */
  blow?: { gale: boolean; easedSince: number | null };
  /**
   * One stranger and no escorts (the anchorage, anchoring.md Decided here 20): she runs for the open sea (`fog` is her
   * offing), and the day ends at `endsAt` with no fog. The first command's own words (its count in the
   * status, its report, the convoy lost to sight) are not said.
   */
  stranger?: true;
  /** The escort that took the sloop (the-convoy-orders.md, 8). */
  takenBy?: string;
  /** When our guns last fired (press.ts: slack). */
  /** When the sloop was first seen beaten (press.ts): a careful escort's captain waits BOARD_CAREFUL_S from then before he boards. */
  beatenSince?: number;
  lastShot?: number;
  /** The master has remarked on the merchants coming to us (once a level; the-merchant-masters.md, MM3). */
  remarked?: boolean;
  /** Each master's own dice, seeded from the world's state and her id, so his chances change nothing else (MM4). */
  dice?: Record<string, Rng>;
  /** The first lieutenant has offered our colours on seeing the alarm (once a level; MM5). */
  alarmOffered?: boolean;
  /** The commodore's private signal to the sloop, once a level (the-private-signal.md). */
  challenge?: Challenge;
  /** The commodore's signals to the convoy, each made once (the escort's signals; see `signal`). */
  signals?: { kind: ConvoySignal; at: number; by: string }[];
  /** The commodore's signals to his consort that our officer of the watch has reported, as "vessel:serial" (T72, consort.ts). */
  consortSeen?: string[];
  /** The last of each commodore's signals told, and when (consort.ts: the same one not told again within five minutes). */
  consortTold?: Record<string, { t: number; number?: number }>;
}

/**
 * The gun-brig's signals to her convoy, as commodore (research SOURCED, 1796: "follow me", "take refuge
 * in the nearest port", "every man for himself"; here with no port, the fog): "close on me" once she
 * knows the sloop an enemy, "make for the fog" when the lugger is beaten, "every man for himself" as
 * she strikes.
 */
export type ConvoySignal = "close-on-me" | "make-for-fog" | "every-man";
/** Each master who sees a signal obeys it this often, by his own dice (SOURCED that not all obeyed; the figure an ESTIMATE). */
export const OBEYS = 0.75;
/** One master's draw, whether he obeys a signal. */
export const obeys = (dice: Rng): boolean => dice.next() < OBEYS;

export function createConvoy(vessels: ConvoyVessel[], fog: { x: number; y: number }, endsAt: number): Convoy {
  return { vessels, fog, endsAt, nextLook: 0, firedUnderFalseColours: false, ended: null };
}

/** A merchantman that has struck, and no boat of ours is there or on her way. */
export const nobodySent = (w: World, x: ConvoyVessel): boolean => x.role === "merchant" && x.state === "struck" && !x.herBoat && !boatBoundFor(w, x.id);

const vesselOf = (w: World, id: string) => w.ships.find((v) => v.id === id);

/** What the French have to show for it so far: escorts beaten, merchants taken, struck and escaped. */
export function convoyCount(w: World): { escortsBeaten: number; escorts: number; taken: number; struck: number; escaped: number; merchants: number } {
  const c = w.convoy!;
  const escorts = c.vessels.filter((x) => x.role === "escort"), merchants = c.vessels.filter((x) => x.role === "merchant");
  return {
    escorts: escorts.length,
    escortsBeaten: escorts.filter((x) => vesselOf(w, x.id)?.rulings?.beaten).length,
    merchants: merchants.length,
    taken: merchants.filter((x) => x.state === "taken").length,
    struck: merchants.filter((x) => x.state === "struck").length,
    escaped: merchants.filter((x) => x.state === "escaped").length,
  };
}

/** A success below par (T149, the user): one escort beaten and a merchant taken; par itself is not below it. */
export function belowParMet(w: World): boolean {
  const n = convoyCount(w);
  return n.escortsBeaten >= 1 && n.taken >= 1 && !parMet(w);
}

/** Par (the user's): both escorts beaten and one merchant taken. */
export function parMet(w: World): boolean {
  const n = convoyCount(w);
  return n.escortsBeaten === n.escorts && n.taken >= 1;
}

function ev(w: World, type: string, significance: GameEvent["significance"], data: Record<string, unknown>): GameEvent {
  return { t: w.t, type, significance, data };
}

/** A master's own dice (as the umpires' are: rulings.ts). */
function diceOf(w: World, cv: ConvoyVessel): Rng {
  const c = w.convoy!;
  c.dice ??= {};
  return c.dice[cv.id] ??= new Rng(seedFor(w.rng, `${cv.id}:dice`));
}

/** Her master's pause before he bears up to French colours (PONDER): drawn once, on dice of its own (T114). */
export function ponderOf(w: World, cv: ConvoyVessel): number {
  return (cv.ponder ??= new Rng(seedFor(w.rng, `${cv.id}:ponder`)).range(PONDER[0], PONDER[1]));
}

/** The colours her people last made out on the sloop, and when (her book, known.ts); undefined if none read. */
const ourColoursSeen = (w: World, v: Vessel) => knownOf(v, ours(w).id)?.made?.colours;

/** A master with no character drawn (a convoy made by hand) is an ordinary one. */
const masterOf = (cv: ConvoyVessel): Master => (cv.master ??= { kind: "ordinary", kept: 1 });

/** Whether the sloop's guns are run out and bear on her, within STRIKE_RANGE: she is overhauled (MM4, T143). */
function underOurGuns(w: World, v: Vessel): boolean {
  const us = ours(w);
  if (rangeTo(us.ship, v.ship) > STRIKE_RANGE) return false;
  const st = gunsOf(us);
  return (us.cls.armament ?? []).some((g) => st.state[g.id]?.stage === "run-out" && bears(us, g, v.ship));
}

/**
 * Twenty points more to every figure of striking when the sloop is plainly faster and within a quarter
 * mile; twenty less when an escort is fighting within a mile of her, or the fog is within half a mile
 * (research, ESTIMATE).
 */
export function strikeModifier(w: World, v: Vessel): number {
  const c = w.convoy!, us = ours(w);
  let m = 0;
  if (us.ship.u > v.ship.u + PLAINLY_FASTER && rangeTo(us.ship, v.ship) < QUARTER_MILE) m += ODDS;
  const fighting = c.vessels.some((x) => {
    const e = x.role === "escort" && x.believes === "enemy" ? vesselOf(w, x.id) : undefined;
    return !!e && !e.rulings?.beaten && !!captainOf(e)?.fighting && rangeTo(e.ship, v.ship) <= ESCORT_HOPE;
  });
  if (fighting || rangeTo(v.ship, c.fog) <= FOG_HOPE) m -= ODDS;
  return m;
}

/**
 * Whether `viewer` has the alarm `cv` gave (MM5): the musket heard within ALARM_HEARD at the look it was
 * fired, or the ensign at her masthead made out, as an ensign is, within COLOURS_READ through any fog
 * between them, from ALARM_UP after it was made until she strikes.
 */
function alarmReaches(w: World, cv: ConvoyVessel, maker: Vessel, viewer: Vessel): boolean {
  if (cv.alarmAt === undefined || maker === viewer) return false;
  if (w.t - cv.alarmAt <= LOOK_EVERY + 1e-9 && rangeTo(maker.ship, viewer.ship) <= ALARM_HEARD) return true;
  return w.t + 1e-9 >= cv.alarmAt + ALARM_UP && free(cv) && clearEquivalent(w, viewer, vesselTarget(maker)) <= COLOURS_READ;
}

/**
 * A merchant of the convoy struck to the sloop, seen by `viewer`: her colours down and lying to under
 * bare poles, made out within COLOURS_READ through any fog (the summons plan, section 6). Her name.
 */
function strikeSeen(w: World, viewer: Vessel): string | undefined {
  for (const x of w.convoy!.vessels) {
    if (x.role !== "merchant" || (x.state !== "struck" && x.state !== "taken")) continue;
    const v = vesselOf(w, x.id);
    if (v && v !== viewer && clearEquivalent(w, viewer, vesselTarget(v)) <= COLOURS_READ) return v.ship.name;
  }
  return undefined;
}

/** The first alarm of the convoy's that reaches this vessel, if any. */
function alarmFor(w: World, viewer: Vessel): ConvoyVessel | undefined {
  return w.convoy!.vessels.find((x) => {
    const maker = x.alarmAt !== undefined ? vesselOf(w, x.id) : undefined;
    return !!maker && alarmReaches(w, x, maker, viewer);
  });
}

/**
 * The alarm passed on (MM5): a French vessel that has it knows the sloop for the enemy (she is the only
 * stranger in sight), and a merchant gives the alarm herself, so that it runs down the convoy. Our
 * masthead reports each alarm it has; under French colours the first lieutenant draws the conclusion
 * once and offers to hoist our own.
 */
function passTheAlarm(w: World, out: GameEvent[]): void {
  const c = w.convoy!, us = ours(w);
  for (const cv of c.vessels) {
    const v = vesselOf(w, cv.id);
    if (!v || cv.believes !== "friend" || (cv.role === "merchant" && !free(cv)) || (cv.role === "escort" && v.rulings?.beaten)) continue;
    if (alarmFor(w, v)) { knowEnemy(w, cv, v, "the alarm", out); continue; }
    const seen = strikeSeen(w, v);
    if (seen) knowEnemy(w, cv, v, "a strike", out, seen);
  }
  for (const cv of c.vessels) {
    const v = cv.alarmAt !== undefined ? vesselOf(w, cv.id) : undefined;
    if (v) tellAlarm(w, cv, v, out);
  }
  const told = c.vessels.find((x) => x.alarmTold);
  if (!told || c.alarmOffered || colours(us) !== "french") return;
  c.alarmOffered = true;
  // A merchant struck to us has the first lieutenant asking for our colours already: once is enough.
  if (w.officers.inquiry?.kind === "false-colours") return;
  const asked = offerColoursOnAlarm(w, spokenName(w, told.id) ?? vesselOf(w, told.id)!.ship.name);
  if (asked) out.push(asked);
}

/** Our masthead reports her alarm, once, when it reaches us. */
function tellAlarm(w: World, cv: ConvoyVessel, v: Vessel, out: GameEvent[]): void {
  if (cv.alarmTold || !alarmReaches(w, cv, v, ours(w))) return;
  cv.alarmTold = true;
  out.push(ev(w, "MerchantAlarmSeen", 1, { vessel: v.id, name: v.ship.name }));
}

/** Whether an English vessel is within `within` of her (T151): the sloop, a boat of ours afloat, or a prize of ours. */
function englishNear(w: World, v: Vessel, within: number): boolean {
  const us = ours(w);
  return w.ships.some((x) => x !== v && (x === us || !!x.prize || isOurBoat(w, x.id)) && rangeTo(x.ship, v.ship) <= within);
}

/** Whether an escort is fighting the sloop: armed, knowing her an enemy, not beaten (T151: the letter's "while we were engaged"). */
function escortFighting(w: World): boolean {
  return w.convoy!.vessels.some((x) => {
    const e = x.role === "escort" && x.believes === "enemy" ? vesselOf(w, x.id) : undefined;
    return !!e && !e.rulings?.beaten && !!captainOf(e)?.fighting;
  });
}

/** Her own dice for running again, apart from her others so that nothing else she draws is moved (T151). */
function runDice(w: World, cv: ConvoyVessel): Rng {
  const c = w.convoy!;
  c.dice ??= {};
  return c.dice[`${cv.id}:runs`] ??= new Rng(seedFor(w.rng, `${cv.id}:runs`));
}

/**
 * T151: a struck merchant not taken possession of, left with no English vessel within LEFT_RANGE for LEFT_FOR_S, has a
 * master who weighs running by his kind (RUN_AGAIN), again every RUN_AGAIN_EVERY_S while she is left; on a yes he
 * hoists his colours, makes sail and runs by the running rules, and our lookout reports it. Her own boat across to us
 * with her master holds her too. The first lieutenant warns once as the sloop draws out from her.
 */
function stepLeftStruck(w: World, out: GameEvent[]): void {
  const c = w.convoy!, us = ours(w);
  // The first command's convoy only: the anchorage's stranger, struck in a gale, waits for a boat that can live (its
  // own rule, Decided here 20 of anchoring.md).
  if (c.stranger) return;
  for (const cv of c.vessels) {
    if (cv.role !== "merchant" || cv.state !== "struck") continue;
    const v = vesselOf(w, cv.id);
    if (!v) continue;
    const range = rangeTo(us.ship, v.ship);
    // Warned as we draw out to LEFT_WARN, unless a boat, a prize of ours or her own boat will hold her.
    const heldOtherwise = !!cv.herBoat || boatBoundFor(w, v.id) || w.ships.some((x) => x !== v && x !== us && (!!x.prize || isOurBoat(w, x.id)) && rangeTo(x.ship, v.ship) <= LEFT_RANGE);
    if (!cv.leftWarned && w.officers.enabled && range >= LEFT_WARN && range < LEFT_RANGE && !heldOtherwise) {
      cv.leftWarned = true;
      out.push(ev(w, "StruckLeftBehind", 2, { vessel: v.id, name: spokenName(w, v.id) ?? v.ship.name }));
    }
    // Held, the time left alone starts again; his next weighing stands (no sooner than ten minutes after his last).
    if (cv.herBoat || englishNear(w, v, LEFT_RANGE)) { delete cv.leftSince; continue; }
    cv.leftSince ??= w.t;
    if (w.t - cv.leftSince < LEFT_FOR_S - 1e-9 || (cv.weighAt !== undefined && w.t < cv.weighAt - 1e-9)) continue;
    cv.weighAt = w.t + RUN_AGAIN_EVERY_S;
    if (runDice(w, cv).next() >= RUN_AGAIN[masterOf(cv).kind]) continue;
    cv.ranAfterStriking = true;
    cv.ranWhile = escortFighting(w) ? "engaged" : "left";
    delete cv.leftSince;
    delete cv.weighAt;
    showColours(v, "own");
    const told = sightOf(w, us, v)?.lost === undefined;
    out.push(ev(w, "StruckRuns", told ? 2 : 0, { vessel: v.id, name: v.ship.name, ...(told ? {} : { unseen: true }) }));
    // The running rules as they stand: under the gun-brig's guns if she can get there, else for the fog. Their own
    // report is not made: the lookout's is.
    flee(w, cv, v, "after striking", []);
  }
}

/**
 * Whether firing on this vessel needs no question about our colours (T151): a merchant that struck to us and made off
 * knows what we are; the first lieutenant does not ask, and the shot is no ruse.
 */
export function coloursExcused(w: World, target: string | null | undefined): boolean {
  return !!target && !!w.convoy?.vessels.some((x) => x.id === target && x.ranAfterStriking && x.state !== "struck" && x.state !== "taken");
}

/** Whether a merchant still has a choice to make: not struck, taken or escaped. */
const free = (cv: ConvoyVessel) => cv.state !== "struck" && cv.state !== "taken" && cv.state !== "escaped";

/** Her master answers a summons by hail this long after it (s): he looks at us, and at his people. ESTIMATE. */
export const SUMMONS_ANSWER = 15;

export type SummonAnswer = { ok: true } | { ok: false; why: "none" | "taken" | "struck" | "escort" | "far" | "summoned" };

/**
 * "Hail the Deux Frères and order her to strike" (T155, item 5): within hail (a cable, `HAIL`) of a merchant not struck,
 * her master answers in SUMMONS_ANSWER seconds, as he would a warning shot fallen near him (`stepSummons`). An escort is
 * a man-of-war: she strikes to our guns, not to a hail.
 */
export function summon(w: World, id: string): SummonAnswer {
  const cv = w.convoy?.vessels.find((x) => x.id === id), v = vesselOf(w, id);
  if (!cv || !v) return { ok: false, why: "none" };
  if (cv.state === "taken") return { ok: false, why: "taken" };
  if (cv.state === "struck" || v.rulings?.beaten) return { ok: false, why: "struck" };
  if (cv.role === "escort") return { ok: false, why: "escort" };
  if (rangeTo(ours(w).ship, v.ship) > HAIL) return { ok: false, why: "far" };
  if (cv.summonedAt !== undefined) return { ok: false, why: "summoned" };
  cv.summonedAt = w.t + SUMMONS_ANSWER;
  return { ok: true };
}

/**
 * Her master's answer to the summons: he knows us for an enemy now, and weighs striking as for a shot fallen near him
 * (a timid master strikes, a stubborn one does not), and as overhauled with our guns run out and bearing on him. Not
 * striking, he makes no answer, and the officer of the watch says so.
 */
function stepSummons(w: World, c: Convoy, out: GameEvent[]): void {
  for (const cv of c.vessels) {
    if (cv.summonedAt === undefined || w.t + 1e-9 < cv.summonedAt) continue;
    delete cv.summonedAt;
    const v = vesselOf(w, cv.id);
    if (!v || !free(cv)) continue;
    knowEnemy(w, cv, v, "our hail", out);
    if (!free(cv)) continue;
    const cause: StrikeCause = underOurGuns(w, v) ? "overhauled" : "shot near";
    if (weighStriking(w, cv, v, cause, "summoned", out)) continue;
    out.push(ev(w, "SummonsRefused", 1, { vessel: v.id, name: v.ship.name, ...(cv.state === "running" ? { runs: true } : {}) }));
  }
}

/** Her master weighs striking, for what has just happened: he strikes, or not, by his own dice. */
function weighStriking(w: World, cv: ConvoyVessel, v: Vessel, cause: StrikeCause, why: string, out: GameEvent[]): boolean {
  // One who ran after striking strikes again only when overhauled under our guns (T151).
  if (cv.ranAfterStriking) return false;
  if (diceOf(w, cv).next() >= strikeChance(masterOf(cv).kind, cause, strikeModifier(w, v))) return false;
  strike(w, cv, v, why, out);
  return true;
}

/**
 * She learns the sloop is an enemy: an escort clears for action and fights. A merchant's master gives
 * the alarm first, his ensign at the masthead and a musket fired (MM4; the user's direction); then,
 * overhauled under her guns, he strikes, and otherwise he runs.
 */
function knowEnemy(w: World, cv: ConvoyVessel, v: Vessel, why: string, out: GameEvent[], struck?: string): void {
  if (cv.believes === "enemy") return;
  cv.believes = "enemy";
  // Struck or taken, she knows us now and that is all: her colours stay down, and she does not fight (T54).
  if (cv.state === "struck" || cv.state === "taken") return;
  // One of three come out to look at us (sortie.ts): her part is their leader's to say.
  if (w.sortie && cv.role === "merchant") return;
  const flew = !!w.sortie && colours(v) === nationOf(v);
  showColours(v, "own");
  // Told by the commodore's signal, the convoy knows already: no alarm of her own.
  if (cv.role === "merchant" && why === "the signal" && free(cv)) {
    if (underOurGuns(w, v)) return strike(w, cv, v, "under our guns", out);
    return flee(w, cv, v, why, out);
  }
  if (cv.role === "escort") {
    beatToQuarters(w, v);
    const c = captainOf(v);
    if (c) c.fighting = true;
    // An alarm our own lookout has not yet seen is not ours to name (ticket T30: told before the lookout's report).
    const unseen = why === "the alarm" && !w.convoy!.vessels.some((x) => x.alarmTold);
    out.push(ev(w, "EscortAlerted", 2, { vessel: v.id, name: v.ship.name, why, ...(struck ? { struck } : {}), ...(flew ? { flew } : {}), ...(unseen ? { unseen } : {}) }));
  } else if (free(cv)) {
    cv.alarmAt = w.t;
    out.push(ev(w, "MerchantAlarm", 0, { vessel: v.id, name: v.ship.name }));
    tellAlarm(w, cv, v, out);
    if (underOurGuns(w, v)) return strike(w, cv, v, "under our guns", out);
    flee(w, cv, v, why, out);
  }
}

/**
 * Where the sloop's enemy runs (MM6): under the gun-brig's guns on her far side from the sloop, if
 * she can get there, or else for the fog.
 */
export function flee(w: World, cv: ConvoyVessel, v: Vessel, why: string, out: GameEvent[]): void {
  const brig = vesselOf(w, GATHER_ON);
  if (brig && coverOpen(w, cv, v, brig)) {
    if (cv.state === "covering") return;
    cv.state = "covering";
    issueOrder(w, { kind: "make-sail", preset: v.cls.sailLadder[0]! }, v);
    issueOrder(w, { kind: "keep-station", target: brig.id, name: brig.ship.name, mode: "station", at: coverAt(w, brig) }, v);
    out.push(ev(w, "MerchantTakesCover", 1, { vessel: v.id, name: v.ship.name, escort: brig.ship.name, why, ...stillAir(w) }));
    return;
  }
  const was = cv.state;
  cv.state = "running";
  run(w, v);
  if (was !== "running") out.push(ev(w, "MerchantRuns", 1, { vessel: v.id, name: v.ship.name, why, ...stillAir(w) }));
}

/** In a flat calm a merchant makes sail to run and it does not draw: told so (no sweeps; 75's agent UAT). */
const stillAir = (w: World): { becalmed?: true } => (w.wind.meanSpeed < BECALMED ? { becalmed: true } : {});

/** The place under the brig's guns, on her far side from the sloop, as a station on her (bearing from her head, deg). */
function coverAt(w: World, brig: Vessel): { bearing: number; range: number } {
  const away = bearingTo(ours(w).ship, brig.ship);
  return { bearing: Math.round(((away - brig.ship.heading) % 360 + 360) % 360), range: COVER };
}

/** The nearest the sloop comes to the straight way from `a` to `b` (m). */
function nearestToWay(w: World, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const p = ours(w).ship, dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
  const k = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Maths.hypot(p.x - (a.x + k * dx), p.y - (a.y + k * dy));
}

/**
 * Whether a merchant can take cover under the gun-brig (MM6): the brig fights on; she is nearer the brig
 * than the sloop is; her way there passes no nearer the sloop than SHUN; and the brig is nearer her than
 * the fog is. The commodore's signals (`signal`) weigh with a master who obeys them: "close on me" sends
 * him to the brig whatever his own judgement, "make for the fog" sends him away. An escort struck ends
 * the cover for a master who has not seen the brig's signal since (MM6, before the signals).
 */
function coverOpen(w: World, cv: ConvoyVessel, v: Vessel, brig: Vessel): boolean {
  const c = w.convoy!, us = ours(w);
  if (brig.rulings?.beaten || cv.gunsHeard) return false;
  const lost = c.vessels.some((x) => x.role === "escort" && vesselOf(w, x.id)?.rulings?.beaten);
  if (lost) {
    const fog = signalSeen(w, cv, v, "make-for-fog");
    if (fog === null || fog) return false;
  }
  const there = rangeTo(v.ship, brig.ship) <= 2 * COVER;
  if (there) return true;
  if (!lost && signalSeen(w, cv, v, "close-on-me")) return true;
  return rangeTo(v.ship, brig.ship) < rangeTo(us.ship, brig.ship)
    && nearestToWay(w, v.ship, brig.ship) > SHUN
    && rangeTo(v.ship, brig.ship) < rangeTo(v.ship, c.fog);
}

/**
 * A merchant who takes the sloop for French comes to her rather than the gun-brig (the-merchant-masters.md,
 * MM3; the user, 2026-12-10): her people have made out French colours on her, she is within COME_TO, and nearer
 * than the brig. A warship close at hand is protection; with no colours shown she is a stranger, and not trusted so
 * far. Her master bears up only when he has had his pause since they were read (T114: by her own sight, not the
 * flag's going up).
 */
function joinsUs(w: World, cv: ConvoyVessel, v: Vessel, range: number): boolean {
  const seen = ourColoursSeen(w, v);
  if (seen?.nation !== "french" || range > COME_TO || w.t + 1e-9 < seen.t + ponderOf(w, cv)) return false;
  const brig = vesselOf(w, GATHER_ON);
  return !brig || !!brig.rulings?.beaten || range < rangeTo(v.ship, brig.ship);
}

/**
 * A scattered merchant makes for the gun-brig and keeps station in the line astern of her, a cable
 * behind the last vessel already making for it (the-merchant-masters.md, MM2; research: French law
 * punished a master who left his convoy, so his first aim is to rejoin it).
 */
function gather(w: World, cv: ConvoyVessel, v: Vessel): void {
  const brig = vesselOf(w, GATHER_ON);
  if (!brig || brig.rulings?.beaten) return;
  const place = 1 + w.convoy!.vessels.filter((x) => x.state === "gathering").length;
  cv.state = "gathering";
  issueOrder(w, { kind: "make-sail", preset: "lugs" in v.cls.presets ? "lugs" : v.cls.sailLadder[0]! }, v);
  issueOrder(w, { kind: "keep-station", target: brig.id, name: brig.ship.name, mode: "station", at: { bearing: 180, range: place * CABLE } }, v);
}

/**
 * The commodore makes a signal to the convoy, once: told to the captain if our lookout can make out her
 * flags. A master sees it within COLOURS_READ of her, through the fog.
 */
function signal(w: World, kind: ConvoySignal, brig: Vessel, out: GameEvent[]): void {
  const c = w.convoy!;
  if (c.signals?.some((x) => x.kind === kind)) return;
  (c.signals ??= []).push({ kind, at: w.t, by: brig.id });
  const seen = clearEquivalent(w, ours(w), vesselTarget(brig)) <= COLOURS_READ;
  out.push(ev(w, "EscortSignal", seen ? 1 : 0, { vessel: brig.id, name: brig.ship.name, kind }));
}

/** Whether her master has seen the commodore's signal and obeys it (his draw made when he first sees it); null if unseen or unmade. */
function signalSeen(w: World, cv: ConvoyVessel, v: Vessel, kind: ConvoySignal): boolean | null {
  const made = w.convoy!.signals?.find((x) => x.kind === kind), by = made && vesselOf(w, made.by);
  if (!by) return null;
  if (cv.obeys?.[kind] === undefined && clearEquivalent(w, v, vesselTarget(by)) > COLOURS_READ) return null;
  cv.obeys ??= {};
  return (cv.obeys[kind] ??= obeys(diceOf(w, cv)));
}

/** Whether she can read the commodore's signal of this kind, made: within COLOURS_READ of the brig. No draw: no master disobeys "every man". */
function signalRead(w: World, v: Vessel, kind: ConvoySignal): boolean {
  const made = w.convoy!.signals?.find((x) => x.kind === kind), by = made && vesselOf(w, made.by);
  return !!by && clearEquivalent(w, v, vesselTarget(by)) <= COLOURS_READ;
}

/** Whether she lies in the fog: a ship made out no further than IN_FOG from her. */
const inFog = (w: World, v: Vessel): boolean => visibleAt(w.visibility, w.t, v.ship.x, v.ship.y) < IN_FOG;

/**
 * The private signal (the-private-signal.md, PS1 and PS2): the commodore, taking the sloop for a friend,
 * tests her once when she closes the convoy under French colours or none, within sight of her flags. With
 * no answer seen when it falls due, the brig knows her, and every master who sees the brig's hoist keeps
 * half his belief. Learning what she is any other way ends it.
 */
function challenge(w: World, brig: Vessel, mine: ConvoyVessel, out: GameEvent[]): void {
  const c = w.convoy!, us = ours(w), ch = c.challenge;
  if (ch?.ended) return;
  if (ch && mine.believes === "enemy") { endChallenge(w, ch); return; }
  if (mine.believes === "enemy") return;
  if (!ch) {
    if (colours(us) === nationOf(us) || clearEquivalent(w, brig, vesselTarget(us)) > COLOURS_READ) return;
    const near = (v: Vessel | undefined) => !!v && rangeTo(us.ship, v.ship) <= CHALLENGE_RANGE;
    const care = c.vessels.filter((x) => x.role === "merchant" && (x.state === "gathering" || x.state === "covering" || x.state === "in-company"));
    if (!near(brig) && !care.some((x) => near(vesselOf(w, x.id)))) return;
    makeChallenge(w, brig.id);
    out.push(ev(w, "PrivateSignal", 2, { vessel: brig.id, name: brig.ship.name }));
    return;
  }
  if (w.t + 1e-9 < ch.due) return;
  for (const x of c.vessels) {
    const v = vesselOf(w, x.id);
    if (v && x.role === "merchant" && free(x) && x.believes === "friend" && clearEquivalent(w, v, vesselTarget(brig)) <= COLOURS_READ) masterOf(x).kept *= 0.5;
  }
  knowEnemy(w, mine, brig, "the private signal", out);
  endChallenge(w, ch);
}

/**
 * The commodore's signals, at each look: "close on me" once she knows the sloop an enemy, telling every
 * master who sees it; "make for the fog" when the lugger is beaten; "every man for himself" as she strikes.
 */
function commodore(w: World, out: GameEvent[]): void {
  const lead = w.sortie?.ships.find((x) => x.part === "commodore")?.id ?? GATHER_ON;
  const c = w.convoy!, brig = vesselOf(w, lead), mine = c.vessels.find((x) => x.id === lead);
  if (!brig || !mine) return;
  // Come out to look at us (sortie.ts), the brig tests us like any stranger under French colours; what they do about it is their leader's.
  if (w.sortie) { if (!brig.rulings?.beaten && !hasStruck(w, brig)) challenge(w, brig, mine, out); return; }
  // Beaten, or struck (her rulings lifted when we beat the retreat, T54): every man for himself, and no signal to fight.
  if (brig.rulings?.beaten || hasStruck(w, brig)) { signal(w, "every-man", brig, out); return; }
  challenge(w, brig, mine, out);
  if (mine.believes !== "enemy") return;
  signal(w, "close-on-me", brig, out);
  if (c.vessels.some((x) => x.role === "escort" && x.id !== GATHER_ON && (vesselOf(w, x.id)?.rulings?.beaten || x.state === "struck" || x.state === "taken"))) signal(w, "make-for-fog", brig, out);
  for (const cv of c.vessels) {
    const v = vesselOf(w, cv.id);
    if (!v || cv.role !== "merchant" || !free(cv) || cv.believes === "enemy") continue;
    if (signalSeen(w, cv, v, "close-on-me") !== null) knowEnemy(w, cv, v, "the signal", out);
  }
}

/**
 * Whether our people see that she has borne up to come to us (T114): in sight, her head come round TURN_SEEN from
 * where it lay when she bore up, as our book has it; or standing on towards us STANDING_SEEN after. In a flat calm
 * her sail made and hanging is what they see.
 */
function seenComing(w: World, cv: ConvoyVessel, v: Vessel): boolean {
  const k = knownOf(ours(w), v.id), at = cv.boreUp!;
  if (!k || !(k.deck || k.masthead)) return false;
  if (w.wind.meanSpeed < BECALMED || w.t + 1e-9 >= at.t + STANDING_SEEN) return true;
  return !!k.seen && Math.abs(norm180(k.seen.heading - at.heading)) >= TURN_SEEN;
}

/** Come to us as to a friend, she takes station a cable astern of the sloop. */
function stationOnUs(w: World, v: Vessel): void {
  const us = ours(w);
  issueOrder(w, { kind: "keep-station", target: us.id, name: us.ship.name, mode: "station", at: { bearing: 180, range: CABLE } }, v);
}

/** Our master keeping station on her within the first (m), a merchant come to us holds her course; beyond the second she makes for her station again (ESTIMATES). */
const HOLDS_WITHIN = 2 * CABLE, HOLDS_UNTIL = 4 * CABLE;

/**
 * Two masters do not steer by each other (T177): the sloop conned to a station on her and close by, a merchant come to
 * us as a friend gives up her station on us, holds the course she is on and her sail, and lets the sloop do the work.
 * Before, each made for a place on the other, and they went round one another slower and slower. A seaman's reading,
 * with no period source to hand; her master is taken to see by the sloop's motions what she is about. Lugger-rigged she
 * points higher than the sloop: wanting her company, she sails a point freer than the sloop can lie.
 */
function holdForUs(w: World, cv: ConvoyVessel, v: Vessel, range: number): void {
  const st = ours(w).crew.station, onHer = !!st?.conned && st.vessel === v.id && st.mode !== "separate";
  if (!cv.holdsForUs && onHer && range <= HOLDS_WITHIN) {
    cv.holdsForUs = true;
    issueOrder(w, { kind: "steer", heading: lyingHeading(w, v, Math.round(v.ship.heading) % 360, ours(w).crew.weatherliness.closeHauledTwa + POINT) }, v);
  } else if (cv.holdsForUs && (!onHer || range > HOLDS_UNTIL)) {
    delete cv.holdsForUs;
    stationOnUs(w, v);
  }
}

/** A merchant runs for the fog under all she can carry. */
function run(w: World, v: Vessel): void {
  // At anchor, her cables slipped first (the anchorage's stranger: cut and run).
  for (const a of tackleOf(v)) if (a.where === "down") slip(w, v, a.id);
  delete v.comingTo;
  // The anchorage's stranger runs under sail for the wind (a full lug in a gale knocks her round); the convoy's, all sail.
  // A stranger that is no lugger (level 3's corvette, retaken) has no such sail, and runs as the convoy's do.
  const lugs = coasterSail(beaufortForce(toKnots(w.wind.meanSpeed)));
  issueOrder(w, { kind: "make-sail", preset: w.convoy?.stranger && v.cls.sailLadder.includes(lugs) ? lugs : v.cls.sailLadder[0]! }, v);
  issueOrder(w, { kind: "steer", heading: fogHeading(w, v) }, v);
}

/**
 * Her course for the fog, keeping away from the sloop (T70): straight for it, unless the sloop lies nearer than the
 * fog and within the angle that SHUN subtends at her range of the straight way; then the course that passes her at
 * SHUN on the fog's side. Inside SHUN she bears away square from her.
 */
/** Her head this far inside the closest she lies, and her way under this (m/s), she lies in irons. */
const IRONS_INSIDE = 10, IRONS_WAY = 0.5;

/** A heading she can lie: one in the wind's eye is steered close-hauled on the nearer tack (T141), or no nearer the wind than `atLeast` (deg). */
function lyingHeading(w: World, v: Vessel, h: number, atLeast = 0): number {
  const wind = w.wind.meanDir + w.wind.veer, close = Math.max(atLeast, v.crew.weatherliness.closeHauledTwa), off = norm180(h - wind);
  return Math.abs(off) < close ? Math.round(norm360(wind + (off >= 0 ? close : -close))) : h;
}

/**
 * In irons with no way and no manoeuvre in hand, he boxes her off onto the tack that serves (T141: the anchorage's
 * stranger, weighed from two anchors head to wind, lay an hour in irons with the helm alone).
 */
function castOutOfIrons(w: World, v: Vessel, heading: number): void {
  if (v.crew.manoeuvre) return;
  const wind = w.wind.meanDir + w.wind.veer, close = v.crew.weatherliness.closeHauledTwa;
  if (Math.abs(norm180(wind - v.ship.heading)) >= close - IRONS_INSIDE || v.ship.u >= IRONS_WAY) return;
  v.crew.manoeuvre = startBoxOff(v.ship, envOf(w, v.ship), close, norm180(wind - heading) >= 0 ? 1 : -1);
}

function fogHeading(w: World, v: Vessel): number {
  const fog = w.convoy!.fog, us = ours(w).ship;
  const straight = bearingTo(v.ship, fog), range = rangeTo(v.ship, us);
  if (range >= rangeTo(v.ship, fog)) return Math.round(straight);
  const toUs = bearingTo(v.ship, us), off = range > SHUN ? (Maths.asin(SHUN / range) * 180) / Math.PI : 90;
  const d = norm180(straight - toUs);
  if (Math.abs(d) >= off) return Math.round(straight);
  return Math.round((((toUs + (d >= 0 ? 1 : -1) * off) % 360) + 360) % 360);
}

/**
 * The guns open between an escort and the sloop (T70): any shot of ours at an escort, or of an escort's at us. Every
 * merchant within HEARD of the ship that fired hears it, and at her next look runs for the fog.
 */
function hearTheFight(w: World, c: Convoy, events: readonly GameEvent[], theirs: readonly GameEvent[]): void {
  const us = ours(w), escorts = new Set(c.vessels.filter((x) => x.role === "escort").map((x) => x.id));
  const at = (e: GameEvent) => ((e.data?.shots ?? []) as { target: string }[]).map((s) => s.target);
  const firers: Vessel[] = [];
  if (events.some((e) => e.type === "ShotsFired" && at(e).some((t) => escorts.has(t)))) firers.push(us);
  for (const e of theirs) {
    const by = String(e.data?.by ?? "");
    if (e.type === "ShotsFired" && escorts.has(by) && at(e).includes(us.id)) { const v = vesselOf(w, by); if (v) firers.push(v); }
  }
  if (!firers.length || w.sortie) return;
  for (const cv of c.vessels) {
    if (cv.role !== "merchant" || cv.gunsHeard || !free(cv)) continue;
    const v = vesselOf(w, cv.id);
    if (v && firers.some((f) => rangeTo(f.ship, v.ship) <= HEARD)) cv.gunsHeard = true;
  }
}

/** Whether the sloop shows her own colours, under which alone a vessel struck to her is taken possession of. */
const underOurColours = (w: World): boolean => colours(ours(w)) === nationOf(ours(w));

/** The ship the master is fighting by his station or his rake, if she has struck or been taken: he leaves off. */
function leaveOffStruck(w: World, vessels: ConvoyVessel[]): GameEvent[] {
  const us = ours(w), st = us.crew.station, o = us.order;
  const fought = st && (st.engage || st.weather) ? st.vessel : o?.rake && o.spec.kind === "chase" ? o.spec.target : null;
  const her = fought ? vessels.find((x) => x.id === fought && (x.state === "struck" || x.state === "taken")) : undefined;
  if (!her) return [];
  endStation(us.crew, us.ship);
  belay(w);
  const v = vesselOf(w, her.id);
  return [ev(w, "EngagedStruck", 2, { vessel: her.id, name: v?.ship.name ?? her.id })];
}

/**
 * A merchant strikes: her colours down, and she lies to. Under colours not our own, or none, the first
 * lieutenant says she cannot be taken until ours are shown, and offers to hoist them (the user's UAT,
 * 2026-12-10), in place of the order to lie by her.
 */
function strike(w: World, cv: ConvoyVessel, v: Vessel, why: string, out: GameEvent[]): void {
  cv.state = "struck";
  cv.struckAt = w.t;
  cv.byUsSince = null;
  showColours(v, "none");
  // She heaves to (T83, Q6: under bare poles she kept three knots a minute after striking). At anchor (the anchorage's
  // stranger) she lies to it: a slip begun as she ran is stopped, her sail taken in and her course given up.
  const riding = tackleOf(v).filter((a) => a.where === "down");
  if (!riding.length) issueOrder(w, { kind: "heave-to" }, v);
  else {
    for (const a of riding) if (a.work?.kind === "slip") { delete a.work; delete a.loss; }
    belay(w, v);
    if (v.cls.presets["bare poles"]) issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
  }
  if (underOurColours(w)) {
    const send = boatToSend(w, v.id);
    out.push(ev(w, "MerchantStruck", 2, { vessel: v.id, name: v.ship.name, why, ...(send ? { boatName: send.name, officer: send.officer } : { officer: shipPrizeOfficer(w) }) }));
    return;
  }
  out.push(ev(w, "MerchantStruck", 0, { vessel: v.id, name: v.ship.name, why, unowned: true }));
  const asked = offerColoursToTakeHer(w, spokenName(w, v.id) ?? v.ship.name);
  if (asked) out.push(asked);
}

/**
 * Whether a struck escort still waits to be taken possession of (T79): within POSSESSION_RANGE of the sloop and
 * POSSESSION_WAIT_S of striking, or with a boat on its way to her, ours or her own hailed across, or the sloop
 * laying her aboard. The day does not end for "all done" while one does.
 */
export function awaitsPossession(w: World, c: Convoy): boolean {
  const us = ours(w);
  return c.vessels.some((x) => {
    if (x.role !== "escort" || x.state !== "struck") return false;
    const v = vesselOf(w, x.id);
    if (!v) return false;
    if (x.herBoat || boatBoundFor(w, x.id)) return true;
    return w.t < (x.struckAt ?? w.t) + POSSESSION_WAIT_S && rangeTo(us.ship, v.ship) <= POSSESSION_RANGE;
  });
}

/** One step of the convoy: every LOOK_EVERY seconds, what each French master makes of the sloop, and what he does. */
/**
 * Force 7's lower bound and force 5's (kn), and how long (s) the wind must stay down to force 4 with her holding
 * before the first lieutenant offers the rest of the day to the officers (T109).
 */
const BLOW = { galeKn: 28, quietKn: 17, heldS: 3600 };

/** She has held, the hour past: nothing on the ground, no anchor of hers coming home. */
function holding(w: World): boolean {
  const me = ours(w);
  return !me.ship.aground && !me.rulings?.holes?.some((h) => h.unreachable) && !tackleOf(me).some((a) => a.where === "down" && a.dragging);
}

/** The anchorage's gale kept each step (J6, T109): it reached force 7, and since then how long it has been quiet with her holding. */
function keepTheBlow(w: World, c: Convoy): void {
  const kn = toKnots(w.wind.meanSpeed), b = (c.blow ??= { gale: false, easedSince: null });
  if (kn >= BLOW.galeKn) b.gale = true;
  if (!b.gale || kn >= BLOW.quietKn || !holding(w)) { b.easedSince = null; return; }
  b.easedSince ??= w.t;
}

/**
 * The anchorage outlasts its gale (T109, the user's answer to J6's question 8): the wind down to force 4 an hour, she
 * holding, and no stranger left sheltering (her going in the evening ends the day), the first lieutenant may offer to
 * leave the rest of the day to the officers. The hours it has been so (0 the first), or null when he may not.
 */
export function leaveTheDayOffered(w: World): number | null {
  const c = w.convoy, b = c?.blow;
  if (!c || c.ended || !c.stranger || !b?.gale || b.easedSince === null || !holding(w)) return null;
  if (!c.vessels.every((x) => x.state === "taken" || x.state === "escaped")) return null;
  const held = w.t - b.easedSince;
  return held >= BLOW.heldS ? Math.floor((held - BLOW.heldS) / 3600) : null;
}

/**
 * Both escorts have struck (T132, the user's UAT: "mopping up seems like it should be an optional activity"): the captain
 * may end the first command's day and make for the rendezvous, the rest let go. Not the anchorage's stranger.
 */
export function mayMakeForPort(w: World): boolean {
  const c = w.convoy;
  if (!c || c.ended || c.stranger) return false;
  const n = convoyCount(w);
  return (n.escorts > 0 && n.escortsBeaten === n.escorts) || dayComplete(w);
}

/**
 * Every vessel of the convoy that is not ours lost to sight, and one at least had been seen (the user, 2027-01-01): he could only search an empty sea till the fog came down. He may go
 * home then, and the day is judged as it would be at the fog.
 */
export const nothingInSight = (w: World): boolean => !!w.convoy && !w.convoy.ended && !w.convoy.stranger && noneInSight(w);
/** The same, the day over or not. */
export const noneInSight = (w: World): boolean => w.convoy!.vessels.some((x) => knownOf(ours(w), x.id)) && !w.convoy!.vessels.some((x) => x.state !== "taken" && isInSight(w, x.id));
/** Whether our book has her in sight now, from the deck or the masthead. */
export const isInSight = (w: World, id: string): boolean => { const k = knownOf(ours(w), id); return !!k && k.lostAt === undefined && (k.deck || k.masthead); };
/** Whether his order to go home would be carried out, once he has said yes to it. */
export const mayGoHome = (w: World): boolean => mayMakeForPort(w) || nothingInSight(w);

/** An unstruck enemy man-of-war this near (m) is still fighting us, and the day is not yet done (T149: "say 1/2 mile"). */
export const STILL_FIGHTING = NAUTICAL_MILE / 2;

/**
 * The day complete with a success (T149, the user): par, or one escort beaten and a prize taken, and no unstruck escort
 * within half a mile. The player is told so, never whether it is above or below par.
 */
export function dayComplete(w: World): boolean {
  const c = w.convoy;
  if (!c || c.ended || c.stranger) return false;
  if (!parMet(w) && !belowParMet(w)) return false;
  const us = ours(w);
  return !c.vessels.some((x) => {
    const v = x.role === "escort" ? vesselOf(w, x.id) : undefined;
    return !!v && !v.rulings?.beaten && rangeTo(us.ship, v.ship) <= STILL_FIGHTING;
  });
}

/** The escorts that have not struck, by name (null when we've not made hers out), nearest first in the convoy's order: why the day cannot yet be ended. */
export function escortsNotStruck(w: World): { id: string; name: string | null }[] {
  const c = w.convoy;
  if (!c) return [];
  return c.vessels.filter((x) => x.role === "escort" && !vesselOf(w, x.id)?.rulings?.beaten)
    .map((x) => ({ id: x.id, name: spokenName(w, x.id)?.replace(/^(?:the|a) .*/, "") || null }));
}

/**
 * The first lieutenant may offer to end the day (T132): both escorts struck, and no struck vessel waiting for a boat (a
 * merchant struck and not boarded, or an escort that still waits to be taken possession of: `awaitsPossession`).
 */
export function makeForPortOffered(w: World): boolean {
  const c = w.convoy;
  if (!c || !mayMakeForPort(w)) return false;
  if (c.vessels.some((x) => x.role === "merchant" && x.state === "struck" && vesselOf(w, x.id))) return false;
  // Every merchant taken or gone with both escorts struck: nothing to let go, and the day ends of itself (T147, 7).
  const n = convoyCount(w);
  if (n.escortsBeaten === n.escorts && c.vessels.filter((x) => x.role === "merchant").every((x) => x.state === "taken" || x.state === "escaped")) return false;
  return !awaitsPossession(w, c);
}

/** A struck escort not boarded close by (T147, 8): the first lieutenant asks before the day is left with her. */
export const LEAVE_NEAR = NAUTICAL_MILE;
export function struckLeftNear(w: World): { id: string; name: string; lee: boolean; cables: number } | null {
  const c = w.convoy, us = ours(w);
  if (!c) return null;
  const near = c.vessels.filter((x) => x.role === "escort" && x.state === "struck").map((x) => vesselOf(w, x.id)).filter((v) => !!v)
    .map((v) => ({ v: v!, d: rangeTo(us.ship, v!.ship) })).filter((x) => x.d <= LEAVE_NEAR).sort((a, b) => a.d - b.d)[0];
  if (!near) return null;
  const lee = Math.abs(norm180(bearingTo(us.ship, near.v.ship) - (w.wind.meanDir + 180))) <= 60;
  return { id: near.v.id, name: spokenName(w, near.v.id) ?? near.v.ship.name, lee, cables: Math.max(1, Math.round(near.d / CABLE)) };
}

/**
 * The day ended by the captain once both escorts have struck (T132), or with nothing left in sight: judged as it stands, a merchant not taken or
 * struck counted as escaped (as at the fog), a struck one as she is. The end at once; null if it may not be ended.
 */
export function makeForPort(w: World): GameEvent | null {
  const c = w.convoy;
  if (!c || !mayGoHome(w)) return null;
  c.ended = "made-port";
  for (const x of c.vessels) if (x.role === "merchant" && x.state !== "taken" && x.state !== "struck") x.state = "escaped";
  return ev(w, "ConvoyEnded", 3, { how: c.ended, ...convoyCount(w) });
}

/** The captain's yes (T109): the anchorage's day over as the gale blown out, its end at once; null if it is over already. */
export function leaveTheDay(w: World): GameEvent | null {
  const c = w.convoy;
  if (!c || c.ended) return null;
  c.ended = "blown-over";
  return ev(w, "ConvoyEnded", 3, { how: c.ended, ...convoyCount(w) });
}

export function stepConvoy(w: World, events: readonly GameEvent[], theirs: readonly GameEvent[] = []): GameEvent[] {
  const c = w.convoy;
  if (!c || c.ended) return [];
  const out: GameEvent[] = [];
  const us = ours(w);
  noteOurShots(w, events);
  // Any gun of ours fired: heard far off. Under false colours it is perfidy (the plan: dismissed the service).
  const fired = events.some((e) => e.type === "ShotsFired" || e.type === "BroadsideFell");
  // With no colours shown it is the same (the user, 2026-12-11): a ship showed her own before she fired.
  // Fired on one who struck to us and made off, it is no ruse (T151): she knows what we are.
  if (fired && !c.firedUnderFalseColours && (falseColours(us) || colours(us) === null) && !coloursExcused(w, gunsOf(us).target)) {
    c.firedUnderFalseColours = true;
    c.firedUnder = colours(us) === null ? "none" : "french";
    out.push(ev(w, "FiredUnderFalseColours", 3, c.firedUnder === "none" ? { none: true } : {}));
  }
  stepSummons(w, c, out);
  // The boat alongside a struck vessel with a prize crew: she is ours, under our colours over hers. Her own boat,
  // hailed for (T62), brings our men to her as ours would.
  const hers = stepHerBoats(w, c.vessels);
  // Her boat's stages as she comes across (T168): told as they come.
  out.push(...hers.filter((e) => e.type === "HerBoatStage"));
  for (const e of [...events, ...hers]) {
    if (e.type !== "PrizeBoarded") continue;
    const cv = c.vessels.find((x) => x.id === e.data?.vessel), v = cv && vesselOf(w, cv.id);
    if (!cv || !v || cv.state !== "struck" || !underOurColours(w)) continue;
    cv.state = "taken";
    cv.takenAt = w.t;
    showColours(v, nationOf(us));
    takePrize(w, v);
    manPrize(w, v.id, Number(e.data?.men ?? 0), e.data?.boat === undefined ? undefined : String(e.data.boat));
    out.push(ev(w, "PrizeTaken", 2, { vessel: v.id, name: v.ship.name, boat: e.data?.boat, boatName: e.data?.name, men: e.data?.men, officer: e.data?.officer, ...(e.data?.last ? { tow: true } : {}), ...(e.data?.hailed ? { hailed: true, his: cv.role === "escort" ? "captain" : "master" } : {}) }));
  }
  // A gun of ours fired with no shot (the-convoy-orders.md, 6): to leeward under French colours a friend's sign,
  // and while the private signal stands a ruse that buys time; otherwise heard as any gun.
  const signalGun = events.find((e) => e.type === "SignalGunFired");
  const friendly = signalGun?.data?.to === "leeward" && colours(us) === "french";
  if (friendly && c.challenge && !c.challenge.ended) {
    const r = gainTime(w, "gun");
    out.push(ev(w, "GunRuse", 1, r.ok ? { seconds: r.seconds, ...(r.seen ? { seen: true } : {}) } : { why: r.why }));
  }
  const heard = fired || (!!signalGun && !friendly);
  // Shot of ours that fell close by a merchant, or struck her.
  const ourShot = (e: GameEvent) => (e.data?.by ?? us.id) === us.id;
  const hits = (v: Vessel) => events.filter((e) => e.type === "ShotStruck" && e.data?.target === v.id && ourShot(e)).length;
  const misses = (v: Vessel) => events.filter((e) => e.type === "ShotFell" && ourShot(e) && Maths.hypot(Number(e.data!.x) - v.ship.x, Number(e.data!.y) - v.ship.y) <= ACROSS_BOWS).length;
  for (const cv of c.vessels) {
    const v = vesselOf(w, cv.id);
    if (!v) continue;
    const range = rangeTo(us.ship, v.ship);
    // A gun is heard, seen or not.
    if (heard && rangeTo(us.ship, v.ship) <= HEARD) knowEnemy(w, cv, v, "a gun", out);
    if (cv.role !== "merchant" || !free(cv)) continue;
    const hit = hits(v), near = hit + misses(v);
    // Our warning shot fired at her and fallen wide (T81, the agent's UAT: fired, and nothing said of it): told once.
    const warned = gunsOf(us).warned;
    const atHer = (e: GameEvent) => (e.type === "ShotFell" || e.type === "ShotStruck") && ourShot(e) && e.data?.target === v.id;
    const theWarning = warned?.target === v.id && events.some((e) => atHer(e) && e.data?.gun === warned.gun);
    if (theWarning) gunsOf(us).warned = null;
    if (!near) {
      if (theWarning) { cv.standsOnDue ??= w.t + STOOD_ON_TELL; cv.wide = true; }
      continue;
    }
    // Fired on, she knows the sloop an enemy; then her master weighs it (MM4).
    knowEnemy(w, cv, v, "a gun", out);
    if (!free(cv)) continue;
    const cause: StrikeCause = near >= BROADSIDE_NEAR || (hit && range <= MUSKET_SHOT) ? "point blank" : hit ? "hit" : cv.shotsNear ? "second shot" : "shot near";
    cv.shotsNear = (cv.shotsNear ?? 0) + near;
    // Said once for shot falling together (playtest 2026-12-11: twice in a second).
    // Told that she stands on only of shot laid on her (T83, career-peer-1: "Sainte-Anne stands on" nine times in 14
    // minutes, the guns laid on the Vigilante beside her).
    const aimed = events.some(atHer);
    if (!weighStriking(w, cv, v, cause, "fired on", out) && !hit && aimed && !(w.t < (cv.stoodOnAt ?? -Infinity) + STOOD_ON_S)) {
      cv.stoodOnAt = w.t;
      cv.standsOnDue ??= w.t + STOOD_ON_TELL;
    }
  }
  for (const cv of c.vessels) {
    if (cv.standsOnDue === undefined || w.t + 1e-9 < cv.standsOnDue) continue;
    delete cv.standsOnDue;
    const v = vesselOf(w, cv.id);
    const wide = cv.wide;
    delete cv.wide;
    if (v && free(cv)) out.push(ev(w, "MerchantStandsOn", 1, { vessel: v.id, name: v.ship.name, ...(wide ? { wide: true } : {}) }));
  }
  // An escort beaten: her colours come down, and our guns cease firing on her, at once (the umpires'
  // ruling stands in for real harm, G1). Firing on in a sham fight is stopped by the trial's end; here, by this.
  for (const cv of c.vessels.filter((x) => x.role === "escort")) {
    const v = vesselOf(w, cv.id);
    if (!v?.rulings?.beaten) continue;
    // Struck: her colours down, and she lies to, a prize to be taken possession of like a merchant.
    if (cv.state === undefined) {
      cv.state = "struck";
      cv.struckAt = w.t;
      cv.byUsSince = null;
      showColours(v, "none");
      issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
    }
    if (gunsOf(us).target === v.id) { ceaseFiring(w, us); setGunTarget(w, null, us); }
  }
  // Any vessel struck or taken, merchant or escort, is not fired on (playtest 2026-12-11: the guns fired on at
  // a merchant that had struck until the magazine was empty).
  const target = gunsOf(us).target;
  if (target && c.vessels.some((x) => x.id === target && (x.state === "struck" || x.state === "taken"))) { ceaseFiring(w, us); setGunTarget(w, null, us); }
  // Nor is she fought: the master engaging her, holding the weather gauge of her or raking her leaves off, and
  // the helm is the captain's (ticket T20: he lay hove to astern of the struck Vigilante while the Furet raked us).
  out.push(...leaveOffStruck(w, c.vessels));
  // A struck merchant left alone may run again (T151).
  stepLeftStruck(w, out);
  hearTheFight(w, c, events, theirs);
  if (w.t + 1e-9 < c.nextLook) return out;
  c.nextLook = w.t + LOOK_EVERY;
  commodore(w, out);
  const flying = colours(us);
  /** The merchants that turn to us at this look: told in one line, after the loop (UAT: one line each read as the same thing said twice). */
  const closers: Vessel[] = [];
  for (const cv of c.vessels) {
    const v = vesselOf(w, cv.id);
    if (!v) continue;
    // She judges the sloop by what her people see (the-convoy-orders.md, 9): out of sight, she makes out nothing.
    const seen = sightOf(w, v, us), inSight = !!seen && seen.lost === undefined;
    const range = inSight ? rangeTo(us.ship, v.ship) : Infinity;
    // Our own colours are known by what her people have read of them (her book, known.ts: the stages, edge-on
    // included), escort or merchant, and nothing else (T114: the Vigilante knew them the step they went up).
    const readOurs = ourColoursSeen(w, v)?.nation === nationOf(us);
    if (cv.state === "sheltering") {
      if (cv.believes === "friend" && readOurs) knowEnemy(w, cv, v, "colours", out);
    } else if (cv.believes === "friend") {
      if (readOurs) knowEnemy(w, cv, v, "colours", out);
      else if (cv.role === "merchant") {
        // Her master, by his character and his own dice (MM4).
        // A hail in poor French that gave us away (T120, disguise.ts); else her master's doubt, slowed by our disguise.
        if (gaveAway(us, v.id)) knowEnemy(w, cv, v, "the hail", out);
        else {
          cheerSeen(w, masterOf(cv), range); // a cheer he sees sets his doubt back (T134)
          if (seesThrough(w, masterOf(cv), range, diceOf(w, cv), doubtOf(w, v, range))) knowEnemy(w, cv, v, "seen through", out);
        }
      } else if (range <= (flying === null ? SEEN_THROUGH_NONE : SEEN_THROUGH)) knowEnemy(w, cv, v, "seen through", out);
    }
    if (cv.role === "escort" && cv.state !== "struck") continue;
    // Running, she loses the sloop in the fog: she stops fleeing and lies to, listening; seen again, she runs again.
    // Short of the fog she runs on until she reaches it, seen or not (T63, the user's UAT: the Jeune Adèle lay to
    // within reach, three and a half kilometres short of it). Every convoy has a fog to run for (`Convoy.fog`),
    // so the case of none does not arise. STAND-IN: lying to, hidden, rather than standing on blind is our
    // reading of the-convoy-orders.md, 9; no period source to hand.
    if (cv.state === "running" && !inSight && seen?.lost !== undefined && w.t - seen.lost >= LOST_S && inFog(w, v)) {
      cv.state = "lying-to";
      cv.lostSloop = true;
      issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
      continue;
    }
    if (cv.lostSloop && inSight) { delete cv.lostSloop; flee(w, cv, v, "sighted again", out); continue; }
    // "Every man for himself" (T63): a merchant lying to, gathering or in company who reads it makes all sail for
    // the fog. One lying to hidden in the fog already stays there. Told only if our people can see her.
    if (cv.role === "merchant" && (cv.state === "gathering" || cv.state === "in-company" || (cv.state === "lying-to" && !cv.lostSloop))
      && signalRead(w, v, "every-man")) {
      cv.state = "running";
      run(w, v);
      const told = sightOf(w, us, v)?.lost === undefined;
      out.push(ev(w, "MerchantRuns", told ? 1 : 0, { vessel: v.id, name: v.ship.name, why: "every man", ...(told ? {} : { unseen: true }), ...stillAir(w) }));
      continue;
    }
    // The guns open between an escort and the sloop (T70, the user, 2026-12-15): every merchant not struck runs for
    // the fog, one under the brig's guns too; one who took us for a friend knows better now. One lying to hidden in
    // the fog stays there.
    if (cv.role === "merchant" && cv.gunsHeard && free(cv) && cv.state !== "running" && !cv.lostSloop) {
      if (cv.believes !== "enemy") { knowEnemy(w, cv, v, "the guns", out); continue; }
      if (underOurGuns(w, v)) { strike(w, cv, v, "under our guns", out); continue; }
      flee(w, cv, v, "the guns", out);
      continue;
    }
    switch (cv.state) {
      case "lying-to":
      case "in-company":
      case "gathering":
        if (cv.believes === "friend" && joinsUs(w, cv, v, range)) {
          cv.state = "closing";
          cv.boreUp = { t: w.t, heading: v.ship.heading };
          issueOrder(w, { kind: "make-sail", preset: "lugs" in v.cls.presets ? "lugs" : v.cls.sailLadder[0]! }, v);
          // Her master takes station astern of the sloop, in line, beating up to it if he must.
          delete cv.holdsForUs;
          stationOnUs(w, v);
        } else if (cv.state !== "gathering" && cv.believes === "friend") gather(w, cv, v);
        break;
      case "closing":
        // Her French colours seen to come down (and not ours: those she would know at once), she is no protection:
        // back to the brig. By her people's reading of them, not the halliard (T114).
        if (cv.believes === "friend" && ourColoursSeen(w, v)?.nation !== "french") { delete cv.boreUp; gather(w, cv, v); break; }
        if (cv.boreUp && !cv.boreUp.told && seenComing(w, cv, v)) { cv.boreUp.told = true; closers.push(v); }
        holdForUs(w, cv, v, range);
        break;
      case "covering": {
        const brig = vesselOf(w, GATHER_ON);
        if (!brig || !coverOpen(w, cv, v, brig)) {
          cv.state = "running";
          run(w, v);
          const why = brig?.rulings?.beaten && signalSeen(w, cv, v, "every-man") !== null ? "every man" : signalSeen(w, cv, v, "make-for-fog") ? "the fog signal" : cv.gunsHeard ? "the guns" : "cover lost";
          out.push(ev(w, "MerchantRuns", 1, { vessel: v.id, name: v.ship.name, why, ...stillAir(w) }));
          break;
        }
        // The brig kept between her and the sloop as they move.
        const next = coverAt(w, brig);
        if (v.order?.spec.kind === "keep-station") v.order.spec.at = next;
        if (v.crew.station) v.crew.station.at = next;
        break;
      }
      case "running":
        if (rangeTo(v.ship, c.fog) < CABLE * 3 || rangeTo(us.ship, v.ship) >= ESCAPED) {
          cv.state = "escaped";
          out.push(ev(w, "MerchantEscaped", 1, { vessel: v.id, name: v.ship.name, ...(c.stranger ? { seaward: true } : {}) }));
        } else {
          // The anchorage's coaster is of this shore: her master allows for its stream, as he did standing in (coaster.ts; T224).
          const to = fogHeading(w, v), heading = lyingHeading(w, v, c.stranger ? headingToMake(to, Math.max(v.ship.u, KNOT), streamAt(w, v.ship)) : to);
          castOutOfIrons(w, v, heading);
          if (!v.crew.manoeuvre) issueOrder(w, { kind: "steer", heading }, v);
        }
        break;
      default:
        break;
    }
    // Overhauled, under the sloop's guns run out and bearing, a merchant that knows her an enemy strikes.
    if (cv.role === "merchant" && cv.believes === "enemy" && free(cv) && underOurGuns(w, v)) strike(w, cv, v, "under our guns", out);
  }
  if (closers.length) {
    const names = closers.map((v) => v.ship.name);
    const name = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!;
    // In a flat calm they would come to us and cannot: no sweeps (the user: merchants' sweeps not now), no wind.
    const becalmed = w.wind.meanSpeed < BECALMED;
    out.push(ev(w, "MerchantCloses", 1, { vessel: closers[0]!.id, vessels: closers.map((v) => v.id), name, ...(becalmed ? { becalmed: true } : {}) }));
    if (!c.remarked && !becalmed) {
      c.remarked = true;
      out.push(ev(w, "MerchantsComeToUs", 2, { vessel: closers[0]!.id, name: names[0]! }));
    }
  }
  passTheAlarm(w, out);
  out.push(...stepPress(w));
  out.push(...stepRetake(w, c));
  const n = convoyCount(w);
  const merchantsDone = c.vessels.filter((x) => x.role === "merchant").every((x) => x.state === "taken" || x.state === "escaped");
  if (c.stranger) keepTheBlow(w, c); // kept each step, so the hour is counted whatever else ends the day
  if (c.ended === "taken") { /* the sloop boarded and taken (press.ts) */ }
  // A convoy with no vessels (the anchorage without its stranger) ends only by the clock.
  else if (c.vessels.length && n.escortsBeaten === n.escorts && merchantsDone && !awaitsPossession(w, c)) c.ended = "all-done";
  // The gale blown out no longer closes the anchorage's day of itself: the first lieutenant offers to (T109).
  else if (w.t >= c.endsAt) {
    c.ended = "fog";
    // Whatever was not taken or struck is lost in the fog; the anchorage's stranger is where she is (no fog there), or, standing
    // out and lost to us in the dark, away: the stream along that shore may have kept her short of her offing (T224).
    if (c.stranger) for (const x of c.vessels) {
      const v = vesselOf(w, x.id), seen = v && sightOf(w, us, v);
      if (!v || x.state !== "running" || (seen && seen.lost === undefined)) continue;
      x.state = "escaped";
      out.push(ev(w, "MerchantEscaped", 1, { vessel: v.id, name: v.ship.name, seaward: true }));
    }
    if (!c.stranger) for (const x of c.vessels) if (x.role === "merchant" && x.state !== "taken" && x.state !== "struck") x.state = "escaped";
  }
  if (c.ended) out.push(ev(w, "ConvoyEnded", 3, { how: c.ended, ...n, ...(c.takenBy ? { by: c.takenBy } : {}) }));
  return out;
}
