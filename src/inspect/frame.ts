/**
 * The god-view frame: everything true about the world at one step, as plain JSON, for the dev
 * visualizer and recordings. Unlike perceive() it holds true positions, forces, every yard and
 * the crew's intent. Taking a snapshot only reads the world: it never draws from the RNG.
 *
 * The frame is a contract. Viewers and recordings depend on it, not on World, so it is versioned
 * and only grows by adding fields.
 */
import type { Where } from "../orders/cabin.ts";
import { inPlace, ropeOf } from "../orders/berths.ts";
import * as Maths from "../core/maths.ts";
import { partiesDoing } from "../orders/boarding.ts";
import { hurtThere } from "../orders/hurt-first.ts";
import { consortWords } from "../orders/consort.ts";
import { endOf } from "../orders/tow.ts";
import { bodyToWorld } from "../ship/outline.ts";
import { sparsOf } from "../contact/bowsprit.ts";
import { across, touching } from "../orders/solids.ts";
import { endsOf, type HoldKind } from "../orders/holds.ts";
import { HAWSE_HEIGHT, cableStrengthNow, leadOf, quarterOf, swingRoom, tackleOf, type AnchorState } from "../orders/anchors.ts";
import { anchorName } from "../ship/ground-tackle.ts";
import { prizeWords } from "../orders/prizes.ts";
import { patrolDoing, patrolOf } from "../orders/patrol.ts";
import { sortieDoing, sortieShip } from "../orders/sortie.ts";
import { nightDoing, nightShipOf } from "../orders/night-fleet.ts";
import { hunterDoing, hunterOf } from "../orders/night-hunter.ts";
import type { Nation } from "../orders/colours.ts";
import { bankAt, type Visibility } from "../weather/visibility.ts";
import { horizonDistance } from "../core/horizon.ts";
import { eyeOf, momentOf, showsLights } from "../orders/clarity.ts";
import { DAYLIGHT_LUX, lightsShow, skyLight } from "../weather/light.ts";
import { lanternLit } from "../orders/lanterns.ts";
import { channelLights } from "../orders/channel-lead.ts";
import { cliffMarks } from "../orders/cliff-watch.ts";
import { REACH as BATTERY_REACH } from "../orders/battery-commander.ts";
import { marchFor } from "../orders/raid-ashore.ts";
import type { Battery } from "../orders/battery.ts";
import { onBeach, soldiersOf } from "../orders/ferry.ts";
import { partyOf, placeOf } from "../orders/landing.ts";
import { surfLine, waterEdge, type ShorePlace } from "../coast/beach.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { draughtOf } from "../orders/lighten.ts";
import { skyPlace } from "../core/sky.ts";
import { nameOf, tagShown } from "../orders/known.ts";
import { STRUCK_WORDS, struckState } from "../orders/struck-known.ts";
import { EFFECTIVE } from "../ballistics/strike.ts";
import { toDeg } from "../core/angles.ts";
import type { LatLon } from "../core/geo.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { distanceWords } from "../core/distance.ts";
import { fleetKnown, fleetShips, type FleetKnown, type FleetShip } from "../orders/picket-fleet.ts";
import { herBoatsSeen, type HerBoatSeen } from "../orders/her-boat.ts";
import { desiredHeading, type HelmOrder } from "../crew/helmsman.ts";
import { workInHand } from "../crew/sail-handling.ts";
import { bendLeft } from "../crew/bending.ts";
import { drillPace, gunnerySkill } from "../crew/gun-drill.ts";
import type { Force, ForceSource } from "../sailing/step.ts";
import type { Flogging } from "../sailing/canvas.ts";
import { rollAt } from "../sailing/roll.ts";
import { pitchAt } from "../sailing/pitch.ts";
import { portAwash, type GunStage, type SalvoFall } from "../orders/guns.ts";
import type { GunDeck, GunSide, ShotKind } from "../ship/guns.ts";
import { seaYawSpectrum } from "../sea/effects.ts";
import type { MastId, SailKind, SailStage, ShipState, TrimGroupId, TrimMode } from "../ship/types.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { envOf, isOurs, meantVessels, ours, type GameEvent, type Vessel, type World } from "../orders/world.ts";
import { belief } from "../orders/merchant-master.ts";
import { GATHER_ON, LEFT_FOR_S, RUN_AGAIN, type ConvoySignal, type ConvoyVessel } from "../orders/convoy.ts";
import { describeEvent, inquiryQuestion } from "../present/text.ts";
import { objectives } from "../orders/objectives.ts";
import { DANGER_CLEARANCE } from "../orders/lieutenant.ts";
import { recommendSail } from "../orders/judgement.ts";
import { matterOf, reaskWait, type Raised } from "../orders/officers.ts";
import { atQuarters, clearedForAction } from "../orders/quarters.ts";
import { boatGoing, boatName, type BoatGoing } from "../orders/boats.ts";
import { boatOfficerOf, returnMarks, signalledWords, weatherWords, type BoatDuty } from "../orders/boat-officer.ts";
import { captainOf, foreseeOf } from "../orders/captain.ts";
import { menOut, BEATEN_MEN } from "../orders/rulings.ts";
import { resolveOf, toldOf, MOST_MEN } from "../orders/strike.ts";
import { sightOf as shipSeen } from "../orders/sight.ts";
import {
  answerTo, FLAGS, GLASS, hoistOf, hoistsOf, legible, signalFor, signalWords, type FlagId, type Hoist, type HoistKind, type HoistPlace, type Unreadable,
} from "../orders/signals.ts";
import { sightOf } from "../orders/midshipman.ts";
import { boatWorkInHand, type BoatStage, type BoatWorkKind } from "../crew/boats.ts";
import { isSet, mastStation, presetSet } from "../ship/ship.ts";
import type { OrderSpec } from "../orders/types.ts";
import { describeOrder, perceive, spilledWords, type CaptainView } from "../present/view.ts";
import { spillOf, type SpeedKeeper } from "../crew/speed-keeper.ts";
import { conOf, type Con } from "../orders/con.ts";
import { conLine } from "../present/con.ts";
import type { Hand } from "../core/marks.ts";
import type { Pt } from "../core/shapes.ts";
import type { StationMode, StationTask } from "../crew/station.ts";
import { alongsideStage, type AlongsidePhase, type AlongsideTask } from "../crew/alongside.ts";
import type { CourseTask } from "../crew/match-course.ts";
import { fixIn, type VesselEstimate } from "../crew/estimate.ts";
import { trackedVessel } from "../orders/tracked.ts";
import { legRay, waypoint } from "../exercise/course.ts";
import { markStation, STATION } from "../exercise/exercise.ts";
import { boardOrders, stationPoint, trialOrders } from "../exercise/orders.ts";
import { bestResult, MARK_PASS, type Grade, type TaskResult } from "../exercise/result.ts";
import { PARTS, trialInHand } from "../exercise/board.ts";
import { accomplishedTasks } from "../exercise/progress.ts";
import { partyMen } from "../orders/parties.ts";
import { groupsAtQuarters, whereOf } from "../orders/nerve.ts";
import { companyOf, companyStanding, companyTemper } from "../orders/company.ts";
import { bandOf } from "../crew/company.ts";
import { FATIGUE_AFTER, sweepsPush, sweepsState, type SweepsState } from "../orders/sweeps.ts";

export const FRAME_VERSION = 1;

export interface Frame {
  v: typeof FRAME_VERSION;
  /** Game time (s) and step number. */
  t: number;
  step: number;
  wind: {
    /** Direction the wind blows from (deg true) and speed (m/s), gust and veer included. */
    dir: number;
    speed: number;
    meanDir: number;
    meanSpeed: number;
    gust: number;
    veer: number;
    force: number;
  };
  sea: { waveHeight: number; period: number };
  current: { east: number; north: number };
  /**
   * Where the world's (0, 0) lies on the globe, for the latitude and longitude grid. Snapshots
   * always carry it; recordings made before it was added (2026-12-03) do not.
   */
  chart: { origin: LatLon };
  ships: ShipFrame[];
  /** A struck vessel's own boat hailed for, coming across and back (T168): not a vessel of the world, so not in `ships`. */
  herBoats?: HerBoatSeen[];
  /** A fleet that no engine sails (picket-fleet.ts, T324): each ship of it, and the most that the captain has been told of it. */
  fleet?: { ships: FleetShip[]; known: FleetKnown | null };
  /** Buoys, mark boats and other things in the sea (added 2026-12-03; absent in older recordings). */
  objects: ObjectFrame[];
  /** The sea trial being sailed, resolved to positions (added 2026-12-03; null outside a trial, absent in older recordings). */
  exercise: ExerciseFrame | null;
  /** Events raised by the step this frame follows, with the officers' words (null if unremarked). */
  events: FrameEvent[];
  /** Tow lines between ships (towing.md): from the tower's stern to the tow's bow, the tension and strength (N). Absent with none. */
  tows?: TowFrame[];
  /** With --boarding (boarding-while-fighting.md, B4): ships that touch, bowsprits over another's deck, what holds them, and the men at the ropes. Absent when there is none of it. */
  close?: CloseFrame;
  /** What the officers have noticed, their clocks, and the master's judgement of sail (added 2026-12-03; absent in older recordings). */
  officers?: OfficersFrame;
  /** Working up: the stations, how each stands, and the Port Admiral's orders; null off the board (added 2026-12-04). */
  board?: BoardFrame | null;
  /** Shot in flight (gunnery.md, D5; empty before then, and in older recordings). */
  projectiles: ProjectileFrame[];
  /** Where shot grazed, sank or struck in the last ten seconds (D5). */
  effects: EffectFrame[];
  /**
   * The weather's visibility, for a world that names one (the-captains-view.md, CV3; absent for the
   * usual 4 miles, and in older recordings): the day's clear distance, the fog banks where they lie
   * now, and how far off our ship's horizon lies from her deck and from her masthead.
   */
  visibility?: VisibilityFrame;
  /**
   * What our ship knows and her deck cannot see now (the-captains-view.md, CV4): each thing the
   * masthead reports, and each lost in fog, where it was last seen (m) and how long ago (s). Absent
   * when there is none, so the levels before it record as they did.
   */
  belief?: BeliefFrame[];
  /**
   * The master's reckoning of our ship's position (the-chart-table.md, CT3), to set against the
   * truth: where he reckons she is (m), and his last fix by cross bearings. Absent before the world
   * has stepped.
   */
  reckoned?: { x: number; y: number; fix: { t: number; x: number; y: number; marks: string[] } | null };
  /**
   * The light of the sky (night-and-boats.md, model 10; NB9): its lux, a band for the page (day, twilight, moonlit
   * or dark), and the sun's and the moon's places, with how much of the moon is lit. Only in a level set on a real
   * date (`World.epoch`), so the levels before it record as they did.
   */
  sky?: SkyFrame;
  /** The lanterns ashore (model 5): where each is, whether it shows now, and whether it has been answered. Absent with none. */
  lanterns?: LanternFrame[];
  /** The false lights (the-false-lights.md): the calls, guns and blue lights of the last minute, each with whose it was, and our casks. Absent but in that level. */
  nightSignals?: { flashes: { x: number; y: number; what: string; by: string; age: number }[]; casks: { x: number; y: number }[] };
  /** Each landing place's beach now (model 6): the water's edge and the surf line across it. Absent with none. */
  beaches?: BeachFrame[];
  /**
   * The coast (T74 owns this field, the-coast.md, section 7; CS10): the tide's height above chart datum (m) and whether
   * it is rising; the stream where our ship is, the way it sets (deg true) and its rate (absent under a twentieth of a
   * knot); the true water under her keel (m, negative where she lacks it); and the shoals the master has spoken of
   * (Vessel.shoals), apart from the truth. Absent in a world with no coast.
   */
  coast?: { tide: { height: number; rising: boolean }; stream?: { dir: number; kn: number }; underKeel?: number; believed?: { x: number; y: number }[] };
  /** The batteries ashore (batteries.md, model 11; BA9j): each one's place, arc, reach, state, guns and furnace. Absent with none. */
  batteries?: BatteryFrame[];
  /** The raid ashore (BA9j): its battery, the party's stage and strength, and the troops' clock. Absent with none sent. */
  raid?: RaidFrame;
}

export interface BatteryFrame {
  id: string;
  name: string;
  x: number;
  y: number;
  /** The bearing it faces and its traverse either side (deg), and how far its commander engages (m). */
  facing: number;
  arc: number;
  reach: number;
  /**
   * Quiet; alarmed and manning its guns; manned; firing once it has opened; driven from its guns for a while
   * (slackened); or silenced, with no gun left to serve.
   */
  state: "quiet" | "alarmed" | "manned" | "firing" | "slackened" | "silenced";
  gunners: number;
  /** Gunners killed or wounded. */
  down: number;
  guns: { id: string; state: "served" | "dismounted" | "spiked" | "burst" }[];
  /** Its furnace, if it has one: cold, lit and heating, or the shot hot. */
  furnace?: "cold" | "heating" | "hot";
}

export interface RaidFrame {
  battery: string;
  stage: "boats" | "climbing" | "assault" | "work" | "down" | "beach" | "over";
  /** The landing place, as the officers name it. */
  place: string;
  /** The men landed and those killed, wounded or taken. */
  men: number;
  lost: number;
  work: "spike" | "destroy";
  discovered?: boolean;
  /** The troops: not yet alarmed, marching (up in `troopsIn` s), or up with the party. */
  troops: "quiet" | "marching" | "up";
  troopsIn?: number;
}

