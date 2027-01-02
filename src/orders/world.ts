/**
 * The world: the ships in it (ours first, `world.ships[0]`), each with her crew and orders, the
 * wind and the sea, the seeded RNG and the clock. `stepWorld` advances it by one fixed step and
 * returns what happened to ours; what happened aboard the others is kept with each of them.
 *
 * Event detectors (after each step) and order completion live here; issuing orders lives in
 * orders.ts.
 */
import { castOff, ropesOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import type { AnchorId } from "../ship/ground-tackle.ts";
import { advancePitch } from "../sailing/pitch.ts";
import { stepPrizes, type PrizeMaster } from "./prizes.ts";
import type { Party } from "./parties.ts";
import type { Company, NerveState } from "../crew/company.ts";
import { groundTold, stepRoundUp } from "./round-up.ts";
import { lieOnOars, runToStop, stepSweeps, STOPPED, type SweepsAt, type SweepsReady } from "./sweeps.ts";
import { stepNerve } from "./nerve.ts";
import { stepRemedies, type Remedies } from "./remedies.ts";
import { stepMusketry, type Musketry } from "./musketry.ts";
import type { Soldiers } from "./soldiers.ts";
import { solid, stepSolids, type Met, type Solids } from "./solids.ts";
import { madeFast, stepCatches, stepHolds, type Holds } from "./holds.ts";
import { stepDisguise, type Disguise } from "./disguise.ts";
import { slip, stepMotion } from "../objects/motion.ts";
import { holdLashed, stepGrapple, type GrappleState } from "./grapnels.ts";
import { boardingQuarry, holdPrize, stepBoardPrize, type PrizeBoarding } from "./board-prize.ts";
import { stepRepairs, type RepairResult, type RepairWork } from "./repairs.ts";
import { beatRetreat, engaged, stepQuarters, type Quarters } from "./quarters.ts";
import { doneFighting } from "./strike.ts";
import { letHerUp } from "./let-her-up.ts";
import { stepGuns, type GunsState } from "./guns.ts";
import { ceaseFiring, gunnerySeen, stepFiring, type Shot } from "./firing.ts";
import { stepYaw, type YawTask } from "./yaw.ts";
import { stepYawFire } from "./yaw-fire.ts";
import { stepShot, type Gunnery } from "./shot.ts";
import { hoistWaiting, holdBoat, landWhenAlongside, stepBoatWork, type BoatRope } from "./boats.ts";
import { stepBacking, stepStopping, type Backing } from "./deck.ts";
import { boatsLosses, eachOneJob } from "./one-job.ts";
import { stepDryBoats } from "./dry-boat.ts";
import { engageSeen, stepRulings, type Rulings } from "./rulings.ts";
import { overTheSide, stepWrecks, type Wreck } from "./wreck.ts";
import { followChase, watchLosing } from "./chase.ts";
import { giveWay } from "./give-way.ts";
import { followRefit } from "./refit.ts";
import { allowForTow, easeHelmForTow, steerTow, stepTows, type Tow } from "./tow.ts";
import { clearPulls } from "./pulls.ts";
import type { Sides } from "./oars.ts";
import { stepGround } from "./ground.ts";
import { draughtOf, stepLightening, type Lightening } from "./lighten.ts";
import { stepLead, type Cast, type Leadsmen, type Sounded } from "./lead.ts";
import { stepDeepSea, type DeepSea } from "./deep-sea.ts";
import type { TurnedOff } from "./course-again.ts";
import type { LeadTurned } from "./shoal-stop.ts";
import { keepHerOff, keepOffFrom, worksBack, type KeepOff } from "./keep-off.ts";
import type { Seen } from "./officers.ts";
import { stepAnchors, swingRoom, type AnchoringPlace, type AnchorState, type ComingTo } from "./anchors.ts";
import type { LayingBack } from "./lay-back.ts";
import type { Expended } from "./expended.ts";
import { enemyOf, stepGunReports, stepMarkBearing } from "./gun-reports.ts";
import { watchEnemyFire, type EnemyFire } from "./enemy-fire.ts";
import { watchHerFire, type HerFire } from "./her-fire.ts";
import { standDown } from "./captain.ts";
import { holdInTow, meantClose, type Said } from "./boat-officer.ts";
import { command, type Commander } from "./commander.ts";
import { createBoats, type BoatsState } from "../crew/boats.ts";
import { GENTLE_KN, HARD_KN } from "../exercise/exercise.ts";
import { madeForPoint, sideToLay, stopSpeed, stopStation, targetOf } from "./orders.ts";
import { trackedVessel, vesselsInSight, watchFigure, type TrackedVessel } from "./tracked.ts";
import { sightOf } from "./sight.ts";
import type { Visibility } from "../weather/visibility.ts";
import { keepKnown, knownDue, type KnownBook } from "./known.ts";
import { watchTheSky, type SkyWatch } from "./sky-watch.ts";
import { watchLightsReach } from "./light-lost.ts";
import { watchLanterns, type Lantern } from "./lanterns.ts";
import type { PatrolNight } from "./patrol.ts";
import type { Channel } from "./channel.ts";
import { stepSights } from "./marks.ts";
import type { CliffNight } from "./cliff.ts";
import { stepCliffNight } from "./cliff-watch.ts";
import { stepCoveRounds, type CoveRounds } from "./cove-rounds.ts";
import { stepGuide } from "./channel-lead.ts";
import { stepShutIn } from "./shut-in.ts";
import { stepRock } from "./rock-light.ts";
import { arrivedEarly } from "./channel-way.ts";
import { staysOut } from "./channel-lie-outside.ts";
import { stepPatrolNight } from "./patrol-watch.ts";
import type { Sortie } from "./sortie.ts";
import { stepPicket, type Picket } from "./picket.ts";
import { fastTo, gunsWait, stepBoarding, type HandToHand } from "./boarding.ts";
import { toldByTheFight } from "./boarding-ropes.ts";
import { stepSortie } from "./sortie-watch.ts";
import type { NightFleet } from "./night-fleet.ts";
import type { NightHunter } from "./night-hunter.ts";
import { holdsHerAbeam } from "./dodge.ts";
import { stepNightFleet } from "./night-fleet-watch.ts";
import { watchTheLand, type LandWatch } from "./land-watch.ts";
import { markSearched } from "./light-search.ts";
import type { PilotAboard } from "./pilot-aboard.ts";
import { headingFor, layByReckoning, watchTheSet, type SetWatch } from "./tide-set.ts";
import { stepFerry } from "./ferry.ts";
import { stepCalled, stepLain, stepSeats } from "./seats.ts";
import { stepLater, workOver } from "./boat-errand.ts";
import { heldAtSide, holdAtWork } from "./boat-at-work.ts";
import { watchLandings, teachNext, watchService, type Landing, type Service, type ShoreParty } from "./landing.ts";
import { watchOverdue, wreckBoat } from "./boat-lost.ts";
import { adviseNext, type RunOn } from "./run-on.ts";
import type { ShorePlace } from "../coast/beach.ts";
import { dropReckoning, sightingDue } from "../crew/watch.ts";
import { comingRound, endStation } from "../crew/station.ts";
import { FLAG_HEIGHT, flagHeight, GLASS, readRange, stepSignals, type Hoist } from "./signals.ts";
import { clearEquivalent, targetOf as sightTarget } from "./clarity.ts";
import type { Nation } from "./colours.ts";
import { stepConvoy, type Convoy } from "./convoy.ts";
import { stepConsorts } from "./consort.ts";
import { watchWindward } from "./windward-fight.ts";
import { stepSignalGun } from "./signal-gun.ts";
import { stepMidshipman } from "./midshipman.ts";
import { heldByPlan, stationLimits } from "./judgement.ts";
import { stepCabin, type CabinState } from "./cabin.ts";
import { stepCaptainAloft } from "./captain-aloft.ts";
import { stepLook, type HarbourLook } from "./harbour-look.ts";
import { callTheCaptain, type NightOrders } from "./night-orders.ts";
import { shoalStop } from "./shoal-stop.ts";
import { beginReckoning, keepReckoning, reckonedOf, type Reckoned } from "./dead-reckoning.ts";
import { keepChart, type ChartRecord } from "./chart.ts";
import { keepOrderBook, type OrderSection } from "./order-book.ts";
import type { InTurn } from "./in-turn.ts";
import type { KeptAim } from "./kept.ts";
import type { Judging } from "./judged.ts";
import { seeDone } from "./seeing-done.ts";
import { norm180, norm360, POINT } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import type { LatLon } from "../core/geo.ts";
import type { ChartNote, Coast } from "../coast/coast.ts";
import { stepBatteries, type Battery } from "./battery.ts";
import { commandBattery } from "./battery-commander.ts";
import { watchFurnaces } from "./furnace.ts";
import { coursesNearGuns, gunsIn, stepFires, type Fire } from "./fire.ts";
import { watchHerFires } from "./seen.ts";
import { stepAloft, type Aloft } from "./aloft.ts";
import { watchPicket } from "./raid-warned.ts";
import { stepRaidHands } from "./raid-hands.ts";
import { stepRaid, watchRaidLevel, type Raid, type RaidGround, type RaidLevel } from "./raid-ashore.ts";
import type { Council } from "./raid-council.ts";
import type { RaidPlan } from "./raid.ts";
import { Rng } from "../core/rng.ts";
import { CABLE, KNOT, NAUTICAL_MILE, knots, toKnots } from "../core/units.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { rigCheck } from "../sailing/rig-loads.ts";
import { canvasCheck } from "../sailing/canvas.ts";
import { bestBrace, trimToWind } from "../sailing/trim.ts";
import { stepShip, type Env, type Telemetry } from "../sailing/step.ts";
import { NO_CURRENT, type Current } from "../sea/effects.ts";
import { createShip } from "../ship/ship.ts";
import type { SeaObject } from "../objects/objects.ts";
import { createContactState, detectContacts, separate, type Body, type ContactState } from "../contact/contact.ts";
import { stepExercise, type Boarding, type Exercise, type ExerciseEvent, type PilotageSeen } from "../exercise/exercise.ts";
import { noteFinish, stepBoard, type Board } from "../exercise/board.ts";
import type { NewsRoad } from "../exercise/news.ts";
import { boatSeen } from "./boat-seen.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState } from "../ship/types.ts";
import { BECALMED, beaufortForce, probableWaveHeight } from "../weather/beaufort.ts";
import { createSea, stepSea, type SeaState } from "../weather/sea-state.ts";
import { createWind, currentWind, stepWind, type WindState } from "../weather/wind.ts";
import type { CrewEvent } from "../crew/events.ts";
import { createCrew, orderHelm, orderManoeuvre, stepCrew, type CrewState, type Weatherliness } from "../crew/master.ts";
import type { GameEvent, Order, OrderSpec } from "./types.ts";
// orders.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { endKeepOn, issueSteps } from "./orders.ts";
import { conOf, handsChanged } from "./con.ts";
import { createOfficers, stepOfficers, type Officers } from "./officers.ts";
import { keepBalance } from "./balance.ts";
import { keepCourse, keepFull } from "./full-and-by.ts";
import { keepFuller, type Fuller } from "./fuller.ts";
import { keepSpares } from "./spares.ts";
import { closestApproaches, type Approach } from "./reckoning.ts";
import { streamAt } from "../coast/streams.ts";
import { stepAlarm, watchPosts, type AlarmState } from "./alarm.ts";
import { orderedPlace, placeTarget, stepLevelOrders, type LevelOrders } from "./level-orders.ts";
import { stepWaypoints, type Waypoint } from "./waypoints.ts";
import { stepWounded, type Wound } from "./wounded.ts";

export type { GameEvent, Order } from "./types.ts";

export const DT = 0.5; // s, the fixed simulation step

/**
 * Where the world's (0, 0) lies when a scenario does not say: 50°00′N 4°20′W, open water in the
 * Channel some 20 miles south of Plymouth Sound.
 */
export const DEFAULT_ORIGIN: LatLon = { lat: 50, lon: -(4 + 20 / 60) };

export interface World {
  /** Our last gun fired, where and when: heard by a captain who has lost her in fog (captain.ts, listening). */
  lastGun?: { t: number; x: number; y: number };
  /** The ships that have opened fire on us, each told once (T115, `OpenedFire`). */
  firedOnUs?: string[];
  /**
   * The vessels a level's briefing names, though our people do not know them by sight (T144,
   * strangers-as-they-close.md): each is a stranger when first seen, and an escort's name is supposed once she is
   * judged a man-of-war of her rig (her rig and class word here), confirmed by her ports or her colours under fire.
   */
  briefing?: { escorts: { id: string; name: string; rig: string; kind: string }[]; strangers: readonly string[]; names: { id: string; name: string; rig: string }[] };
  /** The briefed ships the captain has named in an order, by id, and the sail each order went to (T184, wrong-ship.ts). */
  namedFor?: Record<string, string>;
  /** Orders naming a briefed ship not made out yet, by her id, as the captain gave them: offered again when she is (wrong-ship.ts). */
  awaited?: Record<string, string[]>;
  /** Other ships' courses afire as our people have told them (T125, seen.ts `watchHerFires`), by "<ship>:<sail>". */
  herFires?: Record<string, "afire" | "deck" | "out">;
  /**
   * Whose damage: the umpires' rulings, reported at once (drills, the default), or real harm, known only
   * when an officer finds and reports it (docs/design/real-damage.md). Each level sets it.
   */
  damage?: "umpires" | "real";
  /**
   * How the first command's escorts fight (T71, the-escorts-together.md): "coordinated", the commodore's orders given
   * before the action (consort.ts); absent, each captain alone, as the game has it.
   */
  escorts?: "as-now" | "coordinated";
  /**
   * The ship's company in action (--nerve; T111, the-ships-company-plan.md, the-captain-wounded.md): our nerve, the
   * remedies and the captain struck down. Off (absent) by default, so nothing the user plays changes until it is on.
   */
  nerve?: true;
  /**
   * Boarding a ship that still fights (--boarding; boarding-while-fighting.md): the fight on deck, ships that are solid,
   * holds between them. Off (absent) by default, and nothing in the game changes; on, `nerve` is on with it.
   */
  boarding?: true;
  /** With `boarding`: the ships that touch, and what blows have done to each (solids.ts). Begun at the first step. */
  solids?: Solids;
  /** With `boarding`: grapnels, lashings and fouled gear between ships, and the men at them (holds.ts). */
  holds?: Holds;
  /** Our captain wounded and carried below (--nerve; wounded.ts): out of the fight for the rest of the mission. */
  wounded?: Wound;
  /**
   * Our crews that broke and ran from their quarters in action, each group once, where it was (T139 part 1, nerve.ts):
   * kept past the retreat, for the court or the Admiral's letter if the ship is lost.
   */
  ran?: { group: string; where: string; t: number }[];
  /**
   * Our officers' skills by role (the-ships-company-plan.md, K6): -1 poor, +1 good, absent par. From the career, only
   * with the ship's company in action on (--nerve), or --skills for UAT. Kept in the command log.
   */
  skills?: Partial<Record<string, number>>;
  /**
   * Why our people feel as they do, as the first lieutenant would tell it (K5d): the treatment ledger's weightiest cause
   * when the level began, absent when there is none or he stands ill with the captain. Kept in the command log.
   */
  mood?: { cause: string; by: number };
  /** The career's company spirits the level began with (T111, K1), for the command log: set on our company's belief. */
  spirits?: number;
  /** Our company's quality and belief set for UAT (--company; T111), for the command log. */
  temper?: { quality: number; belief: number };
  /** Each ship's own dice for her people's nerve (nerve.ts, K2), so nothing else's chance is moved. */
  nerveDice?: Record<string, Rng>;
  /** Real damage: each ship's own dice for who of her men struck are killed (damage.ts), so the umpires' are not moved. */
  casualtyDice?: Record<string, Rng>;
  /** With `boarding`: the marines' muskets between ships, and who has opened on whom (musketry.ts). */
  musketry?: Musketry;
  /**
   * Our people the level names (T49): the career's officers ("Mr Robert Ashby", "Mr Ashby"), each by his post. Absent
   * where the level names none (working up's Apollo): there the officers speak by their posts alone.
   */
  people?: { role: string; name: string; short: string; french?: "fluent" | "poor" }[];
  /** `people` came from a career in which her officers have changed (shipsOfficers): kept in the command log's header. */
  peopleChanged?: true;
  /** A copy of the world sailed ahead for a forecast (reckoning.ts): other ships' commanders give no new orders in it. */
  forecast?: boolean;
  /**
   * A forecast for an officer's reckoning (reckoning.ts, `reckon`): she is sailed ahead, not fought. No gun is worked
   * in it, ours or another's, no shot flies and no gun is reported (decisions.md, 2026-12-17: the guns were half the
   * cost of a reckoning in action, and no hash of the game moved without them). The god view's ghost fights on.
   */
  sailedOnly?: boolean;
  /**
   * In an officer's reckoning, the other vessels as our watch knows them (reckoning.ts, `byTheWatch`): each stands on
   * at the course and speed over the ground given here, from where he puts her, and nothing aboard her is worked.
   * Knowledge, not truth (first-lieutenant.md, "By what the watch knows").
   */
  watched?: Record<string, { east: number; north: number }>;
  /** Each ship's umpire's own chance, by her id (orders/rulings.ts): seeded the first time he rules. */
  umpires?: Record<string, Rng>;
  t: number;
  /** The latitude and longitude of the world's (0, 0); positions are metres from here. */
  origin: LatLon;
  /** The coast and its sea floor (the-coast.md), absent on open water. Shared by copies, never changed. */
  coast?: Coast;
  /** The Unix milliseconds (Greenwich) at game time 0, which sets the tide's day and hour (the-coast.md); none, DEFAULT_EPOCH. */
  epoch?: number;
  /** Guns ashore (batteries.md, battery.ts); none on open water. */
  batteries?: Battery[];
  /** The level's written orders and the aim of the moment (tickets.md T93); none, no written orders. */
  levelOrders?: LevelOrders;
  /** The vessel the captain last named in an order or a question, and when (the deck worker's replay, 2026-12-18): "her" means her a while. */
  named?: { id: string; t: number };
  /** The coast's signal posts and the alarm passing between them (the-week.md, model 4); none, no posts. */
  alarm?: AlarmState;
  /** What the watch last noted of the sky, dark or light and the moon up or not (sky-watch.ts); set at the first step. */
  sky?: SkyWatch;
  /** What our watch has made of the land: when it was last in sight (land-watch.ts, NB12). */
  landWatch?: LandWatch;
  /** On a coast whose streams no directions give: what the master has found out of the set for himself (tide-set.ts, T224). */
  tideSet?: SetWatch;
  /** A pilot for the coast, aboard (pilot-aboard.ts, T219); none, the master finds his own way in. */
  pilot?: PilotAboard;
  /** Turned from a danger: what the captain had ordered, to be gone back to when she is clear; and what he has been asked once to go back to (course-again.ts). */
  turnedOff?: TurnedOff;
  coursesAgain?: string[];
  /** Where the lead last turned the master from a place he was making for, and how many times thereabouts (shoal-stop.ts). */
  leadTurned?: LeadTurned;
  /** Hove to off the place the captain sent her to: the master keeps her there against the stream (keep-off.ts). */
  keepOff?: KeepOff;
  /** Lanterns ashore showing a signal, and what our watch has made of each (lanterns.ts, night-and-boats.md, model 5). */
  lanterns?: Lantern[];
  /** Close sight by night (night-sight.ts): the land behind a dark ship hides her, furled sails show less, the land shuts in a light. Set by the patrol lugger's level alone. */
  closeSight?: true;
  /** The night's sky covered: a fifth of the stars' light comes through (weather/light.ts, OVERCAST), and nothing is seen so far. Set by the patrol lugger's level alone. */
  overcast?: true;
  /** The patrol lugger's night (patrol.ts): what she, the friends ashore, our boat and our watch share of it. Her level alone. */
  patrol?: PatrolNight;
  /** The places the captain has marked on his chart (waypoints.ts); none till he marks one. */
  waypoints?: Waypoint[];
  /** Vessels he has only been told of, by whom, and of what kind ("lugger"): for a passage to be laid off for one at the chart (the-chart-book.md, 4). `closer`: she lies so much nearer the wind than others of her kind (deg); `left`: the share of her speed that is left her, if she is hurt aloft. */
  toldOf?: { id: string; name: string; kind: string; by: string; closer?: number; left?: number }[];
  /** The pilot's channel (channel.ts): its line, its marks and its bar. Its level alone. */
  channel?: Channel;
  /** The rounds of the coast militia at the cove on the pickup's night, on a coast that has been stirred up (cove-rounds.ts). */
  coveRounds?: CoveRounds;
  /** The night of the lanterns on the cliff path (cliff.ts): who walks it, and what our boats and our watch do. Its level alone. */
  cliff?: CliffNight;
  /** The French fleet standing out by night, its signals and what our people make of them (night-fleet.ts). The false lights' level alone. */
  nightFleet?: NightFleet;
  /** The road home with the news of the Brest fleet (exercise/news.ts): what has come of it so far, and the passage that he orders at the chart. Its level alone. */
  road?: NewsRoad;
  /** Vessels come out from under a battery by day to look at us (sortie.ts): what they are about, and what our officers have said of it. Its level alone. */
  sortie?: Sortie;
  /** A harbour looked into from the sea (harbour-look.ts): what is there, and what the captain has made out of it. Its level alone. */
  look?: HarbourLook;
  /** A corvette gone ahead of her fleet, and the frigate that passes her signals on (picket.ts). Its level alone. */
  picket?: Picket;
  /** A ship fast alongside, and the fight on her deck and ours (boarding.ts). Its level alone. */
  handToHand?: HandToHand;
  /** Places on the shore where boats land people (beach.ts; night-and-boats.md, model 7; T85 adds its own). */
  shorePlaces?: ShorePlace[];
  /** A raid on a battery (raid-ashore.ts, batteries.md model 8), and its ground: the climbs and the troops. */
  raid?: Raid;
  raidGround?: RaidGround;
  /** The raid's council, open (raid-council.ts); a raid planned for a later hour. */
  council?: Council;
  raidDue?: { plan: RaidPlan; at: number };
  /** The raid level's end (raid-ashore.ts, watchRaidLevel). */
  raidLevel?: RaidLevel;
  /** People to be landed or taken off by boat, and where each party is (landing.ts). */
  shoreParties?: ShoreParty[];
  /** Boats back from the beach whose officer's report waits until she is alongside (landing.ts, watchLandings). */
  landingsDue?: { boat: string; landing: Landing }[];
  /** A level's particular service: the party to be landed, and how it ended (landing.ts, watchService). */
  service?: Service;
  /** Buoys, mark boats and other things in the sea that are not ships. */
  objects: SeaObject[];
  /** What the ship's hull is touching now. */
  contacts: ContactState;
  /**
   * Things that have touched her: how hard the last knock told of was, and when it last drew clear (null
   * while it touches). It is told of once while it rubs along the side (T23: a vessel run down and pushed
   * along under our bows stopped the game at every touch).
   */
  rubs: Record<string, { how: Blow; clearAt: number | null }>;
  /** The sea trial being sailed, if any. */
  exercise: Exercise | null;
  /** A mark laid to be fired at, outside any trial (the lesson of the guns, src/learn/lessons.ts): engaged at quarters as an enemy would be. */
  practice?: string;
  /** A vessel to be boarded, outside any trial (the lesson of coming alongside): till she is taken she is what "her" means, and what the grapnels are for. */
  toBoard?: string;
  /** Working up: every trial as a station on one sea, and the day's results (exercise/board.ts). */
  board?: Board;
  /** The first command's scattered convoy: what each French master believes and does (orders/convoy.ts). */
  convoy?: Convoy;
  /** Ships towing ships (tow.ts, towing.md): absent until a tow is first passed. */
  tows?: Tow[];
  /** Grappling and boarding a vessel alongside (orders/grapnels.ts). */
  grapple?: GrappleState | null;
  /** Boarding a struck vessel from the ship (board-prize.ts, the-convoy-orders.md, 4): absent when none. */
  boardPrize?: PrizeBoarding | null;
  /** Shot in flight, and the falls and strikes of the last seconds (orders/shot.ts; absent until a gun is fired). */
  gunnery?: Gunnery;
  /** Every ship in the world, ours first (`ours(world)`): each with her own crew and orders. */
  ships: Vessel[];
  wind: WindState;
  sea: SeaState;
  current: Current;
  /** The world's chance: the weather, and everything aboard our ship. Other ships draw on their own. */
  rng: Rng;
  /** Order numbers, unique across every ship. */
  nextOrderId: number;
  /** Our officer of the watch. */
  watch: Watch;
  /** Our officers, who notice how she is sailing, and speak up (officers.ts). */
  officers: Officers;
  /** How far one can see (weather/visibility.ts). Left out, the usual 4 miles. */
  visibility?: Visibility;
  /** Where our captain is: on deck, below at the chart, or aloft (cabin.ts). Absent, on deck. */
  cabin?: CabinState;
  /** The captain's night orders, and what he has been called for since he went below (night-orders.ts). Absent, the defaults. */
  nightOrders?: NightOrders;
  /** The master's reckoning of our ship's position (dead-reckoning.ts); begun at the first step. */
  reckoned?: Reckoned;
  /** What is pencilled on our captain's chart (chart.ts); begun with the first mark. */
  chart?: ChartRecord;
  /** The captain has been told how `next` waits for a boat (T178 part 4), in this game or before it in his career. */
  nextTaught?: true;
  /** On a long passage, the places the first lieutenant has said she may be let run on to (run-on.ts). */
  runOn?: RunOn;
  /** Our own casts written onto the captain's chart while the master was sure of her place (chart-notes.ts, T103). */
  chartNotes?: ChartNote[];
  /** The captain's orders and how they stand, as he has been told (order-book.ts); begun at the first step. */
  orderBook?: OrderSection[];
  /** The captain's orders that want an outcome, kept until it is reached (kept.ts; T247). Left out when there are none. */
  kept?: KeptAim[];
  /** What the captain ordered to be done when something else is (in-turn.ts). Left out when there is nothing. */
  inTurn?: InTurn;
  /** The officers' choices put to a judge (judged.ts; T247, A7). Left out unless the option is on. */
  judging?: Judging;
  /** A level's briefing aims where it has no written orders: they stand, and are not judged. */
  aims?: string[];
}

/** A ship in the world, with her own people, her orders and what happened aboard her. */
export interface Vessel {
  /** Unique in the world: ours is her name in lower case. */
  id: string;
  cls: ShipClass;
  /** While the master keeps her fuller for the sail she is under: what he has said of it (fuller.ts). */
  fuller?: Fuller;
  /** Her lights at night: shown or darkened (night-and-boats.md, model 4). Left out, a ship shows them and a boat does not. */
  lights?: "shown" | "darkened";
  ship: ShipState;
  crew: CrewState;
  /** What each side of a boat's oars did at the last step she was pulled, and when (oars.ts). */
  strokes?: Sides & { at: number };
  /** How many orders she has been given (orders.ts, `issueOrder`): our officers reckon again on ours alone. */
  ordered?: number;
  /** A yaw to fire in hand (T97; yaw.ts): the master brings her back once her guns have fired. */
  yaw?: YawTask;
  /** The helm/manoeuvre order in force, and the sail order in force. */
  order: Order | null;
  sailOrder: Order | null;
  /** The rest of a sequence of orders ("wear, then steer south"), issued when order `after` is done. */
  queue: { after: number; specs: OrderSpec[] } | null;
  /** A distance or a time to be run as she is (T266), beside the helm order in force: the metres run of it. Absent when there is none. */
  keepOn?: { order: Order; run: number };
  /** Seconds steady on the course ordered, toward the course order being done. */
  steadyFor: number;
  /** Metres run through the water, by the log, since the helm order in force was given. */
  run: number;
  /** Last telemetry, for presentation. */
  tel: Telemetry | null;
  /** Square sails clewed up by "spill the sails" on a run, for "fill the sails" to set again (deck.ts). */
  spilled?: string[];
  /** What she knows of each vessel and mark her people have seen (known.ts); begun when first kept. */
  known?: KnownBook;
  /** Yards waiting to be laid aback: sails coming in first, or shivering in their place (orders/deck.ts, laying-aback.md L2). */
  backing?: Backing | null;
  /** "Lay all aback" is doing: the after yards aback and the rest spilled, until her way is off her (orders/deck.ts, laying-aback.md L4). */
  stopping?: boolean;
  /** The boats she carries, and the hoisting in hand (crew/boats.ts). A boat has none. */
  boats: BoatsState;
  /** A boat of hers held alongside by her boat rope (orders/boats.ts). */
  boatRope?: BoatRope | null;
  /** Others lying at the side beside her, of a ship at anchor (orders/berths.ts). */
  berths?: BoatRope[];
  /** Her commander, if she is not ours and anyone commands her: a boat's officer (orders/commander.ts). */
  officer?: Commander | null;
  /** The corvette of the false lights: her hunt, kept while the coded captain fights her (night-hunter.ts). */
  nightHunter?: NightHunter;
  /** The umpires' rulings against her (orders/rulings.ts, gunnery.md D8); absent until she is first struck. */
  rulings?: Rulings;
  /** Soldiers carried in her who are no part of her company (soldiers.ts): absent when there are none. */
  soldiers?: Soldiers;
  /** Work parties drawn off their stations (parties.ts): absent until the first is drawn. */
  parties?: Party[];
  /** Her sweeps, once ordered out (docs/design/sweeps.md; src/orders/sweeps.ts). Absent until then. */
  sweeps?: SweepsAt;
  /** Her sweeps being made ready, or ready, and not ordered out yet (T271). Absent otherwise. */
  sweepsReady?: SweepsReady;
  /** The captain's remedies for his people's nerve, ordered this action (--nerve; remedies.ts). */
  remedies?: Remedies;
  /** Her disguise under false colours (T120, disguise.ts): absent until first ordered. */
  disguise?: Disguise;
  /**
   * Her company's tempers by quarter-bill group (the-ships-company-plan.md, K1; crew/company.ts): absent at par, set by the
   * career's spirits for ours and by a French crew's draw for hers. Read through `companyOf` (orders/company.ts).
   */
  company?: Company;
  /** Her groups' nerve at quarters (K2, orders/nerve.ts): only with nerve on (--nerve), from beating to quarters. */
  nerve?: NerveState;
  /**
   * When the fight last touched her people (K2, with --nerve): the men out of action last counted, and when that last
   * rose or a shock came. Disengaged DISENGAGED_S (no gun near her lately fired either), the strain of her losses passes off over RECOVER_S (nerve.ts). Kept
   * across the retreat, so a crew beaten to quarters again later is rested.
   */
  felt?: { out: number; at: number };
  /** Her people mustered to repel boarders, and since when (repel.ts, T82): absent unless they are. */
  repelling?: { since: number };
  /** Her anchors as they stand (anchors.ts, anchoring.md M2): absent until first asked for. */
  anchors?: AnchorState[];
  /** Stores expended in the service today (expended.ts): absent until something is. */
  expended?: Expended[];
  /** Fires burning in her (fire.ts, batteries.md model 6), and when the fire reached her magazine. */
  fires?: Fire[];
  burnt?: number;
  /** When her sails were last wetted (T137, Q8; wet-sails.ts): as she cleared for action, again at quarters, or by order. */
  sailsWetAt?: number;
  /** The master bringing her to an anchor (anchors.ts, comeTo): absent unless he is. */
  comingTo?: ComingTo;
  /** Lying where she was rounded up, her way off her (round-up.ts): when, her head then, the order, and that he has said she is falling off. */
  roundedUp?: { at: number; heading: number; order: number; told?: true; /** The anchor told him with her way coming off, and not asked after. */ anchorTold?: true };
  /** The master laying her back on a slack cable till the anchor bites (lay-back.ts, T223): absent unless he is. */
  layingBack?: LayingBack;
  /** "Buoy the cable" given before she was at anchor (T193): done when the next anchor is down (anchors.ts, stepAnchors). */
  buoyNext?: true;
  /** To be brought to an anchor where she has been sent, when the order that takes her there is done (`anchorWhenThere`, anchors.ts). */
  anchorThere?: { order: number; arrived?: true; anchor?: AnchorId; depth?: number; /** The place, as ordered. */ place?: AnchoringPlace };
  /** Orders to give once her anchors are a-weigh (anchors.ts, weighThen): "get her under way" given at anchor. */
  afterWeigh?: OrderSpec[];
  /** When she was last free of the ground with no orders waiting on it (T234): the master asks to cast her. And whether it was by her cable slipped, cut or parted. */
  weighedAt?: number;
  byCable?: boolean;
  /** The master has asked whether to turn her with the sweeps before weighing (turn-first.ts): not again of this anchoring. */
  turnAsked?: true;
  /** Taken: her prize master, his orders and her pendant (prizes.ts). Absent unless she is a prize. */
  prize?: PrizeMaster;
  /** Nobody aboard: no helm and no sail (towing.md); a hulk in tow sheers. */
  hulk?: true;
  /** Drawn at this share of her class's size: a boat sailing as a larger boat's class (BoatSpec.drawn). */
  drawn?: number;
  /** The shape the deck page draws her by, where it is not her class's (a smaller boat's: `boatShapeId`). */
  shape?: string;
  /** The wrecks of masts fallen over her side, not yet cut away (wreck.ts, the-wreck.md): absent when none. */
  wrecks?: Wreck[];
  /** At quarters: since the drum beat, and when she is cleared for action (orders/quarters.ts). */
  quarters?: Quarters | null;
  /** An officer sent aloft with a glass (aloft.ts, T133): who, and when he reaches the masthead. */
  aloft?: Aloft;
  /** Her great guns: each secured, cast loose or run out (guns.ts); absent until she first works them. */
  guns?: GunsState;
  /** What she has put out of her to lighten her: water started, guns over the side (lighten.ts). */
  lightened?: Lightening;
  /** The hand lead: a man in the chains, or one in each (lead.ts); absent until one is put there. */
  lead?: Leadsmen;
  /** The least water the chart gives within the master's doubt of where he reckons her (m), and when he last looked (lead.ts). */
  leadLook?: { t: number; least: number };
  /** When her keel came clear of the ground, while her floating is not yet told (ground.ts, FLOAT_TOLD). */
  clearSince?: number;
  /** And the captain has heard of it since, in an answer or another's question (session.ts): she is not told afloat a second time. */
  floatSaid?: true;
  /** When she first bilged on rock (game time, s): once is all there is of it, though she lifts and comes down again (ground.ts). */
  bilged?: number;
  /** The longest that she has lain on the ground (game time, s): from when, and till when she came clear of it (ground.ts). */
  layAground?: { from: number; to: number };
  /** Her last touch that was told, and how many before it followed close on one another: she is bumping (ground.ts, BUMPING). */
  bumped?: { t: number; times: number; /** When she last came off the ground. */ lifted?: number };
  /** The last cast of the lead, as the master has it (lead.ts). */
  sounded?: Sounded;
  /** A cast of the deep-sea lead asked for (deep-sea.ts). */
  deepSea?: DeepSea;
  /** When the deep-sea lead was last cast (s, deep-sea.ts). */
  deepSounded?: number;
  /** Every cast heard this game, the latest last (lead.ts), for the master's belief of the depth (pilotage.ts). */
  casts?: Cast[];
  /** What the master last saw of the pilotage, and when (pilotage.ts): kept so that he looks every few seconds. */
  pilotSeen?: { at: number; seen: Seen[] };
  /** The shoals the master has spoken of, each where he first found it: one matter however her head goes (T91). */
  shoals?: { x: number; y: number }[];
  /** Where the master would take her for room to leeward, as he last thought it out (way-out.ts); null, nowhere. */
  wayOut?: { t: number; spec: (OrderSpec & { kind: "make-for" }) | null };
  /**
   * Her sea room under her lee as the master noted it, the last ten minutes (pilotage.ts, T100): where he judged her (by
   * the land, `byLand`, or by his reckoning), the room (m, null with no shoal in his look), and whether it is the land.
   */
  leeRoom?: { t: number; x: number; y: number; room: number | null; working: boolean; byLand?: true; land?: true }[];
  /** Under a knot of way after a tack: since when, and what she had at the master's last look, for she may be only gathering it again (pilotage.ts, `settingDown`). */
  slow?: { since: number; u: number };
  /** Every flag hoist she has made, oldest first (signals.ts); absent until she makes one. */
  hoists?: Hoist[];
  /** What our deck has found of each enemy's shot and aim, by her id (enemy-fire.ts, T106); ours only. */
  enemyFire?: Record<string, EnemyFire>;
  /** What each other vessel last fired, as our people could tell it (T161, her-fire.ts), by her id. */
  herFire?: Record<string, HerFire>;
  /** Her own nation (colours.ts); absent, British. */
  nation?: Nation;
  /** The colours she shows (colours.ts): absent or null, none. */
  colours?: Nation | null;
  /** Her own chance, so that a ship coming or going changes nothing else; ours has none and uses the world's. */
  rng?: Rng;
  /** What happened aboard her in the last step (ours: the world step returns it instead). */
  events: GameEvent[];
  /** Repairs by order in hand, and the masts fished (repairs.ts, the-convoy-orders.md, 7): absent until the first. */
  /** `stood`: work whose men the captain sent back to the guns (T96 item 4), not offered again while she is at quarters. */
  repairs?: { work: RepairWork[]; fished?: string[]; last?: RepairResult; stood?: string[] };
  /** Spars got aboard from a wreck (wreck.ts, the-convoy-orders.md, 12): the sections, for a jury rig to come. */
  spars?: string[];
}

/** Our ship: the one the player commands, always the first in the world. */
export function ours(world: World): Vessel {
  return world.ships[0]!;
}

/** Two ships that were fast together have this long (s) to be got clear of one another before anyone cries out that they are close. An estimate. */
const SHOVED_CLEAR = 600;

/**
 * The vessels meant to be close, which no officer warns of for being close: the one the master is
 * laying her aboard, the one grappled (taken or not, until she is cast off), and at quarters the
 * vessel engaged (docs/design/quarters.md). Every check of "meant to be close" asks here.
 */
export function meantVessels(world: World): Set<string> {
  const out = new Set<string>();
  const task = ours(world).crew.task;
  if (task?.kind === "alongside") out.add(task.vessel);
  const station = ours(world).crew.station;
  if (station) out.add(station.vessel);
  if (world.grapple) out.add(world.grapple.target);
  if (world.boardPrize) out.add(world.boardPrize.target);
  for (const rope of ropesOf(ours(world))) out.add(rope.vessel);
  // Whatever lies lashed or grappled to us, and the corvette while our people go through her and as the two are got clear of one another (an independent play, 2027-01-01: he cried out upon her every second or two).
  for (const h of world.holds?.list ?? []) for (const [one, other] of [[h.a, h.b], [h.b, h.a]] as const) if (one === ours(world).id && madeFast(world, one, other)) out.add(other);
  const prize = world.picket?.watch;
  if (prize?.possess !== undefined || (prize && world.t - (prize.taken ?? world.t) < SHOVED_CLEAR && world.convoy?.vessels.some((x) => x.id === world.picket!.her && x.state === "taken"))) out.add(world.picket!.her);
  for (const v of world.ships.slice(1)) if (meantClose(v)) out.add(v.id); // our boat shoving off, or coming back alongside
  const e = engaged(world);
  if (e) out.add(e);
  return out;
}

/** Whether the vessel is ours. */
export function isOurs(world: World, v: Vessel): boolean {
  return v === world.ships[0];
}

/** The chance a vessel draws on: her own, or the world's for ours. */
export function rngOf(world: World, v: Vessel): Rng {
  return v.rng ?? world.rng;
}

/** What the officer of the watch last reported, so changes can be noticed. */
interface Watch {
  /** The wind as he last reported it (deg from), a compass point once reported: the status names it (T81). */
  windDir: number;
  windForce: number;
  /** Since when the wind has stood a point or more from what he last told (T89); unset while it is within the point. */
  windOffSince?: number;
  /** Sections reported overpressed, until eased for a while. */
  overpressed: Record<string, boolean>;
  /** Seconds each reported section has been eased below the re-arm stress. */
  easedFor: Record<string, number>;
  abackFor: number;
  /** When he last said so, until she has gathered way and drawn again. */
  abackSaid?: number;
  /** Objects he has cried out about at close quarters, until she is clear of them. */
  closeQuarters: Record<string, true>;
}

export interface WorldSetup {
  cls: ShipClass;
  name: string;
  preset: string;
  heading: number;
  speedKn: number;
  wind: { from: number; kn: number };
  seed: number;
  /** Sea height (m); defaults to the fully developed sea for the wind. */
  waveHeight?: number;
  /** How close she lies; estimated from her polar if not given. */
  weatherliness: Weatherliness;
  /** Where on the globe the world's (0, 0) lies; DEFAULT_ORIGIN if not given. */
  origin?: LatLon;
  /** The coast she sails on (the-coast.md); none, open water. */
  coast?: Coast;
  objects?: SeaObject[];
  /**
   * The game time the world begins at (s after 08:00 on the ship's clock; night-and-boats.md, model 9): 32 400 is
   * 17:00. None, 08:00.
   */
  t?: number;
  /** The Unix milliseconds (Greenwich) at game time 0 (World.epoch): 08:00 local mean time at the place. None, DEFAULT_EPOCH. */
  epoch?: number;
}

/** Another ship to put in the world: where she lies, how she sails, and her own id. */
export interface VesselSetup {
  id: string;
  cls: ShipClass;
  name: string;
  preset: string;
  heading: number;
  speedKn: number;
  /** Position (m) in the world's frame: x east, y north. */
  x: number;
  y: number;
  weatherliness: Weatherliness;
}

/**
 * A deep, independent copy of the world, to run ahead (the visualizer's prediction ghost). Ship
 * classes are shared, since nothing changes them; each RNG continues the same stream.
 */
export function cloneWorld(world: World): World {
  const { ships, rng, umpires, coast, judging: _asked, ...rest } = world; // a copy goes by the coded rules
  return {
    ...structuredClone(rest),
    ...(coast ? { coast } : {}),
    ships: ships.map(({ cls, rng: own, ...v }) => ({ ...structuredClone(v), cls, ...(own ? { rng: own.clone() } : {}) })),
    rng: rng.clone(),
    ...(world.solids?.dice ? { solids: { ...structuredClone({ ...world.solids, dice: undefined }), dice: world.solids.dice.clone() } } : {}),
    ...(umpires ? { umpires: Object.fromEntries(Object.entries(umpires).map(([id, r]) => [id, r.clone()])) } : {}),
  };
}

function createVessel(id: string, cls: ShipClass, ship: ShipState, weatherliness: Weatherliness, wind: WindState, heading: number): Vessel {
  trimToWind(ship, cls, apparentWind(ship, currentWind(wind), NO_CURRENT).awa);
  return {
    id, cls, ship,
    crew: createCrew(weatherliness, { kind: "course", heading }, { boat: cls.boat }),
    order: null, sailOrder: null, queue: null, steadyFor: 0, run: 0, tel: null, events: [],
    boats: createBoats(cls),
  };
}

export function createWorld(setup: WorldSetup): World {
  const ship = createShip(setup.cls, { name: setup.name, preset: setup.preset, heading: setup.heading, speed: knots(setup.speedKn) });
  const wind = createWind({ dirFrom: setup.wind.from, speed: knots(setup.wind.kn) });
  const world: World = {
    t: setup.t ?? 0,
    ...(setup.epoch !== undefined ? { epoch: setup.epoch } : {}),
    origin: { ...(setup.origin ?? DEFAULT_ORIGIN) },
    ...(setup.coast ? { coast: setup.coast } : {}),
    objects: structuredClone(setup.objects ?? []),
    contacts: createContactState(),
    rubs: {},
    exercise: null,
    ships: [createVessel(setup.name.toLowerCase(), setup.cls, ship, setup.weatherliness, wind, setup.heading)],
    wind,
    sea: createSea(setup.waveHeight ?? probableWaveHeight(setup.wind.kn)),
    current: NO_CURRENT,
    rng: new Rng(setup.seed),
    nextOrderId: 1,
    watch: {
      windDir: setup.wind.from, windForce: beaufortForce(setup.wind.kn),
      overpressed: {}, easedFor: {}, abackFor: 0, closeQuarters: {},
    },
    officers: null as unknown as Officers,
  };
  world.officers = createOfficers(world);
  return world;
}

/**
 * Put another ship in the world, after the others. Her chance is her own, seeded from the world's
 * present state and her id without drawing on it, so the weather and our ship go on exactly as
 * they would have without her.
 */
export function addVessel(world: World, setup: VesselSetup): Vessel {
  if (world.ships.some((v) => v.id === setup.id)) throw new Error(`there is already a ship ${setup.id} in the world`);
  const ship = createShip(setup.cls, { name: setup.name, preset: setup.preset, heading: setup.heading, speed: knots(setup.speedKn) });
  ship.x = setup.x;
  ship.y = setup.y;
  const v = createVessel(setup.id, setup.cls, ship, setup.weatherliness, world.wind, setup.heading);
  v.rng = new Rng(seedFor(world.rng, setup.id));
  world.ships.push(v);
  return v;
}

/**
 * Take a ship out of the world (never ours): a boat hoisted in, or lost. Whatever of ours was
 * about her is dropped with her: the contact, the watch's cry, the boat rope, a station kept on
 * her or a laying aboard.
 */
export function removeVessel(world: World, id: string): void {
  const i = world.ships.findIndex((v, n) => n > 0 && v.id === id);
  if (i < 0) return;
  world.ships.splice(i, 1);
  delete world.contacts.touching[id];
  delete world.watch.closeQuarters[id];
  const me = ours(world);
  castOff(me, id);
  const st = me.crew.station;
  if (st?.vessel === id) {
    const o = st.conned ? me.order : me.sailOrder;
    endStation(me.crew, me.ship);
    if (o?.spec.kind === "keep-station" && o.status === "active") {
      o.status = "completed";
      if (st.conned) me.order = null;
      else me.sailOrder = null;
    }
  }
  if (me.crew.task?.kind === "alongside" && me.crew.task.vessel === id) me.crew.task = null;
}

/** A seed from an RNG's state and a name, drawing nothing from it (FNV-1a over both). */
export function seedFor(rng: Rng, name: string): number {
  let h = 0x811c9dc5;
  const mix = (n: number) => { h = Math.imul(h ^ (n >>> 0), 0x01000193) >>> 0; };
  for (const word of rng.getState()) mix(word);
  for (let i = 0; i < name.length; i++) mix(name.charCodeAt(i));
  return h;
}

/** The wind, the sea and the stream: the stream where `at` lies (the-coast.md, CS4), else the world's own current. */
export function envOf(world: World, at?: { x: number; y: number }): Env {
  return { wind: currentWind(world.wind), waveHeight: world.sea.waveHeight, current: at ? streamAt(world, at) : world.current };
}

export function stepWorld(world: World): GameEvent[] {
  if (!world.forecast && !world.reckoned) beginReckoning(world);
  stepWind(world.wind, world.t, DT, world.rng);
  stepSea(world.sea, toKnots(world.wind.meanSpeed), DT, world.wind.meanDir);
  const me = ours(world);
  const env = envOf(world, me.ship); // the stream where she lies (the-coast.md, CS4)
  const hands = conOf(world, me); // who has the helm and the sails as the step begins
  followQuarry(world, me, env);
  const chased = [...followChase(world, me), ...watchLosing(world), ...followRefit(world, me)];
  const kept = [...followStation(world, me), ...letHerUp(world, me)]; // (an enemy coming up from astern let come, before the work on her goes on)
  followCourse(world, me);
  const gave = giveWay(world, me); // a boat of ours in his way that cannot keep clear (T41)
  keepWatch(world, me);
  // The captain wounded (--nerve): the first lieutenant fights her by the coded captain's rules (wounded.ts).
  const lieutenant = stepWounded(world);
  // Our ship commanded by the coded captain: in par, where the master and first lieutenant fight her by his rules, and
  // with the captain below wounded.
  if (me.officer?.kind === "captain") command(world, me, env);
  // Holding a speed of our own: the sail he may carry for it, as the wind and the course stand now.
  if (me.crew.speed && Math.floor(world.t / STATION_LIMITS_EVERY) !== Math.floor((world.t - DT) / STATION_LIMITS_EVERY)) me.crew.speed.limits = stationLimits(world, me);
  const balanced = [...keepSpares(world, me, env, DT), ...keepBalance(world, me, env), ...keepFuller(world, me, env), ...keepFull(world, me, env), ...keepCourse(world, me, env)];
  // Tow lines: their pull on both ships, set before either is stepped; the tow's helm and sail (towing.md).
  clearPulls(world); // every pull is set again each step by whatever pulls (anchoring.md, M1)
  const towing = stepTows(world);
  towing.push(...stepSweeps(world)); // the sweeps' push and turn (sweeps.md), set with the other pulls
  towing.push(...stepAnchors(world)); // cables to anchors on the bottom (anchors.ts, anchoring.md A2)
  const held = world.boarding ? stepHolds(world) : null; // grapnels, lashings, fouled gear (holds.ts)
  steerTow(world, me);
  towing.push(...allowForTow(world, me));
  const crewEvents = stepCrew(me.crew, me.ship, env, DT, world.rng, me.cls);
  easeHelmForTow(world, me);
  const prev = { x: me.ship.x, y: me.ship.y, heading: me.ship.heading };
  const tel = stepShip(me.ship, me.cls, env, DT, world.rng);
  advancePitch(world.t + DT, me.cls, me.ship, env, me.id); // her pitch at the encounter period, kept so it never jumps
  me.tel = tel;
  const grounded = [...stepLightening(world, me, DT), ...stepGround(world, me, prev, tel)]; // her keel against the bottom (the-coast.md, CS5)
  grounded.push(...stepLead(world, me, true)); // the leadsman's casts, and the master putting him in the chains (CS6)
  grounded.push(...stepDeepSea(world, me)); // a cast of the deep-sea lead, once her way is off
  // The other ships sail in the same wind, each on her own chance, over the same step.
  const hailed: Said[] = []; // what our boats' officers report to the ship
  const others = world.ships.slice(1).map((v) => {
    const watched = world.watched?.[v.id];
    if (watched) { const was = { x: v.ship.x, y: v.ship.y, heading: v.ship.heading }; v.ship.x += watched.east * DT; v.ship.y += watched.north * DT; return { v, was, crew: [], tel: null }; }
    const own = envOf(world, v.ship);
    followQuarry(world, v, own);
    followStation(world, v);
    followCourse(world, v);
    if (v.officer?.kind === "captain") keepWatch(world, v);
    hailed.push(...command(world, v, own));
    followRefit(world, v); // her master's words are not for our captain
    followChase(world, v); // an escort making for a prize (retake.ts)
    keepSpares(world, v, own, DT);
    keepBalance(world, v, own);
    keepFuller(world, v, own); // a brig under close-reefed topsails (T136)
    keepFull(world, v, own); // full and by with braces cut (T128); a course so is our master's alone (keepCourse)
    steerTow(world, v);
    allowForTow(world, v);
    const crew = stepCrew(v.crew, v.ship, own, DT, rngOf(world, v), v.cls);
    easeHelmForTow(world, v);
    const was = { x: v.ship.x, y: v.ship.y, heading: v.ship.heading };
    v.tel = stepShip(v.ship, v.cls, own, DT, rngOf(world, v));
    stepLightening(world, v, DT);
    const ground = stepGround(world, v, was, v.tel); // her grounding is not ours to be told of
    // Our boat bilged is lost, and told if seen or heard (NB15).
    if (v.officer?.kind === "boat" && ground.some((e) => e.type === "Bilged")) hailed.push(...wreckBoat(world, v));
    advancePitch(world.t + DT, v.cls, v.ship, own, v.id);
    return { v, was, crew, tel: v.tel };
  });
  // Ships that are solid (--boarding; solids.ts): each pair that meets shoves, turns and hurts the other.
  const met = world.boarding ? stepSolids(world, [{ v: me, was: prev }, ...others]) : null;
  if (met) met.events.push(...held!, ...stepCatches(world, met));
  world.t += DT;
  const t = world.t;
  for (const o of world.objects) if (o.motion) stepMotion(o, DT, streamAt(world, o), world.wind.meanDir);
  holdLashed(world);
  holdPrize(world);
  hailed.push(...holdBoat(world));
  hailed.push(...holdInTow(world));
  holdAtWork(world); // the jolly boat and the launch at the ship's side or on the sand, at her work
  if (world.landingsDue?.length) hailed.push(...watchLandings(world)); // a boat back from the beach, alongside
  if (world.shoreParties) hailed.push(...stepFerry(world)); // men brought off a beach by loads
  if (ours(world).boats.calledBack) stepCalled(world);
  if (world.channel) stepLain(world);
  if (ours(world).boats.seats || ours(world).boats.seatAfter) hailed.push(...stepSeats(world)); // people for the shore getting down into a boat, or up out of her
  if (ours(world).boats.later) stepLater(world);
  workOver(world);
  if (ours(world).boats.hoistWhenIn || ours(world).boats.towWhenIn) hailed.push(...hoistWaiting(world)); // and hoisted in, if that was ordered before she came
  hailed.push(...watchOverdue(world)); // a boat not back by the time her officer named (NB15)
  hailed.push(...teachNext(world), ...adviseNext(world));
  if (world.service) hailed.push(...watchService(world));
  stepSignals(world);
  const signalled = stepMidshipman(world);

  const events: GameEvent[] = [...balanced.map((e) => ({ ...e, t })), ...chased.map((e) => ({ ...e, t })), ...kept.map((e) => ({ ...e, t })), ...gave.map((e) => ({ ...e, t })), ...lieutenant.map((e) => ({ ...e, t })), ...towing.map((e) => ({ ...e, t })), ...grounded.map((e) => ({ ...e, t })), ...crewEvents.map((e) => stationNamed(me, fromCrew(t, e)))];
  // In a flat calm no sail makes or loses her way: the keepers' remarks on sail for a speed are not true of any sail, and
  // not said (75's agent UAT: "Vigilante has the heels of us, sir, under all the sail she'll bear" at a knot under sweeps).
  if (envOf(world).wind.speed < BECALMED) {
    for (let i = events.length - 1; i >= 0; i--) if (events[i]!.type === "SpeedBeyond" || events[i]!.type === "SailForSpeed") events.splice(i, 1);
  }
  // "The heels of us" is said only of a vessel faster than we are: slower, he says her speed and ours by the watch's
  // figure and the log, and that he cannot close her as fast as the captain would like (the coordinator's default 5,
  // from the agent's UAT, 2026-12-19: "has the heels of us" of the Vigilante making two knots to our three).
  // Under the captain's plan (T160) it is the plan that holds her, and he says so and what she would carry: not on this
  // course alone, for the most that draws on it is then more than the plan.
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    if (e.type !== "SpeedBeyond" || e.data?.why !== "heels") continue;
    const held = heldByPlan(world);
    if (held) events[i] = { ...e, data: { ...e.data, ...held } };
  }
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    if (e.type !== "SpeedBeyond" || e.data?.why !== "heels" || typeof e.data.vessel !== "string") continue;
    const f = watchFigure(world, e.data.vessel);
    if (f && !("wait" in f)) events[i] = { ...e, data: { ...e.data, herKn: f.speedKn, ourKn: toKnots(Maths.hypot(me.ship.u, me.ship.v)) } };
  }
  if (world.cabin) events.push(...stepCabin(world), ...stepCaptainAloft(world));
  if (world.look) events.push(...stepLook(world, DT));
  if (me.aloft) events.push(...stepAloft(world));
  if (world.objects.length || others.length) events.push(...meantTouches(world, contactEvents(world, prev, met)).filter((e) => !toldByTheFight(world, e)));
  if (met) events.push(...met.events.filter((x) => x.to.includes(me.id) && !toldByTheFight(world, x.event)).map((x) => x.event));
  // What each ship knows of what she sees (known.ts), kept with the watch's sightings; our ship reports it.
  if (!world.forecast) for (const v of world.ships) {
    if (v.known && !knownDue(world, DT)) continue;
    const said = keepKnown(world, v);
    if (v === me) events.push(...said);
  }
  // The light going and coming, and the moon in the dark (night-and-boats.md, model 3).
  if (!world.forecast) events.push(...watchTheSky(world));
  if (!world.forecast && world.coveRounds) events.push(...stepCoveRounds(world)); // the men on the beach, before their light is looked for
  // The lantern signal from the shore: the flashes counted and the light reported (night-and-boats.md, model 5).
  if (!world.forecast && world.lanterns) { events.push(...watchLanterns(world)); events.push(...watchLightsReach(world, events)); }
  // The angle between two marks that the captain waits for (the-pilots-channel.md, PC3).
  if (!world.forecast && world.channel) { delete world.channel.planning; events.push(...stepSights(world), ...stepGuide(world), ...stepRock(world), ...stepShutIn(world)); }
  // A night with a patrol lugger about: the friends, and what our watch makes of her (the-patrol-lugger.md).
  if (!world.forecast && world.patrol) events.push(...stepPatrolNight(world));
  // The lanterns on the cliff path while the boat is in (the-cliff-path.md).
  if (!world.forecast && world.cliff) events.push(...stepCliffNight(world));
  // The French fleet by night: the signals made, and what our watch makes of them (the-false-lights.md).
  if (!world.forecast && world.nightFleet) events.push(...stepNightFleet(world));
  // Vessels come out from under a battery to look at us (called-on-deck.md).
  if (!world.forecast && world.sortie) events.push(...stepSortie(world));
  // The corvette gone ahead of her fleet: her signal, and the frigate that has it (picket.ts).
  if (!world.forecast && world.picket) events.push(...stepPicket(world));
  // Fast to an enemy, and the people going across (boarding-while-fighting.md, B1).
  if (!world.forecast && world.handToHand) events.push(...stepBoarding(world, DT));
  // The land made out, and made out again after it was lost to sight (night-and-boats.md, NB12).
  if (!world.forecast && world.coast) events.push(...watchTheLand(world, DT));
  // The master's reckoning of her own position: the run by log and compass, and a fix at the turn of the glass.
  if (!world.forecast) keepReckoning(world, events, DT);
  // The captain's own marks on the chart, called as she comes up with them by that reckoning (T244).
  if (!world.forecast) events.push(...stepWaypoints(world));
  // A stream no directions give, found out by what stands still, told, and allowed for in the reckoning and the course (T224).
  if (!world.forecast && (world.coast?.streamsUncharted || world.pilot)) events.push(...watchTheSet(world, DT), ...keepHerOff(world));
  if (!world.forecast && world.coast?.streamsUncharted) { layByReckoning(world); markSearched(world); }
  // The chart: the master's glass, and the reports sent below while the captain is off the deck.
  if (!world.forecast) keepChart(world, events, DT);
  const started = events.filter((e) => e.type === "ContactStarted");
  const touched = started.map((e) => String(e.data!.object));
  // A vessel pressed by the hull gives way: she is pushed clear, never through.
  for (const o of world.objects) if (o.motion && o.motion.state !== "lashed" && world.contacts.touching[o.id]) separate(me.cls.hull, me.ship, o);
  // So does a ship no heavier than ours.
  for (const { v } of others) {
    if (!world.contacts.touching[v.id] || v.cls.hull.displacement > me.cls.hull.displacement || (met && solid(world, v))) continue;
    const b = bodyOf(v);
    separate(me.cls.hull, me.ship, b);
    v.ship.x = b.x;
    v.ship.y = b.y;
  }
  events.push(...stepGrapple(world));
  if (world.convoy) events.push(...stepBoardPrize(world));
  // Made fast: the master's work on her (her speed, her course) ends now, in the step that says "Fast", so
  // that what he gives back is told with it and the game stops once, not again a step later (the-con.md, C1).
  if (events.some((e) => e.type === "Fast")) { followStation(world, me); followCourse(world, me); }
  const noGuns = world.sailedOnly || gunsWait(world); // boarded or boarding, the guns of both are the deck fight's (boarding.ts)
  if (!noGuns) {
    events.push(...stepQuarters(world, me));
    events.push(...stepGuns(world, me));
    events.push(...stepFiring(world, me));
    // A yaw to fire: back at once when her guns have fired (T97; yaw.ts).
    if (me.yaw) events.push(...stepYaw(world, me));
    // Yawing to fire as the broadside is ready (T107 part 3; yaw-fire.ts).
    if (me.guns?.yawFire) events.push(...stepYawFire(world, me));
  }
  events.push(...stepSignalGun(world));
  if (events.some((e) => e.type === "ShotsFired" || e.type === "SignalGunFired")) world.lastGun = { t, x: me.ship.x, y: me.ship.y };
  events.push(...stepRepairs(world, me));
  // A ship whose fight is over fires no more, whoever commands her: her people are sent from their guns.
  for (const { v } of others) if (v.quarters && doneFighting(world, v)) { ceaseFiring(world, v); beatRetreat(world, v); }
  // Quarters and the guns aboard the others, by the same code, each told to her own (people-aboard.md, M2).
  const aboard = new Map(others.map(({ v }) => [v.id, noGuns ? [] : [...stepQuarters(world, v), ...stepGuns(world, v), ...stepFiring(world, v)]]));
  if (met) for (const x of met.events) for (const id of x.to) if (id !== me.id) aboard.get(id)?.push(x.event);
  // A course set near the guns fired may take fire (T125): ours told, another ship's burns as she will.
  if (!noGuns) {
    const fired = new Map([[me.id, gunsIn(events)], ...others.map(({ v }) => [v.id, gunsIn(aboard.get(v.id)!)] as [string, number])]);
    for (const e of coursesNearGuns(world, fired)) (e.data!.ship === me.id ? events : aboard.get(String(e.data!.ship)))?.push(e);
  }
  if (!noGuns) events.push(...eachOneJob(world)); // the watch's men at any work, missed from their stations at quarters (T299)
  // Each shot's fall and strikes are told to the ship that fired it.
  const shot = noGuns ? [] : stepShot(world, DT);
  // What arrives at our ship of the enemy's shot: its kind and where it was aimed (T106).
  watchEnemyFire(world, shot);
  // What each other vessel fired, as our deck could tell it (T161).
  watchHerFire(world, shot);
  for (const e of shot) {
    const by = String(e.data?.by ?? me.id);
    if (by === me.id) events.push(e);
    else aboard.get(by)?.push(e);
  }
  // The umpires rule every strike on a ship, and the repairs go on (gunnery.md, D8).
  const ruled = stepRulings(world, shot);
  events.push(...ruled.ours);
  for (const [id, list] of ruled.aboard) aboard.get(id)?.push(...list);
  if (!world.forecast && world.coast) events.push(...stepDryBoats(world)); // boats dry on the sand beside her, with shot coming or orders waiting
  events.push(...boatsLosses(world)); // those struck in our boats are the ship's loss (T300)
  if (world.boarding) events.push(...stepMusketry(world, DT)); // the marines' muskets (musketry.ts)
  // Each ship's people at quarters: worn by their losses, broken at a shock (--nerve; the-ships-company-plan.md, K2).
  if (world.nerve) { events.push(...stepNerve(world)); stepRemedies(world); }
  // A disguise under false colours (T120): the cheering kept up too long, the slack ship ended by sail made.
  if (me.disguise) events.push(...stepDisguise(world));
  // The batteries ashore take their strikes, and slacken or fall silent (batteries.md, model 3).
  if (world.batteries) {
    events.push(...stepBatteries(world, shot));
    // Each battery's commander: alarmed, manning his guns, firing (batteries.md, model 4).
    for (const b of world.batteries) events.push(...commandBattery(world, b, shot));
    // What our deck sees of a furnace lit: its smoke, by day (batteries.md, model 5).
    events.push(...watchFurnaces(world));
  }
  // The alarm along the coast: its hops come due, and a battery alarmed by what it saw gives it (the-week.md, model 4).
  if (world.alarm) events.push(...stepAlarm(world, events), ...watchPosts(world));
  // The level's written orders: the aim of the moment, and the first lieutenant's reminder (tickets.md T93).
  if (world.levelOrders) events.push(...stepLevelOrders(world));
  // A raid on a battery: its beats ashore on game time (batteries.md, model 8).
  if (world.raid || world.raidDue) { events.push(...stepRaid(world)); stepRaidHands(world); } // and its people missed from their stations (T302)
  if (world.raidLevel) events.push(...watchRaidLevel(world));
  if (world.raidGround?.warned) events.push(...watchPicket(world));
  // Fires aboard: found, fought, spreading or out (batteries.md, model 6). Ours are told; another ship's course afire is
  // told as our people see it (T125, seen.ts).
  const burning = stepFires(world, DT);
  events.push(...burning.filter((e) => e.data?.ship === world.ships[0]!.id), ...watchHerFires(world, burning));
  // The officers at the guns report what they see of ours and of her (gunnery.md, D10).
  if (!noGuns) events.push(...stepGunReports(world, events, aboard.get(enemyOf(world)?.id ?? "") ?? []));
  events.push(...stepMarkBearing(world));
  events.push(...stepBoatWork(world), ...landWhenAlongside(world));
  events.push(...stepBacking(world));
  events.push(...stepStopping(world));
  for (const e of hailed) events.push({ t, ...e });
  events.push(...signalled);
  const now = { x: me.ship.x, y: me.ship.y };
  // may begin a trial whose start line she crosses now, or end the day at the rendezvous
  const hoistingOut = events.some((e) => e.type === "BoatStage" && e.data?.kind === "hoist-out" && e.data.begins);
  if (world.board && stepBoard(world, prev, now, touched, hoistingOut)) {
    events.push({ t, type: "DayEnded", significance: 3, data: { how: world.board.ended!.how, letters: world.board.letters.length } });
  }
  if (world.exercise) {
    // How hard a blow is: the closing speed straight into her side, not the hulls sliding past each other.
    const blows = started.map((e) => ({ object: String(e.data!.object), speedKn: Number(e.data!.closingKn ?? e.data!.speedKn), ...(e.data!.meant ? { meant: true } : {}) }));
    const boat = world.exercise.kind === "lead" ? boatSeen(world, events, world.exercise.leading.boat) : null;
    const guns = world.exercise.kind === "mark" ? gunnerySeen(world, events, world.exercise.mark.target) : null;
    const fight = world.exercise.kind === "engage" ? engageSeen(world, world.exercise.engage.enemy) : null;
    const pilot = world.exercise.kind === "pilotage" ? pilotageSeen(world, grounded) : null;
    const judged = stepExercise(world.exercise, world.objects, prev, now, me.ship.u, DT, t, touched, blows, boat, guns, fight, pilot);
    for (const e of judged) {
      const ev = fromExercise(e);
      // A touch of a vessel meant to be close is told once, by the contact: the exercise keeps its own count of it.
      const touch = e.type === "Struck" ? started.find((c) => c.data!.object === e.object && c.data!.meant) : undefined;
      events.push(touch && touch.data!.how !== "hard" ? { ...ev, significance: 0, data: { ...ev.data, quiet: true } } : ev);
    }
    if (world.exercise.kind === "board" && judged.some((e) => e.type === "StartCrossed")) events.push(slipQuarry(world, world.exercise.boarding));
    // The sham fight: as she crosses the start, the enemy fires a gun, fills and comes on (gunnery.md, D11).
    if (world.exercise.kind === "engage" && judged.some((e) => e.type === "StartCrossed")) {
      const her = world.ships.find((v) => v.id === (world.exercise as { engage: { enemy: string } }).engage.enemy);
      if (her?.officer?.kind === "captain") her.officer.fighting = true;
    }
    if (judged.some((e) => e.type === "Finished" || e.type === "ExerciseFailed")) {
      noteFinish(world);
      // The sham fight over, however it ended: her captain stands down.
      const ex = world.exercise;
      const her = ex.kind === "engage" ? world.ships.find((v) => v.id === ex.engage.enemy) : undefined;
      if (her) standDown(world, her);
      if (her) ceaseFiring(world, ours(world)); // and ours: the guns are not fired on a ship that has struck, nor after the fight
    }
  }
  // The enemy opening fire on us, told once for each ship (T115): a moment the captain must decide.
  events.push(...openedOnUs(world, aboard));
  // The convoy hears the others' guns too: an escort's first shot at us opens the fight (T70).
  if (world.convoy) events.push(...stepConvoy(world, events, [...aboard].flatMap(([by, list]) => list.filter((e) => e.type === "ShotsFired").map((e) => ({ ...e, data: { ...e.data, by } })))));
  if (world.ships.some((v) => v.prize)) events.push(...stepPrizes(world));
  // The escorts together (T71, the default since T72): the commodore's signals to his consort, and our sight of them.
  if (world.escorts === "coordinated") events.push(...stepConsorts(world));
  // The weatherly escort hauling her wind, as the first lieutenant sees it (T171).
  if (world.convoy && !world.forecast) events.push(...watchWindward(world));
  events.push(...wearAndTear(world, me, tel));
  events.push(...watchFor(world, tel));
  events.push(...stepRoundUp(world, me));
  events.push(...updateOrders(world, me, crewEvents, tel));
  // The captain below wounded (--nerve) is not conning her: who has the helm is the first lieutenant's business.
  const changed = world.wounded ? null : handsChanged(t, hands, conOf(world, me), events);
  if (changed) events.push(changed);
  events.push(...seeDone(world)); // the captain's orders in hand, judged by the world, and the next means where one is stuck (T247)
  events.push(...stepOfficers(world, events, tel, DT));
  // Making for a place in the orders, the master stands in no closer than the lead allows (shoal-stop.ts).
  if (!world.forecast && world.levelOrders) events.push(...shoalStop(world, events));
  // Below, the officer of the watch calls the captain for what his night orders name (night-orders.ts).
  if (world.cabin && !world.forecast) events.push(...callTheCaptain(world, events));
  // What happened aboard the others is theirs, for whoever commands them: the captain hears none of it.
  // How the captain's orders stand: changed only by what he has just been told.
  if (!world.forecast) keepOrderBook(world, events);
  for (const o of others) {
    if (!o.tel) { o.v.events = []; continue; } // moved by our watch's knowledge, in a reckoning: nothing aboard her is worked
    o.v.events = [...o.crew.map((e) => fromCrew(t, e)), ...aboard.get(o.v.id)!, ...wearAndTear(world, o.v, o.tel), ...updateOrders(world, o.v, o.crew, o.tel)];
  }
  return events;
}

