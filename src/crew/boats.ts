/**
 * The boats a ship carries, and the evolutions of hoisting one out and in
 * (docs/design/the-boat-ahead.md, model 2; docs/references/ships-boats.md, section 4).
 *
 * The boats are stowed on the booms, amidships between the fore and main masts. One is hoisted
 * out with tackles from the fore and main yard-arms (the yard tackles) and from the stays between
 * the masts (the stay tackles): cleared away, hooked on, swayed up clear of the chocks she sits
 * in, swayed out over the side, lowered and unhooked, then manned. Hoisting in is the same in
 * reverse, from the boat lying alongside. Only one boat is in the tackles at a time.
 *
 * A stage's time is its figure for an average crew in smooth water, shortened by training and
 * stretched by the sea. All the figures are the research's estimates: no period source times
 * the evolution.
 *
 * The moment of danger is the boat in the water alongside with a tackle on her: as she is
 * lowered and unhooked, and as she is hooked on again. With way on the ship, or in a sea, she
 * may be stove (her planking broken in) against the side, on the world's seeded dice.
 *
 * A boat at davits (T35: the Albatross's cutters at the quarter davits, her jolly boat at a stern davit)
 * hangs ready: she is lowered by the davit tackles and unhooked, then manned, about 3 minutes; hoisted in,
 * she is hooked on, hoisted up to the davits and secured, about 2½ (ships-boats.md, section 6). Ten or a
 * dozen men work her, not the forty of a hoisting from the booms; still one boat is worked at a time.
 *
 * This module is the evolution only. Putting the boat in the world as a vessel when she takes
 * the water, and taking her out of it, is the orders layer's work.
 */
import type { Rng } from "../core/rng.ts";
import { handlingModifiers } from "../sailing/modifiers.ts";
import { AVERAGE_CREW, type BoatStowage, type CrewSkill, type ShipClass } from "../ship/types.ts";
import { beaufortForce } from "../weather/beaufort.ts";

/**
 * Where a boat is: stowed, or stowed and cleared away ready to hoist out (T37), in the tackles going out or
 * coming in, in the water, or stove. While she is being cleared away she is still "stowed".
 */
export type BoatStage = "stowed" | "cleared away" | "hoisting out" | "afloat" | "hoisting in" | "stove";

/** Still aboard, on the booms or at the davits, cleared away or not. */
export const aboard = (b: BoatState | undefined): boolean => b?.stage === "stowed" || b?.stage === "cleared away";

export interface BoatState {
  stage: BoatStage;
  /** Where she is stowed, from her class: the stages of hoisting her out and in are that stowage's. */
  stowage: BoatStowage;
  /** The vessel class she sails as once afloat. A boat without one is not in use. */
  vessel?: string;
  /**
   * Readied (T113 part 5): cleared away with her crew mustered at the side, armed, and her officer named. She is
   * manned in READIED_MANNING of the time. Cleared when she is manned, stowed again or stove.
   */
  readied?: true;
}

/** A readied boat's crew are at the side, armed: manning her takes this share of the time (T113 part 5; ESTIMATE). */
export const READIED_MANNING = 0.25;

/** A stage's seconds for this boat: manning a readied boat is quicker. */
const secondsOf = (boat: BoatState | undefined, s: StageSpec): number => (s.stage === "man the boat" && boat?.readied ? s.seconds * READIED_MANNING : s.seconds);
/** The seconds of these stages from `step` on, less `done`, for this boat. */
const secondsLeft = (boat: BoatState | undefined, stages: readonly StageSpec[], step: number, done: number): number =>
  stages.slice(step).reduce((sum, s) => sum + secondsOf(boat, s), 0) - done;

/** Clearing away (T37) is the first stage of hoisting out, done in advance and left so. */
export type BoatWorkKind = "hoist-out" | "hoist-in" | "clear-away";

export interface BoatWork {
  boat: string;
  kind: BoatWorkKind;
  /** The stage in hand: an index into the stages of her stowage (stagesOf). */
  step: number;
  /** Work done in that stage, in seconds of an average crew's work in smooth water. */
  done: number;
  /** How many seconds each such second is taking, for this crew in this wind. */
  scale: number;
  /** The stage in hand has been reported. */
  announced: boolean;
  /**
   * When the hands hook on to a boat being hoisted in: "way-off", only once the ship has no more than
   * SAFE_WAY on her, with everything ready meanwhile; "now" or unset, as soon as they are ready, whatever
   * way is on (recovering-the-boat.md).
   */
  hookOn?: "way-off" | "now";
  /** Ready to hook on and waiting for the way to come off: it has been said. */
  held?: boolean;
  /** When it was ordered (s), so that a belay can tell the last order given (T113). */
  at?: number;
  /** A hoisting out belayed after the swaying up (T113): she is lowered back into her chocks and left cleared away, not griped down. */
  ends?: "cleared away";
}