/** Men brought off by loads (ferry.ts, T252): those in this boat, aboard us, still on the beach, and what the jolly boat is about. */
export interface FerryFrame { inBoat: number; aboard: number; beach: number; /** How many of each are hurt, as it is, whether or not the captain has been told. */ hurt?: { inBoat: number; aboard: number; beach: number }; jolly?: { stage: string; load: number }; launch?: { stage: string; load: number }; /** How it stands between their officer and the captain (orders/kergoat-leave.ts). */ leave?: string }

export interface SkyFrame {
  lux: number;
  band: "day" | "twilight" | "moonlit" | "dark";
  sun: { bearing: number; altitude: number };
  /** The moon's place, and the part of her disc lit (0 new, 1 full). */
  moon: { bearing: number; altitude: number; lit: number };
}

export interface LanternFrame {
  id: string;
  name: string;
  x: number;
  y: number;
  lit: boolean;
  answered: boolean;
}

export interface BeachFrame {
  id: string;
  name: string;
  /** The water's edge, along lines up the beach 25 m apart (m); and where the sea breaks on them, null in a calm. */
  edge: Pt[];
  surf: Pt[] | null;
}

export interface BeliefFrame {
  id: string;
  /** As our people speak of it ("the strange sail"). */
  name: string;
  /** Where it was last seen (m), by whom, and how long ago (s). */
  x: number;
  y: number;
  by: "deck" | "masthead";
  ago: number;
  /** In sight from the masthead now; otherwise lost. */
  masthead: boolean;
}

export interface VisibilityFrame {
  /** The day's visible distance in clear air (m). */
  clear: number;
  /** The banks now: centre and radius (m), the visible distance in their heart and the width of their edge (m). */
  fog?: { banks: { x: number; y: number; radius: number }[]; thick: number; edge: number };
  /** How far off the horizon lies from our ship's deck and from her masthead (m). */
  horizon: { deck: number; masthead: number };
}

export interface ProjectileFrame {
  /** The vessel that fired it, and the gun. */
  by: string;
  gun: string;
  shot: string;
  /** Blank powder's shot, flown for the umpires. */
  notional: boolean;
  /** Where it is (m, x east, y north, z above the sea), its velocity over the ground (m/s), its speed, and the balls it holds. */
  x: number;
  y: number;
  z: number;
  east: number;
  north: number;
  speed: number;
  pellets: number;
}

export interface EffectFrame {
  kind: "graze" | "splash" | "strike" | "earth";
  x: number;
  y: number;
  /** Seconds since it happened. */
  age: number;
  /** For a strike: hull, sail, mast or rigging; at a mark, its canvas or cask; at a battery, its parapet, a gun or its men. */
  part?: "hull" | "sail" | "mast" | "rigging" | "deck" | "canvas" | "cask" | "parapet" | "gun" | "men";
}

export interface OfficersFrame {
  /** The latest material change: no clock starts before it. */
  changedAt: number;
  /** Kinds of finding the captain has silenced ("don't trouble me with such things"); absent in older recordings. */
  silenced?: string[];
  findings: {
    kind: string;
    role: string;
    nature: string;
    since: number;
    /** When he will ask if nothing changes. */
    dueAt: number;
    grace: number;
    /** The order he would propose, in words. */
    proposal: string;
    /** watching: the clock is running; asked: the question is open; declined: asked and answered, silent until something changes. */
    /** silenced: the captain will hear no more of it (this matter, or its whole kind). */
    state: "watching" | "asked" | "declined" | "silenced";
    /** Declined: when he may raise it again (game s), or null if only once it has grown worse. */
    againAt: number | null;
  }[];
  /** The question put to the captain and not yet answered. */
  inquiry: { kind: string; role: string; question: string; at: number } | null;
  /** The master's judgement for the present wind and course, beside the plan set. */
  judgement: { preset: string; speedKn: number; maxStress: number; force: number; designKn: number; twa: number };
  /** The sail plan set now, by name, or null if it is not one of the presets. */
  plan: string | null;
  /** What the captain wants, as the first lieutenant keeps it in mind, and how each stands (added 2026-12-03). */
  objectives: { kind: string; source: string; state: "on-track" | "at-risk" | "failing" | "done"; detail: string }[];
  /**
   * The first lieutenant's reckoning: where he expects her to go (on his own guess at the gusts, so
   * it parts from the true ghost), and where it puts her very close aboard something. Null when he
   * has nothing to reckon against, or the master is conning her (added 2026-12-03).
   */
  reckoning: { at: number; seconds: number; track: { x: number; y: number }[]; danger: { object: string; name: string; x: number; y: number; t: number; distance: number } | null } | null;
  /**
   * Each enemy whose shot has reached us (T106): what the first lieutenant judges she is firing and where, from what
   * arrived, beside the truth, her captain's choice (the shot and aim of the last gun she fired at us, among those
   * kept). Absent in older recordings and when none has fired at us.
   */
  enemyFire?: { name: string; judged: { shot: string; aim: string; changes: number }; truth: { shot: ShotKind; aim: string } }[];
  /** At quarters: when the drum beat, when she is cleared for action, and whether she is; null when not (added 2026-12-06, docs/design/quarters.md). */
  quarters?: { since: number; readyAt: number; cleared: boolean } | null;
  /** Where our captain is, once he has moved (the-chart-table.md, model 1): on deck or below, and where to on the ladder. */
  captain?: { at: Where; to: Where | null };
}

export interface ObjectFrame {
  id: string;
  name: string;
  kind: string;
  pose: { x: number; y: number; heading: number };
  /** A capsule: a segment of half-length `half` along the heading, swept by `radius` (m). */
  footprint: { half: number; radius: number };
  height: number;
  /** Something is in contact with it now. */
  touching: boolean;
  /** A vessel's motion (added 2026-12-05, the hoy): moored, under way, lashed or lying to; speed (m/s) and course (deg). */
  motion?: { state: string; speed: number; course: number };
}

export interface BoardFrame {
  day: number;
  /** The part of working up the day's board holds, and its name (2026-12-05; absent in older recordings). */
  part?: number;
  partName?: string;
  /** The day's wind, the direction it blows from (deg true). */
  wind: number;
  rendezvous: Pt;
  stations: {
    id: string;
    title: string;
    /** The middle of its start line, or the object it is kept by. */
    at: Pt;
    /** done: accomplished on an earlier day (and not bettered today). */
    state: "remaining" | "in hand" | "done today" | "done";
    /** The best grade, today's if accomplished today, else the saved best. */
    grade: Grade | null;
    par: number | null;
    limit: number | null;
  }[];
  /** Today's results, in order. */
  results: TaskResult[];
  /** Buoys and boats touched on passage, by id. */
  passage: string[];
  orders: string[];
  /** Added 2026-12-05 (W4): whether the day has ended, and the letters written at its close. */
  ended?: boolean;
  letters?: { day: number; from: string; paragraphs: string[] }[];
}

export interface ExerciseFrame {
  trial: string;
  title: string;
  /** "board" (added 2026-12-05): chase the hoy and board her; `station` is null, `boarding` says how it stands. */
  kind: "course" | "station" | "board" | "lead" | "mark" | "engage" | "pilotage";
  /** Start and finish lines' ends; a station has a start line (if any) and no finish. */
  start: [Pt, Pt] | null;
  finish: [Pt, Pt] | null;
  /** Each leg: a mark with the side it is left to and the bearing of its rounding ray, or a gate. */
  legs: ({ kind: "mark"; id: string; at: Pt; side: Hand; ray: number } | { kind: "gate"; ends: [Pt, Pt] })[];
  /** The course as a path: the start line's middle, each leg's mark or gate middle, the finish line's middle. */
  path: Pt[];
  /** How far off the master rounds a mark (m). */
  clearance: number;
  station: { at: Pt; within: number; hold: number; maxSpeed: number } | null;
  /** The pilotage trial: the berth's name (its ring is `station`). */
  berth?: string;
  /** For a boarding (added 2026-12-05): the quarry's id, and whether she is fast alongside and taken. */
  boarding?: { vessel: string; fast: boolean; taken: boolean };
  /** For the sham fight (added 2026-12-07, D11): the enemy's id, the half cable, the fouls, and the losses and powder seen so far. */
  engage?: { enemy: string; foul: number; fouls: number; menOut: number; gunsOut: number; herMen: number; herGuns: number; powderUsed: number };
  /**
   * For following the boat (added 2026-12-06): her wake while she leads, where she turned and how near the
   * ship has come to each point, the station's bounds (m), whether the ship is in it, and the seconds led
   * and out of station.
   */
  leading?: {
    boat: string; mark: Pt; wake: Pt[]; turns: { x: number; y: number; nearest: number }[];
    station: { min: number; max: number; width: number }; onStation: boolean; led: number; offStation: number;
    blows: number; signals: number; answered: number;
  };
  /**
   * At the mark (added 2026-12-06, gunnery.md D6): the cask, her firing station, the range within which
   * shot is not counted (m), the shot fired and those from too near, those that struck it (each once),
   * through the canvas and into the cask, and par's hits.
   */
  mark?: { target: string; at: Pt; station: Pt; range: number; nearest: number; fired: number; near: number; hits: number; canvas: number; cask: number; parHits: number | null; /** Shot close enough to be called effective, and the frigate's outline set on the cask (half her length, her hull's height, m): the-mark-scored.md, K1. */ effective: number; outline: { half: number; top: number }; /** Effective shot to pass. */ pass: number };
  progress: {
    started: boolean;
    /** The leg in hand (index into legs; legs.length once all are done). */
    leg: number;
    elapsed: number | null;
    penalties: number;
    finished: boolean;
    total: number | null;
    splits: { leg: number; elapsed: number }[];
    /** Station keeping: seconds held so far. */
    held: number | null;
  };
  par: number | null;
  /** The time allowed (s, penalties included), or null. */
  limit: number | null;
  /** What to sail for next, in words ("No. 1 to larboard"), or null when finished. */
  next: string | null;
  /** The captain's written orders for the trial, by paragraph. */
  orders: string[];
  /** How it went, once finished or given up: accomplished or not, why not, and the grade (added 2026-12-04). */
  result: TaskResult | null;
}

export type FrameEvent = GameEvent & { text: string | null };

/** A boat of the ship's that is not on the booms: in the tackles, afloat, or stove. */
export interface BoatFrame {
  id: string;
  /** As she is called on deck: "cutter". */
  name: string;
  stage: BoatStage;
  /** Afloat and lying alongside on her boat rope. Afloat, she is also a vessel in `ships` under the same id. */
  alongside?: true;
  /** In tow astern of the ship on her painter (added 2026-12-30). */
  towed?: true;
  /** She has the ship's line and is being hauled in to her place alongside (added 2026-12-06). */
  hauling?: true;
  /** The hoisting in hand: its stage and the seconds it has still to run as things are. */
  work?: { kind: BoatWorkKind; stage: string; left: number };
  /** Under her own officer (going away, away, or coming back): what he is about. */
  duty?: BoatDuty;
}

/** A boat's officer, in the boat's own frame: what he is about and where he means to go. The captain is told none of it. */
export interface BoatOfficerFrame {
  duty: BoatDuty;
  /** What we signalled or hailed her to do, in words, while she does it (T38): "lying to by our signal". */
  told?: string;
  /** The sail plan he has ordered. */
  plan: string;
  /** The turning points of his course (m), and the one he is making for (its length when the course is run). */
  course: Pt[];
  leg: number;
  /** Recalled: his place under the ship's lee, the gate he runs in from, and whether he has made the gate. */
  marks?: { place: Pt; gate: Pt; runIn: boolean };
}

/** One flag of a hoist, with how it is drawn (the page has no signal book of its own). */
export interface FlagFrame { id: FlagId; name: string; colors: string[]; pattern: string; pendant?: true }

/** A hoist a vessel has on her halyards: going up, or flying (added 2026-12-06, the-boat-ahead.md, G2). */
export interface HoistFrame {
  serial: number;
  kind: HoistKind;
  place: HoistPlace;
  /** The preparative flies above it: a warning, not yet to be carried out. */
  preparative: boolean;
  /** Its flags from the top down, the preparative first while it flies. */
  flags: FlagFrame[];
  /** What it says, from the signal book. */
  meaning: string;
  /** The hands are still bending it on: seconds until it is close up. Absent once it flies. */
  bendingOn?: number;
  /** An answering pendant flies for it. */
  answered?: true;
  /**
   * Another vessel's signal, as our ship's people have it (added 2026-12-06, G3): not yet hailed by the lookout,
   * seen (the midshipman has his glass on it), read, read late (after a look that failed), or looked at and not
   * made out. Absent for our own hoists and for answering pendants.
   */
  state?: "unseen" | "seen" | "read" | "late" | "unread";
}

/**
 * How a boat's flags show to our ship's glass now (added 2026-12-06, G3): the angle between the line of sight
 * and the line her flags stream along (deg, 0 edge-on), the range, and the range at which they could be read at
 * that angle (m; 0 when edge-on). `why` when they could not be read; `blindFor` the seconds our ship has lain
 * so with nothing of hers flying (the midshipman warns the captain at 60).
 */
export interface SightFrame { angle: number; range: number; limit: number; why?: Unreadable; blindFor?: number }

