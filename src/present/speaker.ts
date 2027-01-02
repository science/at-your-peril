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

export type Speaker = OfficerRole | "deck-lieutenant" | "umpire" | "boatswain" | "carpenter" | "surgeon" | "sailmaker" | "leadsman";

export const SPEAKER_NAMES: Record<Speaker, string> = {
  master: "Master", "officer-of-the-watch": "Officer of the watch", "first-lieutenant": "First lieutenant",
  "signal-midshipman": "Signal midshipman", lookout: "Lookout", pilot: "Pilot",
  "deck-lieutenant": "Lieutenant of the main deck", umpire: "Umpire", boatswain: "Boatswain", carpenter: "Carpenter", surgeon: "Surgeon", sailmaker: "Sailmaker", leadsman: "Leadsman",
};

/** The officers' names, by role, as printed before what they say. */
export const ROLE_NAMES: Record<OfficerRole, string> = SPEAKER_NAMES;

const NAMES = Object.values(SPEAKER_NAMES);

/**
 * Each post as the period wrote it short after a man's name (T49; docs/references/officers-named.md): the
 * lieutenant abbreviated, as the Gazette's tables and the logs have him ("Lieut. Wm. Selby", "1st Lieut."),
 * the warrant officers in full, as the Gazette names them ("Mr. Thomas Troughton, Master"). Posts no one
 * named holds (the officer of the watch, the lookout) keep their own words.
 */
export const POST_SHORT: Record<Speaker, string> = {
  ...SPEAKER_NAMES, "first-lieutenant": "1st Lieut.", "deck-lieutenant": "Lieut.",
};

/** The officers the level names, by post: his name in full ("Mr Robert Ashby") and as he is named short ("Mr Ashby"). */
export type Cast = Partial<Record<Speaker, { name: string; short: string }>>;

/** The first lieutenant as he is spoken of in what is told: by his name, whoever has the post in this career. */
export const firstLieutenantOf = (world: { people?: readonly { role: string; short: string }[] | undefined }): string => world.people?.find((p) => p.role === "first-lieutenant")?.short ?? "the first lieutenant";

/** What follows "the launch's" when it is "the launch is", or "has"; anything else after it is hers. */
const LAUNCH_IS = "a|aboard|afloat|aground|alongside|ashore|astern|at|away|back|beached|being|by|clear|close|come|coming|done|down|fast|free|full|getting|going|gone|half|hauled|heavy|holding|hoisted|in|just|loading|loaded|lost|lying|made|making|manned|near|no|not|off|on|only|out|pulling|ready|still|stove|taking|the|there|to|too|under|up|waiting|with|your";
const LAUNCH_HAS = "been|brought|got|had|landed|left|taken";
/** "The launch is in the water": said as "the launch's" it reads as something of hers (a night's play, 2027-01-01). The other boats' names take it well enough. */
export const launchIs = (line: string): string => (line.includes("aunch's ") ? line.replace(new RegExp(`\\b([Ll]aunch)'s (?=(?:${LAUNCH_IS})\\b)`, "g"), "$1 is ").replace(new RegExp(`\\b([Ll]aunch)'s (?=(?:${LAUNCH_HAS})\\b)`, "g"), "$1 has ") : line);

/** Who of a ship's people the level names (the career's, exercise/career.ts): those with a post that speaks. */
export function castOf(people: readonly { role: string; name: string; short: string }[]): Cast {
  const cast: Cast = {};
  for (const p of people) if (p.role in SPEAKER_NAMES) cast[p.role as Speaker] = { name: p.name, short: p.short };
  return cast;
}

/** The names in a game: the cast, and who has spoken already (named in full once, then short). */
export interface Naming { cast: Cast; met: Speaker[] }
export const naming = (cast: Cast): Naming => ({ cast, met: [] });

const SPEAKERS = Object.keys(SPEAKER_NAMES) as Speaker[];
const STAMP = /^((?:\[\d\d:\d\d\] )?(?:⚑ )?)/;
const fullPost = (who: Speaker) => SPEAKER_NAMES[who].toLowerCase();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A line opening with an officer's name and his post, in full or short: "Mr Robert Ashby, first lieutenant: ", "Mr Ashby (1st Lieut.): ". */
const NAMED = new RegExp(`^([A-Z][^:,()]*?)(?:, (${SPEAKERS.map((w) => escape(fullPost(w))).join("|")})| \\((${SPEAKERS.map((w) => escape(POST_SHORT[w])).join("|")})\\)): `);