/** A boat waiting her turn at the tackles: to be hoisted out (and towed), or with `clear` only cleared away; `at`, when it was ordered. */
export interface Waiting { boat: string; tow?: true; clear?: true; at?: number; /** Her turn has come and another lies on the boat rope: told, and she waits on for it. */ rope?: true; /** For an errand of her own: one lying at the boat rope with nothing to wait there for is veered astern for her. */ room?: true }

/** What a boat is to go in for when she is ready, the party and the place by their ids. `light`: not till the light on the shore has been seen, as was ordered at `at`. */
export interface LandAfter { boat: string; how: "land" | "take-off"; party: string; place: string; light?: true; at?: number }

export interface BoatsState {
  /** Every boat she carries, by its id in her class. */
  boats: Record<string, BoatState>;
  /** The carronade is in the launch's bow (orders/boat-guns.ts), and when she is ready there. */
  carronade?: { ready: number };
  /** The evolution in hand, if any. */
  work: BoatWork | null;
  /** Hoisted out to take possession of a struck vessel: when manned she goes to her (orders/boats.ts). */
  sendTo?: { boat: string; vessel: string; then?: string[] } | null;
  /**
   * Hoisted out to land people or take them off (night-and-boats.md, NB16; T89 item 5): when manned she is sent on the
   * errand (orders/boats.ts). One for each boat (2026-12-31: one was kept for them all, and the cutter's order was lost to the jolly boat's). Read by `landAfterOf`.
   */
  landAfter?: LandAfter[];
  /** Boats just veered astern, each to let another in to the side, or the ship being under way, to be told of (boat-officer.ts, clearRope). */
  veered?: { boat: string; room?: string; /** Her work done under way: dropped astern, or hoisted in to her davits. */ done?: "astern" | "hoisted" }[];
  /** Hoisted out to be towed astern (T36): when rigged she is veered astern on her painter (orders/boats.ts). */
  towOut?: string | null;
  /**
   * The boat whose turn comes when the work in hand is done: to be hoisted out (T58: "tow the cutter and jolly boat behind us"; `tow`, to be
   * towed astern), or with `clear` only cleared away ("ready the cutter and jolly boat", the user's UAT, 2026-12-29).
   */
  next?: Waiting | null;
  /** Those whose turns come after hers, in their order (T289: all three of a sloop's boats); absent with none. Read by `waiting` and `waitsFor`. */
  after?: Waiting[];
  /** A boat coming back, to be hoisted in as soon as she lies alongside (orders/boats.ts, hoistWaiting). */
  hoistWhenIn?: string;
  /** Others to be hoisted in likewise, as each comes to lie alongside (T289); absent with none. Read by `toHoistIn`. */
  hoistAfter?: string[];
  /** The same, to be veered astern on her painter when she comes (T247). */
  towWhenIn?: string;
  /** And those to be veered after her. */
  towAfter?: string[];
  /**
   * People for the shore put down into a boat that lies alongside, before she is sent (orders/seats.ts): the boat and the party, the seconds of their getting in
   * that were done at `at`, and whether they are going down into her (1), coming up out of her (-1) or sit in her (0). They are the ship's till she shoves off.
   */
  seats?: { boat: string; party: string; done: number; at: number; going: 1 | 0 | -1 };
  /** The same ordered of a boat not yet alongside: they go down into her as soon as she is. */
  seatAfter?: { boat: string; party: string };
  /** The boat last sent in with her crew alone, before the four might go (before-light.ts): "send her in again" is the same again, till the passengers are ordered into her. */
  alone?: string;
  /** When each boat was last given an order (game time), for a belay of the last. */
  ordered?: Record<string, number>;
  /** The four and each boat (orders/seats.ts): made ready by the captain's order (`at`), and he is to be asked whether they go down into her; or he has said no, for this trip of hers. */
  fourAsk?: Record<string, { at: number; is: "ready" | "no" }>;
  /** How often the captain has said no: after two he is not asked till their light shows, when it is counted anew. */
  fourNoes?: number;
  /** When he last said it (game time). */
  fourNoAt?: number;
  fourLight?: true;
  /** Boats come free with men on the beach yet and no order (orders/boat-free.ts): the captain is to be asked of each, once. */
  free?: string[];
  /** Boats that the captain has ordered kept alongside: nobody asks to send them in (T313). */
  keptBack?: string[];
  /** Boats that the captain has called back from their work on the beach (T313): when he did, and since when each has lain idle. Any other order of her ends it (orders/seats.ts). */
  calledBack?: Record<string, { at: number; idle?: number }>;
  /** Since when each boat has lain alongside, manned, with no orders and men on the beach (orders/seats.ts). */
  lain?: Record<string, number>;
  /** Boats dry on the sand at the side whose people have come up out of them, with shot coming (orders/dry-boat.ts): since when, whether they were missed from their stations, and when they will be in her again, once they are going down. */
  crewOut?: Record<string, { at: number; party?: true; back?: number; /** Why they go down: the gun has left off or is knocked out, or she is wanted. */ why?: "quiet" | "silenced" | "wanted" }>;
  /** Those whose people sit in them there by the captain's word. */
  sitsByWord?: string[];
  /** What the captain has ordered of a boat on the dry sand, done when she floats: what it wants of her (orders/boat-errand.ts, `BoatWant`), and the order (orders/directive.ts, `DeckIntent`). */
  whenAfloat?: Record<string, { want: string; order: object; /** It waited for the water, and not only for her people. */ dry?: true }>;
  /** What the jolly boat is to do when she is home from the work she was at, or when the boat with the passengers is away (orders/boat-errand.ts). */
  later?: Later;
  /** The same of another boat at such work (T289): read both by `laterOf`. */
  laterToo?: Later;
}