/** An anchor in use (anchoring.md, "The god view"). */
export interface AnchorFrame {
  id: string;
  /** "best bower", "stream anchor". */
  name: string;
  where: string;
  /** Down or weighing: the anchor on the ground, and the cable's end aboard (her hawse, or a stern port). */
  at?: { x: number; y: number };
  from?: { x: number; y: number };
  /** The cable veered (m), its strain as it has stood and what it will bear now (N). */
  out?: number;
  tension?: number;
  strength?: number;
  bitten?: boolean;
  dragging?: boolean;
  /** Dragging: how far it has slid since it last held (m). */
  slid?: number;
  /** Down: the least water in her swinging circle at the next low water (m, `swingRoom`), where, and when (game s). */
  low?: { least: number; at: { x: number; y: number }; lowAt: number; touches?: true };
  /** Dragging: where it lay when it began to slide (m), the start of its track along the ground. */
  dragFrom?: { x: number; y: number };
  foul?: true;
  /** The circle she may swing in about it: the cable's reach along the ground and her half length (m). */
  radius?: number;
  /** Slipped or cut: its buoy. */
  buoy?: { x: number; y: number };
  /** A spring from her quarter to its ring; rigging, the boat is taking it out. */
  spring?: { from: { x: number; y: number }; rigging?: true };
  /** Being laid out: where the boat takes it. */
  to?: { x: number; y: number };
  /** The work at it: "heave", "bend", "lay-out". */
  work?: string;
}

/** Two ships that touch or are held together, as it truly is (solids.ts, holds.ts). */
export interface CloseFrame {
  /** Hulls that touch: whose, where, and since when (s). */
  touching: { a: string; b: string; at: { x: number; y: number }; since: number }[];
  /** Bowsprits over another ship's deck: whose and over whom, from her stem to its end, and where it comes in over the rail. `bridge`: men can cross by it. */
  bowsprits: { of: string; over: string; from: { x: number; y: number }; to: { x: number; y: number }; enters: { x: number; y: number }; place: string; bridge: boolean; above: number; against?: string }[];
  /** Each hold, from its place on the one to its place on the other. `strength` is what it parts at, `strain` what it bears now, `peak` the most yet (N). A bowsprit's `aside`: how far it presses the shrouds (m); then `strength` is absent, unless its gear is hooked. */
  holds: { kind: HoldKind; by: string; other: string; from: { x: number; y: number }; to: { x: number; y: number }; strain: number; peak: number; strength?: number; mast?: string; aside?: number }[];
  /** Men throwing, lashing or cutting: whose, what at, and how long till the next throw or till it is done (s). */
  work: { by: string; other: string; what: "grapnels" | "lash" | "cut"; left: number; at: { x: number; y: number }[] }[];
  /** What the meeting has done to each ship: bulwarks stove (how many places), chains gone, shrouds parted. */
  hurt: { ship: string; bulwarks: number; chains: string[]; shrouds: Record<string, number> }[];
}

export interface TowFrame {
  by: string;
  towed: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  tension: number;
  strength: number;
  /** The hawser is still being passed. */
  passing?: true;
}

export interface GunFrame {
  id: string;
  kind: string;
  side: GunSide;
  deck: GunDeck;
  number: number;
  /** Its port's place (m forward of midships). */
  x: number;
  stage: GunStage;
  /** The stage its crew is working toward, while they are at it. */
  to: GunStage | null;
  /** Its port goes under at the bottom of her roll. */
  awash: boolean;
  /** Shifted to a chase port, at the bow or the stern (chasers.md); absent at its broadside port. */
  chase?: "bow" | "stern";
  /** Being hauled to another port. */
  shifting?: true;
  /** What it holds (absent when empty; D3). */
  loaded?: ShotKind;
  /** Its charge is blank powder. */
  blank?: true;
  /** Its crew is loading it. */
  loading?: true;
  /** Run out, loaded and pointed: ready to fire (D4). */
  ready?: true;
  /** Its captain's estimate (fall-of-shot.md): his error in the range (a share), his line off her bearing (deg), and the falls he has corrected from. */
  estimate?: { error: number; line: number; seen: number };
}

/** A shot fired in the last few seconds (D4): from its muzzle along its line to where the gunner's table says it grazes. */
export interface ShotFrame {
  gun: string;
  side: GunSide;
  x: number;
  y: number;
  /** The line of fire (deg true), the elevation to the horizon (deg), and the table's graze (m). */
  azimuth: number;
  elevation: number;
  reach: number;
  /** The true range to the target (m). */
  range: number;
  aim: "hull" | "rigging" | "decks";
  laid: "short" | "over" | null;
  blank: boolean;
  /** Seconds since it was fired. */
  age: number;
  /** Where it first fell (m), and its miss against the point aimed at: along the line (m, + over) and across it (deg, + right). */
  fell?: { x: number; y: number; along: number; across: number };
}

/** Her powder, in rounds (D3): her magazine of 80 a gun, or an exercise's allowance in its place. */
export interface PowderFrame { left: number; issued: number; blank: boolean }

export interface ShipFrame {
  id: string;
  name: string;
  /** Her letter in our book (T150), while she is a stranger to us: the god view writes it before her name. */
  tag?: string;
  /** Her state if she has struck, the truth (T154): "struck", "prize", "ruled beaten", "struck, making sail". */
  struck?: string;
  classId: string;
  className: string;
  dims: { lwl: number; beam: number; clrX: number };
  /** The masts she has, by station (m forward of midships). */
  masts: { id: MastId; x: number }[];
  /** Her boats that are not on the booms (added 2026-12-06, the-boat-ahead.md; absent when all are stowed, and in older recordings). */
  boats?: BoatFrame[];
  /** A boat away from her ship: her officer (added 2026-12-06, the-boat-ahead.md; absent for a ship). */
  officer?: BoatOfficerFrame;
  /** Whether her lights show now (night-and-boats.md, model 4): only in a level on a real date. */
  lit?: boolean;
  /** A boat sent to land a party or take one off (model 7): what, where, and the stage it is at. */
  errand?: { how: "land" | "take-off"; place: string; party: string; stage: string; ferry?: FerryFrame };
  /** A boat: how she goes, under sail, under oars or lying on her oars (T167), or in tow astern of another, with nobody in her (T289). */
  going?: BoatGoing | "tow";
  /** Her signal hoists, going up or flying (added 2026-12-06; absent when she has none). */
  hoists?: HoistFrame[];
  /**
   * Her great guns, each with its stage and whether its port is awash (added 2026-12-06, gunnery.md
   * D2; absent while every gun is secured, and in older recordings).
   */
  guns?: GunFrame[];
  /** Her powder, once her guns are worked: the magazine or an exercise's allowance (added 2026-12-06, gunnery.md D3; the magazine 2026-12-11). */
  powder?: PowderFrame;
  /** The shot she fired in the last few seconds (added 2026-12-06, gunnery.md D4; absent when none). */
  shots?: ShotFrame[];
  /** How the last broadside fell, deck by deck, as the officer of the quarters judged it (fall-of-shot.md, F4). */
  fell?: SalvoFall;
  /** A boat away under her officer: how her flags show to our ship's glass (added 2026-12-06, G3; absent for our ship). */
  sight?: SightFrame;
  /** On the ground (the-coast.md, CS10): where she touched, on what, the water she lacks (m), and whether she has bilged. */
  aground?: { at: "forefoot" | "midships" | "heel"; bottom: string; lacking: number; bilged?: true };
  /**
   * True position (m, x east, y north), heading (deg true), heel (deg, + to starboard), and her roll
   * about the heel in a seaway (deg, + to starboard; added 2026-12-06, gunnery.md D1; absent in a
   * smooth sea, and in older recordings).
   */
  pose: { x: number; y: number; heading: number; heel: number; roll?: number; pitch?: number };
  motion: {
    /** Through the water (m/s, body axes) and yaw rate (deg/s). */
    u: number; v: number; r: number;
    speedKn: number; sogKn: number; cogDeg: number; leewayDeg: number;
  };
  /** Angle and the angle ordered (deg, + turns her to starboard), within the stops at ±max. */
  rudder: { angle: number; cmd: number; max: number };
  apparent: { awa: number; aws: number; twa: number; tws: number };
  trim: Record<TrimGroupId, { brace: number; mode: TrimMode }>;
  sails: {
    id: string; name: string; mast: MastId; section: string; kind: SailKind; trim: TrimGroupId;
    area: number; ceX: number; ceZ: number;
    /** A studding-sail pair, set beyond the yardarms of the plain sail on its section. */
    studding: boolean;
    set: boolean; reef: number; lost: boolean;
    /** Where it stands (furled, in its gear, set, let fly) and whether it is split (added 2026-12-05; absent in older recordings). */
    stage?: SailStage; split?: boolean;
    /**
     * How near its canvas is to splitting (added 2026-12-05, R4; absent in older recordings): how it
     * is flogging, if it is, and its ratio to its limit (1 = at it). Null when furled, gone or split.
     */
    canvas?: { flogging: Flogging | null; ratio: number; letFly: boolean } | null;
    /**
     * Damaged aloft (balance-and-spares.md; absent otherwise): `balance`, the master holds it in (or set it)
     * to keep her in balance, and how; `bending`, a new sail is being bent in its place, seconds still to go;
     * `spares`, how many are left in the sail room, once the sail room has been drawn on; `roused`, its spare
     * is up in the top ready to bend, or seconds until it is (C5).
     */
    balance?: "hand" | "reef" | "brail" | "set"; bending?: number; spares?: number; roused?: number;
    /** Storm canvas bent in its place (C8). */
    storm?: true;
    /** Force in body axes (N), or null when not drawing. */
    force: { x: number; y: number } | null;
  }[];
  /**
   * `fromAhead` (added 2026-12-08, laying-aback.md L2; absent when not so): a sail aback on or above
   * the section presses it from ahead, where it is weaker, and its stress is counted so.
   */
  sections: { id: string; mast: MastId; level: number; stress: number; lost: boolean; fromAhead?: boolean }[];
  forces: Record<ForceSource | "total", Force>;
  crew: {
    order: string | null;
    sailOrder: string | null;
    manoeuvre: { kind: string; phase: string } | null;
    helm: HelmOrder;
    /** The heading the helmsman is steering for, or null when he holds the rudder or a turn. */
    targetHeading: number | null;
    /** The job in hand on each mast. */
    /** Sail work in hand: every deck job, and the topmen's job aloft on each mast; progress of the step. */
    work: { lane: string; sail: string; op: string; kind: string; where: "deck" | "aloft"; progress: number }[];
  };
  nav: {
    closeHauledTwa: number;
    madeGoodTwa: number;
    mark: { x: number; y: number; arrival: number; lane: number } | null;
    /** The point the master is steering for on a route (round a mark, cross a line), or null. */
    aim: Pt | null;
  };
  /** What the captain is told, for comparison with the truth: ours only, null for any other ship. */
  captain: CaptainView | null;
  /**
   * The station the master keeps on a vessel, or null (added 2026-12-06; absent in older recordings):
   * the point he steers for (null when matching her speed), his reckoning of her now (his sightings
   * fitted: compare it with her true place and way in `objects`), the speed through the water he
   * wants, and his spill ladder: the rung he is on, of how many, and whether a change is in hand.
   */
  station?: StationFrame | null;
  /**
   * The vessel whose course the master steers ("match course with the hoy"), or null (added 2026-12-06;
   * absent in older recordings): his reckoning of her now, the course he last named to the captain, and
   * how the helm stands: still judging her, on her course, or full and by because she lies closer to the
   * wind than we can.
   */
  herCourse?: HerCourseFrame | null;
  /**
   * The watch kept on every vessel in sight, whether or not any order is about her (added
   * 2026-12-07; absent in older recordings): see `WatchFrame`.
   */
  watch?: WatchFrame[];
  /**
   * Who has the helm and who has the sails, the captain or the master, the piece of the master's
   * work that holds each, and the same in words (added 2026-12-07, the-con.md C2; our ship only,
   * and absent in older recordings).
   */
  con?: Con & { words: string };
  /**
   * Laying a vessel aboard, or keeping her alongside (added 2026-12-06; absent when he is not): the
   * side of her he takes, the stage he is at, how far the frigate lies astern of his place abreast of
   * her (m; less than 0, ahead), the gap rail to rail (m), and his spill ladder.
   */
  alongside?: AlongsideFrame;
  /** A speed of our own that the master holds (added 2026-12-06; absent when he holds none). */
  speedKept?: SpeedKeptFrame;
  /** Her captain's mind, when an opposing captain commands her (the-opposing-captain.md, P6; absent otherwise). Not for the player. */
  mind?: MindFrame;
  /** The wrecks of masts fallen over her side, not yet cut away (the-wreck.md): the side, its extent fore and aft (m forward of midships), its drag area (m²) and when it will be clear. Absent when none. */
  wrecks?: { mast: string; side: string; aft: number; fore: number; cdA: number; since: number; clearAt: number }[];
  /** The umpires' rulings on her (gunnery.md, D8; absent when none). */
  damage?: DamageFrame;
  /** Her anchors in use (anchoring.md, A11): down, weighing, being laid out, or slipped with a buoy. Absent when none. */
  anchors?: AnchorFrame[];
  /**
   * The work in hand (ticket T7): each work party with its men and, for a repair with a set time, when it is done
   * (s); then the sails waiting on the sailmaker ("sailmaker:<sail>"), seconds of his work left. Absent when none.
   */
  work?: { id: string; men: number; done?: number; left?: number }[];
  /**
   * Her sweeps, once ordered out (sweeps.md; added 2026-12-18, absent before and in a ship that never had them out): how
   * they stand, all or half manned, whether the men are tired, and their push along her keel now (N).
   */
  sweeps?: { state: SweepsState; manned: "all" | "half"; tired: boolean; push: number; broken?: number };
  /**
   * The fires in her (batteries.md, model 6; T125; added 2026-12-19, absent when none): where, how big (8 is lost), aloft in
   * a course or on deck, and, for another ship's course, what our people have told of it (seen.ts).
   */
  fires?: { place: string; size: number; sail?: string; aloft: boolean; told?: "afire" | "deck" | "out" }[];
  /**
   * Her people's nerve at quarters (the-ships-company-plan.md, K2; added 2026-12-19, only with --nerve and at quarters):
   * her company's standing (points of quality, 0 ordinary), each group's nerve (0 to 1), state and share at work, the
   * guard at the hatchways, and the shocks she has had.
   */
  nerve?: { standing: number; band: string; groups: { id: string; place: string; nerve: number; state: string; work: number }[]; guard?: number; shocks: string[] };
  /** Her own nation, when set (added 2026-12-10, the-first-command.md, F; absent: British). */
  nation?: Nation;
  /** The colours she shows, null when hauled down (added 2026-12-10; absent until she first hoists any). */
  colours?: Nation | null;
  /** In the first command, what she believes of our sloop and what she is doing (orders/convoy.ts; added 2026-12-10, absent elsewhere). */
  convoy?: {
    believes: "friend" | "enemy"; state?: string;
    /** A merchant's master: his character, and how sure he is that we are French (0 to 1; the-merchant-masters.md). */ master?: string; sure?: number;
    /** A merchant: what she is doing, in words ("alarm given; running for the fog"); an escort under the commodore's orders, her part (T71). */ doing?: string;
    /** The commodore: her last signal to the convoy, in words ("signal: close on me"). */ signal?: string;
  };
  /** Her guns are holding their fire for this friend in the line (the-convoy-and-the-summons.md, 7; added 2026-12-10). */
  holding?: { vessel: string; name: string };
  /** A prize of ours: her pendant and what her prize master is doing, in words (signalling-prizes.md; added 2026-12-11, absent unless taken). */
  prize?: { pendant: number; doing: string };
  /** The patrol lugger, a ship of the false lights' fleet, or a vessel of a sortie (sortie.ts): what her commander is about, in words (the-patrol-lugger.md, the-false-lights.md; added 2026-12-26, absent but in that level). */
  patrol?: string;
}

