/**
 * Grapnels, boarders and casting off (docs/design/the-hoy.md, model 3; research in
 * docs/references/hulk-drift-and-boarding.md and boarding-under-way.md).
 *
 * Lying alongside the quarry, the grapnels are thrown by hand from the forecastle and the
 * quarterdeck, one about every 15 seconds; lying steady alongside, one from each together, each end
 * throwing until its grapnel holds. Each holds with a chance that falls off with the gap
 * between the rails and the speed between the hulls. When one holds forward and one aft, the lines
 * are hauled taut and she is lashed alongside: fast. If the gap opens or the hulls part company
 * before then, the lines that hold are torn away. When fast, boarders away: a minute later she is
 * taken. The throws draw from a stream derived from the world's own, which is never drawn from.
 *
 * The men throw again after a miss without a word. They are sent only when she lies abreast (her
 * middle between the forecastle and the quarterdeck), and they leave off by themselves, saying
 * why, when she cannot be reached for two throws running: too far off, too much way between the
 * hulls, drawn ahead or dropped astern (docs/design/alongside-by-hand.md, A6).
 */
import * as Maths from "../core/maths.ts";
import { boardOrdered } from "./nerve.ts";
import { capsuleToPolygon } from "../core/shapes.ts";
import { KNOT } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { footprintSegment, type SeaObject } from "../objects/objects.ts";
import { lashTo, letGo, velocityOf } from "../objects/motion.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { NO_CURRENT } from "../sea/effects.ts";
import { bodyToWorld, hullPolygon, worldToBody } from "../ship/outline.ts";
import type { GameEvent, World } from "./world.ts";
import { ours } from "./world.ts";
import { atQuarters, clearedForAction, vesselToBoard } from "./quarters.ts";

/** Limits for grappling (tunable; the research's figures, widened a little for hand throws). */
export const GRAPPLE = {
  /** Rail to rail (m): the grapnels can be thrown across this gap, and hold best within half of it. */
  reach: 8,
  /** Speed between the hulls (knots): the order is accepted below this; a throw holds best below half of it. */
  maxRelKn: 1,
  /** How far their heads may lie apart (deg). */
  maxAngle: 30,
  /** A grapnel's chance of holding, close alongside and at the same speed. */
  hold: 0.6,
  /** Seconds between throws, to haul the lines taut and lash them, and for the boarders to take her. */
  throwEvery: 15, haul: 30, board: 60,
  /** The lines that hold part if the gap opens past this (m) or the speed between them passes maxRelKn. */
  partAt: 12,
  /** She is abreast while her middle lies within this share of our length of our own: no further forward than the forecastle, nor further aft than the quarterdeck. */
  abreast: 0.45,
  /** Throws running that cannot be made before the men leave off. */
  giveUpAfter: 2,
} as const;

/** Why the grapnels cannot reach her. */
export type OutOfReach = "too far" | "too fast" | "ahead" | "astern";

export interface GrappleState {
  /** The vessel being grappled. */
  target: string;
  phase: "throwing" | "hauling" | "fast" | "boarding" | "taken";
  /** Grapnels thrown so far, and those holding forward and aft of amidships. */
  thrown: number;
  fore: number;
  aft: number;
  /** When the next throw goes, or the phase in hand ends (s). */
  next: number;
  /** Throws running that could not be made, she being out of reach. */
  out?: number;
  /** When the order was given (s), for the belay manager. */
  at?: number;
  /** Where she lies lashed, in the ship's body axes, and her heading off the ship's. */
  lashed: { x: number; y: number; dh: number } | null;
}

export type DeckAnswer = { ok: true } | { ok: false; why: string };

/**
 * How she lies to the vessel: the gap rail to rail (m), the speed between them (knots), the angle
 * between their heads (deg), how far forward of our midships her middle lies (m), and whether that
 * is abreast of us.
 */
