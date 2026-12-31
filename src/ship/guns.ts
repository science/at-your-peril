/**
 * The great guns (docs/design/gunnery.md, model 1; research docs/references/gunnery.md).
 *
 * - **Kinds:** each kind of gun with its shot, the men who work it, and how far its carriage lets it
 *   be raised and lowered and trained fore and aft in its port. Ranges and muzzle velocities come
 *   with the shot in flight (D5).
 * - **Armament:** a class's guns, one entry for each, by deck and side, numbered from forward on
 *   each side of each deck, every gun with its fellow across the deck (one crew fought both: model 1).
 *   Each port has its place along the hull and the height of its sill above the water, upright.
 *
 * Figures marked ESTIMATE are not from a period source.
 */

import * as Maths from "../core/maths.ts";

export type GunSide = "larboard" | "starboard";
export type GunDeck = "upper" | "quarterdeck" | "forecastle";

export interface GunKind {
  id: string;
  name: string;
  /** Weight of shot (lb). */
  shotLb: number;
  /** A carronade: short, light, on a slide; a long gun otherwise. */
  carronade: boolean;
  /** Men to work it, powder-man included. */
  crew: number;
  /** How far the carriage and the port let the gun be raised and lowered from level (deg). */
  elevation: { up: number; down: number };
  /** How far it can be trained forward or aft of square in its port (deg). */
  train: number;
  /** Time over a round against a long 18-pounder's, the same crew's skill (ESTIMATE). */
  drill: number;
  /** The gun's weight in hundredweight (112 lb), without its carriage (the-first-command.md, S8). */
  weightCwt: number;
  /**
   * The pounds she is named by, in her own nation's pounds, where they differ from `shotLb`: a French
   * 8-pounder throws a ball of 8 livres, 8 lb 10 oz English (first-command-ships.md, 6.4).
   */
  nominalLb?: number;
  /** Its ball's velocity at the muzzle (m/s), where it is not a ship's gun's (flight.ts): a field gun's, with its short barrel. */
  muzzle?: number;
}

/** The figure a gun is named by: "a long 8-pounder". */
export const nominalLb = (kind: GunKind): number => kind.nominalLb ?? kind.shotLb;

/** A hundredweight in kilograms: 112 lb. */
export const CWT = 112 * 0.45359237;

/*
 * Crews (docs/references/gunnery.md, addendum section 6): Falconer's 9 men to an 18-pounder, 7 to a
 * 12-pounder and 6 to a 9-pounder, "to which is often added a boy to bring powder", counted here; four
 * to a carronade (the French manual of 1815, in Douglas; no British figure was found).
 * Elevation (addendum, section 3): the ports allowed 10 to 11 degrees up and 6 to 7 down, but the
 * truck carriage gave only about 4 degrees of depression (Pechell, 1825); 9 up is the model's middle
 * of "7 to 10". The carronade the same, an ESTIMATE (the Shannon chocked hers to fight the weather side
 * heeled 7 or 8 degrees, so they gave less than that unaided).
 * Training (addendum, section 4): about 20 to 30 degrees either side of square before Sir Charles
 * Douglas's reforms made four points possible; 25, an inference. The carronade the same, unsourced.
 * Drill: a lighter shot and cartridge are handled quicker, and a carronade quickest of all; the factors are
 * ESTIMATES, the 18-pounder's rates sourced (gun-drill.ts). The carronade's (T97, the user's decision 2026-12-18):
 * 0.6 of a long 18-pounder's time for the 32, the 24 a little quicker as before. Quick service was its chief merit:
 * Douglas, "the advantages of quick firing" (Treatise, 1855, arts. 146-148); the Carron Company, "twice in three
 * minutes", which "doubles the strength of the ship" (1779, pp. 18-19); the Bonne-Citoyenne's 129 broadsides to the
 * Furieuse's 70 in nearly seven hours (James V, pp. 23-25). Less than Carron's "doubles": by the 1790s the long guns'
 * drill was much quicker than the once in three minutes his claim assumed (Douglas's and Collingwood's reforms).
 * Weights (docs/references/first-command-ships.md, section 6): the carronades from Adye, 17 cwt the
 * 32-pounder and 13 the 24-pounder; the long 9-pounder 26 cwt and the long 6-pounder of 6 ft 16 cwt 2 qr
 * (Adye 1804, p. 155); the long 18- and 12-pounders 42 and 34 cwt, the usual weights of 9 ft guns of
 * Blomefield's pattern (ESTIMATE: not in the notes read).
 * The long 6-pounder (section 6.1): a brig-sloop's bow chaser; five men (Falconer); its drill an
 * ESTIMATE between the 9-pounder's and a carronade's.
 */
