/**
 * Water in the hull (docs/design/real-damage.md, step 4; the figures from docs/references/damage-reports.md):
 * - a ball through her below or near the waterline leaves a hole of its own diameter, at its height on
 *   her side;
 * - water comes in through it by its depth under the water, as through an orifice (Q = 0.6·A·√(2gh)),
 *   halved because the oak's fibres close back over a shot hole; heeled toward it the hole lies deeper,
 *   heeled away a hole near the waterline comes out of the water;
 * - the carpenter finds each hole on his rounds and plugs it, unless it lies where he cannot come at it;
 *   plugged, it lets in a tenth;
 * - the water's weight is the ship's (`ShipState.water`, read by the sailing step): she is heavier, slower
 *   and slower on her helm;
 * - the carpenter's mate sounds the well every ten minutes in action, and the carpenter reports it in feet
 *   and inches; a dry hull reads fifteen inches;
 * - with six feet in the hold a vessel is disabled (a beaten enemy: the user's "disabled counts as beaten,
 *   and nothing need sink").
 * The pumps are step 4b.
 */
import { Rng } from "../core/rng.ts";
import type { GunSide } from "../ship/guns.ts";
import type { ShipClass } from "../ship/types.ts";
import { seedFor, type GameEvent, type Vessel, type World } from "./world.ts";
import type { Ruling, Rulings } from "./rulings.ts";

/** Found by the carpenter on his rounds of the wings: shot holes, a wounded mast (s; 2 to 5 minutes a hole, ESTIMATE: damage-reports.md, section 2). */
export const CARPENTER_S = 180;
/** Once found, a reachable hole is plugged in this (s; ESTIMATE). */
export const PLUG_S = 120;
/** The share of holes the carpenter cannot come at in action: behind stores, low in the hold (ESTIMATE: 20 to 30 per cent). */
const UNREACHABLE = 0.25;
/** The share of its flow a hole lets in once plugged (ESTIMATE). */
const PLUGGED = 0.1;
/** The oak's fibres close back over a shot hole: half the open orifice's flow (damage-reports.md, section 5). */
const FIBRES = 0.5;
/** The well sounded this often in action (s; 10 to 15 minutes, ESTIMATE). */
export const SOUND_S = 600;
/** What the well reads dry (feet: fifteen inches, the routine limit; Masefield). */
export const DRY_FEET = 1.25;
/** With this much in the hold she is disabled (feet; the Peacock had six when she went down). */
export const DISABLED_FEET = 6;
/** A ball this near the waterline (m above it) leaves a hole that is under when she heels toward it. */
export const NEAR_WATER = 0.5;
const G = 9.81, SEA = 1025;

export interface Hole {
  /** Its height above the waterline (m; negative below), her side, and its diameter (m). */
  z: number;
  side: GunSide;
  d: number;
  at: number;
  /** When it was plugged, if it has been; whether the carpenter cannot come at it. */
  plugged?: number;
  unreachable?: boolean;
}

/** Tons an hour through a hole of diameter `d` (m) at `depth` (m) under the water. */
export function inflowTph(d: number, depth: number): number {
  if (depth <= 0) return 0;
  const area = Math.PI * (d / 2) ** 2;
  return 0.6 * area * Math.sqrt(2 * G * depth) * FIBRES * SEA * 3600 / 1000;
}

/** How deep a hole lies under the water (m; negative, above it) with her heeled `heel` degrees (+ to starboard). */
export function holeDepth(h: Pick<Hole, "z" | "side">, heel: number, beam: number): number {
  const toward = h.side === "starboard" ? heel : -heel;
  return -h.z + (beam / 2) * Math.sin((toward * Math.PI) / 180);
}

/** Tons of water for a foot's depth in her hold: half her waterplane, a foot deep (ESTIMATE). */
export function tonsPerFoot(cls: ShipClass): number {
  return 0.75 * cls.hull.lwl * cls.hull.beam * 0.3048 * (SEA / 1000) * 0.5;
}

/** What the well reads (feet). */
export const wellFeet = (v: Vessel): number => DRY_FEET + (v.ship.water ?? 0) / 1000 / tonsPerFoot(v.cls);

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number) => WORDS[n] ?? String(n);

/** The carpenter's report of the well: "Three feet six inches in the well, sir, and gaining." */
export function wellWords(before: number, now: number): string {
  const inches = Math.round(now * 12), ft = Math.floor(inches / 12), inch = inches % 12;
  const depth = `${word(ft)} ${ft === 1 ? "foot" : "feet"}${inch ? ` ${word(inch)} ${inch === 1 ? "inch" : "inches"}` : ""}`;
  const trend = now > before + 1 / 12 ? "gaining" : now < before - 1 / 12 ? "falling" : "holding steady";
  return `${depth.charAt(0).toUpperCase()}${depth.slice(1)} in the well, sir, and ${trend}.`;
}

/** The holes these rulings made in her, kept on her rulings; whether each can be reached drawn by the carpenter's own dice. */
export function noteHoles(world: World, v: Vessel, r: Rulings, rulings: readonly Ruling[]): Hole[] {
  const made: Hole[] = [];
  for (const x of rulings) {
    if (!x.hole) continue;
    const dice = ((world.casualtyDice ??= {})[`${v.id}:carpenter`] ??= new Rng(seedFor(world.rng, `${v.id}:carpenter`)));
    const h: Hole = { ...x.hole, at: world.t, ...(dice.next() < UNREACHABLE ? { unreachable: true } : {}) };
    (r.holes ??= []).push(h);
    made.push(h);
  }
  return made;
}

/** One step of the water in her: the holes' flow, the carpenter's plugs, and the well sounded; what is told. */
export function stepWater(world: World, v: Vessel, dt: number): GameEvent[] {
  const r = v.rulings;
  if (!r?.holes?.length) return [];
  let tph = 0;
  for (const h of r.holes) {
    if (h.plugged === undefined && !h.unreachable && world.t >= h.at + CARPENTER_S + PLUG_S - 1e-9) h.plugged = world.t;
    tph += inflowTph(h.d, holeDepth(h, v.ship.heel, v.cls.hull.beam)) * (h.plugged !== undefined ? PLUGGED : 1);
  }
  v.ship.water = (v.ship.water ?? 0) + (tph * 1000 / 3600) * dt;
  // The well, sounded every SOUND_S from the first hole.
  const due = (r.sounded?.t ?? r.holes[0]!.at) + SOUND_S;
  if (world.t + 1e-9 < due) return [];
  const before = r.sounded?.feet ?? DRY_FEET, now = wellFeet(v);
  r.sounded = { t: world.t, feet: now };
  return [{ t: world.t, type: "DamageReported", significance: now > before + 1 / 12 ? 2 : 1, data: { on: v.id, name: v.ship.name, by: "carpenter", items: [{ what: "well", before, feet: now }] } }];
}

/**
 * "Sound the well": the carpenter's mate sounds it now, and the carpenter says what it reads against his
 * last sounding. Speaker first, as the session prints it.
 */
export function wellAnswer(world: World, v: Vessel = world.ships[0]!): string[] {
  const now = wellFeet(v);
  const r = v.rulings;
  if (!r?.holes?.length && !v.ship.water) return ["Carpenter: Fifteen inches in the well, sir: as dry as she ever is."];
  const before = r?.sounded?.feet ?? DRY_FEET;
  if (r) r.sounded = { t: world.t, feet: now };
  return [`Carpenter: ${wellWords(before, now)}`];
}