/** Canvas splitting and spars carrying away aboard a ship, under the strain of the step just taken. */
function wearAndTear(world: World, v: Vessel, tel: Telemetry): GameEvent[] {
  const t = world.t, events: GameEvent[] = [];
  // Canvas before spars: a sail that splits eases its spar from the next step.
  for (const sail of canvasCheck(v.ship, tel.canvas, DT, rngOf(world, v))) {
    events.push({ t, type: "SailSplit", significance: 3, data: { sail } });
  }
  for (const lost of rigCheck(v.ship, v.cls, tel.sectionStress, DT, rngOf(world, v))) {
    events.push({ t, type: "SparCarriedAway", significance: 3, data: { section: lost.section, sections: lost.sections, sails: lost.sails } });
    overTheSide(world, v, lost.sections, true);
  }
  events.push(...stepWrecks(world, v));
  return events;
}

/** How often (s) the master looks again at the most sail she can carry while keeping station. */
const STATION_LIMITS_EVERY = 10;

/**
 * The vessel kept station on, as the ship knows her: a ship lost to sight (in fog) where she would be by her last
 * course and speed (the ship's book, `src/orders/known.ts`), and `lost`; a sea object, or a ship in sight, as she is.
 */
function stationSight(world: World, v: Vessel, id: string): { at: TrackedVessel; lost: boolean } | null {
  const at = trackedVessel(world, id, v);
  if (!at) return null;
  const ship = world.ships.find((s) => s.id === id);
  const seen = ship ? sightOf(world, v, ship) : null;
  if (!ship || !seen || seen.lost === undefined) return { at, lost: false }; // (not yet in her book: as before)
  const dt = world.t - seen.lost;
  const { lyingTo: _, ...rest } = at;
  void _;
  return { at: { ...rest, x: seen.x + seen.east * dt, y: seen.y + seen.north * dt, heading: seen.heading, east: seen.east, north: seen.north }, lost: true };
}

