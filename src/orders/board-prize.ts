/**
 * Boarding a struck vessel from the ship (the-convoy-orders.md, 4): possession without the boat.
 *
 * - "Lay her aboard" a struck vessel of the convoy is the master's work as for the hoy: his alongside work
 *   (crew/alongside.ts) is not changed. It is given her as a sea object would be (`boardingQuarry`): her
 *   place, heading, way and breadth, read from her ship each step.
 * - Alongside her (the grapnels' reach, abreast, nearly her speed and heading: grapnels.ts `alongsideOf`),
 *   the first lieutenant grapples without being asked. The lines across and hauled taut take GRAPPLE's
 *   times; then she is lashed, her ship held to ours after each step as a boat on her boat rope is.
 * - Lashed, a prize crew goes across under Mr Lisle (GRAPPLE.board): three to a small merchant, five else (`prizeCrewFor`). She is taken under our own
 *   colours only, by the convoy's `PrizeBoarded` (convoy.ts): under any other the first lieutenant asks for
 *   ours once, and she waits. Taken, the lines are cast off and she lies clear under her prize crew.
 * - If she draws out of reach before she is lashed, the men leave off after two throws, as at the hoy, and
 *   begin again when the master has her alongside.
 * No chance is drawn.
 */
import * as Maths from "../core/maths.ts";
import { spokenName } from "./known.ts";
import type { SeaObject } from "../objects/objects.ts";
import type { ShipClass } from "../ship/types.ts";
import { bodyToWorld, worldToBody } from "../ship/outline.ts";
import { alongsideOf, GRAPPLE, outOfReach } from "./grapnels.ts";
import { colours, nationOf } from "./colours.ts";
import { offerColoursToTakeHer } from "./officers.ts";
import { openEnemy } from "./laying-on.ts";
import type { GameEvent } from "./types.ts";
import { issueOrder } from "./orders.ts";
import { prizeCrewFor, shipPrizeOfficer } from "./boats.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { bodyOf, ours, type Vessel, type World } from "./world.ts";

/** Cast off, she is ours to keep clear of until she lies this far off (m) or this long has passed (s). */
const CLEAR_AT = 185, CLEAR_FOR = 120;

export interface PrizeBoarding {
  /** The struck vessel being boarded. */
  target: string;
  /** "clear": cast off, still meant by our officers (no cry of "close aboard") until she lies a cable off or two minutes pass. */
  phase: "throwing" | "hauling" | "fast" | "across" | "clear";
  /** When the phase in hand ends (s). */
  next: number;
  /** Throws running that could not be made, she being out of reach. */
  out: number;
  /** Where she lies lashed, in our body axes, and her heading off ours. */
  lashed: { x: number; y: number; dh: number } | null;
  /** The first lieutenant has asked for our colours before she is taken. */
  asked?: boolean;
}

/** A vessel of the convoy that has struck and is not yet taken. */
export function struckVessel(world: World, id: string): Vessel | undefined {
  const cv = world.convoy?.vessels.find((x) => x.id === id);
  return cv?.state === "struck" ? world.ships.find((v) => v.id === id) : undefined;
}

/**
 * What the master lays aboard, as a sea object: a sea object of the world, or a struck vessel (or the one
 * being boarded) seen as one, lashed once she is made fast.
 */
export function boardingQuarry(world: World, id: string): SeaObject | undefined {
  const o = world.objects.find((x) => x.id === id);
  if (o) return o;
  const b = world.boardPrize?.target === id ? world.boardPrize : null;
  // An enemy who still fights, in the level where she may be laid aboard; and we, when it is she who lays us aboard (laying-on.ts).
  const v = struckVessel(world, id) ?? (b ? world.ships.find((x) => x.id === id) : undefined) ?? openEnemy(world, id);
  if (!v) return undefined;
  const lashed = !!b?.lashed, way = Math.max(0, v.ship.u);
  return {
    id: v.id, name: v.ship.name, kind: "hoy", x: v.ship.x, y: v.ship.y, heading: v.ship.heading, footprint: bodyOf(v).footprint,
    height: 10, moored: false, aliases: [], motion: { state: lashed ? "lashed" : "under way", course: v.ship.heading, speed: way, target: way },
  };
}

/** Her course off the wind while she is laid aboard (deg). */
export const STEADY_OFF_WIND = 150;

/**
 * The little sail a struck vessel is hailed to keep while she is laid aboard (ticket T20): a lugger's fore lug
 * and mizzen; a square-rigger's close-reefed topsails; any other, the least canvas on her ladder short of bare poles.
 */
export function steadySail(cls: ShipClass): string {
  if ("fore lug and mizzen" in cls.presets) return "fore lug and mizzen";
  if ("close-reefed topsails" in cls.presets) return "close-reefed topsails";
  const ladder = cls.sailLadder.filter((p) => p !== "bare poles" && p in cls.presets);
  return ladder[ladder.length - 1] ?? Object.keys(cls.presets)[0]!;
}

/**
 * Laying a struck vessel aboard, the first lieutenant hails her to keep the wind on her quarter under a
 * little sail, on the course nearer ours: lying at bare poles her head wanders and she has no way, and
 * the master cannot close a vessel with neither a course nor way on her. Under way she is his hoy. The
 * course is returned for the words.
 */
