/**
 * Who says each line to the captain. Every line spoken to him is printed with its speaker's name
 * first ("Master: Steady, sir: ESE."), so he always knows who is speaking (the user, 2026-12-09).
 *
 * The officers who notice have their roles in the orders layer (`OfficerRole`); the others here speak
 * only in reports: the lieutenant of the main deck at the guns, the umpire with his rulings
 * (gunnery.md, section 8).
 */
import type { OfficerRole } from "../orders/findings.ts";
import type { GameEvent, World } from "../orders/world.ts";
import type { OrderSpec } from "../orders/types.ts";

export type Speaker = OfficerRole | "deck-lieutenant" | "umpire" | "boatswain" | "carpenter" | "surgeon" | "sailmaker";

export const SPEAKER_NAMES: Record<Speaker, string> = {
  master: "Master", "officer-of-the-watch": "Officer of the watch", "first-lieutenant": "First lieutenant",
  "signal-midshipman": "Signal midshipman", lookout: "Lookout",
  "deck-lieutenant": "Lieutenant of the main deck", umpire: "Umpire", boatswain: "Boatswain", carpenter: "Carpenter", surgeon: "Surgeon", sailmaker: "Sailmaker",
};

/** The officers' names, by role, as printed before what they say. */
export const ROLE_NAMES: Record<OfficerRole, string> = SPEAKER_NAMES;

const NAMES = Object.values(SPEAKER_NAMES);

/** Whether a line already names its speaker, after its time if it has one ("[08:02] Master: ..."). */
export function attributed(line: string): boolean {
  const said = line.replace(/^\[\d\d:\d\d\] /, "");
  return NAMES.some((n) => said.startsWith(`${n}: `));
}

/**
 * The call for orders when the officer's question was just spoken (T34): whom to answer, not the
 * question again ("Answer the first lieutenant: yes; no; or a new order").
 */
export const answerTo = (who: Speaker): string => `Answer the ${SPEAKER_NAMES[who].toLowerCase()}`;

/** Whether a line is such a call: it is the officer's, though it does not begin with his name. */
export const answering = (line: string): boolean => NAMES.some((n) => line.startsWith(`Answer the ${n.toLowerCase()}: `));

/** A line as its speaker says it: his name first, unless it is there already. Empty lines are left so. */
export function spoken(who: Speaker, line: string): string {
  return !line || attributed(line) ? line : `${SPEAKER_NAMES[who]}: ${line}`;
}

/** Each line of an answer, as its speaker says it. */
export const spokenAll = (who: Speaker, lines: string[]): string[] => lines.map((l) => spoken(who, l));

/**
 * Who reports each event. The master by default: the ship's sailing, her course, her sail, the wind,
 * the vessels she keeps station on, the marks and the trial's clock. The first lieutenant has the
 * guns, quarters, the boats and boarding; the officer of the watch cries out when she touches
 * something, or is about to.
 */