/**
 * Keeping station: the master watches the vessel as she goes; lashed alongside or never known, his work is done.
 * Lost to sight he keeps station on where she would be, and says so once, and again when she is seen (as the chase).
 */
function followStation(world: World, v: Vessel): GameEvent[] {
  const st = v.crew.station;
  if (!st) return [];
  const o = world.objects.find((x) => x.id === st.vessel);
  const seen = o?.motion?.state === "lashed" ? null : stationSight(world, v, st.vessel);
  if (!seen) {
    const spec = (st.conned ? v.order : v.sailOrder);
    stopStation(world, v);
    if (spec?.spec.kind === "keep-station") spec.status = "completed";
    return [];
  }
  st.target = seen.at;
  // Separating to signal range (ticket T8): where her flags, broadside on, would no longer be read by glass, he stops opening.
  if (st.toSignals && st.mode === "separate" && st.until === undefined) {
    const her = sightTarget(world, st.vessel), ship = world.ships.find((x) => x.id === st.vessel);
    const limit = readRange(ship ? flagHeight(ship) : FLAG_HEIGHT.ship, GLASS);
    if (her && clearEquivalent(world, v, her) >= limit) {
      st.until = Maths.hypot(seen.at.x - v.ship.x, seen.at.y - v.ship.y);
      if (st.range !== undefined && st.range > st.until) st.range = st.until; // the station, run on ahead of her, comes back to the end
    }
  }
  // The weather gauge: directly to windward of her, as the wind blows now (the-masters-close-orders.md).
  if (st.weather && st.at && "bearing" in st.at) st.at = { bearing: Math.round(norm180(world.wind.meanDir + world.wind.veer - seen.at.heading)), range: st.at.range };
  // Engaging her (ticket T6): at gun range on her quarter, he turns to keep her on our beam, where the broadside bears.
  if (st.engage && st.mode === "close" && st.until !== undefined && Maths.hypot(seen.at.x - v.ship.x, seen.at.y - v.ship.y) <= st.until + CABLE / 2) {
    const side = norm180(bearingTo(seen.at, v.ship) - seen.at.heading) >= 0 ? 1 : -1;
    st.mode = "station";
    st.at = { bearing: 90 * side, range: st.until };
    delete st.quarter; delete st.letsHerCome; delete st.swing;
  }
  if (Math.floor(world.t / STATION_LIMITS_EVERY) !== Math.floor((world.t - DT) / STATION_LIMITS_EVERY)) st.limits = stationLimits(world, v, undefined, world.ships.find((x) => x.id === st.vessel));
  if (seen.lost === !!st.lostTold) return [];
  st.lostTold = seen.lost;
  return [{ t: world.t, type: seen.lost ? "StationLostInFog" : "StationSightedAgain", significance: 2, data: { vessel: st.vessel, name: seen.at.name } }];
}