export function hailToSteady(world: World, v: Vessel): number {
  const course = steadyCourse(world);
  issueOrder(world, { kind: "make-sail", preset: steadySail(v.cls) }, v);
  issueOrder(world, { kind: "steer", heading: course }, v);
  return course;
}

/** The course a struck vessel is hailed to steer: the wind on her quarter, on the side nearer our heading. */
export function steadyCourse(world: World): number {
  const w = world.wind.meanDir, own = ours(world).ship.heading;
  const turn = (a: number) => Math.abs(((a - own) % 360 + 540) % 360 - 180);
  const a = (w + STEADY_OFF_WIND) % 360, b = (w - STEADY_OFF_WIND + 360) % 360;
  return Math.round(turn(a) <= turn(b) ? a : b) % 360;
}

const ev = (world: World, type: string, significance: GameEvent["significance"], data: Record<string, unknown>): GameEvent => ({ t: world.t, type, significance, data });

/** One step of boarding a struck vessel from the ship: begun when the master has her alongside. */
export function stepBoardPrize(world: World): GameEvent[] {
  const me = ours(world), t = world.t;
  let b = world.boardPrize;
  if (!b) {
    const task = me.crew.task;
    if (task?.kind !== "alongside" || !struckVessel(world, task.vessel)) return [];
    const o = boardingQuarry(world, task.vessel)!, a = alongsideOf(world, o);
    if (a.gap > GRAPPLE.reach || !a.abreast || a.relKn > GRAPPLE.maxRelKn || a.angle > GRAPPLE.maxAngle) return [];
    b = world.boardPrize = { target: o.id, phase: "throwing", next: t + 2 * GRAPPLE.throwEvery, out: 0, lashed: null };
    return [ev(world, "PrizeGrapnels", 1, { vessel: o.id, name: o.name })];
  }
  const v = world.ships.find((x) => x.id === b!.target);
  const cv = world.convoy?.vessels.find((x) => x.id === b!.target);
  if (!v || !cv) { world.boardPrize = null; return []; }
  if (b.phase === "throwing" || b.phase === "hauling") {
    const a = alongsideOf(world, boardingQuarry(world, v.id)!);
    const out = outOfReach(a);
    if (out && t >= b.next - GRAPPLE.throwEvery) {
      b.out++;
      b.next = t + 2 * GRAPPLE.throwEvery;
      if (b.out >= GRAPPLE.giveUpAfter) { world.boardPrize = null; return [ev(world, "GrapnelsGivenUp", 2, { object: v.id, why: out })]; }
      return [];
    }
    if (t < b.next) return [];
    if (b.phase === "throwing") { b.phase = "hauling"; b.next = t + GRAPPLE.haul; return []; }
    const at = worldToBody(me.ship, v.ship);
    b.lashed = { x: at.x, y: at.y, dh: v.ship.heading - me.ship.heading };
    b.phase = "fast";
    b.next = t + GRAPPLE.board;
    return [ev(world, "PrizeFast", 2, { vessel: v.id, name: v.ship.name, men: prizeCrewFor(v.cls), officer: shipPrizeOfficer(world) })];
  }
  if (b.phase === "fast") {
    if (t < b.next) return [];
    // Taken under our own colours only: she struck to a King's ship.
    if (colours(me) !== nationOf(me)) {
      if (b.asked) return [];
      b.asked = true;
      const asked = offerColoursToTakeHer(world, spokenName(world, v.id) ?? v.ship.name);
      return asked ? [asked] : [];
    }
    b.phase = "across";
    return [ev(world, "PrizeBoarded", 0, { vessel: v.id, men: prizeCrewFor(v.cls), officer: shipPrizeOfficer(world), fromShip: true })];
  }
  if (b.phase === "clear") {
    if (t >= b.next || Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y) > CLEAR_AT) world.boardPrize = null;
    return [];
  }
  // Across and taken (convoy.ts marks her so on PrizeBoarded): cast off. Her prize crew take in her sail and lie to.
  if (cv.state !== "taken") return [];
  Object.assign(b, { phase: "clear", next: t + CLEAR_FOR, lashed: null });
  issueOrder(world, { kind: "make-sail", preset: "bare poles" }, v);
  // Her prize master looks about him afresh, and gives again what he was signalled to do: what he ordered while she lay lashed was never sailed (prizes.ts).
  if (v.prize) { v.prize.doing = undefined; v.prize.next = world.t; }
  return [ev(world, "PrizeCastOff", 1, { vessel: v.id, name: v.ship.name })];
}

/** A vessel lashed alongside keeps her place: called after the ships have moved. */
export function holdPrize(world: World): void {
  const b = world.boardPrize;
  if (!b?.lashed) return;
  const me = ours(world), v = world.ships.find((x) => x.id === b.target);
  if (!v) return;
  const p = bodyToWorld(me.ship, b.lashed.x, b.lashed.y);
  Object.assign(v.ship, { x: p.x, y: p.y, heading: (me.ship.heading + b.lashed.dh + 360) % 360, u: me.ship.u, v: me.ship.v, r: me.ship.r });
}