/** An opposing captain's mind, for the god view and review afterwards (the-opposing-captain.md, "The god view"). */
export interface MindFrame {
  /** The ship he fights. */
  enemy: string;
  temperament: "eager" | "careful";
  believes: string;
  fighting: boolean;
  strategy: string | null;
  /** He presses a beaten or slack enemy (press.ts): absent when not. */
  pressing?: true;
  /** He is making for a prize of ours to retake her (retake.ts): her name. */
  retaking?: string;
  /** What he makes of boarding the ship he fights (boarding-mind.ts), where that can be done: the odds as he counts them, why and why not, whether he would let her come, and what he does about her coming. */
  boards?: { goes: boolean; odds: number; reasons: string[]; against: string[]; comes?: true; lets?: true; fears?: true; stands?: true };
  /** The plan in hand, since when, how its routine reported at his last look, and the beam and range it keeps. */
  plan: { kind: string; since: number; status: string | null; beam?: number; range?: number; rake?: "bow" | "stern" } | null;
  /** The decision being thought over: why, when it falls due, the options, and who has answered so far. */
  pending: { about: string; why: string; raised: number; due: number; options: string[]; answered: string | null } | null;
  /** The last decision taken: why, when, what was chosen and by whom, with each option's probability. */
  last: { about: string; why: string; at: number; chosen: string; by: string; probs: Record<string, number> } | null;
  /** His dead reckoning of the ship he fights: where she is, then every 30 s for three minutes on her course and speed as he sees them. */
  reckoning: Pt[];
  orders: number;
  fouls: number;
  /** His character, drawn for the game (captain-by-the-labels.md, V4); absent for a captain who takes the rules' choice plainly. */
  character?: { doctrine: number; range: number; alarm: number; think: number; hold: number };
  /**
   * Her company, drawn for the game (french-crews.md, T98): its figures, the share of tacks it mishandles, and its gun
   * crews' time over a round against an average crew's (1.2 is a fifth slower). Absent for a crew not drawn.
   */
  crew?: { gunnery: number; training: number; seamanship: number; master: number; stays: number; pace: number };
  /** What he has learned of us this fight (V5): how often we stood to cross him, when we last raked his bow and stern, and how far ahead he now looks for it (s). */
  learnt?: { crossings: number; rakedBow: number | null; rakedStern: number | null; foresee: number };
  /** She lost to sight (fog-for-every-ship.md): since when he has searched, and the point he stands for. Absent while she is seen. */
  search?: { since: number; x: number; y: number };
}

/** The umpires' rulings on a ship (gunnery.md, D8). */
export interface DamageFrame {
  menOut: number;
  complement: number;
  /** Men out of action by quarter-bill group. */
  out: Record<string, number>;
  dismounted: string[];
  /** Braces and sheets cut, by trim group, the first being knotted (done at `done`). */
  cut: { group: string; done: number }[];
  wheel: { tackles: number; repaired: number } | null;
  leaks: number;
  /** Masts wounded, by section, the share of the spar shot through. */
  wounded: Record<string, number>;
  beaten: { t: number; why: string } | null;
  /**
   * Real damage (real-damage.md, step 7): what her captain has been told beside the truth above: the men down and
   * the guns dismounted as reported to him, the findings noted and not yet told, and the men told that would make
   * him strike, by his resolve (strike.ts; null for our own ship, which strikes by no rule). Absent in the umpires' game.
   */
  told?: { men: number; guns: number; pending: number; strikeAtMen: number | null };
  /** The last few rulings. */
  log: { t: number; kind: string; men: number; gun?: string; sail?: string; away?: boolean; cut?: string; mast?: string; raking?: boolean }[];
  /** Each ball through her in the last SWEEP_SHOWN seconds: its sweep along her deck, in her frame (raking-fire.md, R6). */
  sweeps: { age: number; from: { x: number; y: number }; to: { x: number; y: number }; raking: boolean }[];
}

export interface AlongsideFrame {
  vessel: string;
  name: string;
  side: "larboard" | "starboard";
  phase: AlongsidePhase;
  astern: number;
  gap: number;
  spill: SpillFrame;
}

type EstimateFrame = { x: number; y: number; east: number; north: number; speedKn: number; course: number };

/**
 * The watch on one vessel in sight (docs/design/the-watch-on-vessels.md): whether there is a figure
 * for her yet, the time still wanted for one (s; 0 once there is), and the figure carried on to
 * now: compare it with her true place and way in `objects` or `ships`.
 */
export interface WatchFrame {
  vessel: string;
  name: string;
  fix: boolean;
  wait: number;
  estimate: EstimateFrame | null;
}

export interface HerCourseFrame {
  vessel: string;
  name: string;
  estimate: EstimateFrame | null;
  named: number | null;
  helm: "judging" | "her course" | "full and by";
}

export interface StationFrame {
  vessel: string;
  name: string;
  mode: StationMode;
  point: { x: number; y: number } | null;
  estimate: EstimateFrame | null;
  wantKn: number;
  spill: SpillFrame;
  cannot: "heels" | "overrun" | "handy" | null;
  onStation: boolean;
  /** "Follow her motions" (added 2026-12-06): the officer of the watch cons her, this late with the helm (s). */
  lateS?: number;
  /** Matching her speed with so much over, or under (less than 0), in knots (added 2026-12-06; absent when he holds her distance). */
  gainKn?: number;
}

/** A speed of our own that the master holds ("make four knots"): the speed (kn), his spill ladder, and what he has said he cannot do. */
export interface SpeedKeptFrame { kn: number; spill: SpillFrame; cannot: "heels" | "overrun" | "handy" | null }

/**
 * What the master has spilled to hold a speed: the step of his ladder he is on, of how many, and
 * whether a change is in hand. From 2026-12-07 (the-con.md, K5; absent in older recordings) also
 * the sails in words, and when he works by his table's ladder: the speed his table gives for the
 * sails as they are (kn), the helm it costs (deg), and his number (how she compares with his table).
 */
export interface SpillFrame { rung: number; of: number; pending: boolean; sails?: string; tabledKn?: number; helm?: number; rho?: number }

const MAST_ORDER: MastId[] = ["bowsprit", "fore", "main", "mizzen"];

/** The signals of the last minute on the false lights' night, and our casks, as they are. */
function nightSignalsOf(world: World): NonNullable<Frame["nightSignals"]> {
  const n = world.nightFleet!, a = n.alarm, name = (id: string) => world.ships.find((v) => v.id === id)?.ship.name ?? id, by = a && world.ships.find((v) => v.id === a.by);
  return {
    flashes: [
      ...n.flashes.filter((f) => world.t - f.t <= 60).map((f) => ({ x: f.x, y: f.y, what: f.what, by: name(f.by), age: world.t - f.t })),
      ...(a && by && world.t - a.t <= 60 ? [{ x: by.ship.x, y: by.ship.y, what: "blue light", by: by.ship.name, age: world.t - a.t }] : []),
    ],
    casks: n.casks.map((k) => ({ x: k.x, y: k.y })),
  };
}

export function snapshot(world: World, events: GameEvent[] = []): Frame {
  const env = envOf(world);
  return {
    v: FRAME_VERSION,
    t: world.t,
    step: Math.round(world.t / 0.5),
    wind: {
      dir: env.wind.dir,
      speed: env.wind.speed,
      meanDir: world.wind.meanDir,
      meanSpeed: world.wind.meanSpeed,
      gust: world.wind.gust,
      veer: world.wind.veer,
      force: beaufortForce(toKnots(world.wind.meanSpeed)),
    },
    sea: { waveHeight: world.sea.waveHeight, period: seaYawSpectrum(world.sea.waveHeight).period },
    current: { ...world.current },
    chart: { origin: { ...world.origin } },
    ships: world.ships.map((v) => { const k = world.ships[0]!.known?.list[v.id], tag = k ? tagShown(k) : null; const f = shipFrame(world, v); return tag ? { ...f, tag } : f; }),
    ...(herBoatsSeen(world).length ? { herBoats: herBoatsSeen(world) } : {}),
    ...(world.picket?.fleet ? { fleet: { ships: fleetShips(world), known: fleetKnown(world) } } : {}),
    objects: world.objects.map((o) => ({
      id: o.id, name: o.name, kind: o.kind, pose: { x: o.x, y: o.y, heading: o.heading },
      footprint: { ...o.footprint }, height: o.height, touching: !!world.contacts.touching[o.id],
      ...(o.motion ? { motion: { state: o.motion.state, speed: o.motion.speed, course: o.motion.course } } : {}),
    })),
    exercise: exerciseFrame(world),
    board: boardFrame(world),
    officers: officersFrame(world),
    events: events.map((e) => ({ ...(JSON.parse(JSON.stringify(e)) as GameEvent), text: describeEvent(e, world) })),
    projectiles: (world.gunnery?.flights ?? []).map((s): ProjectileFrame => ({
      by: s.by, gun: s.gun, shot: s.shot, notional: s.notional, x: s.flight.x, y: s.flight.y, z: s.flight.z,
      east: s.flight.vx, north: s.flight.vy, speed: Maths.hypot(s.flight.vx, s.flight.vy, s.flight.vz), pellets: s.flight.pellets,
    })),
    effects: (world.gunnery?.effects ?? []).map((e): EffectFrame => ({ kind: e.kind, x: e.x, y: e.y, age: world.t - e.t, ...(e.part ? { part: e.part } : {}) })),
    ...(world.visibility ? { visibility: visibilityFrame(world, world.visibility) } : {}),
    ...(world.tows?.length ? { tows: towFrames(world) } : {}),
    ...closeFrame(world),
    ...beliefFrame(world),
    ...(world.reckoned ? { reckoned: { x: world.reckoned.x, y: world.reckoned.y, fix: world.reckoned.fix } } : {}),
    ...(world.epoch !== undefined ? { sky: skyFrame(world) } : {}),
    ...(world.nightFleet ? { nightSignals: nightSignalsOf(world) } : {}),
    ...(world.lanterns?.length ? { lanterns: [...world.lanterns.map((l) => ({ id: l.id, name: l.name, x: l.x, y: l.y, lit: lanternLit(l, world.t), answered: l.answered !== undefined })), ...(world.cliff ? cliffMarks(world) : []), ...channelLights(world).map((l) => ({ id: l.id, name: l.name, x: l.x, y: l.y, lit: true, answered: false }))] } : {}),
    ...(world.coast && world.shorePlaces?.length ? { beaches: beachFrames(world) } : {}),
    ...(world.coast ? { coast: coastFrame(world) } : {}),
    ...(world.batteries?.length ? { batteries: world.batteries.map((b) => batteryFrame(world, b)) } : {}),
    ...(world.raid ? { raid: raidFrame(world) } : {}),
  };
}