/**
 * The watch on vessels (`src/crew/watch.ts`): when sightings are about to be taken, what is in
 * sight and where. A vessel no longer in sight (lost, made fast alongside, hoisted in) and with no
 * order about her has her reckoning dropped.
 */
function keepWatch(world: World, v: Vessel): void {
  const watch = v.crew.watch;
  if (!sightingDue(watch, DT)) return;
  watch.inSight = vesselsInSight(world, v);
  for (const id of Object.keys(watch.on)) {
    if (v.crew.station?.vessel === id || v.crew.herCourse?.vessel === id) continue;
    if (!watch.inSight.some((s) => s.id === id)) dropReckoning(watch, id);
  }
}

/** Steering a vessel's course: the master watches her as she goes; when she is made fast alongside or lost, the order is done and the frigate holds her head. */
function followCourse(world: World, v: Vessel): void {
  const task = v.crew.herCourse;
  if (!task) return;
  const o = world.objects.find((x) => x.id === task.vessel);
  const target = o?.motion?.state === "lashed" ? null : trackedVessel(world, task.vessel, v);
  if (target) { task.target = target; return; }
  const helm = v.crew.helm.order;
  orderHelm(v.crew, { kind: "course", heading: helm.kind === "course" ? helm.heading : Math.round(v.ship.heading) });
  if (v.order?.spec.kind === "match-course") { v.order.status = "completed"; v.order = null; }
}