interface StageSpec {
  stage: string;
  /** Seconds for an average crew in smooth water. */
  seconds: number;
}

/** Hoisting out from the booms, to the boat manned and under sail: about 8 minutes. */
export const HOIST_OUT: readonly StageSpec[] = [
  { stage: "clear away", seconds: 180 }, // gripes and cover off, men aloft, tackles up, yards secured
  { stage: "hook on", seconds: 40 },
  { stage: "sway up", seconds: 40 }, // clear of the chocks and the hammock nettings
  { stage: "sway out", seconds: 60 }, // the stay tackles eased, the yard tackles taking her
  { stage: "lower", seconds: 45 }, // to the water, and unhooked, the after tackle first
  { stage: "man the boat", seconds: 120 }, // crew down the side, rudder shipped, masts stepped
];

/** Hoisting in, from the boat alongside with her masts down: about 4½ minutes. */
export const HOIST_IN: readonly StageSpec[] = [
  { stage: "hook on", seconds: 60 }, // forward first; her crew up the side but the boat-keepers
  { stage: "sway up", seconds: 45 }, // clear of the water and the side
  { stage: "sway in", seconds: 60 },
  { stage: "lower into the chocks", seconds: 90 }, // and the gripes passed
];

/** Lowering from davits, to the boat manned and under sail: about 3 minutes (ships-boats.md, section 6). */
export const LOWER_FROM_DAVITS: readonly StageSpec[] = [
  { stage: "lower", seconds: 75 }, // the falls eased together, the boat-keepers in her, unhooked
  { stage: "man the boat", seconds: 120 }, // as from the booms
];

/**
 * Hoisting in to the davits, from the boat alongside: about 2½ minutes. ESTIMATE: the research gives
 * 150 s in all; the split is ours.
 */
export const HOIST_TO_DAVITS: readonly StageSpec[] = [
  { stage: "hook on", seconds: 45 }, // the falls hooked on, her crew up the side but the boat-keepers
  { stage: "hoist up", seconds: 60 }, // run up to the davit heads
  { stage: "secure at the davits", seconds: 45 }, // the gripes passed, the falls belayed
];

/**
 * Clearing away a boat at davits (T37): the gripes cast off, the falls cleared, the boat-keepers in her.
 * ESTIMATE, as texture: it is the first half minute of LOWER_FROM_DAVITS's lowering, done in advance.
 */
export const DAVIT_CLEAR = 30;

/** The stages of an evolution for a boat so stowed. */
export function stagesOf(kind: BoatWorkKind, stowage: BoatStowage = "booms"): readonly StageSpec[] {
  if (kind === "clear-away") return [{ stage: "clear away", seconds: stowage === "booms" ? HOIST_OUT[0]!.seconds : DAVIT_CLEAR }];
  if (stowage === "booms") return kind === "hoist-out" ? HOIST_OUT : HOIST_IN;
  return kind === "hoist-out" ? LOWER_FROM_DAVITS : HOIST_TO_DAVITS;
}

/** The stages of the evolution in hand. */
const stagesIn = (boats: BoatsState, w: BoatWork) => stagesOf(w.kind, boats.boats[w.boat]?.stowage);

/** The last force in which a boat is hoisted at all. */
const WORST_FORCE = 6;
/** How much longer the work takes by Beaufort force (index 0 to 6). */
const SEA_FACTOR = [1, 1, 1, 1, 1.3, 1.7, 2.5];
/** The chance the sea alone stoves her, hove to, by force. */
const SEA_STOVE = [0, 0, 0, 0, 0, 0.1, 0.35];
/**
 * Under this much way (knots) there is no danger from it. A knot and a half, not a knot: a frigate hove to
 * fore-reaches at a knot or more, and hove to is how a boat is hoisted (recovering-the-boat.md).
 */
export const SAFE_WAY = 1.5;
/** By this much way the chance is WAY_STOVE_AT_RISK; she is liable to be dragged from the tackles. */
const RISKY_WAY = 2;
const WAY_STOVE_AT_RISK = 0.25;
/** At this much way and more the chance is its greatest. */
const RUINOUS_WAY = 4;
const WAY_STOVE_MOST = 0.9;