/** A battery as the god view draws it (BA9j). */
function batteryFrame(world: World, b: Battery): BatteryFrame {
  const t = world.t;
  const state: BatteryFrame["state"] = b.silenced !== undefined ? "silenced"
    : (b.slackUntil ?? -Infinity) > t ? "slackened"
    : b.opened !== undefined ? "firing"
    : b.alarm && t >= (b.mannedAt ?? Infinity) ? "manned"
    : b.alarm ? "alarmed" : "quiet";
  const f = b.furnace;
  return {
    id: b.id, name: b.name, x: b.x, y: b.y, facing: b.facing, arc: b.arc, reach: BATTERY_REACH, state,
    gunners: b.gunners, down: b.down, guns: b.guns.map((g) => ({ id: g.id, state: g.state })),
    ...(f ? { furnace: f.readyAt !== undefined && t >= f.readyAt ? "hot" as const : f.litAt !== undefined ? "heating" as const : "cold" as const } : {}),
  };
}

/** The raid as the god view tells it (BA9j): the troops quiet until the alarm, which may lie ahead of now. */
function raidFrame(world: World): RaidFrame {
  const r = world.raid!, t = world.t;
  const up = r.alarmAt !== undefined && world.raidGround ? r.alarmAt + marchFor(world.raidGround, r.plan.place) : undefined;
  const troops: RaidFrame["troops"] = up === undefined || t < r.alarmAt! ? "quiet" : t < up ? "marching" : "up";
  return {
    battery: r.plan.battery, stage: r.stage, place: placeOf(world, r.plan.place)?.name ?? r.plan.place,
    men: r.loads ? r.loads.reduce((n, l) => n + l.count, 0) : partyOf(world, r.party)?.count ?? r.plan.men + r.plan.marines, lost: r.lost, work: r.plan.work,
    ...(r.discovered ? { discovered: true } : {}), troops, ...(troops === "marching" ? { troopsIn: up! - t } : {}),
  };
}

/** The sky as the page draws it (model 10). The band: day with the sun up, twilight until civil twilight's end,
 * moonlit while the moon gives the most of what light there is, else dark. */
function skyFrame(world: World): SkyFrame {
  const s = skyLight(world.origin, momentOf(world), world.overcast);
  const band = s.sun > 0 ? "day" : s.lux >= DAYLIGHT_LUX ? "twilight" : s.moon.altitude > 0 && s.lux > 0.01 ? "moonlit" : "dark";
  return {
    lux: s.lux, band,
    sun: { bearing: skySunBearing(world), altitude: s.sun },
    moon: { bearing: s.moon.bearing, altitude: s.moon.altitude, lit: s.moon.fraction },
  };
}

function skySunBearing(world: World): number {
  return skyPlace("sun", momentOf(world), world.origin).bearing;
}

/** The tide now, and whether it is rising (over the next minute). */
/** The coast's part of the frame: the tide, and at our ship the stream, the water under her keel and the master's shoals. */
function coastFrame(world: World): NonNullable<Frame["coast"]> {
  const v = ours(world), s = streamAt(world, v.ship), kn = toKnots(Maths.hypot(s.east, s.north));
  const dir = (toDeg(Maths.atan2(s.east, s.north)) + 360) % 360;
  return {
    tide: tideFrame(world),
    ...(kn >= 0.05 ? { stream: { dir: Math.round(dir * 10) / 10, kn: Math.round(kn * 100) / 100 } } : {}),
    underKeel: Math.round((depthAt(world, v.ship) - draughtOf(v)) * 100) / 100,
    ...(v.shoals?.length ? { believed: v.shoals.map((p) => ({ x: p.x, y: p.y })) } : {}),
  };
}

function tideFrame(world: World): { height: number; rising: boolean } {
  const at = { x: 0, y: 0 };
  const height = tideHeight(world, world.t, at);
  return { height, rising: tideHeight(world, world.t + 60, at) > height };
}

/** How far either side of a landing place the beach is drawn (m), the lines' spacing, and how far out and in they run. */
const BEACH_HALF = 300, BEACH_EVERY = 25, BEACH_OUT = 800, BEACH_IN = 400;
/** The beaches are worked out again once a game minute: the tide and the sea change slowly. */
const BEACHES = new WeakMap<World, { minute: number; frames: BeachFrame[] }>();

function beachFrames(world: World): BeachFrame[] {
  const minute = Math.floor(world.t / 60), kept = BEACHES.get(world);
  if (kept && kept.minute === minute) return kept.frames;
  const frames = world.shorePlaces!.map((p) => beachFrame(world, p));
  BEACHES.set(world, { minute, frames });
  return frames;
}

function beachFrame(world: World, p: ShorePlace): BeachFrame {
  // The place's seaward bearing, or straight north when it has none.
  const b = ((p.seaward ?? 0) * Math.PI) / 180;
  const out = { x: Maths.sin(b), y: Maths.cos(b) }, across = { x: Maths.cos(b), y: -Maths.sin(b) };
  const edge: Pt[] = [], surf: Pt[] = [];
  const sea = world.sea.waveHeight;
  for (let s = -BEACH_HALF; s <= BEACH_HALF; s += BEACH_EVERY) {
    const base = { x: p.x + across.x * s, y: p.y + across.y * s };
    const from = { x: base.x + out.x * BEACH_OUT, y: base.y + out.y * BEACH_OUT };
    const to = { x: base.x - out.x * BEACH_IN, y: base.y - out.y * BEACH_IN };
    const e = waterEdge(world, from, to);
    if (e) edge.push(e);
    const f = sea > 0 ? surfLine(world, from, to, sea) : null;
    if (f) surf.push(f);
  }
  return { id: p.id, name: p.name, edge, surf: surf.length ? surf : null };
}

function ferryFrame(world: World, l: { party: string; load?: number; hurt?: number }): { ferry?: FerryFrame } {
  const p = soldiersOf(world), f = p?.ferried;
  if (!f || p.id !== l.party) return {};
  // The god view has the beach as it is: more of them than the ship was told of, till their officer has been aboard (hurt-first.ts).
  const more = f.unknown && f.most === undefined ? f.unknown.count - p.count : 0, beach = onBeach(world) + more;
  const hurt = f.unknown || f.hurt ? { hurt: { inBoat: l.hurt ?? 0, aboard: f.hurtAboard ?? 0, beach: Math.min(beach, hurtThere(world)) } } : {};
  return { ferry: { inBoat: l.load ?? 0, aboard: f.aboard, beach, ...hurt, ...(f.jolly ? { jolly: { stage: f.jolly.stage, load: f.jolly.load ?? 0 } } : {}), ...(f.launch ? { launch: { stage: f.launch.stage, load: f.launch.load ?? 0 } } : {}), ...(f.leave ? { leave: f.leave.stage } : {}) } };
}

function errandFrame(world: World, v: Vessel): { errand?: NonNullable<ShipFrame["errand"]> } {
  const l = boatOfficerOf(v)?.landing;
  if (!l) return {};
  return { errand: { how: l.how, place: placeOf(world, l.place)?.name ?? l.place, party: partyOf(world, l.party)?.name ?? l.party, stage: l.stage, ...ferryFrame(world, l) } };
}

function beliefFrame(world: World): { belief?: BeliefFrame[] } {
  const list = Object.values(ours(world).known?.list ?? {}).filter((k) => !k.deck && (k.masthead || k.lostAt !== undefined));
  if (!list.length) return {};
  return { belief: list.map((k) => ({ id: k.id, name: nameOf(world, k), x: k.last.x, y: k.last.y, by: k.last.by, ago: world.t - k.last.t, masthead: k.masthead })) };
}

function visibilityFrame(world: World, vis: Visibility): VisibilityFrame {
  const fog = vis.fog, me = ours(world);
  return {
    clear: vis.clear,
    ...(fog ? { fog: { banks: fog.banks.map((b) => bankAt(fog, b, world.t)).filter((b) => b.radius > 0), thick: fog.thick, edge: fog.edge } } : {}),
    horizon: { deck: horizonDistance(eyeOf(me, "deck")), masthead: horizonDistance(eyeOf(me, "masthead")) },
  };
}

/** When a matter raised and not acted on may be raised again; null if only once it grows worse. */
function againAt(r: Raised | undefined, inAction: boolean): number | null {
  if (!r) return null;
  const at = r.at + reaskWait(r, inAction);
  return Number.isFinite(at) ? at : null;
}

function officersFrame(world: World): OfficersFrame {
  const o = world.officers;
  const j = recommendSail(world);
  return {
    changedAt: o.changedAt,
    silenced: [...o.silenced],
    findings: o.findings.map((f) => ({
      kind: f.kind, role: f.role, nature: f.nature, since: f.since, dueAt: f.dueAt, grace: f.grace,
      proposal: f.proposal ? describeOrder(f.proposal) : "nothing: he mentions it",
      state: o.inquiry?.kind === f.kind ? "asked" : o.silenced.includes(f.kind) || o.memory[matterOf(f)]?.silenced ? "silenced" : o.memory[matterOf(f)] ? "declined" : "watching",
      againAt: againAt(o.memory[matterOf(f)], atQuarters(world)),
    })),
    inquiry: o.inquiry ? { kind: o.inquiry.kind, role: o.inquiry.role, question: inquiryQuestion(o.inquiry, world), at: o.inquiry.at } : null,
    judgement: { preset: j.preset, speedKn: j.speedKn, maxStress: j.maxStress, force: j.force, designKn: j.designKn, twa: j.twa },
    plan: presetSet(ours(world).ship, ours(world).cls),
    objectives: objectives(world),
    reckoning: reckoningFrame(world),
    quarters: quartersFrame(world),
    ...enemyFireFrame(world),
    ...(world.cabin ? { captain: { at: world.cabin.at, to: world.cabin.moving?.to ?? null } } : {}),
  };
}

/** What the first lieutenant has found of each enemy's fire, and the truth beside it (T106). */
function enemyFireFrame(world: World): Pick<OfficersFrame, "enemyFire"> {
  const found = Object.entries(ours(world).enemyFire ?? {});
  if (!found.length) return {};
  return {
    enemyFire: found.map(([id, f]) => {
      const her = world.ships.find((v) => v.id === id), me = ours(world).id;
      const last = [...(her?.guns?.shots ?? [])].reverse().find((x) => x.target === me);
      return { name: her?.ship.name ?? id, judged: { shot: f.shot, aim: f.aim, changes: f.changes }, truth: last ? { shot: last.shot, aim: last.aim } : { shot: "round" as ShotKind, aim: "hull" } };
    }),
  };
}

/** Our ship's quarters, for the officers' panel. */
function quartersFrame(world: World): OfficersFrame["quarters"] {
  const q = ours(world).quarters;
  return q ? { since: q.since, readyAt: q.readyAt, cleared: clearedForAction(world) } : null;
}

function reckoningFrame(world: World): OfficersFrame["reckoning"] {
  const r = world.officers.lieutenant.reckoning;
  if (!r) return null;
  const meant = meantVessels(world); // laid aboard, grappled, or engaged at quarters: meant to be close
  const close = r.closest.filter((c) => c.distance < DANGER_CLEARANCE && c.t > world.t && !meant.has(c.object)).sort((a, b) => a.t - b.t)[0];
  let danger: NonNullable<OfficersFrame["reckoning"]>["danger"] = null;
  if (close) {
    const p = r.track.reduce((best, q) => (Math.abs(q.t - close.t) < Math.abs(best.t - close.t) ? q : best));
    danger = { object: close.object, name: world.objects.find((o) => o.id === close.object)?.name ?? close.object, x: p.x, y: p.y, t: close.t, distance: close.distance };
  }
  return { at: r.at, seconds: r.seconds, track: r.track.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })), danger };
}

function boatFrames(world: World, v: Vessel): BoatFrame[] {
  const work = boatWorkInHand(v.boats);
  // A boat being cleared away (T37) is still stowed, and shown for her work.
  return Object.entries(v.boats.boats).filter(([id, b]) => b.stage !== "stowed" || work?.boat === id).map(([id, b]): BoatFrame => {
    const o = boatOfficerOf(world.ships.find((x) => x.id === id)), duty = o?.duty;
    return {
      id, name: boatName(v.cls, id), stage: b.stage,
      ...(inPlace(v, id) ? { alongside: true as const } : {}),
      ...(ropeOf(v, id)?.to ? { hauling: true as const } : {}),
      ...(o?.duty === "in-tow" && o.towedBy === v.id ? { towed: true as const } : {}),
      ...(work?.boat === id ? { work: { kind: work.kind, stage: work.stage, left: work.left } } : {}),
      ...(duty ? { duty } : {}),
    };
  });
}

function officerFrame(world: World, v: Vessel): BoatOfficerFrame | null {
  const o = boatOfficerOf(v);
  if (!o) return null;
  const marks = returnMarks(world, v);
  const told = signalledWords(world, o) ?? weatherWords(world, o);
  return { duty: o.duty, plan: o.plan, course: o.course.map((p) => ({ x: p.x, y: p.y })), leg: o.leg, ...(marks ? { marks } : {}), ...(told ? { told } : {}) };
}

const flagFrame = (id: FlagId): FlagFrame => {
  const d = FLAGS[id];
  return { id, name: d.name, colors: [...d.colors], pattern: d.pattern, ...(d.pendant ? { pendant: true as const } : {}) };
};

