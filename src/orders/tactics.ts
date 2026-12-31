/**
 * The tactical facts between two ships (docs/design/the-opposing-captain.md, P1): what a captain
 * weighs before he chooses a plan, worked out by code so that whoever decides (Jev, Claude or the
 * coded rules) only weighs them. Pure functions of what he sees (`ShipSeen`, from `sightOf`) and the
 * wind; nothing here reads the world or draws on any dice.
 *
 * Every fact is from the point of view of the first ship, "mine", against the second, "hers".
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { aspect, closestApproach, closingRate, rangeTo, relativeBearing, windwardOf, type Pt } from "../core/relative.ts";
import { CABLE, KNOT } from "../core/units.ts";
import { GUN_KINDS, printedElevation, printedGraze, type GunKind, type GunSide } from "../ship/guns.ts";
import type { ShipClass } from "../ship/types.ts";

/** A ship as one captain sees another (or himself): where, which way, how fast over the ground (m/s), her heel (deg, + to starboard). */
export interface ShipSeen extends Pt {
  id: string;
  cls: ShipClass;
  heading: number;
  east: number;
  north: number;
  heel: number;
  /** When his people lost sight of her (s): absent while she is in sight. Out of sight, the rest is as she was last seen. */
  lost?: number;
}

export type RangeBand = "beyond" | "long" | "carronade" | "close" | "too-close";
export type Gauge = "mine" | "hers" | "even";
export type Rake = "bow" | "stern";
export type HeelEffect = "short" | "over" | "ok";

/** Inside this the ships are near the exercise's half-cable limit (ESTIMATE: three quarters of a cable). */
export const TOO_CLOSE = 0.75 * CABLE;
/** Within a cable and a half the carronades and grape tell, and a raw crew can hardly miss. */
export const CLOSE = 1.5 * CABLE;
/** Nearer the wind than this along it the gauge is nobody's (m). */
const GAUGE_EVEN = CABLE;
/** A raking position: within so many degrees of her bow or stern. */
export const RAKE_ARC = 30;
/** Her broadside bears within so many degrees of the beam (the guns' training, gunnery.md D4). */
export const BEAM_ARC = 45;
/** How far ahead (s) dead reckoning looks for a rake coming, and how often along it. */
export const FORESEE_S = 60;
const FORESEE_STEP = 5;

/** The range a gun's shot carries with aim (m): a long gun's first graze at two degrees, a carronade's at one (Adye's tables). */
export function gunReach(kind: GunKind): number {
  let reach = REACH.get(kind);
  if (reach === undefined) REACH.set(kind, reach = printedGraze(kind, "round", kind.carronade ? 1 : 2, 0));
  return reach;
}

/** Each kind of gun's reach, kept: asked for every gun of every ship each step (T16). */
const REACH = new WeakMap<GunKind, number>();

/** How far her long guns and her carronades carry with aim (m); 0 for a kind she has none of. */
export function reachOf(cls: ShipClass): { long: number; carronade: number } {
  let long = 0, carronade = 0;
  for (const g of cls.armament ?? []) {
    const k = GUN_KINDS[g.kind]!, r = gunReach(k);
    if (k.carronade) carronade = Math.max(carronade, r);
    else long = Math.max(long, r);
  }
  return { long, carronade };
}

/** The weight of one broadside (lb) whose guns carry to `range`. */
export function broadsideAt(cls: ShipClass, range: number): number {
  return (cls.armament ?? []).filter((g) => g.side === "starboard" && gunReach(GUN_KINDS[g.kind]!) >= range)
    .reduce((lb, g) => lb + GUN_KINDS[g.kind]!.shotLb, 0);
}

/** Where the range lies against both ships' guns. */
export function bandOf(range: number, mine: ShipClass, hers: ShipClass): RangeBand {
  if (range <= TOO_CLOSE) return "too-close";
  if (range <= CLOSE) return "close";
  const a = reachOf(mine), b = reachOf(hers);
  if (range <= Math.max(a.carronade, b.carronade)) return "carronade";
  if (range <= Math.max(a.long, b.long)) return "long";
  return "beyond";
}

/** Who holds the weather gauge, the wind given as where it blows from. */
export function gaugeOf(me: Pt, her: Pt, windFrom: number): Gauge {
  const d = windwardOf(me, her, windFrom);
  return d > GAUGE_EVEN ? "mine" : d < -GAUGE_EVEN ? "hers" : "even";
}

/** Which of my broadsides bears on a point, or null when it lies ahead or astern of the guns' arcs. */
export function sideBearing(me: { x: number; y: number; heading: number }, at: Pt): GunSide | null {
  const rel = relativeBearing(me, at);
  if (Math.abs(norm180(rel - 90)) <= BEAM_ARC) return "starboard";
  if (Math.abs(norm180(rel + 90)) <= BEAM_ARC) return "larboard";
  return null;
}

/** Whether I lie where I rake her: within her bow or stern arc, my broadside bearing on her. */
export function rakeOf(me: { x: number; y: number; heading: number }, her: { x: number; y: number; heading: number }): Rake | null {
  if (!sideBearing(me, her)) return null;
  const a = Math.abs(aspect(her, me));
  return a <= RAKE_ARC ? "bow" : a >= 180 - RAKE_ARC ? "stern" : null;
}