export type BoatEvent =
  /** A stage of the evolution begins; `begins`, the first stage worked, the evolution with it. */
  | { type: "BoatStage"; boat: string; kind: BoatWorkKind; stage: string; begins?: true }
  /** Hoisting out: she is in the water and unhooked. */
  | { type: "BoatInWater"; boat: string }
  /** Hoisting out is done: she is manned and her masts stepped, lying alongside on her boat rope. */
  | { type: "BoatManned"; boat: string }
  /** Hoisting in: she is hooked on and leaves the water. */
  | { type: "BoatOutOfWater"; boat: string }
  /** Clearing away is done: she is ready to hoist out, from the hook on (T37). */
  | { type: "BoatClearedAway"; boat: string }
  /** Hoisting in is done: she is in her chocks and griped down. */
  | { type: "BoatStowed"; boat: string }
  /** She was stove against the side, by the ship's way or by the sea. */
  | { type: "BoatStove"; boat: string; cause: "way" | "sea" }
  /** Hoisting in: all is ready to hook on, and the hands wait for the way to come off the ship. Said once. */
  | { type: "BoatHeld"; boat: string };

export type BoatAnswer =
  /** Begun; about how long it will take as things are (s). */
  | { ok: true; seconds: number }
  | { ok: false; why: "no such boat" | "not in use" | "stove" | "in hand" | "not stowed" | "not afloat" | "blowing too hard" | "cleared away" };

/** Her boats, all stowed. A class with none (a boat herself) has an empty list. */
export function createBoats(cls: ShipClass): BoatsState {
  return {
    boats: Object.fromEntries((cls.boats ?? []).map((b): [string, BoatState] => [b.id, { stage: "stowed", stowage: b.stowage ?? "booms", ...(b.vessel ? { vessel: b.vessel } : {}) }])),
    work: null,
  };
}

function seaFactor(windKn: number): number {
  return SEA_FACTOR[Math.min(WORST_FORCE, beaufortForce(windKn))]!;
}

/** Seconds each second of an average crew's smooth-water work takes this crew in this wind. */
function scaleFor(crew: CrewSkill, windKn: number): number {
  return seaFactor(windKn) / handlingModifiers(crew).handling;
}

/** The same, for boat work done outside the hoisting (orders/boat-officer.ts: a boat hauled up from tow and manned, T36). */
export const boatWorkScale = (crew: CrewSkill, windKn: number): number => scaleFor(crew, windKn);

function wayStove(wayKn: number): number {
  const way = Math.abs(wayKn);
  if (way <= SAFE_WAY) return 0;
  if (way <= RISKY_WAY) return (WAY_STOVE_AT_RISK * (way - SAFE_WAY)) / (RISKY_WAY - SAFE_WAY);
  return Math.min(WAY_STOVE_MOST, WAY_STOVE_AT_RISK + ((WAY_STOVE_MOST - WAY_STOVE_AT_RISK) * (way - RISKY_WAY)) / (RUINOUS_WAY - RISKY_WAY));
}

/** Whether it blows too hard to hoist a boat out or in. */
export const tooMuchSeaToHoist = (windKn: number): boolean => beaufortForce(windKn) > WORST_FORCE;

const seaStove = (windKn: number): number => SEA_STOVE[Math.min(WORST_FORCE, beaufortForce(windKn))]!;

/**
 * The chance a boat in the water with a tackle on her is stove against the side: nothing under a
 * knot of way in force 4 or less; rising with the ship's way (ahead or astern) and with the sea.
 */
export function stoveChance(windKn: number, wayKn: number): number {
  return 1 - (1 - seaStove(windKn)) * (1 - wayStove(wayKn));
}

/** Where hoisting her out starts, `cleared` seconds of her clearing away done: from the booms after the clearing away, at davits that much into the lowering. */
function outFrom(boat: BoatState, cleared: number): { step: number; done: number } {
  const davits = boat.stowage !== "booms", done = davits ? Math.min(cleared, DAVIT_CLEAR) : cleared;
  return done >= stagesOf("hoist-out", boat.stowage)[0]!.seconds - 1e-6 ? { step: 1, done: 0 } : { step: 0, done };
}
/** The clearing away done for a boat not in hand (s): all of it, or none. */
const clearedOf = (boat: BoatState): number => (boat.stage === "cleared away" ? stagesOf("clear-away", boat.stowage)[0]!.seconds : 0);

function begin(boats: BoatsState, id: string, kind: BoatWorkKind, windKn: number, crew: CrewSkill): BoatAnswer {
  const boat = boats.boats[id];
  if (!boat) return { ok: false, why: "no such boat" };
  if (!boat.vessel) return { ok: false, why: "not in use" };
  if (boat.stage === "stove") return { ok: false, why: "stove" };
  // Hoisting out a boat being cleared away goes on from where the clearing has got to (T37).
  const clearing = boats.work?.kind === "clear-away" && boats.work.boat === id ? boats.work.done : null;
  if (boats.work && !(kind === "hoist-out" && clearing !== null)) return { ok: false, why: "in hand" };
  if (kind === "clear-away" && boat.stage === "cleared away") return { ok: false, why: "cleared away" };
  if (kind === "clear-away" && boat.stage !== "stowed") return { ok: false, why: "not stowed" };
  if (kind === "hoist-out" && !aboard(boat)) return { ok: false, why: "not stowed" };
  if (kind === "hoist-in" && boat.stage !== "afloat") return { ok: false, why: "not afloat" };
  if (beaufortForce(windKn) > WORST_FORCE) return { ok: false, why: "blowing too hard" };
  const scale = scaleFor(crew, windKn), stages = stagesOf(kind, boat.stowage);
  const { step, done } = kind === "hoist-out" ? outFrom(boat, clearing ?? clearedOf(boat)) : { step: 0, done: 0 };
  strikeOff(boats, id); // her turn has come
  if (kind !== "clear-away") boat.stage = kind === "hoist-out" ? "hoisting out" : "hoisting in";
  boats.work = { boat: id, kind, step, done, scale, announced: false };
  return { ok: true, seconds: secondsLeft(boat, stages, step, done) * scale };
}