function hoistMeaning(world: World, h: Hoist): string {
  if (h.kind === "signal") {
    const s = signalFor(h.number!);
    return `${h.number}: ${s ? signalWords(s) : "not in the book"}`;
  }
  if (h.kind === "recall") return "recall: the cutter to return";
  if (h.kind === "private") return "the private signal: a challenge to a stranger";
  if (h.kind === "muddle") return h.fouled ? "wrong flags, the halyard fouled half-way: to gain time" : "wrong flags, run up slowly: to gain time";
  if (h.kind === "possess") return `the cutter to take possession of ${(h.indicated && trackedVessel(world, h.indicated)?.name) ?? "the vessel indicated"}`;
  if (h.kind === "interrogative") return "your signal is not understood: make it again";
  const to = h.answers && hoistOf(world, h.answers);
  if (to?.kind === "recall") return "answering the recall";
  if (to?.kind === "possess") return "answering: to take possession";
  const whose = to && trackedVessel(world, to.vessel)?.name;
  return whose ? `answering ${whose}'s signal` : "answering";
}

function hoistFrames(world: World, v: Vessel): HoistFrame[] {
  return hoistsOf(v).filter((h) => h.down === undefined || h.down > world.t).map((h): HoistFrame => ({
    serial: h.serial, kind: h.kind, place: h.place, preparative: h.preparative,
    flags: [...(h.preparative ? ["preparative" as const] : []), ...h.flags].map(flagFrame),
    meaning: hoistMeaning(world, h),
    ...(h.up > world.t ? { bendingOn: h.up - world.t } : {}),
    ...(h.kind !== "answer" && h.up <= world.t && answerTo(world, h) ? { answered: true as const } : {}),
    ...(h.kind === "signal" && v !== ours(world) ? { state: sightOf(world, v, h).state } : {}),
  }));
}

function sightFrame(world: World, v: Vessel): SightFrame | null {
  const bo = boatOfficerOf(v);
  if (v === ours(world) || !bo || bo.duty === "making-sail") return null;
  const l = legible(world, v, ours(world), GLASS), blind = world.officers.midshipman.blind;
  return {
    angle: l.angle, range: l.range, limit: l.limit,
    ...(l.why ? { why: l.why } : {}),
    ...(blind?.vessel === v.id ? { blindFor: world.t - blind.since } : {}),
  };
}

/** Her guns, or null while every one is secured and none is being worked. */
function gunFrames(world: World, v: Vessel): GunFrame[] | null {
  if (!v.guns) return null;
  const st = v.guns.state;
  const specs = v.cls.armament ?? [];
  if (specs.every((g) => st[g.id]!.stage === "secured" && !st[g.id]!.busy && !st[g.id]!.loaded)) return null;
  return specs.map((g) => {
    const s = st[g.id]!, loading = !!s.busy?.load;
    return {
      id: g.id, kind: g.kind, side: g.side, deck: g.deck, number: g.number, x: g.x,
      stage: s.stage, to: loading ? null : s.busy?.to ?? null, awash: !s.chase && portAwash(world, v, g),
      ...(s.chase ? { chase: s.chase } : {}), ...(s.shifting ? { shifting: true as const } : {}),
      ...(s.loaded ? { loaded: s.loaded.shot } : {}), ...(s.loaded?.blank ? { blank: true as const } : {}), ...(loading ? { loading: true as const } : {}),
      ...(s.stage === "run-out" && s.loaded && !s.busy && (s.readyAt ?? 0) <= world.t + 1e-9 ? { ready: true as const } : {}),
      ...(s.estimate ? { estimate: { error: s.estimate.error, line: s.estimate.line, seen: s.estimate.seen } } : {}),
    };
  });
}

/** His dead reckoning of the ship he fights: this often (s), this far ahead. */
const MIND_STEP = 30, MIND_AHEAD = 180;

/** A drawn crew's figures for the god view (french-crews.md, T98); null for a crew not drawn. */
function crewOf(v: Vessel): MindFrame["crew"] | null {
  const c = v.ship.crew;
  if (c.stays === undefined) return null;
  const gunnery = gunnerySkill(c);
  return { gunnery, training: c.training, seamanship: c.seamanship, master: c.master, stays: c.stays, pace: drillPace(gunnery) };
}
/** The rulings shown in the damage panel's log. */
const DAMAGE_LOG = 6;
/** How long (s) a ball's sweep through her stays in the frame. */
const SWEEP_SHOWN = 10;

function mindAndDamage(world: World, v: Vessel): Pick<ShipFrame, "mind" | "damage"> {
  const out: Pick<ShipFrame, "mind" | "damage"> = {};
  const c = captainOf(v);
  if (c) {
    const her = world.ships.find((x) => x.id === c.enemy);
    const seen = her ? shipSeen(world, v, her) : null;
    const reckoning: Pt[] = [];
    if (seen) for (let s = 0; s <= MIND_AHEAD; s += MIND_STEP) reckoning.push({ x: seen.x + seen.east * s, y: seen.y + seen.north * s });
    const p = c.plan, d = c.pending, last = c.decided.at(-1);
    out.mind = {
      enemy: c.enemy, temperament: c.temperament, believes: c.believes, fighting: c.fighting, strategy: c.strategy, ...(c.pressing ? { pressing: true as const } : {}), ...(c.retaking ? { retaking: world.ships.find((x) => x.id === c.retaking)?.ship.name ?? c.retaking } : {}),
      ...(c.mind?.weighed ? { boards: { goes: c.mind.weighed.goes, odds: c.mind.weighed.odds, reasons: [...c.mind.weighed.for], against: [...c.mind.weighed.against], ...(c.boarding ? { comes: true as const } : {}), ...(c.mind.lets ? { lets: true as const } : {}), ...(c.mind.fears ? { fears: true as const } : {}), ...(c.mind.stands ? { stands: true as const } : {}) } } : {}),
      plan: p ? { kind: p.kind, since: p.since, status: c.status ?? null, ...(p.beam !== undefined ? { beam: p.beam } : {}), ...(p.range !== undefined ? { range: p.range } : {}), ...(p.rake ? { rake: p.rake } : {}) } : null,
      pending: d ? { about: d.about, why: d.why, raised: d.raised, due: d.due, options: [...d.options], answered: d.answer?.by ?? null } : null,
      last: last ? { about: last.about, why: last.why, at: last.raised, chosen: last.chosen, by: last.by, probs: { ...(last.answer?.probs ?? {}) } } : null,
      reckoning, orders: c.orders, fouls: c.fouls,
      ...(c.search ? { search: { ...c.search } } : {}),
      ...(crewOf(v) ? { crew: crewOf(v)! } : {}),
      ...(c.character ? {
        character: { ...c.character },
        learnt: { crossings: c.learnt.crossings, rakedBow: Number.isFinite(c.learnt.raked.bow) ? c.learnt.raked.bow : null, rakedStern: Number.isFinite(c.learnt.raked.stern) ? c.learnt.raked.stern : null, foresee: foreseeOf(c, world.t) },
      } : {}),
    };
  }
  const r = v.rulings;
  if (r) {
    out.damage = {
      menOut: menOut(v), complement: v.cls.complement, out: { ...r.out }, dismounted: [...r.dismounted],
      cut: r.cut.map((x) => ({ group: x.group, done: x.done })), wheel: r.wheel ? { ...r.wheel } : null, leaks: r.leaks,
      wounded: { ...(v.ship.wounded ?? {}) }, beaten: r.beaten ? { ...r.beaten } : null,
      ...(world.damage === "real" ? { told: toldFrame(world, v) } : {}),
      sweeps: r.log.filter((x) => x.sweep && world.t - x.t <= SWEEP_SHOWN).map((x) => ({ age: world.t - x.t, from: { ...x.sweep!.from }, to: { ...x.sweep!.to }, raking: !!x.raking })),
      log: r.log.slice(-DAMAGE_LOG).map((x) => ({ t: x.t, kind: x.kind, men: x.men, ...(x.gun ? { gun: x.gun } : {}), ...(x.sail ? { sail: x.sail } : {}), ...(x.away ? { away: true } : {}), ...(x.cut ? { cut: x.cut } : {}), ...(x.mast ? { mast: x.mast } : {}), ...(x.raking ? { raking: true } : {}) })),
    };
  }
  return out;
}

/** Her people's nerve at quarters (ShipFrame.nerve): nothing with nerve off or away from quarters. */
function nerveFrame(world: World, v: Vessel): Pick<ShipFrame, "nerve"> {
  if (!v.nerve) return {};
  const groups = groupsAtQuarters(world, v).map((g) => ({ id: g.id, place: whereOf(v, [g.id]), nerve: Math.round(g.nerve * 100) / 100, state: g.state, work: Math.round((v.nerve!.groups[g.id]!.work ?? 1) * 100) / 100 }));
  return { nerve: { standing: Math.round(companyStanding(v) * 100) / 100, band: bandOf(companyTemper(companyOf(v))), groups, ...(v.nerve.guard ? { guard: v.nerve.guard } : {}), shocks: v.nerve.shocks.map((s) => s.kind) } };
}

/** How her sweeps stand (ShipFrame.sweeps): nothing until they are first ordered out. */
function sweepsFrame(world: World, v: Vessel): Pick<ShipFrame, "sweeps"> {
  const s = v.sweeps, state = sweepsState(world, v);
  if (!s || !state) return state ? { sweeps: { state, manned: "all", tired: false, push: 0 } } : {};
  const push = state === "pulling" ? Math.round(sweepsPush(v, v.ship.u, world.sea.waveHeight, world.t)) : 0;
  return { sweeps: { state, manned: s.manned, tired: world.t - s.fresh >= FATIGUE_AFTER && state !== "in", push, ...(s.broken ? { broken: s.broken } : {}) } };
}

/** The work in hand: the parties drawn off their stations, and the sailmaker's sails (ShipFrame.work). */
function workFrame(v: Vessel): Pick<ShipFrame, "work"> {
  const done = (id: string) => v.repairs?.work.find((w) => w.id === id)?.done;
  const work: NonNullable<ShipFrame["work"]> = (v.parties ?? []).map((p) => {
    const d = done(p.id);
    return { id: p.id, men: partyMen(p), ...(d !== undefined ? { done: d } : {}) };
  });
  for (const s of v.crew.bending?.sailmaker ?? []) work.push({ id: `sailmaker:${s.sail}`, men: 0, left: Math.max(0, Math.round(s.left)) });
  return work.length ? { work } : {};
}

/** Real damage: what her captain knows of her harm, beside the truth (DamageFrame.told). */
function toldFrame(world: World, v: Vessel): NonNullable<DamageFrame["told"]> {
  const r = v.rulings!, t = toldOf(r);
  const strikeAtMen = v === ours(world) ? null : Math.ceil(Math.min(MOST_MEN, BEATEN_MEN * resolveOf(world, v)) * v.cls.complement);
  return { men: t.men, guns: t.gunIds.length, pending: r.found?.length ?? 0, strikeAtMen };
}

/** What the master is doing about a sail because she is damaged aloft: nothing in a frame of a sound ship. */
function damagedAloft(v: Vessel, id: string): { balance?: "hand" | "reef" | "brail" | "set"; bending?: number; spares?: number; roused?: number; storm?: true } {
  const out: { balance?: "hand" | "reef" | "brail" | "set"; bending?: number; spares?: number; roused?: number; storm?: true } = {};
  if (v.ship.sails[id]?.storm) out.storm = true;
  const held = [...(v.crew.balance?.taken ?? [])].reverse().find((x) => x.sail === id);
  if (held) out.balance = held.kind;
  const job = v.crew.bending?.jobs.find((j) => j.sail === id);
  if (job) out.bending = Math.round(bendLeft(job));
  if (v.ship.locker && v.ship.locker[id] !== undefined) out.spares = v.ship.locker[id];
  const rousing = v.crew.bending?.rousing?.find((r) => r.sail === id);
  if (v.ship.roused?.[id]) out.roused = 0; else if (rousing) out.roused = Math.round(rousing.left);
  return out;
}