export const GUN_KINDS: Record<string, GunKind> = {
  "long-18": { id: "long-18", name: "long 18-pounder", shotLb: 18, carronade: false, crew: 10, elevation: { up: 9, down: 4 }, train: 25, drill: 1, weightCwt: 42 },
  "long-12": { id: "long-12", name: "long 12-pounder", shotLb: 12, carronade: false, crew: 8, elevation: { up: 9, down: 4 }, train: 25, drill: 0.9, weightCwt: 34 },
  "long-9": { id: "long-9", name: "long 9-pounder", shotLb: 9, carronade: false, crew: 7, elevation: { up: 9, down: 4 }, train: 25, drill: 0.85, weightCwt: 26 },
  "long-6": { id: "long-6", name: "long 6-pounder", shotLb: 6, carronade: false, crew: 5, elevation: { up: 9, down: 4 }, train: 25, drill: 0.8, weightCwt: 16.5 },
  // French long guns (first-command-ships.md, 6.2 and 6.4): balls in English weight by James, "8 lb
  // 10 oz" and "6 lb 7½ oz"; the long 8 weighs 24 cwt 1 qr (Adye, "French Iron Guns, in English
  // Weights"). The French 6 was not found: its weight is the 8's by the ball, 18 cwt (ESTIMATE).
  // Crews, elevation, training and drill as the British guns nearest them.
  "french-long-8": { id: "french-long-8", name: "French long 8-pounder", shotLb: 8 + 10 / 16, nominalLb: 8, carronade: false, crew: 7, elevation: { up: 9, down: 4 }, train: 25, drill: 0.85, weightCwt: 24.25 },
  "french-long-6": { id: "french-long-6", name: "French long 6-pounder", shotLb: 6 + 7.5 / 16, nominalLb: 6, carronade: false, crew: 5, elevation: { up: 9, down: 4 }, train: 25, drill: 0.8, weightCwt: 18 },
  // A battery's gun on a coast carriage (batteries.md, model 1): a ball of 24 livres (489.5 g) is 25.9 English pounds;
  // the gun about 54 cwt; the carriage raises it 15 degrees and lowers it 8 over the parapet (ESTIMATES). It trains with
  // the battery's own traverse, not a port's.
  "french-long-24": { id: "french-long-24", name: "French long 24-pounder", shotLb: 24 * 1.0792, nominalLb: 24, carronade: false, crew: 11, elevation: { up: 15, down: 8 }, train: 60, drill: 1.15, weightCwt: 54 },
  // Gribeauval's 8-pounder field gun (the-pilots-channel.md, "The field gun"): the barrel about 580 kg, eight gunners to serve it; its carriage and its velocity are ESTIMATES.
  "french-field-8": { id: "french-field-8", name: "French 8-pounder field gun", shotLb: 8 + 10 / 16, nominalLb: 8, carronade: false, crew: 8, elevation: { up: 12, down: 5 }, train: 60, drill: 0.8, weightCwt: 11.4, muzzle: 430 },
  "carronade-32": { id: "carronade-32", name: "32-pounder carronade", shotLb: 32, carronade: true, crew: 4, elevation: { up: 9, down: 4 }, train: 25, drill: 0.6, weightCwt: 17 },
  "carronade-24": { id: "carronade-24", name: "24-pounder carronade", shotLb: 24, carronade: true, crew: 4, elevation: { up: 9, down: 4 }, train: 25, drill: 0.56, weightCwt: 13 },
};

export interface GunSpec {
  /** "upper-starboard-5": unique in the class. */
  id: string;
  kind: string;
  side: GunSide;
  deck: GunDeck;
  /** Counted from forward on its side of its deck, from 1. */
  number: number;
  /** Its port's place: metres forward of midships. */
  x: number;
  /** Height of the port's sill above the water, the ship upright (m). */
  sill: number;
}

/** A run of guns of one kind on one deck, the same on both sides, ports evenly spaced from `fore` to `aft` (m forward of midships). */
export interface GunRun {
  deck: GunDeck;
  kind: string;
  /** Guns on each side. */
  each: number;
  fore: number;
  aft: number;
  sill: number;
}