/** A station report names the vessel, and the station as ordered; so does a report of the course steered after a vessel. */
function stationNamed(v: Vessel, e: GameEvent): GameEvent {
  if (e.type === "CourseMatched" || e.type === "CourseBeyond") return v.crew.herCourse ? { ...e, data: { ...e.data, vessel: v.crew.herCourse.vessel } } : e;
  if (e.type === "AlongsidePhase") return v.crew.task?.kind === "alongside" ? { ...e, data: { ...e.data, vessel: v.crew.task.vessel } } : e;
  if (e.type !== "VesselJudged" && e.type !== "OnStation" && e.type !== "HeavesToBy" && e.type !== "DroppedAway" && e.type !== "SpeedBeyond" && e.type !== "SailForSpeed") return e;
  const st = v.crew.station;
  // Laying a vessel aboard: she is the one named, and the words are for coming up with her.
  if (!st && v.crew.task?.kind === "alongside" && (e.type === "SpeedBeyond" || e.type === "SailForSpeed")) return { ...e, data: { ...e.data, vessel: v.crew.task.vessel, laying: true } };
  // No station: the speed is one of our own, and the report names it.
  if (!st) return v.crew.speed && e.type !== "VesselJudged" && e.type !== "OnStation" ? { ...e, data: { ...e.data, kn: v.crew.speed.kn } } : e;
  return { ...e, data: { ...e.data, vessel: st.vessel, ...(st.at ? { at: st.at } : {}), ...(st.until !== undefined ? { until: st.until } : {}) } };
}