/** Who speaks a line, after its time or a question's flag: by his post ("Master: ...") or his name and post. Null for any other line. */
export function speakerOf(line: string): Speaker | null {
  const said = line.replace(STAMP, "");
  const post = SPEAKERS.find((w) => said.startsWith(`${SPEAKER_NAMES[w]}: `));
  if (post) return post;
  const m = NAMED.exec(said);
  if (!m) return null;
  return SPEAKERS.find((w) => (m[2] !== undefined ? fullPost(w) === m[2] : POST_SHORT[w] === m[3])) ?? null;
}

/** Whether a line already names its speaker, after its time if it has one ("[08:02] Master: ...", "Mr Ashby (1st Lieut.): ..."). */
export function attributed(line: string): boolean {
  const said = line.replace(/^\[\d\d:\d\d\] /, "");
  return NAMES.some((n) => said.startsWith(`${n}: `)) || NAMED.test(said);
}

/**
 * The call for orders when the officer's question was just spoken (T34): whom to answer, not the
 * question again ("Answer the first lieutenant: yes; no; or a new order"; named, "Answer Mr Ashby: ...").
 */
export const answerTo = (who: Speaker): string => `Answer the ${SPEAKER_NAMES[who].toLowerCase()}`;

/** Whether a line is such a call: it is the officer's, though it does not begin with his name. */
export const answering = (line: string): boolean => NAMES.some((n) => line.startsWith(`Answer the ${n.toLowerCase()}: `)) || /^Answer (?!the )[A-Z][^:]*: /.test(line);

/**
 * A line as the captain reads it, with its speaker named (T49): the first time an officer of the cast speaks in
 * the game, his name and post in full ("Mr Robert Ashby, first lieutenant: ..."), after that his name and his
 * post short ("Mr Ashby (1st Lieut.): ..."); the call to answer him by his name ("Answer Mr Ashby: ..."). Every
 * line the game hands the captain passes through here once (the session's), so each place that prints one, the
 * REPL, the deck page's words, the journal, the reports and the play harness, reads the same. A line by an
 * officer with no name, a line already named, and every line in a level with no names, is left as it is.
 */
export function named(n: Naming | null, line: string): string {
  if (!n || !line) return line;
  const stamp = STAMP.exec(line)![1]!, said = line.slice(stamp.length);
  for (const who of SPEAKERS) {
    const man = n.cast[who];
    if (!man) continue;
    const call = `Answer the ${fullPost(who)}: `;
    if (said.startsWith(call)) return `${stamp}Answer ${man.short}: ${said.slice(call.length)}`;
    const post = `${SPEAKER_NAMES[who]}: `;
    if (!said.startsWith(post)) continue;
    const first = !n.met.includes(who);
    if (first) n.met.push(who);
    return `${stamp}${first ? `${man.name}, ${fullPost(who)}` : `${man.short} (${POST_SHORT[who]})`}: ${said.slice(post.length)}`;
  }
  return line;
}

/** Each line, named, in turn. */
export const namedAll = (n: Naming | null, lines: readonly string[]): string[] => (n ? lines.map((l) => named(n, l)) : [...lines]);

/** A named line with the names taken out again: as the game printed it before T49 (for proving that nothing else changed). */
export function unnamed(cast: Cast, line: string): string {
  const stamp = STAMP.exec(line)![1]!, said = line.slice(stamp.length);
  for (const who of SPEAKERS) {
    const man = cast[who];
    if (!man) continue;
    for (const [from, to] of [[`Answer ${man.short}: `, `Answer the ${fullPost(who)}: `], [`${man.name}, ${fullPost(who)}: `, `${SPEAKER_NAMES[who]}: `], [`${man.short} (${POST_SHORT[who]}): `, `${SPEAKER_NAMES[who]}: `]] as const) {
      if (said.startsWith(from)) return `${stamp}${to}${said.slice(from.length)}`;
    }
  }
  return line;
}