export function alongsideOf(world: World, o: SeaObject): { gap: number; relKn: number; angle: number; fore: boolean; along: number; abreast: boolean } {
  const [a, b] = footprintSegment(o);
  const gap = Math.max(0, capsuleToPolygon(a, b, hullPolygon(ours(world).cls.hull.lwl, ours(world).cls.hull.beam, ours(world).ship)) - o.footprint.radius);
  const s = groundVelocity(ours(world).ship, NO_CURRENT), v = velocityOf(o);
  const relKn = Maths.hypot(s.east - v.east, s.north - v.north) / KNOT;
  const angle = Math.abs(((((o.heading - ours(world).ship.heading) % 360) + 540) % 360) - 180);
  const along = worldToBody(ours(world).ship, o).x;
  return { gap, relKn, angle: Math.min(angle, 180 - angle), fore: along >= 0, along, abreast: Math.abs(along) <= GRAPPLE.abreast * ours(world).cls.hull.lwl };
}

/** Why a grapnel cannot be thrown across to her now, or null if it can. */
export function outOfReach(a: Pick<ReturnType<typeof alongsideOf>, "gap" | "relKn" | "along" | "abreast">): OutOfReach | null {
  if (a.relKn > GRAPPLE.maxRelKn) return "too fast";
  if (!a.abreast) return a.along > 0 ? "ahead" : "astern";
  return a.gap > GRAPPLE.partAt ? "too far" : null;
}

/** The vessel there is to grapple, if any. */
function quarry(world: World): SeaObject | null {
  const id = vesselToBoard(world);
  return id === null ? null : world.objects.find((o) => o.id === id) ?? null;
}

/** Whether the grapnels may be thrown: she lies alongside, at nearly our speed and nearly parallel. */
export function mayGrapple(world: World): DeckAnswer {
  const o = quarry(world);
  if (!o) return { ok: false, why: "nothing to grapple" };
  if (world.grapple) return { ok: false, why: world.grapple.phase === "throwing" ? "throwing" : "fast already" };
  const a = alongsideOf(world, o);
  if (a.gap > (a.abreast ? GRAPPLE.reach : GRAPPLE.partAt)) return { ok: false, why: "not alongside" };
  if (!a.abreast) return { ok: false, why: "not abreast" };
  if (a.relKn > GRAPPLE.maxRelKn) return { ok: false, why: "too much way" };
  if (a.angle > GRAPPLE.maxAngle) return { ok: false, why: "not parallel" };
  return { ok: true };
}

/** "Grapple her". */
export function grapple(world: World): DeckAnswer {
  const may = mayGrapple(world);
  if (!may.ok) return may;
  world.grapple = { target: quarry(world)!.id, phase: "throwing", thrown: 0, fore: 0, aft: 0, next: world.t + GRAPPLE.throwEvery / 3, out: 0, at: world.t, lashed: null };
  return { ok: true };
}

/** "Boarders away": only when she is fast, and cleared for action (the boarders are armed and mustered as she clears). */
export function boardersAway(world: World): DeckAnswer {
  const g = world.grapple;
  if (g?.phase === "fast") {
    if (!atQuarters(world)) return { ok: false, why: "not at quarters" };
    if (!clearedForAction(world)) return { ok: false, why: "clearing" };
  }
  if (!g || (g.phase !== "fast" && g.phase !== "hauling")) return { ok: false, why: g?.phase === "boarding" ? "boarding" : g?.phase === "taken" ? "taken" : "not fast" };
  if (g.phase === "hauling") return { ok: false, why: "not fast" };
  // With nerve (T111, K2): the order is itself a shock, and most of the people broken, none will follow.
  if (!boardOrdered(world, ours(world))) return { ok: false, why: "will not board" };
  g.phase = "boarding";
  g.next = world.t + GRAPPLE.board;
  return { ok: true };
}

/** "Cast off": let go every line. Refused while the boarders are across. */
export function castOff(world: World): DeckAnswer {
  const g = world.grapple;
  if (!g) return { ok: false, why: "nothing fast" };
  if (g.phase === "boarding") return { ok: false, why: "boarders across" };
  const o = world.objects.find((x) => x.id === g.target);
  if (o) letGo(o);
  world.grapple = null;
  const ex = world.exercise;
  if (ex?.kind === "board" && !ex.progress.taken) ex.progress.fast = false;
  return { ok: true };
}