/** Laying her aboard: the master watches the vessel as she goes, until she is lashed alongside or lost. */
function followQuarry(world: World, v: Vessel, env: Env): void {
  const task = v.crew.task;
  if (task?.kind !== "alongside") return;
  const o = boardingQuarry(world, task.vessel);
  if (o && o.motion?.state !== "lashed") {
    task.target = targetOf(o);
    // The sail he may carry for it, as the wind stands now, on her course: the one he will range up on.
    if (Math.floor(world.t / STATION_LIMITS_EVERY) !== Math.floor((world.t - DT) / STATION_LIMITS_EVERY)) task.limits = stationLimits(world, v, task.target.heading);
    // Her side, if the captain named none: chosen again while the frigate is still far off her (she may have slipped since).
    const spec = v.order?.spec;
    if (spec?.kind === "lay-aboard" && !spec.side && Maths.hypot(o.x - v.ship.x, o.y - v.ship.y) > 400) task.side = sideToLay(o, env.wind.dir).side;
  }
  else { // lashed alongside, or lost: his work is done, and her sails are filled again
    v.crew.task = null;
    for (const g of TRIM_GROUPS) v.ship.trim[g].mode = "auto";
  }
}

/** Another ship as the contact test sees her: a capsule along her centre line as wide as her beam, moving with her way. */
export function bodyOf(v: Vessel): Body {
  const { hull } = v.cls, { ship } = v;
  return {
    id: v.id, x: ship.x, y: ship.y, heading: ship.heading, moored: false,
    footprint: { half: Math.max(0, (hull.lwl - hull.beam) / 2), radius: hull.beam / 2 },
    motion: { state: "under way", course: ship.heading, speed: ship.u, target: ship.u },
  };
}

/** The ship has crossed the start: the quarry slips her buoy and stands away on her course. */
function slipQuarry(world: World, b: Boarding): GameEvent {
  const o = world.objects.find((x) => x.id === b.vessel)!;
  const course = norm360(world.wind.meanDir + b.offWind);
  slip(o, course, b.speed, b.offWind);
  return { t: world.t, type: "QuarrySlipped", significance: 2, data: { object: o.id, name: o.name, course } };
}