/** The count takes the word himself, or the soldiers' officer (wounded-words.ts), and is no officer of the ship: his line tells who speaks, and no post is put before it (before-light.ts). */
const PASSENGER_SPEAKS = /^(?:The count|M\. de Kergoat) [^"]*"/;

/** A line as its speaker says it: his name first, unless it is there already. Empty lines are left so. */
export function spoken(who: Speaker, line: string): string {
  return !line || attributed(line) || PASSENGER_SPEAKS.test(line) ? line : `${SPEAKER_NAMES[who]}: ${line}`;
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
  CloseQuarters: "officer-of-the-watch", ContactStarted: "officer-of-the-watch", ShipsFoul: "officer-of-the-watch", BowspritFoul: "first-lieutenant", BlowHarm: "boatswain", HoldFast: "boatswain", HoldParted: "boatswain", HoldsCut: "boatswain", HoldsGivenUp: "boatswain", Grounded: "officer-of-the-watch", Floated: "master", Bilged: "carpenter", WaterStarted: "first-lieutenant", GunsOverboard: "first-lieutenant", Sounding: "leadsman", LeadTooFast: "leadsman", LeadGoing: "master", DeepSounding: "master", DeepSeaGivenUp: "master", Struck: "officer-of-the-watch",
  BoatFouled: "officer-of-the-watch", SweepsShotAway: "first-lieutenant", NerveChanged: "first-lieutenant", SweepsToQuarters: "first-lieutenant", DrawnAtQuarters: "first-lieutenant", BoatMenDown: "first-lieutenant", HerSailsLetFly: "officer-of-the-watch", HerFireSlackens: "officer-of-the-watch",
  // The master hauls up the courses unasked (T137, Q6); the second lieutenant, the officer of the watch's voice, sees the sails wetted (Q8).
  FightingSailTaken: "master", SailsWetted: "officer-of-the-watch",
  // The first lieutenant: quarters, the guns, the powder, the boats, the grapnels and the boarders.
  ClearedForAction: "first-lieutenant", GunsCastLoose: "first-lieutenant", GunsRunOut: "first-lieutenant", GunsSecured: "first-lieutenant",
  ShotsFired: "first-lieutenant", BroadsideReady: "first-lieutenant", BroadsideBears: "first-lieutenant", WillBear: "first-lieutenant", MarkNoLongerBears: "first-lieutenant", RuledBeaten: "first-lieutenant",
  PowderLow: "first-lieutenant", PowderOut: "first-lieutenant", GunsFiredOut: "first-lieutenant", Fouled: "first-lieutenant",
  FiringBegun: "first-lieutenant", WreckOverSide: "first-lieutenant", ChaseLost: "master", ChaseHopeless: "master", ChaseNoNearer: "master", ChasersRunOut: "first-lieutenant", ChasersSwamped: "first-lieutenant", EscortRetaking: "officer-of-the-watch", PrizeRetaken: "first-lieutenant", TowFast: "first-lieutenant", TowParted: "first-lieutenant", TowSailShortened: "master", AnchorBitten: "master", AnchorHolding: "master", AnchorDragging: "master", CableParted: "first-lieutenant", CableBent: "first-lieutenant", CableVeered: "master", CableHoveIn: "first-lieutenant", CapstanStand: "first-lieutenant", AnchorUpAndDown: "first-lieutenant", AnchorAweigh: "first-lieutenant", AnchorCatted: "first-lieutenant", AnchorFoul: "first-lieutenant", BroughtUp: "master", AnchorTakes: "master", WontLieBack: "master", BerthMoved: "master", CableSlipped: "first-lieutenant", AnchorLaidOut: "first-lieutenant", AnchorNotLaidOut: "first-lieutenant", SpringRigged: "first-lieutenant", SpringBears: "master", SpringParted: "first-lieutenant", CableRecovered: "first-lieutenant", ChaseSighted: "master",  EngagedStruck: "master", ChaseWindward: "master", ChaseDrawingAhead: "master", StationLostInFog: "master", StationSightedAgain: "master", WreckCutAway: "first-lieutenant",
  NextMeans: "signal-midshipman", BoatComesToRead: "officer-of-the-watch", AnchorLetGo: "first-lieutenant", AnchorCarriedOut: "first-lieutenant", BoatHoistedOut: "first-lieutenant", BoatLoaded: "first-lieutenant", BoatVeered: "first-lieutenant", BoatSwamped: "first-lieutenant", BoatSwampedAway: "lookout", BoatStowed: "first-lieutenant", BoatClearedAway: "first-lieutenant", BoatMustering: "first-lieutenant", BoatHeld: "first-lieutenant", BoatAway: "first-lieutenant", BoatNotHoisted: "first-lieutenant",
  // Closing the beach (T178 part 2): what the master sees of the surf, and that the boat can go in.
  SurfSeen: "master", SurfFair: "first-lieutenant", SurfEased: "first-lieutenant", BeachWater: "first-lieutenant", PartyAway: "first-lieutenant", BoatMet: "first-lieutenant", NightPlan: "first-lieutenant", RoundsExpected: "first-lieutenant", ShotsAtCove: "officer-of-the-watch", ToldTomorrow: "first-lieutenant",
  // The cable buoyed, ready to slip (T178 part 3).
  NextTaught: "first-lieutenant", NextAdvised: "first-lieutenant", BuoyAdvised: "first-lieutenant", CableBuoyed: "first-lieutenant",
  BoatLyingTo: "first-lieutenant", BoatCrewUp: "first-lieutenant", BoatCrewDown: "first-lieutenant", BoatAfloat: "first-lieutenant", BoatAlongside: "first-lieutenant", BoatStandingOff: "first-lieutenant", BoatStove: "first-lieutenant",
  GrapnelThrown: "first-lieutenant", GrapnelsGivenUp: "first-lieutenant", Fast: "first-lieutenant", GrapnelsParted: "first-lieutenant",
  Boarded: "first-lieutenant",
  // The lieutenant of the main deck: his guns bear, are loaded, fall short or over, or cannot be opened (gunnery.md, section 8).
  GunsBear: "deck-lieutenant", GunsLoaded: "deck-lieutenant", LaidOff: "deck-lieutenant", PortsAwash: "deck-lieutenant",
  BroadsideFell: "deck-lieutenant",
  MarinesOpen: "first-lieutenant",
  Ruled: "umpire",
  // The convoy (the-first-command.md): the officer of the watch sees what the French do; the first lieutenant has the prizes.
  EscortAlerted: "officer-of-the-watch", MerchantCloses: "officer-of-the-watch", MerchantsComeToUs: "master", MerchantAlarmSeen: "lookout", MerchantTakesCover: "officer-of-the-watch", MerchantStandsOn: "first-lieutenant", CheerDone: "first-lieutenant", SlackEnded: "master", GunsHolding: "first-lieutenant", EscortSignal: "lookout", ConsortSignalSeen: "officer-of-the-watch", PrivateSignal: "signal-midshipman", GunsClear: "first-lieutenant", MerchantRuns: "officer-of-the-watch", StruckRuns: "lookout", StruckLeftBehind: "first-lieutenant",
  MerchantEscaped: "officer-of-the-watch", MerchantStruck: "first-lieutenant", PrizeTaken: "first-lieutenant",
  FiredUnderFalseColours: "first-lieutenant", WarningNoLongerBears: "first-lieutenant", SignalGunFired: "first-lieutenant", GunRuse: "signal-midshipman", Fothered: "carpenter", EscortPressing: "first-lieutenant", EscortHaulsWind: "first-lieutenant", EscortComesDown: "first-lieutenant", EscortBoarding: "first-lieutenant", WreckSaved: "boatswain", WreckPounding: "carpenter", MastFished: "carpenter", PrizeGrapnels: "first-lieutenant", PrizeFast: "first-lieutenant", PrizeCastOff: "first-lieutenant",
  // Spare sails (balance-and-spares.md, S3): the sailmaker reports a sail repaired and back in the sail room.
  SailRepaired: "sailmaker",
  // The spare topsails got up before action (C5): the first lieutenant's, as quarters are.
  SparesRoused: "first-lieutenant",
  SparesSent: "first-lieutenant",
  WithinReach: "deck-lieutenant",
  SparesStruck: "first-lieutenant",
  // A battery ashore (batteries.md): the officer of the watch sees it open and its furnace's smoke; the first
  // lieutenant has its fire slackening or silenced, as he has the guns, and the fire aboard.
  BatteryOpened: "officer-of-the-watch", FurnaceSmoke: "officer-of-the-watch", AlarmSeen: "officer-of-the-watch", LevelReminder: "first-lieutenant", BatterySlackened: "first-lieutenant", BatterySilenced: "first-lieutenant",
  FireFound: "first-lieutenant", FireSpreading: "first-lieutenant", FireOut: "first-lieutenant", FireLost: "first-lieutenant",
  // The raid ashore (model 8): the officer of the watch hears and sees it from the deck; the leader reports on his return.
  PicketSeen: "lookout",
  RaidDiscovered: "officer-of-the-watch", RaidAssault: "officer-of-the-watch", RaidTaken: "officer-of-the-watch", RaidRepulsed: "officer-of-the-watch", RaidTurnedBack: "officer-of-the-watch",
  RaidExplosion: "officer-of-the-watch", RaidAtBeach: "officer-of-the-watch", RaidTroops: "officer-of-the-watch", BoatGunsOpened: "officer-of-the-watch",
  RaidAway: "officer-of-the-watch", RaidLanded: "officer-of-the-watch", RaidTrip: "officer-of-the-watch", RaidPartyLost: "officer-of-the-watch",
  // The flags: the masthead sees a hoist, the signal midshipman reads it.
  SignalSeen: "lookout", BoatComesIn: "first-lieutenant", SignalRead: "signal-midshipman", DistressRead: "signal-midshipman", RecallAnswered: "signal-midshipman", BoatTakesSignal: "signal-midshipman", BoatAnswersSignal: "signal-midshipman", BoatCourseRun: "officer-of-the-watch", BoatDroppingAstern: "officer-of-the-watch", SummonsRefused: "officer-of-the-watch", BoatBoardsStruck: "first-lieutenant", BoatNoPrizeCrew: "first-lieutenant", GivingWay: "master", BackOnCourse: "master", YawDone: "master", YawToFire: "master", PrizeAnswers: "signal-midshipman", HerBoatStage: "officer-of-the-watch", PrizeSignalUnread: "signal-midshipman", PrizeHoveTo: "master", PrizeSentIn: "lookout", SignalExecuted: "signal-midshipman",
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
  if (e.type === "NightPatrol" || e.type === "FleetNight" || e.type === "SeaMeeting" || e.type === "CliffNight" || e.type === "DeckFight" || e.type === "Picket") return (d.who as Speaker | undefined) ?? "officer-of-the-watch";
  // A night shut in among the sands (shut-in-words.ts).
  if (e.type === "ShutIn") return d.what === "lanterns" || d.what === "miss" ? "officer-of-the-watch" : "first-lieutenant";
  if (e.type === "OnTheLine" || e.type === "LineHeld") return "master";
  if (e.type === "JollyBoat") return d.what === "close" || d.what === "way-on" ? "master" : "officer-of-the-watch";
  if (e.type === "LostToSight") return "officer-of-the-watch";
  if (e.type === "CaptainCalled") return "officer-of-the-watch";
  if (e.type === "MasterStandsOff") return "master";
  if (e.type === "WaypointPassed" || e.type === "MarksApart" || e.type === "MarksLost" || e.type === "ReckonedByLead" || e.type === "PlacedByBearing" || e.type === "DistanceDoubted" || e.type === "SetNoticed" || e.type === "WorksBack") return "master";
  if (e.type === "FixedByLand") return d.by === "pilot" ? "pilot" : "master";
  if (e.type === "SetHoveTo" || e.type === "SetStemsUs") return world.pilot ? "pilot" : "master"; // how the stream sets is his to say (T219)
  if (e.type === "LandSighted") return d.by === "masthead" ? "lookout" : "officer-of-the-watch";
  // The sky: the light going and coming, the moon rising and setting in the dark (night-and-boats.md, model 3).
  if (e.type === "LightFailing" || e.type === "DayBreaking" || e.type === "MoonRose" || e.type === "MoonSet" || e.type === "ShoreLight") return "officer-of-the-watch";
  if (e.type === "LightLost" || e.type === "LandingReported" || e.type === "FerryCount" || e.type === "ServiceEnded") return "first-lieutenant";
  if (e.type === "FerryStory") return d.what === "glass" || d.what === "leave-glass" ? "officer-of-the-watch" : "first-lieutenant"; // their officer's own words have no post before them
  if (e.type === "BoatWrecked") return "officer-of-the-watch";
  if (e.type === "BoatOverdue") return "first-lieutenant";
  // The raid's leader reports on his return: the second lieutenant is the officer of the watch's voice, and the first
  // lieutenant passes on the sergeant's.
  if (e.type === "RaidReported") return d.leader === "second-lieutenant" || d.led ? "officer-of-the-watch" : "first-lieutenant";
  // A name read on her stern (T27): the officer of the watch, with his glass.
  if (e.type === "NameRead" || e.type === "AloftDown") return "officer-of-the-watch";
  if (e.type === "CaptainWanted") return "first-lieutenant";
  if (e.type === "LookoutTells" || e.type === "HullOpens") return "lookout";
  // Another ship's course afire (T125): the officer of the watch, as he sees it.
  if (e.type === "HerFire") return "officer-of-the-watch";
  // Real damage: the officer whose matter it is (real-damage.md).
  if (e.type === "DamageReported" || e.type === "SeenOfHer" || e.type === "HerLooks") return deckOfficer(d.by as Speaker, world);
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