/**
 * What her heel does to the guns of one side at a range: the lee side is pressed down, and cannot
 * be raised enough to reach far ("short"); the weather side is raised, and cannot be depressed
 * enough for a ship close aboard, so it fires over her ("over"). From the upper deck's long guns.
 */
export function heelAgainst(cls: ShipClass, heel: number, side: GunSide, range: number): HeelEffect {
  const gun = (cls.armament ?? []).find((g) => g.side === side && !GUN_KINDS[g.kind]!.carronade) ?? cls.armament?.find((g) => g.side === side);
  if (!gun) return "ok";
  const kind = GUN_KINDS[gun.kind]!;
  const need = printedElevation(kind, "round", range, gun.sill);
  const up = side === "starboard" ? -heel : heel; // the side raised (+) or pressed down (-) by the heel
  if (need > kind.elevation.up + up) return "short";
  if (need < -kind.elevation.down + up) return "over";
  return "ok";
}

/** Where a ship seen will be in `s` seconds on her course and speed. */
const ahead = (v: ShipSeen, s: number) => ({ x: v.x + v.east * s, y: v.y + v.north * s, heading: v.heading });

/** The first rake dead reckoning foresees within the horizon, by `a` of `b`, and in how long (s); or null. */
function foreseeRake(a: ShipSeen, b: ShipSeen, horizon = FORESEE_S): { rake: Rake; inSeconds: number } | null {
  for (let s = FORESEE_STEP; s <= horizon; s += FORESEE_STEP) {
    const r = rakeOf(ahead(a, s), ahead(b, s));
    if (r && rangeTo(ahead(a, s), ahead(b, s)) <= reachOf(a.cls).long) return { rake: r, inSeconds: s };
  }
  return null;
}

/** Every fact a captain weighs, from my side. */
export interface Facts {
  range: number;
  band: RangeBand;
  /** How fast the range closes (kn; opening is less than 0). */
  closingKn: number;
  /** Our closest approach on our present courses: in how long (s), and how near (m). */
  cpa: { inSeconds: number; distance: number };
  gauge: Gauge;
  /** Where she lies on my bow, and I on hers (deg, + to starboard). */
  herBearing: number;
  myAspect: number;
  /** The side of mine that bears on her, and of hers on me, or null. */
  mySide: GunSide | null;
  herSide: GunSide | null;
  /** I rake her now, or she me: in a raking position, within the guns' reach. */
  iRake: Rake | null;
  sheRakes: Rake | null;
  /** Dead reckoning: a rake coming within a minute, either way. */
  iWillRake: Rake | null;
  sheWillRake: Rake | null;
  /** The weight of each broadside (lb) that carries to this range. */
  myBroadside: number;
  herBroadside: number;
  /** What my heel does to the side that bears on her (or would, abeam). */
  myHeel: HeelEffect;
  herHeel: HeelEffect;
  /** Each ship's speed over the ground (kn). */
  mySpeedKn: number;
  herSpeedKn: number;
  wind: { from: number; kn: number };
}

/** The side that bears on her now, or the side she would lie on were she brought abeam. */
const sideToward = (me: ShipSeen, at: Pt): GunSide => sideBearing(me, at) ?? (relativeBearing(me, at) >= 0 ? "starboard" : "larboard");

/** `foresee`: how far ahead (s) I look for her standing to cross my bow or stern (a captain's figure, V4). */
export function factsOf(me: ShipSeen, her: ShipSeen, wind: { from: number; kn: number }, _t: number, foresee = FORESEE_S): Facts {
  const range = rangeTo(me, her);
  const cpa = closestApproach(me, her);
  const iWill = foreseeRake(me, her), sheWill = foreseeRake(her, me, foresee);
  return {
    range,
    band: bandOf(range, me.cls, her.cls),
    closingKn: closingRate(me, her) / KNOT,
    cpa: { inSeconds: cpa.t, distance: cpa.distance },
    gauge: gaugeOf(me, her, wind.from),
    herBearing: relativeBearing(me, her),
    myAspect: aspect(her, me),
    mySide: sideBearing(me, her),
    herSide: sideBearing(her, me),
    iRake: range <= reachOf(me.cls).long ? rakeOf(me, her) : null,
    sheRakes: range <= reachOf(her.cls).long ? rakeOf(her, me) : null,
    iWillRake: iWill?.rake ?? null,
    sheWillRake: sheWill?.rake ?? null,
    myBroadside: broadsideAt(me.cls, range),
    herBroadside: broadsideAt(her.cls, range),
    myHeel: heelAgainst(me.cls, me.heel, sideToward(me, her), range),
    herHeel: heelAgainst(her.cls, her.heel, sideToward(her, me), range),
    mySpeedKn: Maths.hypot(me.east, me.north) / KNOT,
    herSpeedKn: Maths.hypot(her.east, her.north) / KNOT,
    wind,
  };
}
