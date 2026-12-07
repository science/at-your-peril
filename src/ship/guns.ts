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
}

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
 * Drill: a lighter shot and cartridge are handled quicker, and a carronade quickest of all (its quick
 * service was its selling point); the factors are ESTIMATES, the 18-pounder's rates sourced (gun-drill.ts).
 */
export const GUN_KINDS: Record<string, GunKind> = {
  "long-18": { id: "long-18", name: "long 18-pounder", shotLb: 18, carronade: false, crew: 10, elevation: { up: 9, down: 4 }, train: 25, drill: 1 },
  "long-12": { id: "long-12", name: "long 12-pounder", shotLb: 12, carronade: false, crew: 8, elevation: { up: 9, down: 4 }, train: 25, drill: 0.9 },
  "long-9": { id: "long-9", name: "long 9-pounder", shotLb: 9, carronade: false, crew: 7, elevation: { up: 9, down: 4 }, train: 25, drill: 0.85 },
  "carronade-32": { id: "carronade-32", name: "32-pounder carronade", shotLb: 32, carronade: true, crew: 4, elevation: { up: 9, down: 4 }, train: 25, drill: 0.75 },
  "carronade-24": { id: "carronade-24", name: "24-pounder carronade", shotLb: 24, carronade: true, crew: 4, elevation: { up: 9, down: 4 }, train: 25, drill: 0.7 },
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

/**
 * The height of a port's sill above the water when she lists `list` degrees (+ to starboard), turning
 * about her centre line at the waterline, with the port at her side (`beam` her breadth, m).
 * Below zero, the port is under.
 */
export function portSillAt(gun: GunSpec, list: number, beam: number): number {
  const toward = (gun.side === "starboard" ? list : -list) * (Math.PI / 180);
  return gun.sill * Math.cos(toward) - (beam / 2) * Math.sin(toward);
}

/**
 * The kinds of shot (docs/design/gunnery.md, model 2). Their ranges and what they do come with the shot
 * in flight (D5) and the umpires' rulings (D8).
 */
export type ShotKind = "round" | "double" | "bar" | "chain" | "grape" | "canister";
export const SHOT_NAMES: Record<ShotKind, string> = {
  round: "round shot", double: "double shot", bar: "bar shot", chain: "chain shot", grape: "grape", canister: "canister",
};
