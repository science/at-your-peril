/**
 * Spare sails: the sail locker, bending a new sail in place of one split, and the sailmaker
 * (docs/design/balance-and-spares.md, S1 to S3; the research in docs/references/spare-sails.md).
 *
 * A King's ship carried two suits of sails: one bent, one spare in the sail room on the orlop. So
 * every sail has one spare, but the light sails (royals and studding sails), which had none.
 *
 * Bending a new sail is three steps. The spare is roused up from the sail room (a deck step: the
 * watch on deck at the tackle), while the topmen of its mast unbend the split sail and send it
 * down (aloft). Then the new sail is swayed up and bent (aloft). The topmen of a mast bend one sail
 * at a time; a mast's deck step goes on alongside. The split sail goes to the sailmaker, who
 * repairs one sail at a time and puts it back in the locker as a spare.
 *
 * Times are for an average ship's company in a moderate breeze, scaled by the same training and
 * wind as all sail work. A topsail is about 17 minutes, the period's crack crews 5 to 9; hove to
 * or lying still the work aloft is a fifth quicker (no source measures it: an estimate).
 */
import type { CrewSkill, SailSpec, ShipClass, ShipState } from "../ship/types.ts";
import { sailCategory, weatherFactor, type Category } from "./sail-handling.ts";

export type BendStepKind = "rouse" | "unbend" | "bend";

export interface BendJob {
  sail: string;
  lane: string;
  /** Seconds still to go, by step: the rouse and the unbend run together, the bend after both. */
  rouse: number;
  unbend: number;
  bend: number;
  /** Set the new sail when it is bent (the sail plan wants it). */
  set: boolean;
}

export interface Bending {
  jobs: BendJob[];
  /** Sails sent down to the sailmaker, in turn: seconds of his work still to go on the first. */
  sailmaker: { sail: string; left: number }[];
  /** What came of the last order to bend, sail by sail, for the master's answer. */
  last?: { sail: string; refused: BendRefusal | null }[];
}

/** Seconds of each step, by kind of sail (estimates from docs/references/spare-sails.md, section 2). */
const BEND: Record<Category, { rouse: number; unbend: number; bend: number; repair: number }> = {
  course: { rouse: 480, unbend: 300, bend: 900, repair: 8 * 3600 },
  topsail: { rouse: 420, unbend: 300, bend: 600, repair: 6 * 3600 },
  topgallant: { rouse: 240, unbend: 120, bend: 180, repair: 3 * 3600 },
  staysail: { rouse: 300, unbend: 180, bend: 300, repair: 3 * 3600 },
  spanker: { rouse: 360, unbend: 240, bend: 480, repair: 5 * 3600 },
  studding: { rouse: 0, unbend: 0, bend: 0, repair: 0 },
  lug: { rouse: 300, unbend: 180, bend: 360, repair: 4 * 3600 },
};

/** Men to shift a sail at quarters: the topmen of the mast, and hands at the tackle and the gear (estimates; spare-sails.md, section 2). */
const MEN: Record<Category, number> = { course: 16, topsail: 12, topgallant: 6, staysail: 8, spanker: 8, studding: 0, lug: 8 };

export function menToBend(spec: SailSpec, cls: ShipClass): number {
  return MEN[sailCategory(spec, cls)];
}

/** The work aloft goes so much quicker hove to or lying still: the yard steady (an estimate; the user guessed twice as fast). */
export const STILL_FACTOR = 0.8;
/** Slower than this (m/s, about two knots) she counts as lying still for the work aloft. */
export const STILL_BELOW = 1;

export function createBending(): Bending {
  return { jobs: [], sailmaker: [] };
}

/** A light sail, with no spare in the sail room: a royal or a studding sail. */
export function lightSail(spec: SailSpec): boolean {
  return !!spec.studding || spec.id.includes("royal");
}

/** Spares of this sail in the locker. A ship's locker is filled lazily: one of every sail but the light ones, or for a small locker only of the small sails (C2). */
export function sparesOf(cls: ShipClass, ship: ShipState, id: string): number {
  const spec = cls.sails.find((s) => s.id === id);
  if (!spec) return 0;
  if (ship.locker?.[id] !== undefined) return ship.locker[id]!;
  if (lightSail(spec)) return 0;
  if (cls.locker === "few") return spec.area <= Math.max(...cls.sails.map((s) => s.area)) / 3 ? 1 : 0;
  return 1;
}