/**
 * "Clear away the cutter" (T37): the gripes and cover off, the purchases rigged, her crew told off, so that
 * hoisting her out, when it is ordered, starts from the hook on. She stays aboard, cleared away, until she is
 * hoisted out or secured.
 */
export function startClearAway(boats: BoatsState, id: string, windKn: number, crew: CrewSkill = AVERAGE_CREW): BoatAnswer {
  return begin(boats, id, "clear-away", windKn, crew);
}

/** `waited`: she was only waiting her turn, and is struck off. */
export type SecureAnswer = { ok: true; waited?: true } | { ok: false; why: "no such boat" | "not cleared away" };

/** "Secure the cutter" (T37): a boat cleared away, or being cleared away, is stowed again as she was; one waiting her turn at the tackles has it no longer. */
export function secureBoat(boats: BoatsState, id: string): SecureAnswer {
  const boat = boats.boats[id];
  if (!boat) return { ok: false, why: "no such boat" };
  const clearing = boats.work?.kind === "clear-away" && boats.work.boat === id;
  const waited = !!strikeOff(boats, id);
  if (!clearing && boat.stage !== "cleared away") return waited ? { ok: true, waited } : { ok: false, why: "not cleared away" };
  if (clearing) boats.work = null;
  boat.stage = "stowed";
  delete boat.readied;
  return { ok: true };
}

/** "Hoist out the cutter": begin, or say why not. The ship should be hove to (see stoveChance). */
export function startHoistOut(boats: BoatsState, id: string, windKn: number, crew: CrewSkill = AVERAGE_CREW): BoatAnswer {
  return begin(boats, id, "hoist-out", windKn, crew);
}

/**
 * "Hoist out the jolly boat" while the hands are at another boat (T58): she is hoisted out when that work is done, one
 * boat at a time; and the boat being hoisted in herself, out again once she is secured (the agent's UAT, 2026-12-19). The seconds are to her in the water and manned, with the work in hand and that of the boats before her.
 * Waiting to be cleared away, or to be hoisted out and not towed, she may be given the greater order, and with `anew` any order: she keeps her turn.
 */
export function queueHoistOut(boats: BoatsState, id: string, windKn: number, crew: CrewSkill = AVERAGE_CREW, tow = false, anew = false): BoatAnswer {
  const nx = waitsFor(boats, id), more = nx && (anew || nx.clear || (tow && !nx.tow));
  return queue(boats, id, tow ? { boat: id, tow: true } : { boat: id }, !!more, windKn, crew);
}

/**
 * "Ready the cutter and jolly boat" (the user's UAT, 2026-12-29): the second is cleared away when the hands have done with the first. As queueHoistOut;
 * the seconds are to her cleared away.
 */
export function queueClearAway(boats: BoatsState, id: string, windKn: number, crew: CrewSkill = AVERAGE_CREW): BoatAnswer {
  if (boats.boats[id]?.stage === "cleared away") return { ok: false, why: "cleared away" };
  return queue(boats, id, { boat: id, clear: true }, false, windKn, crew);
}

/** What a boat called home from her work is wanted for when she is there. */
export interface Later { boat: string; then: "tow" | "alongside" | "stowed" | "ashore"; at: number }
export const laterOf = (b: BoatsState, id: string): Later | undefined => (b.later?.boat === id ? b.later : b.laterToo?.boat === id ? b.laterToo : undefined);
/** Set for one boat, or struck out; the other's stands. */
export function setLater(b: BoatsState, id: string, then?: Later["then"], at = 0): void {
  const all = [b.later, b.laterToo].filter((l): l is Later => !!l && l.boat !== id);
  if (then) all.push({ boat: id, then, at });
  if (all[0]) b.later = all[0]; else delete b.later;
  if (all[1]) b.laterToo = all[1]; else delete b.laterToo;
}