function shipFrame(world: World, v: Vessel): ShipFrame {
  const { ship, cls, crew, tel, order, sailOrder } = v;
  const env = envOf(world);
  const helm = crew.helm.order;
  const target = helm.kind === "course" || helm.kind === "wind" ? desiredHeading(helm, env, ship.heading) : null;
  const masts = MAST_ORDER.filter((id) => cls.sails.some((s) => s.mast === id)).map((id) => ({ id, x: mastStation(cls, id) }));
  const boats = boatFrames(world, v), officer = officerFrame(world, v), hoists = hoistFrames(world, v), sight = sightFrame(world, v);
  const roll = rollAt(world.t, cls, ship, envOf(world, ship), v.id), pitch = pitchAt(world.t, cls, ship, envOf(world, ship), v.id);
  const guns = gunFrames(world, v);
  const zero = { x: 0, y: 0, n: 0 };
  const forces = tel?.forces ?? {
    sails: zero, windage: zero, resistance: zero, hullLift: zero, crossflow: zero,
    inducedDrag: zero, rudder: zero, yawDamping: zero, total: zero,
  };
  return {
    id: v.id,
    name: ship.name,
    classId: cls.id,
    className: cls.name,
    // A smaller boat sailing as a larger one's class is drawn at her own size (the-convoy-orders.md, 5).
    dims: { lwl: cls.hull.lwl * (v.drawn ?? 1), beam: cls.hull.beam * (v.drawn ?? 1), clrX: cls.hull.clrX * (v.drawn ?? 1) },
    masts,
    ...(boats.length ? { boats } : {}),
    ...(officer ? { officer } : {}),
    ...(world.epoch !== undefined ? { lit: showsLights(v) && lightsShow(skyFrame(world).lux) } : {}),
    ...errandFrame(world, v),
    ...(cls.boat ? { going: boatOfficerOf(v)?.duty === "in-tow" ? "tow" as const : boatGoing(world, v).going } : {}),
    ...(hoists.length ? { hoists } : {}),
    ...(sight ? { sight } : {}),
    ...(ship.aground ? { aground: { at: ship.aground.at, bottom: ship.aground.bottom, lacking: Math.round(ship.aground.lacking * 100) / 100, ...(ship.aground.bilged !== undefined ? { bilged: true as const } : {}) } } : {}),
    ...(guns ? { guns } : {}),
    ...(v.guns?.shots?.length ? { shots: v.guns.shots.map((x) => ({ gun: x.gun, side: x.side, x: x.x, y: x.y, azimuth: x.azimuth, elevation: x.elevation, reach: x.reach, range: x.range, aim: x.aim, laid: x.laid, blank: x.blank, age: world.t - x.t, ...(x.fell ? { fell: { ...x.fell } } : {}) })) } : {}),
    ...(v.guns?.fell ? { fell: structuredClone(v.guns.fell) } : {}),
    ...(v.guns?.holding ? { holding: { vessel: v.guns.holding, name: world.ships.find((x) => x.id === v.guns!.holding)?.ship.name ?? v.guns.holding } } : {}),
    ...(v.guns?.powder ? { powder: { left: v.guns.powder.left, issued: v.guns.powder.issued, blank: v.guns.powder.blank } } : {}),
    pose: { x: ship.x, y: ship.y, heading: ship.heading, heel: ship.heel, ...(roll.amplitude ? { roll: roll.angle } : {}), ...(pitch.amplitude ? { pitch: pitch.angle } : {}) },
    motion: {
      u: ship.u, v: ship.v, r: toDeg(ship.r),
      speedKn: tel?.speedKn ?? toKnots(ship.u), sogKn: tel?.sogKn ?? 0, cogDeg: tel?.cogDeg ?? ship.heading,
      leewayDeg: tel?.leewayDeg ?? 0,
    },
    rudder: { angle: ship.rudder, cmd: Math.max(-cls.rudder.maxAngle, Math.min(cls.rudder.maxAngle, ship.rudderCmd)), max: cls.rudder.maxAngle },
    apparent: { awa: tel?.awa ?? 0, aws: tel?.aws ?? 0, twa: tel?.twa ?? 0, tws: tel?.tws ?? 0 },
    trim: JSON.parse(JSON.stringify(ship.trim)) as ShipFrame["trim"],
    sails: cls.sails.map((s) => {
      const st = ship.sails[s.id]!;
      const f = tel?.sailForces[s.id];
      return {
        id: s.id, name: s.name, mast: s.mast, section: s.section, kind: s.kind, trim: s.trim, area: s.area, ceX: s.ceX, ceZ: s.ceZ,
        studding: !!s.studding,
        set: isSet(st), stage: st.stage, split: st.split, reef: st.reef, lost: st.lost, force: f ? { x: f.x, y: f.y } : null,
        canvas: tel?.canvas[s.id] ? { flogging: tel.canvas[s.id]!.flogging, ratio: tel.canvas[s.id]!.ratio, letFly: !!st.letFly } : null,
        ...damagedAloft(v, s.id),
      };
    }),
    sections: cls.sections.map((sec) => {
      const pressed = !!tel?.aback && cls.sails.some((sail) => {
        const on = cls.sections.find((x) => x.id === sail.section);
        return !!tel.aback![sail.id] && !!on && on.mast === sec.mast && on.level >= sec.level;
      });
      return {
        id: sec.id, mast: sec.mast, level: sec.level,
        stress: tel?.sectionStress[sec.id] ?? 0, lost: !!ship.sectionsLost[sec.id],
        ...(pressed ? { fromAhead: true } : {}),
      };
    }),
    forces: JSON.parse(JSON.stringify(forces)) as ShipFrame["forces"],
    crew: {
      order: [order ? describeOrder(order.spec) + runSoFar(order.spec, v.run) : null, v.keepOn ? describeOrder(v.keepOn.order.spec) + runSoFar(v.keepOn.order.spec, v.keepOn.run) : null].filter(Boolean).join("; ") || null,
      sailOrder: sailOrder ? describeOrder(sailOrder.spec) : null,
      manoeuvre: crew.manoeuvre ? { kind: crew.manoeuvre.kind, phase: crew.manoeuvre.phase } : null,
      helm: { ...helm },
      targetHeading: target,
      work: workInHand(crew.sails),
    },
    nav: {
      closeHauledTwa: crew.weatherliness.closeHauledTwa,
      madeGoodTwa: crew.weatherliness.madeGoodTwa,
      mark: crew.task?.kind === "beat" ? { ...crew.task.mark, arrival: crew.task.arrival, lane: crew.task.lane } : null,
      aim: crew.route?.aim ? { ...crew.route.aim } : null,
    },
    captain: isOurs(world, v) ? perceive(world) : null,
    station: stationFrame(world, crew.station),
    herCourse: herCourseFrame(world, crew.herCourse),
    watch: watchFrame(world, v),
    ...(isOurs(world, v) ? { con: { ...conOf(world, v), words: conLine(world) } } : {}),
    ...(crew.task?.kind === "alongside" ? { alongside: alongsideFrame(world, crew.task, ship) } : {}),
    ...mindAndDamage(world, v),
    ...workFrame(v),
    ...sweepsFrame(world, v),
    ...(v.fires?.length ? { fires: v.fires.map((f) => ({ place: f.place, size: Math.round(f.size * 100) / 100, aloft: !!f.aloft, ...(f.sail ? { sail: f.sail } : {}), ...(f.sail && world.herFires?.[`${v.id}:${f.sail}`] ? { told: world.herFires[`${v.id}:${f.sail}`] } : {}) })) } : {}),
    ...nerveFrame(world, v),
    ...anchorFrames(world, v),
    ...(v.wrecks?.length ? { wrecks: v.wrecks.map((w) => ({ mast: w.mast, side: w.side, aft: w.aft, fore: w.fore, cdA: v.ship.dragging?.find((d) => d.id === w.id)?.cdA ?? 0, since: w.since, clearAt: w.clearAt })) } : {}),
    ...(crew.speed ? { speedKept: { kn: crew.speed.kn, spill: spillFrame(crew.speed.keeper), cannot: crew.speed.keeper.cannot } } : {}),
    ...(v.nation ? { nation: v.nation } : {}),
    ...(v.colours !== undefined ? { colours: v.colours } : {}),
    ...convoyFrame(world, v),
    ...(isOurs(world, v) ? {} : struckWord(world, v)),
    ...(v.prize ? { prize: { pendant: v.prize.pendant, doing: prizeWords(world, v)! } } : {}),
    ...(world.handToHand && partiesDoing(world, v.id) ? { patrol: partiesDoing(world, v.id)! } : patrolOf(v) ? { patrol: patrolDoing(world, v) } : nightShipOf(v) ? { patrol: nightDoing(world, v) } : hunterOf(v) ? { patrol: hunterDoing(v) } : sortieShip(world, v.id) ? { patrol: sortieDoing(world, v.id) } : {}),
  };
}

/** Her belief and doing in the first command's convoy; nothing for a vessel not in one. */
/** Her state if she has struck, the truth (T154): the god view writes it under her name in its own colour. */
function struckWord(world: World, v: Vessel): { struck?: string } {
  const st = struckState(world, v);
  return st ? { struck: STRUCK_WORDS[st] } : {};
}

function convoyFrame(world: World, v: Vessel): { convoy?: NonNullable<ShipFrame["convoy"]> } {
  const x = world.convoy?.vessels.find((c) => c.id === v.id);
  if (!x) return {};
  // Once he knows us for an enemy he is sure of nothing French (ticket T30: "an enemy ... 90% sure we're French").
  const master = x.master ? { master: x.master.kind, sure: x.believes === "enemy" ? 0 : Math.round(belief(world, x.master) * 100) / 100 } : {};
  const doing = x.role === "merchant" && x.state ? { doing: (x.ranAfterStriking ? "struck and made off; " : "") + (x.lostSloop ? "lying to in the fog" : doingWords(world, x.state, x.alarmAt !== undefined, !!x.gunsHeard)) + leftWords(world, x) } : {};
  // The commodore's last signal to the convoy, in words.
  const made = world.convoy?.signals?.filter((s) => s.by === x.id).at(-1);
  const ch = world.convoy?.challenge;
  const challenged = ch && ch.by === x.id && !ch.ended ? `private signal: no answer in ${Math.max(0, Math.round(ch.due - world.t))} s and she has us${ch.seen ? " (a ruse seen through)" : ""}` : undefined;
  // The escorts together (T71): her part under the commodore's orders, and his signal to his consort.
  const consort = x.role === "escort" ? consortWords(world, v) : {};
  const said = [challenged, made && SIGNAL_WORDS[made.kind], consort.signal].filter(Boolean);
  const signal = said.length ? { signal: said.join("; ") } : {};
  return { convoy: { believes: x.believes, ...(x.state ? { state: x.state } : {}), ...master, ...doing, ...(consort.doing ? { doing: consort.doing } : {}), ...signal } };
}

/** What a merchant is doing, as the god view writes it under her (the-merchant-masters.md, "The god view and the words"). */
const SIGNAL_WORDS: Record<ConvoySignal, string> = { "close-on-me": "signal: close on me", "make-for-fog": "signal: make for the fog", "every-man": "signal: every man for himself" };

/** T151: struck and left alone, how long, and when her master weighs running (and how likely he is to run). */
function leftWords(world: World, x: ConvoyVessel): string {
  if (x.state !== "struck" || x.leftSince === undefined) return "";
  const at = Math.max(x.leftSince + LEFT_FOR_S, x.weighAt ?? 0), odds = RUN_AGAIN[x.master?.kind ?? "ordinary"];
  return `; left alone ${Math.round(world.t - x.leftSince)} s, may run in ${Math.max(0, Math.round(at - world.t))} s (${Math.round(odds * 100)}%)`;
}

function doingWords(world: World, state: string, alarmed: boolean, guns: boolean): string {
  const brig = world.ships.find((s) => s.id === GATHER_ON)?.ship.name ?? "the gun-brig";
  const alarm = alarmed ? "alarm given; " : "";
  switch (state) {
    case "gathering": return `making for the ${brig}`;
    case "closing": return "joining us";
    case "running": return `${alarm}running for the fog${guns ? ", the guns heard" : ""}`;
    case "covering": return `${alarm}under the ${brig}'s guns`;
    case "lying-to": return "lying to";
    case "in-company": return "in company";
    default: return state;
  }
}

function spillFrame(k: SpeedKeeper): SpillFrame {
  const sp = spillOf(k);
  return {
    rung: sp.step, of: sp.of, pending: k.pending !== null, sails: spilledWords(k),
    ...(sp.tabled ? { tabledKn: Math.round(sp.tabled.speedKn * 100) / 100, helm: sp.tabled.helm, rho: Math.round(sp.tabled.rho * 1000) / 1000 } : {}),
  };
}

function alongsideFrame(world: World, task: AlongsideTask, ship: ShipState): AlongsideFrame {
  const st = alongsideStage(task, ship);
  return {
    vessel: task.vessel,
    name: trackedVessel(world, task.vessel)?.name ?? task.vessel,
    side: task.side,
    phase: st.phase,
    astern: st.astern,
    gap: st.gap,
    spill: spillFrame(task.keeper),
  };
}

/** The master's reckoning of a vessel, carried on from his last sighting to now. */
function estimateFrame(e: VesselEstimate | undefined, t: number): EstimateFrame | null {
  const last = e?.sightings[e.sightings.length - 1];
  return e?.ready && last
    ? { x: e.x! + e.east! * (t - last.t), y: e.y! + e.north! * (t - last.t), east: e.east!, north: e.north!, speedKn: toKnots(e.speed!), course: e.course! }
    : null;
}

function watchFrame(world: World, v: Vessel): WatchFrame[] {
  const watch = v.crew.watch;
  return Object.values(watch.on).flatMap((r) => {
    const her = trackedVessel(world, r.vessel);
    if (!her) return [];
    const estimate = estimateFrame(r.est, watch.t);
    return [{ vessel: r.vessel, name: her.name, fix: estimate !== null, wait: fixIn(r.est, Maths.hypot(her.x - v.ship.x, her.y - v.ship.y)), estimate }];
  });
}

function herCourseFrame(world: World, task: CourseTask | null): HerCourseFrame | null {
  if (!task) return null;
  return {
    vessel: task.vessel,
    name: trackedVessel(world, task.vessel)?.name ?? task.vessel,
    estimate: estimateFrame(ours(world).crew.watch.on[task.vessel]?.est, ours(world).crew.watch.t),
    named: task.said === null ? null : Math.round(task.said),
    helm: task.pinched ? "full and by" : task.anchor !== null ? "her course" : "judging",
  };
}

function stationFrame(world: World, st: StationTask | null): StationFrame | null {
  if (!st) return null;
  const estimate = estimateFrame(ours(world).crew.watch.on[st.vessel]?.est, ours(world).crew.watch.t);
  return {
    vessel: st.vessel,
    name: trackedVessel(world, st.vessel)?.name ?? st.vessel,
    mode: st.mode,
    point: st.view.point ? { ...st.view.point } : null,
    estimate,
    wantKn: toKnots(st.view.want),
    spill: spillFrame(st.keeper),
    cannot: st.keeper.cannot,
    onStation: st.reported,
    ...(st.late ? { lateS: st.late } : {}),
    ...(st.gainKn !== undefined ? { gainKn: st.gainKn } : {}),
  };
}