/**
 * A class's armament from its runs. Numbers run from forward on each side of each deck, through the
 * runs on that deck in the order given (list a deck's foremost run first).
 */
export function armament(runs: readonly GunRun[]): GunSpec[] {
  const out: GunSpec[] = [];
  const next: Record<string, number> = {};
  for (const run of runs) {
    for (let i = 0; i < run.each; i++) {
      const x = run.each === 1 ? run.fore : run.fore + ((run.aft - run.fore) * i) / (run.each - 1);
      const number = (next[run.deck] ?? 0) + i + 1;
      for (const side of ["larboard", "starboard"] as const) {
        out.push({ id: `${run.deck}-${side}-${number}`, kind: run.kind, side, deck: run.deck, number, x: Math.round(x * 100) / 100, sill: run.sill });
      }
    }
    next[run.deck] = (next[run.deck] ?? 0) + run.each;
  }
  return out;
}

/** The weight of a battery (kg), the guns without their carriages. */
export function armamentMass(guns: readonly GunSpec[]): number {
  return guns.reduce((sum, g) => sum + gunMass(g), 0);
}

/** One gun's weight (kg). */
export function gunMass(g: GunSpec): number {
  const kind = GUN_KINDS[g.kind];
  if (!kind) throw new Error(`unknown kind of gun ${g.kind}`);
  return kind.weightCwt * CWT;
}

/**
 * The height of a port's sill above the water when she lists `list` degrees (+ to starboard), turning
 * about her centre line at the waterline, with the port at her side (`beam` her breadth, m).
 * Below zero, the port is under.
 */
export function portSillAt(gun: GunSpec, list: number, beam: number): number {
  const toward = (gun.side === "starboard" ? list : -list) * (Math.PI / 180);
  return gun.sill * Maths.cos(toward) - (beam / 2) * Maths.sin(toward);
}

/**
 * The kinds of shot (docs/design/gunnery.md, model 2). Their ranges and what they do come with the shot
 * in flight (D5) and the umpires' rulings (D8).
 */
export type ShotKind = "round" | "double" | "bar" | "chain" | "grape" | "canister";
/** Every kind of shot, in the order of `SHOT_NAMES`. */
export const SHOT_KINDS = ["round", "double", "bar", "chain", "grape", "canister"] as const satisfies readonly ShotKind[];

export const SHOT_NAMES: Record<ShotKind, string> = {
  round: "round shot", double: "double shot", bar: "bar shot", chain: "chain shot", grape: "grape", canister: "canister",
};

/*
 * The printed range tables (docs/references/gunnery.md, section 4.3): the first graze in yards by the
 * gun's elevation to the horizon, a full charge. The shot's flight (D5) is calibrated to the long
 * guns' figures; the gun captains lay by a table worked out from that flight (`src/ballistics/table.ts`,
 * fall-of-shot.md), not by these. They are kept as the period's record, for the tests and for a less
 * skilled gunnery officer who trusts them (ships-company.md).
 * - Long guns: Adye's "Ranges with Sea Service Iron Guns, 1796", a third charge: 2 degrees 1,200 yd, 4
 *   1,600, 7 2,150. The point blank (level) is not in the table: 400 yd, an ESTIMATE. Past 7 degrees the
 *   last step is carried on. The 12- and 9-pounder have no figures: the 18-pounder's, a little shorter
 *   for the lighter ball's drag (ESTIMATE).
 * - Carronades: Adye's "Ranges with Carronades, 1798", a twelfth charge, point blank to 5 degrees.
 * - The long 6-pounder: Griffiths (1856, p. 75) for a 17 cwt gun with 2 lb, point blank to 6 degrees
 *   (docs/references/first-command-ships.md, 6.1), an upper bound for the 1790s; past 6 degrees the last
 *   step carried on.
 * - Other shot (Adye's ratios to single round shot at the same elevation and charge): double shot 0.5,
 *   bar or chain 0.8, grape 0.67; canister 0.4 (ESTIMATE).
 * Below the level a gun's shot grazes where its line meets the water, from the gun's height.
 */