/** A lashed vessel keeps her place alongside: called after the ship has moved. */
export function holdLashed(world: World): void {
  const g = world.grapple;
  if (!g?.lashed) return;
  const o = world.objects.find((x) => x.id === g.target);
  if (!o) return;
  const p = bodyToWorld(ours(world).ship, g.lashed.x, g.lashed.y);
  o.x = p.x;
  o.y = p.y;
  o.heading = (ours(world).ship.heading + g.lashed.dh + 360) % 360;
}

/** One step of the grappling and boarding in hand. */
export function stepGrapple(world: World): GameEvent[] {
  const g = world.grapple;
  if (!g) return [];
  const o = world.objects.find((x) => x.id === g.target);
  if (!o) { world.grapple = null; return []; }
  const t = world.t, events: GameEvent[] = [];
  const ex = world.exercise?.kind === "board" ? world.exercise : null;
  if (g.phase === "throwing" || g.phase === "hauling") {
    const a = alongsideOf(world, o);
    if ((g.fore || g.aft) && (a.gap > GRAPPLE.partAt || a.relKn > GRAPPLE.maxRelKn)) {
      world.grapple = null;
      return [{ t, type: "GrapnelsParted", significance: 3, data: { object: o.id, held: g.fore + g.aft } }];
    }
    const out = g.phase === "throwing" && t >= g.next ? outOfReach(a) : null;
    if (out) {
      // No throw can be made: the men wait for the next, and leave off after two.
      g.next = t + GRAPPLE.throwEvery;
      g.out = (g.out ?? 0) + 1;
      if (g.out >= GRAPPLE.giveUpAfter) {
        world.grapple = null;
        // A line that held is torn away as she goes: that is the lines parting, as when the gap opens.
        if (g.fore || g.aft) return [{ t, type: "GrapnelsParted", significance: 3, data: { object: o.id, held: g.fore + g.aft } }];
        return [{ t, type: "GrapnelsGivenUp", significance: 2, data: { object: o.id, why: out } }];
      }
    } else if (g.phase === "throwing" && t >= g.next) {
      g.next = t + GRAPPLE.throwEvery;
      g.out = 0;
      const close = Math.min(1, Math.max(0, (GRAPPLE.reach - a.gap) / (GRAPPLE.reach / 2)));
      const still = Math.min(1, Math.max(0, (GRAPPLE.maxRelKn - a.relKn) / (GRAPPLE.maxRelKn / 2)));
      // Lying steady alongside, the forecastle and the quarterdeck throw together, each until its grapnel
      // holds (the user, 2026-12-11: fewer dice in the boarding; the-smart-way.md). Otherwise one at a time, in turn.
      const steady = close >= 1 && still >= 1;
      const ends = steady ? [true, false].filter((fwd) => !(fwd ? g.fore : g.aft)) : [g.thrown % 2 === 0];
      for (const forward of ends) {
        g.thrown++;
        const held = throwRng(world, g.thrown).next() < GRAPPLE.hold * close * still;
        if (held) { if (forward) g.fore++; else g.aft++; }
        // A miss is thrown again without a word.
        events.push({ t, type: "GrapnelThrown", significance: held ? 1 : 0, data: { object: o.id, held, forward, thrown: g.thrown } });
      }
      if (g.fore && g.aft) {
        g.phase = "hauling";
        g.next = t + GRAPPLE.haul;
      }
    } else if (g.phase === "hauling" && t >= g.next) {
      g.phase = "fast";
      const at = worldToBody(ours(world).ship, o);
      g.lashed = { x: at.x, y: at.y, dh: o.heading - ours(world).ship.heading };
      lashTo(o);
      if (ex) ex.progress.fast = true;
      events.push({ t, type: "Fast", significance: 2, data: { object: o.id } });
    }
  } else if (g.phase === "boarding" && t >= g.next) {
    g.phase = "taken";
    if (ex) ex.progress.taken = true;
    if (world.toBoard === g.target) delete world.toBoard;
    events.push({ t, type: "Boarded", significance: 2, data: { object: o.id, name: o.name } });
  }
  return events;
}

/** A throw's own stream: the world's stream state and the throw's number, hashed. The world's stream is only read. */
function throwRng(world: World, n: number): Rng {
  let h = 0x811c9dc5 ^ n;
  for (const word of world.rng.getState()) h = Math.imul(h ^ word, 0x01000193) >>> 0;
  return new Rng(h >>> 0);
}