/** The boats to be hoisted in as soon as they lie alongside, in the order in which it was said. */
export const toHoistIn = (boats: BoatsState): string[] => [...(boats.hoistWhenIn ? [boats.hoistWhenIn] : []), ...(boats.hoistAfter ?? [])];
export function setHoistIn(boats: BoatsState, all: string[]): void {
  if (all[0]) boats.hoistWhenIn = all[0]; else delete boats.hoistWhenIn;
  if (all.length > 1) boats.hoistAfter = all.slice(1); else delete boats.hoistAfter;
}
/** The boats to be veered astern as soon as they lie alongside with nobody in them, in the order in which it was said. */
export const toVeer = (boats: BoatsState): string[] => [...(boats.towWhenIn ? [boats.towWhenIn] : []), ...(boats.towAfter ?? [])];
export function setToVeer(boats: BoatsState, all: string[]): void {
  if (all[0]) boats.towWhenIn = all[0]; else delete boats.towWhenIn;
  if (all.length > 1) boats.towAfter = all.slice(1); else delete boats.towAfter;
}
/** She is no longer to be veered astern when she comes, and the others are: whether she was. */
export function dropToVeer(boats: BoatsState, id: string): boolean {
  const all = toVeer(boats);
  if (all.includes(id)) setToVeer(boats, all.filter((x) => x !== id));
  return all.includes(id);
}
/** She is no longer to be hoisted in when she comes, and the others are: whether she was. */
export function dropHoistIn(boats: BoatsState, id: string): boolean {
  const all = toHoistIn(boats);
  if (all.includes(id)) setHoistIn(boats, all.filter((x) => x !== id));
  return all.includes(id);
}

/** The boats waiting their turns at the tackles, in their order. */
export const waiting = (boats: BoatsState): Waiting[] => [...(boats.next ? [boats.next] : []), ...(boats.after ?? [])];
/** What a boat waits her turn for, if she does. */
export const waitsFor = (boats: BoatsState, id: string): Waiting | undefined => waiting(boats).find((x) => x.boat === id);
function setWaiting(boats: BoatsState, all: Waiting[]): void {
  boats.next = all[0] ?? null;
  if (all.length > 1) boats.after = all.slice(1); else delete boats.after;
}
/** A boat waiting her turn waits no longer, and the others keep theirs: what she waited for, or undefined. */
export function strikeOff(boats: BoatsState, id: string): Waiting | undefined {
  const was = waitsFor(boats, id);
  if (was) setWaiting(boats, waiting(boats).filter((x) => x !== was));
  return was;
}

/** The boat put to wait her turn, if she can; `more`, in place of the lesser order that she waits for already. */
function queue(boats: BoatsState, id: string, next: Waiting, more: boolean, windKn: number, crew: CrewSkill): BoatAnswer {
  const boat = boats.boats[id], w = boats.work;
  if (!boat) return { ok: false, why: "no such boat" };
  if (!boat.vessel) return { ok: false, why: "not in use" };
  if (boat.stage === "stove") return { ok: false, why: "stove" };
  // Being hoisted in (a hoisting out belayed and swayed back, say), she waits her own turn: out again once secured.
  const again = w?.boat === id && w.kind === "hoist-in";
  const all = waiting(boats), at = all.findIndex((x) => x.boat === id);
  if (!w || (w.boat === id && !again) || (at >= 0 && !more)) return { ok: false, why: "in hand" };
  if (!again && !aboard(boat)) return { ok: false, why: "not stowed" };
  if (beaufortForce(windKn) > WORST_FORCE) return { ok: false, why: "blowing too hard" };
  const own = (x: Waiting): number => {
    const b = boats.boats[x.boat]!, from = x.clear ? { step: 0, done: 0 } : outFrom(b, clearedOf(b));
    return secondsLeft(b, stagesOf(x.clear ? "clear-away" : "hoist-out", b.stowage), from.step, from.done) * scaleFor(crew, windKn);
  };
  const before = at < 0 ? all : all.slice(0, at);
  setWaiting(boats, [...before, next, ...(at < 0 ? [] : all.slice(at + 1))]);
  return { ok: true, seconds: before.reduce((sum, x) => sum + own(x), boatWorkInHand(boats)!.left + own(next)) };
}

/** An average crew's time in smooth water to get a boat out from how she lies aboard, manned (s); `cleared`, as if she were cleared away already. */
export function secondsOut(boats: BoatsState, id: string, cleared = false): number {
  const b = boats.boats[id];
  if (!b) return 0;
  const from = outFrom(b, cleared ? Infinity : clearedOf(b));
  return secondsLeft(b, stagesOf("hoist-out", b.stowage), from.step, from.done);
}

/** "Hoist in the cutter": begin, or say why not. The caller sees that she is alongside. */
export function startHoistIn(boats: BoatsState, id: string, windKn: number, crew: CrewSkill = AVERAGE_CREW): BoatAnswer {
  return begin(boats, id, "hoist-in", windKn, crew);
}

/**
 * When the hands are to hook on to the boat being hoisted in, or lower the boat being hoisted out (BoatWork.hookOn;
 * "lower her now", T147 fault 5). Nothing with no hoisting in hand.
 */
export function hookOnWhen(boats: BoatsState, when: "way-off" | "now"): void {
  if (boats.work?.kind === "hoist-in" || boats.work?.kind === "hoist-out") boats.work.hookOn = when;
}