function takeSpare(cls: ShipClass, ship: ShipState, id: string): void {
  (ship.locker ??= {})[id] = sparesOf(cls, ship, id) - 1;
}

/**
 * A crack crew (training 1) bends so many times as quick as an average one (0.5): a topsail in about 8
 * minutes against 17 (the user's answer to Q7, 2026-12-11). Steeper than the ordinary sail work's 1.4.
 */
export const CRACK_BENDS = 17 / 8;

/** Seconds to scale a bending figure by: the wind slows it, the men lost slow it, training speeds it (2.125 times at 1, half at 0). */
export function bendScale(crew: CrewSkill, windKn: number): number {
  return weatherFactor(windKn) / (CRACK_BENDS ** ((crew.training - 0.5) / 0.5) * (crew.hands ?? 1));
}

/** Seconds for each step of bending this sail, for this crew and wind, before the still factor. */
export function bendTimes(spec: SailSpec, cls: ShipClass, ship: ShipState, windKn: number): { rouse: number; unbend: number; bend: number } {
  const b = BEND[sailCategory(spec, cls)], k = bendScale(ship.crew, windKn);
  return { rouse: b.rouse * k, unbend: b.unbend * k, bend: b.bend * k };
}

export type BendRefusal = "sound" | "no-spare" | "in-hand" | "lost";

/**
 * Bend a new sail in place of a split one, if there is a spare. `set`: hoist it when bent. Returns
 * why not, or null when the work is begun.
 */
export function orderBend(b: Bending, ship: ShipState, cls: ShipClass, id: string, windKn: number, set: boolean): BendRefusal | null {
  const spec = cls.sails.find((s) => s.id === id)!, st = ship.sails[id]!;
  if (st.lost) return "lost";
  if (!st.split) return "sound";
  if (b.jobs.some((j) => j.sail === id)) return "in-hand";
  if (sparesOf(cls, ship, id) < 1) return "no-spare";
  takeSpare(cls, ship, id);
  b.jobs.push({ sail: id, lane: spec.mast, ...bendTimes(spec, cls, ship, windKn), set });
  return null;
}

export interface BendEvent {
  type: "SailBent" | "SailRepaired";
  sail: string;
  set?: boolean;
}

/** The jobs whose work aloft is in hand: the first on each mast. */
function aloft(b: Bending): Set<BendJob> {
  const seen = new Set<string>(), out = new Set<BendJob>();
  for (const j of b.jobs) if (!seen.has(j.lane)) { seen.add(j.lane); out.add(j); }
  return out;
}

/** Step the bending and the sailmaker by `dt` seconds. */
export function stepBending(b: Bending, ship: ShipState, cls: ShipClass, dt: number): BendEvent[] {
  const events: BendEvent[] = [];
  const still = Math.abs(ship.u) < STILL_BELOW ? 1 / STILL_FACTOR : 1;
  const up = aloft(b);
  for (const j of [...b.jobs]) {
    const st = ship.sails[j.sail]!;
    if (st.lost) { b.jobs.splice(b.jobs.indexOf(j), 1); continue; }
    j.rouse = Math.max(0, j.rouse - dt);
    if (!up.has(j)) continue;
    if (j.unbend > 0) {
      j.unbend = Math.max(0, j.unbend - dt * still);
      if (j.unbend === 0) b.sailmaker.push({ sail: j.sail, left: BEND[sailCategory(cls.sails.find((s) => s.id === j.sail)!, cls)].repair });
      continue;
    }
    if (j.rouse > 0) continue;
    j.bend = Math.max(0, j.bend - dt * still);
    if (j.bend > 0) continue;
    st.split = false;
    st.holes = 0;
    st.letFly = false;
    st.stage = "furled";
    b.jobs.splice(b.jobs.indexOf(j), 1);
    events.push({ type: "SailBent", sail: j.sail, set: j.set });
  }
  const at = b.sailmaker[0];
  if (at) {
    at.left -= dt;
    if (at.left <= 0) {
      b.sailmaker.shift();
      (ship.locker ??= {})[at.sail] = sparesOf(cls, ship, at.sail) + 1;
      events.push({ type: "SailRepaired", sail: at.sail });
    }
  }
  return events;
}

/** Minutes until each bend in hand is done, at the present rate (for the master's words and the god view). */
export function bendLeft(j: BendJob): number {
  return Math.max(j.rouse, j.unbend) + j.bend;
}