/** How hard a blow is, by the closing speed straight into her side (exercise.ts): gentle to half a knot, firm to a knot and a half. */
export type Blow = "gentle" | "firm" | "hard";
const BLOWS: readonly Blow[] = ["gentle", "firm", "hard"];
export const blowOf = (kn: number): Blow => (kn <= GENTLE_KN ? "gentle" : kn <= HARD_KN ? "firm" : "hard");
/** Seconds a vessel meant to be close must be clear of the side before her next touch is told of afresh. */
const RUB_CLEAR = 20;

/**
 * Touches told once (docs/design/alongside-by-hand.md, A8; tickets.md, T23). While a thing rubs along the
 * side, or is pushed along under our bows, it is told of once, and again only for a harder knock or after it
 * has been clear a while (`quiet`, of no significance): the first touch of a vessel not meant to be close
 * stops the game, the knocks that follow do not. A vessel meant to be close (`meantVessels`) is touched on
 * purpose: each touch is marked `meant` with how hard it was, so that normal auto-pause runs on for a gentle
 * or firm one (`isRoutine`).
 */
function meantTouches(world: World, events: GameEvent[]): GameEvent[] {
  if (!events.length) return events;
  const meant = meantVessels(world);
  return events.map((e) => {
    const id = String(e.data!.object), rub = world.rubs[id];
    if (e.type === "ContactEnded") { if (rub) rub.clearAt = e.t; return e; }
    const how = blowOf(Number(e.data!.closingKn ?? e.data!.speedKn));
    const rubbing = rub && (rub.clearAt === null || e.t - rub.clearAt < RUB_CLEAR);
    // Pushing along a vessel not meant to be close, the knocks come gentle and firm by turns: only a hard one is news.
    const harder = meant.has(id) ? BLOWS.indexOf(how) > BLOWS.indexOf(rub?.how ?? "gentle") : how === "hard" && rub?.how !== "hard";
    const quiet = !!rubbing && !harder;
    world.rubs[id] = { how: quiet ? rub!.how : how, clearAt: null };
    const told = quiet ? { quiet: true } : {};
    if (!meant.has(id)) return quiet ? { ...e, significance: 0, data: { ...e.data, how, ...told } } : e;
    return { ...e, significance: quiet ? 0 : e.significance, data: { ...e.data, meant: true, how, ...told } };
  });
}

function contactEvents(world: World, prev: { x: number; y: number; heading: number }, met: Met | null): GameEvent[] {
  const { ship, cls } = ours(world), t = world.t;
  const now = { x: ship.x, y: ship.y, heading: ship.heading };
  // A boat on our boat rope lies against the side by intent, and is hauled in against it: that is no collision.
  const roped = new Set(ropesOf(ours(world)).map((r) => r.vessel));
  for (const id of roped) delete world.contacts.touching[id];
  const bodies = world.ships.length > 1 ? [...world.objects, ...world.ships.slice(1).filter((v) => !roped.has(v.id) && !heldAtSide(v) && !fastTo(world, v.id) && !(met && solid(world, v))).map(bodyOf)] : world.objects;
  const r = detectContacts(world.contacts, cls.hull, prev, now, DT, bodies);
  // The ships that are solid have been tried already, by their outlines: told and kept as any other touch.
  for (const x of met?.begun ?? []) if (x.a === ours(world).id) {
    world.contacts.touching[x.b] = true;
    r.started.push({ object: x.b, part: x.onA.part, side: x.onA.part === "stem" || x.onA.part === "stern" ? null : x.onA.side, speedKn: x.speedKn, closingKn: x.closingKn, at: { x: x.x, y: x.y } });
  }
  for (const x of met?.ended ?? []) if (x.a === ours(world).id) { delete world.contacts.touching[x.b]; r.ended.push(x.b); }
  return [
    ...r.started.map((c): GameEvent => ({ t, type: "ContactStarted", significance: 2, data: { object: c.object, part: c.part, side: c.side, speedKn: c.speedKn, closingKn: c.closingKn, x: c.at.x, y: c.at.y } })),
    ...r.ended.map((id): GameEvent => ({ t, type: "ContactEnded", significance: 0, data: { object: id } })),
  ];
}

const EXERCISE_SIGNIFICANCE: Record<ExerciseEvent["type"], GameEvent["significance"]> = {
  StartCrossed: 1, MarkRounded: 2, GatePassed: 2, WrongSide: 3, FinishEarly: 2, Finished: 3,
  PenaltyTaken: 1, StationTaken: 1, StationLost: 2, TimeExpired: 3, Struck: 2,
  LeadBegun: 1, BoatFouled: 3, ExerciseFailed: 3, FiringBegun: 1, Fouled: 2,
};

function fromExercise(e: ExerciseEvent): GameEvent {
  const { type, t, ...data } = e;
  return { t, type, significance: EXERCISE_SIGNIFICANCE[type], data };
}

const CREW_SIGNIFICANCE: Record<CrewEvent["type"], GameEvent["significance"]> = {
  HeavesToBy: 1, DroppedAway: 1, SailHandled: 0, SailPlanSet: 1, ManoeuvrePhase: 0, ManoeuvreCompleted: 1, MissedStays: 2, HelmAmidships: 2, TakenInToBack: 1, BackedAtOnce: 2, WearsInstead: 1, NoWayOn: 2, CameRoundTacking: 2, MarkReached: 1, Alongside: 2, AlongsidePhase: 1, SpeedBeyond: 2, SpeedMade: 1, SailForSpeed: 1, VesselJudged: 1, OnStation: 1, CourseMatched: 1, CourseBeyond: 2, RouteLegDone: 0, RouteDone: 1, UnderCommand: 0, UnderWayFailed: 0,
};

function fromCrew(t: number, e: CrewEvent): GameEvent {
  const { type, ...data } = e;
  return { t, type, significance: "quiet" in e ? 0 : CREW_SIGNIFICANCE[type], data };
}

/** A shift of a point is told when it has held this long (s); one of two points or more at once (T89). */
const WIND_HELD = 300, WIND_TOLD_AT_ONCE = 2 * POINT - 1e-6;

/** The officer of the watch: changes in wind, strain aloft, sails aback. */
function watchFor(world: World, tel: Telemetry): GameEvent[] {
  const t = world.t, w = world.watch, events: GameEvent[] = [];
  // The wind as before, told once it stands a point from what he last told, but named by its nearest compass point,
  // which the status then shows (T81, the agent's UAT: "the wind's come aft, SSW now" with the status showing SSW
  // for minutes, and once a point the status did not show). A point off is told only when it has stood so for five
  // minutes, two points at once (T89, the landing's UAT: W and W by N told turn about all evening, the wind wandering
  // a point either side of its mean): a master judges a shift by whether it holds, not by the vane's swing.
  const windDir = world.wind.meanDir + world.wind.veer; // ignoring gusts' flicker
  const off = Math.abs(norm180(windDir - w.windDir));
  // In a calm the vane wanders with nothing behind it: not told, and followed quietly, so a breeze coming back is
  // told by its force and not as a shift (sweeps.md, the calm first command).
  if (world.wind.meanSpeed < BECALMED) {
    delete w.windOffSince;
    w.windDir = norm360(Math.round(norm360(windDir) / POINT) * POINT);
  } else if (off < POINT) delete w.windOffSince;
  else w.windOffSince ??= t;
  if (world.wind.meanSpeed >= BECALMED && (off >= WIND_TOLD_AT_ONCE || (w.windOffSince !== undefined && t - w.windOffSince >= WIND_HELD))) {
    delete w.windOffSince;
    const point = norm360(Math.round(norm360(windDir) / POINT) * POINT), shift = norm180(point - w.windDir);
    events.push({ t, type: "WindShift", significance: Math.abs(shift) >= 2 * POINT - 1e-6 ? 2 : 1, data: { from: w.windDir, to: point, veered: shift > 0, forward: Math.abs(norm180(point - ours(world).ship.heading)) < Math.abs(norm180(w.windDir - ours(world).ship.heading)), ...(ours(world).crew.moored ? { moored: true } : {}) } });
    w.windDir = point;
  }
  const force = beaufortForce(toKnots(world.wind.meanSpeed));
  if (force !== w.windForce) {
    events.push({ t, type: force > w.windForce ? "WindRising" : "WindFalling", significance: 2, data: { from: w.windForce, force } });
    w.windForce = force;
  }
  // In stays the strain aback is momentary and expected: nobody reports it (spars can still go).
  const m = ours(world).crew.manoeuvre;
  const inStays = m !== null && !m.done;
  const complaining: string[] = [];
  for (const [section, stress] of Object.entries(tel.sectionStress)) {
    if (stress > 1 && !w.overpressed[section] && !inStays) {
      w.overpressed[section] = true;
      complaining.push(section);
    }
    w.easedFor[section] = stress < OVERPRESSED_REARM ? (w.easedFor[section] ?? 0) + DT : 0;
    if (w.easedFor[section]! >= OVERPRESSED_REARM_AFTER) w.overpressed[section] = false;
  }
  if (complaining.length) {
    complaining.sort((a, b) => tel.sectionStress[b]! - tel.sectionStress[a]!);
    events.push({ t, type: "Overpressed", significance: 2, data: { sections: complaining, stress: tel.sectionStress[complaining[0]!] } });
  }
  const manoeuvring = ours(world).crew.manoeuvre !== null;
  // A sail set aback or shivering on purpose (by the captain, or the master laying her aboard) is no surprise.
  const onPurpose = Object.values(ours(world).ship.trim).some((tr) => tr.mode !== "auto");
  // With no wind (a flat calm, she turned by her sweeps) nothing is aback, whatever the sails' angle (sweeps.md).
  const calm = envOf(world).wind.speed < BECALMED;
  // Riding to an anchor she sheers about, and no sail is to drive her (T218).
  w.abackFor = !ours(world).crew.moored && !manoeuvring && !onPurpose && !calm && tel.drawingDrive < 0 && !bracingRound(world, tel.awa) ? w.abackFor + DT : 0;
  // Said once, and again only when she has gathered way and drawn since, or ten minutes on (T218: in irons in a gale, he said it every minute for hours).
  if (w.abackSaid !== undefined && tel.drawingDrive > 0 && ours(world).ship.u > ABACK_OVER) delete w.abackSaid;
  if (w.abackFor === TAKEN_ABACK_AFTER && (w.abackSaid === undefined || t - w.abackSaid >= ABACK_AGAIN)) {
    w.abackSaid = t;
    events.push({ t, type: "TakenAback", significance: 3 });
  }
  if ((world.objects.length || world.ships.length > 1) && Math.round(t / DT) % CLOSE_QUARTERS_EVERY === 0) events.push(...closeQuarters(world));
  return events;
}

/**
 * At close quarters the officer of the watch cries out, whatever anyone has said before: a buoy or
 * boat her course will touch, under a minute off by dead reckoning. The safety floor no officer's
 * character may remove (docs/design/first-lieutenant.md). Once for each object, until she is clear.
 * A vessel meant to be close is no danger to cry out about, except the vessel engaged at quarters
 * when she would be run aboard of hard (docs/design/quarters.md).
 */
function closeQuarters(world: World): GameEvent[] {
  const w = world.watch, t = world.t, events: GameEvent[] = [];
  const meant = meantVessels(world), fighting = engaged(world);
  const cry = (a: Approach) => a.touches && (!meant.has(a.object) || (a.object === fighting && (a.closingKn ?? 0) > HARD_KN));
  const touching = closestApproaches(world, CLOSE_QUARTERS * 2, ours(world), { byTouch: true }).filter(cry);
  for (const a of touching) {
    if (a.inSeconds > CLOSE_QUARTERS || fastTo(world, a.object) || w.closeQuarters[a.object]) continue;
    w.closeQuarters[a.object] = true;
    events.push({ t, type: "CloseQuarters", significance: 3, data: { object: a.object, inSeconds: a.inSeconds } });
  }
  for (const id of Object.keys(w.closeQuarters)) if (!touching.some((a) => a.object === id)) delete w.closeQuarters[id];
  return events;
}

/** The crew is still bracing the yards round to a new wind: aback, but on purpose and briefly. */
function bracingRound(world: World, awa: number): boolean {
  return SQUARE_GROUPS.some((g) => {
    const t = ours(world).ship.trim[g];
    return t.mode === "auto" && Math.abs(t.brace - bestBrace(ours(world).cls.rig, "square", awa)) > BRACING_TOLERANCE;
  });
}

const SQUARE_GROUPS = ["fore", "main", "mizzen"] as const;
/**
 * Reports of things going as ordered: sail set, a manoeuvre done, a mark rounded or a gate passed
 * under the master's pilotage, the start crossed, the station taken. Normal auto-pause lets these
 * pass; aggressive auto-pause stops for them as for anything else.
 */
const ROUTINE_EVENTS = new Set(["SailPlanSet", "ManoeuvreCompleted", "MarkRounded", "GatePassed", "StartCrossed", "StationTaken", "SailShifted", "ClearedForAction", "GunsCastLoose", "GunsRunOut", "GunsSecured", "GunsLoaded", "ShotsFired", "ShotStruck", "BroadsideFell", "CourseMatched", "VesselJudged", "GrapnelThrown", "AlongsidePhase", "SailForSpeed", "SpeedMade", "SignalSeen", "RecallAnswered", "SailBalanced", "BalanceRestored", "FullAndByAgain", "CourseRestored", "SailShifting", "SailBent", "SailRepaired", "SparesRoused", "SparesStruck", "SweepsReady", "SweepsOut", "SweepsIn", "RefitLyingTo", "GivingWay", "BackOnCourse", "Sounding", "LeadGoing", "BroadsideReady", "YawToFire"]);
/**
 * Orders that end in a settled state the ship simply keeps: sail set, a course steadied on, a tack
 * or wear done, hove to. Orders with an objective (a mark, a distance, the course) end in a decision,
 * so their completion is never routine.
 */