/** The evolution in hand, for `status`: its stage, and the seconds it has still to run as things are. */
export function boatWorkInHand(boats: BoatsState): { boat: string; kind: BoatWorkKind; stage: string; left: number } | null {
  const w = boats.work;
  if (!w) return null;
  const stages = stagesIn(boats, w);
  const left = secondsLeft(boats.boats[w.boat], stages, w.step, w.done);
  return { boat: w.boat, kind: w.kind, stage: stages[w.step]!.stage, left: left * w.scale };
}

/** The stage whose end is the moment of danger: the boat in the water with a tackle on her. */
const DANGER: Record<BoatWorkKind, string | null> = { "hoist-out": "lower", "hoist-in": "hook on", "clear-away": null };

/**
 * One step of the evolution in hand. `wayKn` is the ship's speed through the water. The dice
 * are thrown once, at the moment of danger, and only if there is any chance she is stove.
 */
export function stepBoats(boats: BoatsState, now: { windKn: number; wayKn: number; crew: CrewSkill }, dt: number, rng: Rng): BoatEvent[] {
  const w = boats.work;
  if (!w) return [];
  const events: BoatEvent[] = [];
  const stages = stagesIn(boats, w), boat = boats.boats[w.boat]!;
  if (!w.announced) {
    w.announced = true;
    events.push({ type: "BoatStage", boat: w.boat, kind: w.kind, stage: stages[w.step]!.stage, begins: true });
  }
  w.scale = scaleFor(now.crew, now.windKn);
  w.done += dt / w.scale;
  const stage = stages[w.step]!;
  if (w.done < secondsOf(boat, stage) - 1e-6) return events;

  if (stage.stage === DANGER[w.kind]) {
    if (w.hookOn === "way-off" && Math.abs(now.wayKn) > SAFE_WAY) {
      // Ready, and waiting for the way to come off her: no dice, and nothing lost when it does.
      w.done = secondsOf(boat, stage);
      if (w.held) return events;
      w.held = true;
      return [...events, { type: "BoatHeld", boat: w.boat }];
    }
    const p = stoveChance(now.windKn, now.wayKn);
    if (p > 0 && rng.chance(p, "boat stove")) {
      boat.stage = "stove";
      delete boat.readied;
      boats.work = null;
      events.push({ type: "BoatStove", boat: w.boat, cause: wayStove(now.wayKn) >= seaStove(now.windKn) ? "way" : "sea" });
      return events;
    }
    events.push({ type: w.kind === "hoist-out" ? "BoatInWater" : "BoatOutOfWater", boat: w.boat });
  }
  w.step++;
  w.done = 0;
  if (w.step < stages.length) {
    events.push({ type: "BoatStage", boat: w.boat, kind: w.kind, stage: stages[w.step]!.stage });
    return events;
  }
  const cleared = w.kind === "clear-away" || w.ends === "cleared away";
  boat.stage = w.kind === "hoist-out" ? "afloat" : cleared ? "cleared away" : "stowed";
  if (boat.stage !== "cleared away") delete boat.readied; // manned, her crew are in her; stowed, they stand down
  boats.work = null;
  events.push({ type: w.kind === "hoist-out" ? "BoatManned" : cleared ? "BoatClearedAway" : "BoatStowed", boat: w.boat });
  return events;
}

/**
 * A boat being hoisted in is wanted for something else (the user's play, 2026-12-29: ordered ashore, and hoisted in "as you ordered"). Hooking on, she is unhooked and lies
 * alongside as she did. Swung clear of the water, she is put back into it, by the hoisting out's stages from where she is, and manned. Null if she is not being hoisted in.
 */
export function turnHoistIn(boats: BoatsState, id: string): "alongside" | "back" | null {
  const w = boats.work;
  if (w?.kind !== "hoist-in" || w.boat !== id) return null;
  const boat = boats.boats[id]!, davits = boat.stowage !== "booms";
  if (w.step === 0) { boats.work = null; boat.stage = "afloat"; return "alongside"; }
  const stage = stagesOf("hoist-in", boat.stowage)[w.step]!, left = 1 - Math.min(1, w.done / stage.seconds);
  // As far down again as she has been run up, or out as far as she has been swayed in.
  const [step, done] = davits ? [0, stage.stage === "hoist up" ? DAVIT_CLEAR + left * (LOWER_FROM_DAVITS[0]!.seconds - DAVIT_CLEAR) : 0] as const
    : stage.stage === "sway up" ? [4, left * HOIST_OUT[4]!.seconds] as const : stage.stage === "sway in" ? [3, left * HOIST_OUT[3]!.seconds] as const : [2, Math.max(0, left - 0.5) * 2 * HOIST_OUT[2]!.seconds] as const;
  boat.stage = "hoisting out";
  boats.work = { boat: id, kind: "hoist-out", step, done, scale: w.scale, announced: true, hookOn: "way-off", ...(w.at !== undefined ? { at: w.at } : {}) };
  return "back";
}