const LONG_GRAZE: readonly [number, number][] = [[0, 400], [2, 1200], [4, 1600], [7, 2150], [10, 2700]];
const LONG_6_GRAZE: readonly [number, number][] = [[0, 320], [1, 655], [2, 985], [3, 1238], [4, 1400], [5, 1520], [6, 1610], [10, 1970]];
const RANGE_TABLES: Record<string, { points: readonly [number, number][]; scale: number }> = {
  "long-18": { points: LONG_GRAZE, scale: 1 },
  "long-12": { points: LONG_GRAZE, scale: 0.95 },
  "long-9": { points: LONG_GRAZE, scale: 0.9 },
  "long-6": { points: LONG_6_GRAZE, scale: 1 },
  // No French navy table was found (first-command-ships.md, 6.2): the 8 ranges as the British long 9,
  // its ball 8.6 lb against 9; the 6 as the British long 6 (INFERENCE).
  "french-long-8": { points: LONG_GRAZE, scale: 0.9 },
  "french-long-6": { points: LONG_6_GRAZE, scale: 1 },
  // The French 24 as the British long 18, its heavier ball carrying a little further (ESTIMATE).
  "french-long-24": { points: LONG_GRAZE, scale: 1.05 },
  // The field 8 falls short of the ship's by its lower velocity (ESTIMATE).
  "french-field-8": { points: LONG_GRAZE, scale: 0.7 },
  "carronade-32": { points: [[0, 330], [1, 560], [2, 830], [3, 900], [4, 970], [5, 1087], [10, 1672]], scale: 1 },
  "carronade-24": { points: [[0, 300], [1, 500], [2, 780], [3, 870], [4, 920], [5, 1050], [10, 1700]], scale: 1 },
};
const SHOT_RANGE: Record<ShotKind, number> = { round: 1, double: 0.5, bar: 0.8, chain: 0.8, grape: 0.67, canister: 0.4 };
const YARD = 0.9144;
const RAD = Math.PI / 180;

function tableOf(kind: GunKind, shot: ShotKind): { points: readonly [number, number][]; scale: number } {
  const t = RANGE_TABLES[kind.id];
  if (!t) throw new Error(`no range table for ${kind.id}`);
  return { points: t.points, scale: t.scale * SHOT_RANGE[shot] * YARD };
}

/** Where a shot laid at `elevation` degrees to the horizon first grazes the water (m), from a gun `height` m above it. */
export function printedGraze(kind: GunKind, shot: ShotKind, elevation: number, height: number): number {
  const { points, scale } = tableOf(kind, shot);
  const level = points[0]![1] * scale;
  if (elevation <= 0) return elevation < 0 ? Math.min(level, height / Maths.tan(-elevation * RAD)) : level;
  for (let i = 1; i < points.length; i++) {
    const [e0, r0] = points[i - 1]!, [e1, r1] = points[i]!;
    if (elevation <= e1 || i === points.length - 1) return (r0 + ((r1 - r0) * (elevation - e0)) / (e1 - e0)) * scale;
  }
  return level;
}

/** The elevation to the horizon (deg) that grazes at `range` m: the table read backwards. */
export function printedElevation(kind: GunKind, shot: ShotKind, range: number, height: number): number {
  const { points, scale } = tableOf(kind, shot);
  if (range <= points[0]![1] * scale) return -Maths.atan(height / range) / RAD;
  for (let i = 1; i < points.length; i++) {
    const [e0, r0] = points[i - 1]!, [e1, r1] = points[i]!;
    if (range <= r1 * scale || i === points.length - 1) return e0 + ((e1 - e0) * (range / scale - r0)) / (r1 - r0);
  }
  return points.at(-1)![0];
}

/** A bow port's distance abaft the stem, and a stern port's inside the stern (m, ESTIMATE; chasers.md). */
export const CHASE_PORT_IN = { bow: 1, stern: 0.5 } as const;
/** How far to its side of the centre line a chase gun stands (m, ESTIMATE): beside the stem at the bow, wider at the stern. */
export const CHASE_PORT_OUT = { bow: 0.8, stern: 1.2 } as const;

/** A chase port in her body (m): x forward of midships, y to starboard, for a gun of `side` at the `port`. */
export function chasePortBody(lwl: number, side: GunSide, port: "bow" | "stern"): { x: number; y: number } {
  const half = lwl / 2;
  return { x: port === "bow" ? half - CHASE_PORT_IN.bow : -(half - CHASE_PORT_IN.stern), y: (side === "starboard" ? 1 : -1) * CHASE_PORT_OUT[port] };
}