const ROUTINE_ORDERS = new Set(["make-sail", "handle-sail", "tack", "wear", "heave-to", "full-and-by", "steer"]);

/** Each ship's first shot fired at us (T115): "The Vigilante has opened fire on us, sir!" Kept in `World.firedOnUs`. */
function openedOnUs(world: World, aboard: Map<string, GameEvent[]>): GameEvent[] {
  const us = ours(world).id, out: GameEvent[] = [];
  for (const [by, list] of aboard) {
    if (world.firedOnUs?.includes(by)) continue;
    if (!list.some((e) => e.type === "ShotsFired" && ((e.data!.shots as Shot[] | undefined) ?? []).some((x) => x.target === us))) continue;
    (world.firedOnUs ??= []).push(by);
    out.push({ t: world.t, type: "OpenedFire", significance: 2, data: { by, name: world.ships.find((v) => v.id === by)?.ship.name } });
  }
  return out;
}

/** Whether an event only reports that things went as ordered (aggressive auto-pause stops for these too). */
export function isRoutine(e: GameEvent): boolean {
  if (ROUTINE_EVENTS.has(e.type)) return true;
  // The umpire's view of our fire on her: reported, and the game runs on (gunnery.md, D8).
  if (e.type === "Ruled") return e.data?.ours !== true;
  // A boat's preparative down: routine while the master or the watch keeps station on her, for they turn where she
  // turned; with the captain conning, it is the moment he acts on.
  if (e.type === "SignalExecuted") return e.data?.kept === true;
  // Her guns bearing in a yaw ordered to bring them to bear (gun-reports.ts).
  if (e.type === "GunsBear") return e.data?.yawing === true;
  // A touch of a vessel meant to be close, short of a hard blow.
  if (e.type === "ContactStarted") return e.data?.meant === true && e.data.how !== "hard";
  if (e.type !== "OrderCompleted") return false;
  return ROUTINE_ORDERS.has(e.data?.kind as string) && e.data?.sweeps === undefined && e.data?.distanceNm === undefined && e.data?.forS === undefined;
}

const BRACING_TOLERANCE = 15; // degrees of yard still to swing
const TAKEN_ABACK_AFTER = 5; // s of negative drive outside a manoeuvre
const ABACK_OVER = 1.5; // m/s of headway (three knots), her sails drawing: she is clear of it
const ABACK_AGAIN = 600; // s
const OVERPRESSED_REARM = 0.8; // report a section overpressed again only after it eases this far
const OVERPRESSED_REARM_AFTER = 120; // s eased before it can be reported again
const DRIVEN_ON = 60; // m past where backing water should have stopped her, and she has way on her yet: the wind has her
const STEADY_FOR = 20; // s on course before a course order counts as done
const CLOSE_QUARTERS = 45; // s: her course touches something this soon (midships passing it)
const CLOSE_QUARTERS_EVERY = 4; // steps: he looks every 2 s

function updateOrders(world: World, v: Vessel, crewEvents: CrewEvent[], tel: Telemetry): GameEvent[] {
  const events: GameEvent[] = [];
  const t = world.t;
  let released = false;
  const complete = (o: Order) => {
    o.status = "completed";
    const data: Record<string, unknown> = { orderId: o.id, kind: o.spec.kind };
    if ((o.spec.kind === "steer" || o.spec.kind === "full-and-by" || o.spec.kind === "keep-on") && o.spec.distanceNm !== undefined) data.distanceNm = o.spec.distanceNm;
    // A course for a time is the master's turn from a rake or for a yaw, unless the captain gave the time (T266): his is `regardless`.
    if (((o.spec.kind === "steer" && o.spec.regardless) || o.spec.kind === "full-and-by" || o.spec.kind === "keep-on") && o.spec.forS !== undefined) data.forS = o.spec.forS;
    // Stopped under the sweeps at the distance, or her head turned by them (T271).
    if (o.spec.kind === "steer" && o.spec.sweeps && (o.spec.sweeps === "turn" || runToStop(v) !== null)) { 
      data.sweeps = o.spec.sweeps;
      const stop = runToStop(v);
      if (stop !== null) { data.past = Math.round(v.run - stop); if (v.ship.u > STOPPED) data.driven = true; }
    }
    if (o.spec.kind === "under-way" && crewEvents.some((e) => e.type === "UnderWayFailed")) data.failed = true;
    if (o.spec.kind === "round-up") { data.head = v.ship.heading; data.off = Math.abs(norm180(envOf(world, v.ship).wind.dir - v.ship.heading)); if (v.comingTo) data.anchors = true; else if (v === ours(world)) { const f = groundTold(world, v); if (f !== null) data.fathoms = f; } }
    if (o.spec.kind === "chase") { data.name = o.spec.name; if (o.spec.how === "rake") data.how = "rake"; }
    // Made for a place in the level's written orders (J6): the master says she is there, and heaves her to on it.
    const place = o.spec.kind === "make-for" && v === ours(world) && placeTarget(world, o.spec.target) ? o.spec : null;
    if (place) {
      data.name = place.name;
      data.place = true;
      const course = v.anchorThere?.order === o.id || staysOut(world) ? undefined : orderedPlace(world, place.target)?.through;
      const early = course !== undefined && !v.queue ? arrivedEarly(world) : null;
      if (early) Object.assign(data, { early: early.from, tack: early.tack });
      else if (course !== undefined) Object.assign(data, { through: course, steer: headingFor(world, course) });
      // Short of it for want of room to leeward: the route's end moved off the place by leeRoomPoint (cables), not her
      // slack in coming up to it.
      const p = madeForPoint(world, place), stop = o.end, short = stop ? Maths.hypot(stop.x - p.x, stop.y - p.y) / CABLE : 0;
      if (short >= 1) {
        data.short = Math.max(1, Math.round(Maths.hypot(v.ship.x - p.x, v.ship.y - p.y) / CABLE));
        if (world.levelOrders) world.levelOrders.heldShort = { place: place.target, ...reckonedOf(world) };
      }
    }
    if (o.spec.kind === "handle-sail") { data.work = o.spec.work; data.name = o.spec.name; data.sails = o.spec.sails; }
    // In a sequence, the next order follows at once: a step, not a call for orders.
    if (v.queue?.after === o.id) {
      released = true;
      events.push({ t, type: "OrderStepDone", significance: 0, data: { ...data, next: v.queue.specs[0]!.kind, then: v.queue.specs[0] } });
    } else {
      // Worked back to her place by the master of himself (keep-off.ts): no news, and no call for orders.
      const back = worksBack(world, o.id);
      // To be anchored there, she is his yet: he says that she is there, and goes on (anchors.ts, anchorIfThere).
      if (place && v.anchorThere?.order === o.id) data.anchors = true;
      // With something on deck ordered to follow it (in-turn.ts), it is a step of his order and no call for another.
      const step = v === ours(world) && !!world.inTurn && o.id >= world.inTurn.base && !place;
      if (!back) events.push(step ? { t, type: "OrderStepDone", significance: 0, data } : { t, type: "OrderCompleted", significance: data.anchors ? 1 : 2, data });
      if (v.anchorThere?.order === o.id) v.anchorThere.arrived = true;
      const through = v.queue ? undefined : data.through;
      if (data.early !== undefined && !v.queue) {
        v.queue = { after: o.id, specs: [{ kind: "full-and-by", tack: data.tack as "larboard" | "starboard" }] };
        released = true;
      } else if (through !== undefined) {
        v.queue = { after: o.id, specs: [{ kind: "steer", heading: data.steer as number }] };
        released = true;
      } else if (place) {
        keepOffFrom(world, place);
        stopSpeed(v);
        orderManoeuvre(v.crew, v.ship, envOf(world), "heave-to");
        world.officers.hoveByOrder = true; // hove to where the captain sent her: he may offer to anchor there too (T187, 6)
      }
    }
  };
  const next = () => {
    if (!released || !v.queue) return events;
    const specs = v.queue.specs;
    v.queue = null;
    issueSteps(world, specs, v);
    return events;
  };
  const sail = v.sailOrder;
  // A standing order ("all she can carry") is never done: the master goes on shifting sail under it.
  // Named sails are done when their own work is, though the hands are still at others (T86: "clew up" was acknowledged
  // only when sails furling under an earlier order were furled too).
  const ownDone = sail?.spec.kind === "handle-sail" && !Object.values(v.crew.sails.lanes).some((q) => q.some((a) => (sail.spec as { sails: string[] }).sails.includes(a.sail)));
  if (sail && (sail.spec.kind === "make-sail" || sail.spec.kind === "handle-sail") && (ownDone || crewEvents.some((e) => e.type === "SailPlanSet"))) {
    complete(sail);
    v.sailOrder = null;
  }
  const k = v.keepOn;
  if (k?.order.spec.kind === "keep-on") {
    const { distanceNm, forS } = k.order.spec;
    // Hove to or brought up on the way, she runs no further, and that has been told of itself.
    if (distanceNm !== undefined && (v.crew.manoeuvre?.kind === "heave-to" || v.crew.moored)) endKeepOn(v);
    else {
      k.run += Math.max(0, tel.speedKn) * KNOT * DT;
      if (distanceNm !== undefined ? k.run >= distanceNm * NAUTICAL_MILE : t - k.order.issuedAt >= forS!) { delete v.keepOn; complete(k.order); }
    }
  }
  const o = v.order;
  if (!o) return next();
  const spec = o.spec;
  let done = false;
  switch (spec.kind) {
    case "tack":
    case "wear":
    case "heave-to":
      done = crewEvents.some((e) => e.type === "ManoeuvreCompleted");
      break;
    case "round-up":
      done = !!o.up?.done;
      break;
    case "beat-to":
      done = crewEvents.some((e) => e.type === "MarkReached");
      break;
    case "sail-course":
    case "round":
    case "make-for":
    case "bring-to":
    case "chase":
      // Raking her, done when she has crossed her stern (chase.ts); the route has no end of its own.
      done = o.spec.kind === "chase" && o.spec.how === "rake" ? !!o.rake?.done : crewEvents.some((e) => e.type === "RouteDone");
      break;
    case "lay-aboard":
      // Or, a struck vessel, when the first lieutenant has the grapnels across (board-prize.ts).
      done = crewEvents.some((e) => e.type === "Alongside") || (v === ours(world) && world.boardPrize?.target === spec.target);
      break;
    case "under-way":
      done = crewEvents.some((e) => e.type === "UnderCommand" || e.type === "UnderWayFailed");
      break;
    case "steer":
      if (spec.forS !== undefined) {
        done = !holdsHerAbeam(world, v, o) && world.t - o.issuedAt >= spec.forS && !(spec.rake && comingRound(v.ship, spec.heading, o.issuedAt, world.t));
        break;
      }
      if (spec.distanceNm !== undefined) {
        v.run += Math.max(0, tel.speedKn) * KNOT * DT;
        done = v.run >= spec.distanceNm * NAUTICAL_MILE;
        // Under the sweeps she is stopped there (T271): done when the way is off her, or the wind has set her on in spite of them.
        const stop = runToStop(v);
        if (stop !== null) {
          const from = v.sweeps!.backing;
          done = from !== undefined && (v.ship.u <= STOPPED || v.run > from + DRIVEN_ON);
          if (done) lieOnOars(v);
        }
        break;
      }
    // falls through: a plain course order is done once she is steady on it
    case "full-and-by": {
      if (spec.kind === "full-and-by" && spec.forS !== undefined) { done = t - o.issuedAt >= spec.forS; break; }
      if (spec.kind === "full-and-by" && spec.distanceNm !== undefined) {
        v.run += Math.max(0, tel.speedKn) * KNOT * DT;
        done = v.run >= spec.distanceNm * NAUTICAL_MILE;
        break;
      }
      const helm = v.crew.helm.order;
      const error = helm.kind === "course" ? norm180(helm.heading - v.ship.heading)
        : helm.kind === "wind" ? norm180(tel.twa - helm.twa) : 99;
      const steady = Math.abs(error) < 4 && Math.abs(tel.yawRateDegS) < 0.3;
      v.steadyFor = steady ? v.steadyFor + DT : 0;
      done = v.steadyFor >= STEADY_FOR;
      break;
    }
    case "make-sail":
    case "carry-sail":
    case "handle-sail":
    case "keep-station": // standing: on station, he keeps it
    case "keep-speed": // standing: a speed of our own
    case "match-course": // standing: her course, as long as she steers one
      break;
  }
  if (done) {
    complete(o);
    v.order = null;
  }
  return next();
}

/**
 * What the pilotage trial sees of our ship this step (the-coast.md, CS12): brought up, taken the ground (told this step),
 * bilged, and, brought up, whether she would take the ground anywhere in her swinging circle at the coming low water.
 */
function pilotageSeen(world: World, told: readonly GameEvent[]): PilotageSeen {
  const me = ours(world), moored = !!me.crew.moored;
  const down = moored ? me.anchors?.find((a) => a.where === "down") : undefined;
  return {
    moored,
    grounded: told.some((e) => e.type === "Grounded"),
    bilged: !!me.ship.aground?.bilged,
    dryAtLow: !!down && swingRoom(world, me, down).least < draughtOf(me),
  };
}