function boardFrame(world: World): BoardFrame | null {
  const b = world.board;
  if (!b) return null;
  const inHand = trialInHand(world);
  return {
    day: b.day, part: b.part, partName: PARTS[b.part]?.name ?? "", wind: b.wind, rendezvous: { ...b.rendezvous },
    stations: b.stations.map((s) => {
      const best = bestResult(b.results.filter((r) => r.trial === s.id));
      const p = stationPoint(world, s.exercise);
      const before = b.progress.tasks[s.id];
      const done = before?.accomplished ? before : null;
      return {
        id: s.id, title: s.title, at: { x: p.x, y: p.y },
        state: inHand?.trial === s.id ? "in hand" as const : best ? "done today" as const : done ? "done" as const : "remaining" as const,
        grade: best?.grade ?? done?.grade ?? null, par: s.exercise.par, limit: s.exercise.limit,
      };
    }),
    results: structuredClone(b.results),
    passage: b.passage.map((p) => p.object),
    orders: boardOrders(world, accomplishedTasks(b.progress)),
    ended: b.ended !== null,
    letters: structuredClone(b.letters),
  };
}

function exerciseFrame(world: World): ExerciseFrame | null {
  const ex = world.exercise;
  if (!ex) return null;
  const at = (id: string): Pt => {
    const o = world.objects.find((x) => x.id === id);
    return o ? { x: o.x, y: o.y } : { x: 0, y: 0 };
  };
  const next = perceive(world).trial?.next;
  const base = {
    trial: ex.trial, title: ex.title, par: ex.par, limit: ex.limit, orders: trialOrders(world),
    result: ex.result ? structuredClone(ex.result) : null,
    next: next ? `${next.name}${next.side ? ` to ${next.side}` : ""}` : null,
  };
  const p = ex.progress;
  const startT = p.started ? p.startT : null;
  const elapsed = startT === null ? null : (p.finishT ?? world.t) - startT;
  const total = p.finished && startT !== null ? p.finishT! - startT + p.penalties : null;
  if (ex.kind === "board") {
    const b = ex.boarding, line: [Pt, Pt] = [at(b.start[0]), at(b.start[1])];
    return {
      ...base, kind: "board", start: line, finish: null, legs: [], clearance: 0,
      path: [{ x: (line[0].x + line[1].x) / 2, y: (line[0].y + line[1].y) / 2 }, at(b.vessel)],
      station: null,
      boarding: { vessel: b.vessel, fast: ex.progress.fast, taken: ex.progress.taken },
      progress: { started: p.started, leg: 0, elapsed, penalties: p.penalties, finished: p.finished, total, splits: [], held: null },
    };
  }
  if (ex.kind === "engage") {
    const g = ex.engage, ep = ex.progress, line: [Pt, Pt] = [at(g.start[0]), at(g.start[1])];
    const enemy = world.ships.find((v) => v.id === g.enemy)?.ship;
    return {
      ...base, kind: "engage", start: line, finish: null, legs: [], clearance: 0,
      path: enemy ? [{ x: (line[0].x + line[1].x) / 2, y: (line[0].y + line[1].y) / 2 }, { x: enemy.x, y: enemy.y }] : [],
      station: null,
      engage: { enemy: g.enemy, foul: g.foul, fouls: ep.fouls, menOut: ep.menOut, gunsOut: ep.gunsOut, herMen: ep.herMen, herGuns: ep.herGuns, powderUsed: ep.powderUsed },
      progress: { started: p.started, leg: 0, elapsed, penalties: p.penalties, finished: p.finished, total, splits: [], held: null },
    };
  }
  if (ex.kind === "station") {
    const line: [Pt, Pt] | null = ex.station.start ? [at(ex.station.start[0]), at(ex.station.start[1])] : null;
    return {
      ...base, kind: "station", start: line, finish: null, legs: [], clearance: 0,
      path: line ? [{ x: (line[0].x + line[1].x) / 2, y: (line[0].y + line[1].y) / 2 }, at(ex.station.object)] : [],
      station: { at: at(ex.station.object), within: ex.station.within, hold: ex.station.hold, maxSpeed: ex.station.maxSpeed },
      progress: { started: p.started, leg: 0, elapsed, penalties: p.penalties, finished: p.finished, total, splits: [], held: ex.progress.heldFor },
    };
  }
  // The pilotage trial (the-coast.md, CS12): the berth drawn as a station's ring, named.
  if (ex.kind === "pilotage") {
    const b = ex.pilotage.berth, at0 = { x: b.x, y: b.y };
    return {
      ...base, kind: "pilotage", start: null, finish: null, legs: [], clearance: 0, path: [],
      station: { at: at0, within: ex.pilotage.within, hold: 0, maxSpeed: 0 }, berth: b.name,
      progress: { started: p.started, leg: 0, elapsed, penalties: p.penalties, finished: p.finished, total, splits: [], held: null },
    };
  }
  if (ex.kind === "mark") {
    const mp = ex.progress, leg = markStation(ex.mark, world.objects, world.wind.meanDir);
    const station = leg.kind === "heave-to" ? leg.point : at(ex.mark.target);
    return {
      ...base, kind: "mark", start: null, finish: null, legs: [], clearance: 0, path: [station, at(ex.mark.target)], station: null,
      mark: { target: ex.mark.target, at: at(ex.mark.target), station, range: ex.mark.range, nearest: ex.mark.minRange, fired: mp.fired, near: mp.near, hits: mp.hits, canvas: mp.canvas, cask: mp.cask, parHits: ex.parHits, effective: mp.effective, outline: { ...EFFECTIVE }, pass: MARK_PASS },
      progress: { started: p.started, leg: 0, elapsed, penalties: p.penalties, finished: p.finished, total, splits: [], held: null },
    };
  }
  if (ex.kind === "lead") {
    const lp = ex.progress;
    return {
      ...base, kind: "lead", start: null, finish: null, legs: [], clearance: 0, path: [], station: null,
      leading: {
        boat: ex.leading.boat, mark: at(ex.leading.mark), wake: lp.wake.map((q) => ({ ...q })), turns: lp.turns.map((q) => ({ ...q })),
        station: { ...STATION }, onStation: lp.onStation, led: lp.led, offStation: lp.offStation,
        blows: lp.blows, signals: lp.signals.length, answered: lp.signals.filter((x) => x.answered !== null).length,
      },
      progress: { started: p.started, leg: 0, elapsed, penalties: p.penalties, finished: p.finished, total, splits: [], held: null },
    };
  }
  const c = ex.course;
  return {
    ...base, kind: "course",
    start: [at(c.start[0]), at(c.start[1])],
    finish: [at(c.finish[0]), at(c.finish[1])],
    legs: c.legs.map((l, i) => l.kind === "mark"
      ? { kind: "mark" as const, id: l.mark, at: at(l.mark), side: l.side, ray: legRay(c, world.objects, i) }
      : { kind: "gate" as const, ends: [at(l.ends[0]), at(l.ends[1])] as [Pt, Pt] }),
    path: Array.from({ length: c.legs.length + 2 }, (_, k) => waypoint(c, world.objects, k - 1)),
    clearance: c.clearance,
    station: null,
    progress: {
      started: p.started, leg: ex.progress.leg, elapsed, penalties: p.penalties, finished: p.finished, total,
      splits: ex.progress.splits.map((x) => ({ ...x })), held: null,
    },
  };
}

/** For a course order with a distance: how far the log has run so far, for UAT in the god view. */
function runSoFar(spec: OrderSpec, metres: number): string {
  if ((spec.kind !== "steer" && spec.kind !== "full-and-by" && spec.kind !== "keep-on") || spec.distanceNm === undefined) return "";
  const run = metres / NAUTICAL_MILE;
  return run === 0 ? " (0 run)" : ` (${distanceWords(run < 1 ? Math.round(run * 100) / 100 : run)} run)`;
}

/**
 * The master's reckoning of the least water in the circle (`swingRoom`), worked out again once a game minute or when
 * the anchor moves or the cable is veered or hove a metre: it reads the chart some two hundred times.
 */
const LOW_WATER = new WeakMap<AnchorState, { key: string; low: NonNullable<AnchorFrame["low"]> }>();

function lowWater(world: World, v: Vessel, a: AnchorState): NonNullable<AnchorFrame["low"]> {
  const key = `${Math.floor(world.t / 60)}|${Math.round(a.at!.x)}|${Math.round(a.at!.y)}|${Math.round(a.out)}`, kept = LOW_WATER.get(a);
  if (kept && kept.key === key) return kept.low;
  const r = swingRoom(world, v, a);
  const low = { least: r.least, at: { ...r.at }, lowAt: r.lowAt, ...(r.least < draughtOf(v) ? { touches: true as const } : {}) };
  LOW_WATER.set(a, { key, low });
  return low;
}

/** Her anchors in use (anchoring.md, A11): any down, weighing, laid out, or slipped with its buoy. */
function anchorFrames(world: World, v: Vessel): Pick<ShipFrame, "anchors"> {
  const used = tackleOf(v).filter((a) => a.where === "down" || a.where === "weighing" || a.where === "laying-out" || a.buoy);
  if (!used.length) return {};
  return { anchors: used.map((a): AnchorFrame => {
    const down = a.where === "down" && a.at;
    const vertical = down ? Math.max(0, depthAt(world, a.at!)) + HAWSE_HEIGHT : 0;
    const w = a.work;
    return {
      id: a.id, name: anchorName(a.id).replace(/^the /, ""), where: a.where,
      ...(a.at ? { at: { ...a.at } } : {}),
      ...(down || a.where === "weighing" ? { from: leadOf(v, a), out: a.out ?? 0, tension: a.mean ?? 0, strength: cableStrengthNow(v, a) } : {}),
      ...(down ? { bitten: !!a.bitten, dragging: !!a.dragging, radius: Math.sqrt(Math.max(0, (a.out ?? 0) ** 2 - vertical ** 2)) + v.cls.hull.lwl / 2 } : {}),
      ...(down && world.coast ? { low: lowWater(world, v, a) } : {}),
      ...(a.dragging && a.slid ? { slid: a.slid, ...(a.dragFrom ? { dragFrom: { ...a.dragFrom } } : {}) } : {}),
      ...(a.foul ? { foul: true as const } : {}),
      ...(a.buoy ? { buoy: { ...a.buoy } } : {}),
      ...(a.spring ? { spring: { from: quarterOf(v, a.spring.side), ...(a.spring.rigUntil !== undefined && world.t < a.spring.rigUntil ? { rigging: true as const } : {}) } } : {}),
      ...(w?.kind === "lay-out" ? { to: { ...w.to } } : {}),
      ...(w ? { work: w.kind } : {}),
    };
  }) };
}

/** Ships that touch and what holds them (B4), when there is any of it. */
function closeFrame(world: World): Pick<Frame, "close"> {
  if (!world.boarding) return {};
  const ship = (id: string) => world.ships.find((v) => v.id === id), at = (id: string, x: number, y: number) => bodyToWorld(ship(id)!.ship, x, y);
  const touches = touching(world).filter((x) => ship(x.a) && ship(x.b)).map((x) => ({ a: x.a, b: x.b, at: at(x.a, x.onA.x, x.onA.y), since: x.since }));
  const bowsprits = across(world).map((x) => {
    const own = ship(x.of)!, spar = sparsOf(own.cls, own.ship.sectionsLost)!;
    return { of: x.of, over: x.over, from: at(x.of, spar.from, 0), to: at(x.of, spar.end, 0), enters: at(x.over, x.enters.x, x.enters.y), place: x.enters.place, bridge: x.bridge, above: x.above, ...(x.against ? { against: x.against } : {}) };
  });
  const holds = (world.holds?.list ?? []).flatMap((h) => {
    const ends = endsOf(world, h);
    if (!ends) return [];
    const mast = h.press?.mast ?? h.mast;
    return [{ kind: h.kind, by: h.a, other: h.b, from: ends[0], to: ends[1], strain: h.strain, peak: h.peak, ...(!h.press || h.press.hooked ? { strength: h.strength } : {}), ...(mast ? { mast } : {}), ...(h.press ? { aside: h.press.aside } : {}) }];
  });
  const work = (world.holds?.work ?? []).filter((w) => ship(w.by)).map((w) => ({ by: w.by, other: w.other, what: w.what, left: Math.max(0, w.next - world.t), at: w.at.map((p) => at(w.by, p.x, p.y)) }));
  const hurt = Object.entries(world.solids?.hurt ?? {}).filter(([id, h]) => ship(id) && (h.bulwarks.length || h.chains.length || Object.keys(h.shrouds ?? {}).length))
    .map(([id, h]) => ({ ship: id, bulwarks: h.bulwarks.length, chains: h.chains.map((c) => `${c.mast} ${c.side}`), shrouds: { ...h.shrouds } }));
  return touches.length || bowsprits.length || holds.length || work.length || hurt.length ? { close: { touching: touches, bowsprits, holds, work, hurt } } : {};
}

/** The tow lines (towing.md): each from the tower's stern to the tow's bow. */
function towFrames(world: World): TowFrame[] {
  return (world.tows ?? []).flatMap((t) => {
    const by = world.ships.find((v) => v.id === t.by), towed = world.ships.find((v) => v.id === t.towed);
    if (!by || !towed) return [];
    return [{ by: t.by, towed: t.towed, from: endOf(by, "stern"), to: endOf(towed, "bow"), tension: t.tension, strength: t.strength, ...(t.passing !== undefined ? { passing: true as const } : {}) }];
  });
}