const EVENT_SPEAKERS: Record<string, Speaker> = {
  // The officer of the watch: she is about to touch something, or has (officers.md); what he sees of the enemy (gunnery.md, D10).
  CloseQuarters: "officer-of-the-watch", ContactStarted: "officer-of-the-watch", Struck: "officer-of-the-watch",
  BoatFouled: "officer-of-the-watch", HerSailsLetFly: "officer-of-the-watch", HerFireSlackens: "officer-of-the-watch",
  // The first lieutenant: quarters, the guns, the powder, the boats, the grapnels and the boarders.
  ClearedForAction: "first-lieutenant", GunsCastLoose: "first-lieutenant", GunsRunOut: "first-lieutenant", GunsSecured: "first-lieutenant",
  ShotsFired: "first-lieutenant", WillBear: "first-lieutenant", MarkNoLongerBears: "first-lieutenant", RuledBeaten: "first-lieutenant",
  PowderLow: "first-lieutenant", PowderOut: "first-lieutenant", GunsFiredOut: "first-lieutenant", Fouled: "first-lieutenant",
  FiringBegun: "first-lieutenant", WreckOverSide: "first-lieutenant", ChaseLost: "master", ChasersRunOut: "first-lieutenant", ChasersSwamped: "first-lieutenant", EscortRetaking: "officer-of-the-watch", PrizeRetaken: "first-lieutenant", TowFast: "first-lieutenant", TowParted: "first-lieutenant", TowSailShortened: "master", ChaseSighted: "master",  EngagedStruck: "master", ChaseWindward: "master", ChaseDrawingAhead: "master", StationLostInFog: "master", StationSightedAgain: "master", WreckCutAway: "first-lieutenant",
  BoatHoistedOut: "first-lieutenant", BoatVeered: "first-lieutenant", BoatSwamped: "first-lieutenant", BoatSwampedAway: "lookout", BoatStowed: "first-lieutenant", BoatClearedAway: "first-lieutenant", BoatHeld: "first-lieutenant", BoatAway: "first-lieutenant",
  BoatLyingTo: "first-lieutenant", BoatAlongside: "first-lieutenant", BoatStandingOff: "first-lieutenant", BoatStove: "first-lieutenant",
  GrapnelThrown: "first-lieutenant", GrapnelsGivenUp: "first-lieutenant", Fast: "first-lieutenant", GrapnelsParted: "first-lieutenant",
  Boarded: "first-lieutenant",
  // The lieutenant of the main deck: his guns bear, are loaded, fall short or over, or cannot be opened (gunnery.md, section 8).
  GunsBear: "deck-lieutenant", GunsLoaded: "deck-lieutenant", LaidOff: "deck-lieutenant", PortsAwash: "deck-lieutenant",
  BroadsideFell: "deck-lieutenant",
  Ruled: "umpire",
  // The convoy (the-first-command.md): the officer of the watch sees what the French do; the first lieutenant has the prizes.
  EscortAlerted: "officer-of-the-watch", MerchantCloses: "officer-of-the-watch", MerchantsComeToUs: "master", MerchantAlarmSeen: "lookout", MerchantTakesCover: "officer-of-the-watch", MerchantStandsOn: "first-lieutenant", GunsHolding: "first-lieutenant", EscortSignal: "lookout", PrivateSignal: "signal-midshipman", GunsClear: "first-lieutenant", MerchantRuns: "officer-of-the-watch",
  MerchantEscaped: "officer-of-the-watch", MerchantStruck: "first-lieutenant", PrizeTaken: "first-lieutenant",
  FiredUnderFalseColours: "first-lieutenant", WarningNoLongerBears: "first-lieutenant", SignalGunFired: "first-lieutenant", GunRuse: "signal-midshipman", Fothered: "carpenter", EscortPressing: "first-lieutenant", EscortBoarding: "first-lieutenant", WreckSaved: "boatswain", WreckPounding: "carpenter", MastFished: "carpenter", PrizeGrapnels: "first-lieutenant", PrizeFast: "first-lieutenant", PrizeCastOff: "first-lieutenant",
  // Spare sails (balance-and-spares.md, S3): the sailmaker reports a sail repaired and back in the sail room.
  SailRepaired: "sailmaker",
  // The spare topsails got up before action (C5): the first lieutenant's, as quarters are.
  SparesRoused: "first-lieutenant",
  SparesStruck: "first-lieutenant",
  // The flags: the masthead sees a hoist, the signal midshipman reads it.
  SignalSeen: "lookout", SignalRead: "signal-midshipman", DistressRead: "signal-midshipman", RecallAnswered: "signal-midshipman", BoatTakesSignal: "signal-midshipman", BoatAnswersSignal: "signal-midshipman", GivingWay: "master", BackOnCourse: "master", PrizeAnswers: "signal-midshipman", PrizeSignalUnread: "signal-midshipman", PrizeHoveTo: "master", PrizeSentIn: "lookout", SignalExecuted: "signal-midshipman",
};

/** Orders the first lieutenant answers: quarters, the guns and the boats. The master answers the rest, the ship's sailing. */
const LIEUTENANT_ORDERS = new Set<OrderSpec["kind"]>(["quarters", "hook-on", "recall-boat", "guns", "cease-fire", "colours"]);

/** Who answers an order of the captain's. */
export const orderSpeaker = (spec: OrderSpec): Speaker => (LIEUTENANT_ORDERS.has(spec.kind) || (spec.kind === "bend" && (spec.up || spec.down)) ? "first-lieutenant" : "master");

/** Who reports an event to the captain. */
export function eventSpeaker(e: GameEvent, world: World): Speaker {
  const d = e.data ?? {};
  // The officers who notice say who they are (an Inquiry, a Remark, a shift of sail under the standing order).
  if (e.type === "Inquiry" || e.type === "Remark" || e.type === "SailShifted") return (d.role as OfficerRole | undefined) ?? "master";
  // At the mark the tally is the first lieutenant's (the-mark-scored.md, K4); the sham fight lost to the umpires is his too.
  if (e.type === "Finished" && world.exercise?.kind === "mark") return "first-lieutenant";
  if (e.type === "ExerciseFailed" && (d.why === "ruled beaten" || d.why === "powder spent")) return "first-lieutenant";
  if (e.type === "PenaltyTaken" && world.exercise?.kind === "engage" && d.object === world.exercise.engage.enemy) return "first-lieutenant";
  // What the ship sees: the masthead hails it, or the officer of the watch reports it from the deck.
  if (e.type === "Sighted" || e.type === "SightedAgain" || e.type === "MadeOut") return d.by === "masthead" ? "lookout" : "officer-of-the-watch";
  if (e.type === "LostToSight") return "officer-of-the-watch";
  // A name read on her stern (T27): the officer of the watch, with his glass.
  if (e.type === "NameRead") return "officer-of-the-watch";
  // Real damage: the officer whose matter it is (real-damage.md).
  if (e.type === "DamageReported" || e.type === "SeenOfHer") return deckOfficer(d.by as Speaker, world);
  return deckOfficer(EVENT_SPEAKERS[e.type] ?? "master", world);
}

/**
 * A flush-decked vessel (a brig-sloop: every gun on the open deck, under the captain's eye) has no lieutenant
 * of the main deck: what he would say, the first lieutenant says (playtest 2026-12-11).
 */
function deckOfficer(who: Speaker, world: World): Speaker {
  if (who !== "deck-lieutenant") return who;
  const arm = world.ships[0]?.cls.armament ?? [];
  return arm.some((g) => g.deck !== "upper") ? who : "first-lieutenant";
}