/**
 * What became of a boat whose hoisting out or clearing away was belayed (T113):
 * - "left cleared away": still being cleared away as the first stage of hoisting her out; the clearing goes on, and
 *   she is left cleared away, ready to hoist out;
 * - "in her chocks": hooking on; unhooked, she stays in her chocks, cleared away, at once;
 * - "back into her chocks": swayed up; lowered back into her chocks and left cleared away;
 * - "swayed in": swayed out or lowering from the booms; swayed in again by the hoist-in's stages from where she is,
 *   and stowed;
 * - "up to the davits": lowering from davits; hoisted up again and secured;
 * - "in the water": being manned; the manning stops and she lies alongside, afloat;
 * - "griped down": a boat being cleared away on its own (T37) is stowed again;
 * - "struck off": only boats waiting their turns (queueHoistOut), which are struck off. Any that wait are struck off
 *   with any belay of the boat work (`waited`, those besides `boat`).
 */
export type BoatBelayed = "left cleared away" | "in her chocks" | "back into her chocks" | "swayed in" | "up to the davits" | "in the water" | "griped down" | "struck off";

/** Belay the hoisting out or clearing away in hand, and strike off the boats waiting their turns. Null if there is neither. */
export function belayBoatWork(boats: BoatsState): { boat: string; how: BoatBelayed; waited?: string[] } | null {
  const w = boats.work, [next, ...rest] = waiting(boats).map((x) => x.boat);
  setWaiting(boats, []);
  const also = next ? { waited: [next, ...rest] } : {};
  if (!w || (w.kind !== "hoist-out" && w.kind !== "clear-away")) return next ? { boat: next, how: "struck off", ...(rest.length ? { waited: rest } : {}) } : null;
  const boat = boats.boats[w.boat]!, davits = boat.stowage !== "booms";
  if (w.kind === "clear-away") {
    boats.work = null;
    boat.stage = "stowed";
    delete boat.readied;
    return { boat: w.boat, how: "griped down", ...also };
  }
  const stage = stagesOf("hoist-out", boat.stowage)[w.step]!.stage;
  const back = (step: number, done: number, ends?: "cleared away"): void => {
    boat.stage = "hoisting in";
    boats.work = { boat: w.boat, kind: "hoist-in", step, done: Math.max(0, done), scale: w.scale, announced: true, ...(w.at !== undefined ? { at: w.at } : {}), ...(ends ? { ends } : {}) };
  };
  if (stage === "clear away" || (davits && stage === "lower" && w.done <= DAVIT_CLEAR)) {
    // The clearing away goes on to its end, as a clearing away (at davits, the first half minute of the lowering).
    boat.stage = "stowed";
    boats.work = { ...w, kind: "clear-away", step: 0, announced: true };
    return { boat: w.boat, how: "left cleared away", ...also };
  }
  if (stage === "hook on") {
    boats.work = null;
    boat.stage = "cleared away";
    return { boat: w.boat, how: "in her chocks", ...also };
  }
  if (stage === "sway up") {
    // As far down again as she was swayed up, the gripes not passed.
    back(HOIST_IN.length - 1, HOIST_IN.at(-1)!.seconds - w.done, "cleared away");
    return { boat: w.boat, how: "back into her chocks", ...also };
  }
  if (!davits && stage === "sway out") {
    back(2, HOIST_IN[2]!.seconds - w.done); // swayed in as far as she was swayed out
    return { boat: w.boat, how: "swayed in", ...also };
  }
  if (!davits && stage === "lower") {
    back(1, HOIST_IN[1]!.seconds - w.done); // swayed up as far as she was lowered
    return { boat: w.boat, how: "swayed in", ...also };
  }
  if (davits && stage === "lower") {
    const lowered = (w.done - DAVIT_CLEAR) / (LOWER_FROM_DAVITS[0]!.seconds - DAVIT_CLEAR);
    back(1, HOIST_TO_DAVITS[1]!.seconds * (1 - lowered));
    return { boat: w.boat, how: "up to the davits", ...also };
  }
  // Manning her: she is in the water and unhooked.
  boats.work = null;
  boat.stage = "afloat";
  return { boat: w.boat, how: "in the water", ...also };
}

/** What a boat is to go in for when she is ready; and the boat that is to have the people to be landed. */
export const landAfterOf = (b: BoatsState, id: string): LandAfter | undefined => b.landAfter?.find((l) => l.boat === id);
export const landsAfter = (b: BoatsState): LandAfter | undefined => b.landAfter?.find((l) => l.how === "land");
export function setLandAfter(b: BoatsState, l: LandAfter): void { b.landAfter = [...(b.landAfter ?? []).filter((x) => x.boat !== l.boat), l]; }
/** Left: whether she had such an order. */
export function dropLandAfter(b: BoatsState, id: string): boolean {
  if (!landAfterOf(b, id)) return false;
  b.landAfter = b.landAfter!.filter((l) => l.boat !== id);
  if (!b.landAfter.length) delete b.landAfter;
  return true;
}
