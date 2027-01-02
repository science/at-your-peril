/**
 * Anchoring (docs/design/anchoring.md): each ship's anchors and cables as they stand, and, as the plan's
 * steps are built, letting go, riding, holding, dragging, weighing, slipping and kedging.
 *
 * A1: the state of each anchor, kept on the vessel from the first time it is asked for. At sea every anchor
 * is stowed and every cable unbent (Lever: the bower cables are bent "when Land is expected to be made").
 */
import { inPlace, ropeOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { rocky, bottomAt, chartDangers, chartSays, chartedDepth, coastPoint, depthAt, tideHeight, type Bottom } from "../coast/coast.ts";
import { draughtOf } from "./lighten.ts";
import { shoalRoute } from "./shoal-route.ts";
import { followRoute, type RouteLeg } from "../crew/pilot.ts";
import type { Pt } from "../core/relative.ts";
import { seaYawSpectrum } from "../sea/effects.ts";
import { currentWind } from "../weather/wind.ts";
import { FATHOM, cableStrength, type AnchorId, type AnchorSpec } from "../ship/ground-tackle.ts";
import { addPull, dropPulls } from "./pulls.ts";
import { drawInOrder, drawParty, partyMen, partyOf, releaseParty } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { belay, issueOrder, issueOrders, stopAlongside, stopSpeed, stopStation } from "./orders.ts";
import { orderHelm } from "../crew/master.ts";
import { easySail, isSet, presetSet } from "../ship/ship.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { toKnots, YARD } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import { endOf } from "./tow.ts";
import { noteLoss, type AnchorLoss } from "./anchor-loss.ts";
import { boatOfficerOf, ropeBusy, seaRisk } from "./boat-officer.ts";
import { boatVessel, hoistOutInTurn } from "./boats.ts";
import { boatWorkInHand, tooMuchSeaToHoist, waiting, waitsFor } from "../crew/boats.ts";
import { setAllowed } from "./tide-set.ts";
import { startLayingOut } from "./laying-out.ts";
import type { GameEvent, OrderSpec } from "./types.ts";
import { carriesHoveTo, shoalOn, whereToTurn, whyNotUp } from "./round-up.ts";
import { DT, ours, rngOf, type Vessel, type World } from "./world.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { stepLayingBack } from "./lay-back.ts";
import { sweepsOut } from "./sweeps.ts";
import { questionLine } from "./to-the-line.ts";
import { wayOut } from "./channel.ts";
import { outsideTheBar } from "./channel.ts";
import { berthDepth, nearEnough } from "./channel-lie-outside.ts";
import { ENTRY } from "./channel-entry.ts";
import { soughtHere, waitsToLetGo, type Against } from "./doubtful-berth.ts";

/** Gravity (m/s²). */
const G = 9.80665;

/**
 * Where an anchor is: `stowed` (at the cathead or in the chains, or on the booms for the stream and kedge),
 * `cock-billed` (hanging from the cathead ready to let go), `down` (on the bottom at `at`, her cable out to
 * `out` m), `weighing` (a-weigh, being hove up to the cathead), `slipped` (on the bottom with a buoy on its
 * cable's end, no longer hers to pull), `lost`.
 */
export type AnchorWhere = "stowed" | "cock-billed" | "down" | "weighing" | "slipped" | "lost" | "laying-out";

export interface AnchorState {
  id: AnchorId;
  where: AnchorWhere;
  /** Her cable is clinched to the anchor's ring and ranged ready to run. */
  bent: boolean;
  /** Cable veered from the hawse, m: 0 unless down. */
  out: number;
  /** On the bottom (down or slipped): its place in the world (m). */
  at?: { x: number; y: number };
  /** When it was let go (s). */
  letGoAt?: number;
  /** Laid out by boat while she was aground, to haul her off: afloat again, it only holds her (anchor-watch.ts). */
  hauls?: true;
  /** Down and dragging: how far it has slid since it last held (m); the master's "driving" (anchor-watch.ts). */
  slid?: number;
  /** Down: the master has offered to take the captain's leadsman out of the chains (anchor-watch.ts), not to ask again. */
  leadAsked?: true;
  /** Down and dragging: where it lay when it began to slide since it last held (the god view's track, A11). */
  dragFrom?: { x: number; y: number };
  /** Its driving told the captain (past DRAG_TOLD): then, and only then, its biting again is told. */
  toldDrag?: boolean;
  /** How many times she has been told this anchor drags (kept through letting go again: the day's record). */
  drags?: number;
  /** Reported brought up on it before it bit (a light air, T89): its first bite is not told again. */
  upTold?: boolean;
  /** Down: it has bitten since it was let go; it is dragging now. */
  bitten?: boolean;
  dragging?: boolean;
  /** The cable's tension now, as it has stood over HOLD_MEAN_S, and the most since let go (N). */
  tension?: number;
  mean?: number;
  /** The cable's tension as the master on deck judges it, over WATCH_MEAN_S (N): his "riding hard" (anchor-watch.ts). */
  watch?: number;
  peak?: number;
  /** The share of its strength the cable has lost to chafe. */
  wear?: number;
  /** The sea's phase on this cable (rad), drawn when let go; the hawse-to-anchor distance at the last step (m). */
  phase?: number;
  last?: number;
  /** The work in hand at it (A4), with its party "anchor:<id>". */
  work?: AnchorWork;
  /**
   * A3: her bearing from the anchor while the cable has a strain on it (deg), and what it was when the cable
   * went slack; how many times she has swung right over it; whether the cable has taken a turn round it.
   */
  lie?: number;
  slackLie?: number;
  swings?: number;
  foul?: boolean;
  /** A6: slipped or cut, where its buoy floats (m); the length of its cable lost by cutting (m). */
  buoy?: { x: number; y: number };
  /** T178: a rope and a buoy being passed to its cable's end (done at this time), and passed: ready to slip (`buoyCable`). */
  buoying?: number;
  buoyed?: true;
  /** A13: lost (slipped, cut or parted), its circumstances judged as it went (anchor-loss.ts); dropped if recovered. */
  loss?: AnchorLoss;
  cableLost?: number;
  /** A7: a spring from her quarter to this anchor's ring. */
  spring?: Spring;
  /** A8: where its cable comes in, when not at her hawse: a stern port, for an anchor laid out astern. */
  lead?: Lead;
  /** A11: where the master pencilled it on the chart as it went down, ours only: his reckoning of her, and the anchor's
   * bearing and distance from her as seen (the chart's anchor; it stays put if she drags, as his pencil would). */
  pencilled?: Pt;
  /** T90: being bent to be laid out by boat (bendAndLayOut): where, as ordered; carried out when bent. */
  layAfter?: LaidWhere;
}

/**
 * Work at an anchor: bending its cable (done at `until`), veering or heaving in to `to` m, weighing (heaving in
 * to up and down, then a-weigh and up to the cathead, `up` m still to come), catting and fishing (done at `until`).
 */
export type AnchorWork =
  | { kind: "bend"; until: number }
  | { kind: "veer"; to: number }
  | { kind: "heave"; to: number; men: number; weigh: boolean; at?: number; upAndDown?: boolean; up?: number; foul?: boolean; standSince?: number; standTold?: boolean }
  | { kind: "cat"; until: number }
  | { kind: "slip"; until: number }
  | LayOutWork
  | { kind: "recover"; until: number };

/** Where an anchor is laid out: a true bearing and a distance (m) from her, and the way in words when it was ordered by the compass. */
export interface LaidWhere { bearing: number; distance: number; way?: string }

/**
 * Laying out by boat (A8a timed; A8b by the launch on the water). With `boat`, `until` is only the estimate: the
 * launch's errand ends it, by setting `dropAt` where she lets the anchor go; `last` is where she was last seen,
 * for an anchor lost with her; `from` is where the anchor lay before, if she never gets away with it.
 */
export interface LayOutWork {
  kind: "lay-out";
  /** She was aground when it was ordered: it is to haul her off. */
  hauls?: true;
  until: number;
  to: Pt;
  lead: Lead;
  boat?: string;
  started?: true;
  dropAt?: Pt;
  last?: Pt;
  from?: AnchorWhere;
  /** The way it was laid, as it was ordered by the compass: "to the westward". */
  way?: string;
}

/** Her anchors as they stand, made when first asked for (all stowed, unbent); none if her class has no ground tackle. */
export function tackleOf(v: Vessel): AnchorState[] {
  if (v.anchors) return v.anchors;
  const specs = v.cls.groundTackle?.anchors;
  if (!specs) return [];
  return (v.anchors = specs.map((a) => ({ id: a.id, where: "stowed", bent: false, out: 0 })));
}

// ---------------------------------------------------------------------------------------------------------
// A2: the cable and the anchor (anchoring.md, M3 and M4).
//
// The cable is the tow's damped spring (towing.md) from her hawse to the anchor on the bottom: it pulls only
// when the distance from hawse to anchor, the depth counted, nears what is veered; its stiffness is its
// strength over the stretch at which it parts; the sea surges her against it as it surges a tow. Its weight
// in water (about 3 kg a metre) makes little sag under a strain, so the model keeps only the angle at which
// it leaves the bottom, which lifts the anchor's shank and costs it its hold.
//
// The anchor holds its weight times a factor for the bottom's kind, times a factor for that angle. It holds
// against the cable's tension as it has stood over some seconds (`mean`): a snatch in a sea is too quick to
// drag it, but can part the cable, which is judged on the tension at each moment. Pulled past its hold it
// comes home, dragging toward her, and bites again by the seeded dice, soon on good ground, seldom on rock.
// Let go, it drags a little before it first bites. The cable chafes at the hawse while it is strained, and
// on a rock bottom, and is weaker for it. All figures are ESTIMATES (docs/references/anchors.md, 3 and 5).
// ---------------------------------------------------------------------------------------------------------

/** An anchor's hold on each bottom, as a multiple of its weight with the pull along the ground. */
export const BOTTOM_HOLD: Record<Bottom, number> = {
  sand: 5, mud: 5, unknown: 5, shell: 3.5, gravel: 3, rock: 1, "fine sand": 5, "coarse sand": 4.5, stones: 2.5, weed: 1.2,
};
/** How readily it bites, a chance each second while dragging (biting faster with the pull along the ground). */
export const BOTTOM_BITE: Record<Bottom, number> = {
  sand: 0.04, mud: 0.04, unknown: 0.04, shell: 0.02, gravel: 0.015, rock: 0.003, "fine sand": 0.04, "coarse sand": 0.03, stones: 0.01, weed: 0.004,
};
/** The cable's angle at the anchor (deg) at which its hold is gone: the hold falls as (angle / this)^1.5. */
export const LIFT_ANGLE = 25;
/** Dragging, it holds this share of its hold, sliding through the ground. */
export const SLIDING = 0.6;
/** How fast it drags (m/s) for each multiple of its sliding hold the pull exceeds it by, and at most. */
const DRAG_RATE = 0.4, DRAG_MAX = 1;
/** Seconds over which the tension is taken for the anchor's hold: shorter pulls are snatches. */
export const HOLD_MEAN_S = 10;
/** Dragging is told once it has slid this far (m): a slip of a few metres and a bite again is nothing to report. */
export const DRAG_TOLD = 10;
/** The master's measure of the strain, over minutes: she yaws and snubs, and he judges the whole (s). */
export const WATCH_MEAN_S = 300;
/** The hawse's height above the water (m), counted with the depth. */
export const HAWSE_HEIGHT = 3;
/** The cable's stretch before it parts as a share of its length, and its damping (the tow's, towing.md). */
const CABLE_STRETCH = 0.25, CABLE_DAMPING = 0.4;
/**
 * The share of the sea's surge a ship riding head to it puts on her cable, her bow lifting to it and the cable's
 * sag taking up the rest (ESTIMATE; a hulk in tow takes the whole), and the groups of waves (the tow's).
 */
const RIDING_SURGE = 0.5, GROUP = 0.6, GROUP_WAVES = 8;
/** Chafe: the share of its strength a cable loses for each hour at its full strength, and on rock besides. */
const CHAFE_PER_HOUR = 0.1, ROCK_CHAFE_PER_HOUR = 0.05;
/** A 13½-inch cable's weight in sea water (N/m): about 3 kg a metre (anchors.md, 1); others by girth squared. */
const CABLE_WEIGHT_13 = 3 * G;
/** Slack beyond this (m), the hanging cable pulls nothing to speak of; within it, it pulls as a catenary does. */
const SAG_SPAN = 20, SAG_FLOOR = 0.5;
/**
 * The sea's steady push on a ship riding head to it (wave drift), which the sailing step's calibrated hull
 * leaves out: ½ρg(H/2)² × her beam × DRIFT_SHARE, toward where the sea runs, while an anchor is down. The
 * share is small because the waves are long against so short a hull (ESTIMATE): about 9 kN on the sloop in a
 * 2 m sea, 30 in 4 m, 70 in 6 m.
 */
export const DRIFT_SHARE = 0.15;
/**
 * A hull shorter than this on the waterline (m) rides the seas rather than standing in their way, and the drift
 * on her falls as the cube of her length against it (the long-wave limit, taken against the seas of force 6 and
 * more, all three times her length or longer; ESTIMATE, Decided here 19). The sloop and every larger ship keep the
 * whole share; a coaster of 14 m has a third of it.
 */
export const DRIFT_FULL_LWL = 20;
const RHO_G_SEA = 1025 * G;
/** The longest wave's period the model uses (s), by the sea (the tow's). */
const wavePeriod = (h: number): number => seaYawSpectrum(h).period;
/** The share of the wave drift on her, for her length. */
export function driftShare(lwl: number): number {
  return DRIFT_SHARE * Math.min(1, Maths.pow(lwl / DRIFT_FULL_LWL, 3));
}

/** The master pencils our anchor on the chart where he reckons it went down (A11): her reckoned place, and the offset seen. */
function pencil(world: World, v: Vessel, a: AnchorState): void {
  if (v !== ours(world) || !a.at) return;
  const r = reckonedOf(world);
  a.pencilled = { x: r.x + a.at.x - v.ship.x, y: r.y + a.at.y - v.ship.y };
}

/** Her hawse (the bow, at the waterline), in the world's frame. */
export function hawseOf(v: Vessel): Pt {
  return endOf(v, "bow");
}

const specOf = (v: Vessel, id: AnchorId): AnchorSpec | undefined => v.cls.groundTackle?.anchors.find((a) => a.id === id);

/** A cable's strength now (N): new, less its chafe. */
export function cableStrengthNow(v: Vessel, a: AnchorState): number {
  const spec = specOf(v, a.id);
  return spec ? cableStrength(spec.cable.circ) * (1 - (a.wear ?? 0)) : 0;
}

/**
 * The pull of a slack cable by its own weight (N), `slack` m short of straight: the sag of a hanging rope,
 * H = wL^1.5 / sqrt(24 × slack), from SAG_FLOOR m of slack (so it is finite when straight) and none at SAG_SPAN.
 * A long scope pulls gently over many metres; a short one hardly at all, then all at once.
 */
export function sagPull(circ: number, out: number, slack: number): number {
  const w = CABLE_WEIGHT_13 * (circ / 13.5) ** 2, k = (w * Maths.pow(out, 1.5)) / Math.sqrt(24);
  const at = (x: number) => k / Math.sqrt(x + SAG_FLOOR);
  return Math.max(0, at(Math.max(0, slack)) - at(SAG_SPAN));
}

/** The angle (deg) at which the cable leaves the bottom: the depth over what is veered, taut. */
export function cableAngle(depth: number, out: number): number {
  const h = Math.max(0, depth) + HAWSE_HEIGHT;
  return out <= h ? 90 : (Maths.asin(h / out) * 180) / Math.PI;
}

/** The share of an anchor's hold its cable's angle leaves it. */
export function angleFactor(angle: number): number {
  return Math.max(0, 1 - Maths.pow(angle / LIFT_ANGLE, 1.5));
}

/** What an anchor down holds (N) against a steady pull, by its weight, the bottom and the cable's angle. */
export function holdingOf(world: World, v: Vessel, a: AnchorState): number {
  const spec = specOf(v, a.id);
  if (!spec || !a.at) return 0;
  const bottom = bottomAt(world, a.at);
  return spec.weight * G * BOTTOM_HOLD[bottom] * angleFactor(cableAngle(depthAt(world, a.at), a.out)) * (a.foul ? FOUL_HOLD : 1);
}

export type LetGoAnswer = { ok: true } | { ok: false; why: "no such anchor" | "not bent" | "already down" | "aground" };

/**
 * Let go an anchor at once, under her hawse, with `out` m of cable veered (anchoring.md, A2; the work and its
 * times are A4's). It must be bent. It lies where it fell and has not yet bitten.
 */
export function letGo(world: World, v: Vessel, id: AnchorId, out: number): LetGoAnswer {
  const a = tackleOf(v).find((x) => x.id === id), spec = specOf(v, id);
  if (!a || !spec) return { ok: false, why: "no such anchor" };
  if (!a.bent) return { ok: false, why: "not bent" };
  if (a.where === "down") return { ok: false, why: "already down" };
  const at = hawseOf(v);
  if (depthAt(world, at) <= 0) return { ok: false, why: "aground" };
  delete v.turnAsked; // another anchoring: he may ask again to turn her before she weighs (turn-first.ts)
  a.where = "down";
  a.at = at;
  a.letGoAt = world.t;
  pencil(world, v, a);
  delete a.lead;
  delete a.hauls;
  a.out = Math.min(out, spec.cable.length);
  a.bitten = false;
  a.dragging = true;
  delete a.slid;
  delete a.dragFrom;
  delete a.toldDrag;
  a.tension = 0;
  a.mean = 0;
  a.watch = 0;
  a.peak = 0;
  a.phase = 2 * Math.PI * rngOf(world, v).next();
  delete a.last;
  return { ok: true };
}

/**
 * "Let go the anchor" (the deck's answer, and an order kept till the cable was bent; T247): let go where she is, and the cable
 * veered to the service the wind wants. The depth there, and the cable to be veered to (m).
 */
export function letGoHere(world: World, v: Vessel, id: AnchorId): { ok: true; depth: number; to: number } | Extract<LetGoAnswer, { ok: false }> {
  const depth = Math.max(0, depthAt(world, hawseOf(v)));
  const r = letGo(world, v, id, depth + HAWSE_HEIGHT + 2);
  if (!r.ok) return r;
  const to = serviceNow(world) * depth;
  veerTo(world, v, id, Math.round(to / FATHOM) * FATHOM);
  return { ok: true, depth, to };
}

/** An anchor hove up to the cathead, and not yet catted or since, let go again where she is (shift-berth.ts). Null while it is coming up yet. */
export function letGoAgain(world: World, v: Vessel, id: AnchorId): { depth: number; to: number } | null {
  const a = tackleOf(v).find((x) => x.id === id);
  if (!a || (a.work && a.work.kind !== "cat") || a.where === "down") return null;
  if (a.work) { delete a.work; releaseParty(v, partyIdOf(id)); }
  const r = letGoHere(world, v, id);
  return r.ok ? { depth: r.depth, to: r.to } : null;
}

/**
 * Each step, before the ships are stepped (after `clearPulls`): every anchor down pulls her by its cable; it
 * holds, drags or bites; its cable chafes, and parts past its strength.
 */
export function stepAnchors(world: World): GameEvent[] {
  const told: GameEvent[] = [];
  for (const v of world.ships) {
    if (!v.anchors) continue;
    // Another vessel's anchors are her people's matter: what they say is not told to our captain (Decided here 19).
    const out: GameEvent[] = v === world.ships[0] ? told : [];
    out.push(...anchorIfThere(world, v));
    if (v.comingTo) out.push(...stepComingTo(world, v));
    if (v.layingBack) out.push(...stepLayingBack(world, v));
    for (const a of v.anchors) if (a.work) out.push(...stepWork(world, v, a));
    const riding = v.buoyNext && v.anchors.find((a) => a.where === "down" && !a.lead);
    if (riding) { delete v.buoyNext; buoyCable(world, v, riding.id); }
    for (const a of v.anchors) if (a.buoying !== undefined && world.t >= a.buoying - 1e-9) {
      delete a.buoying;
      a.buoyed = true;
      out.push({ t: world.t, type: "CableBuoyed", significance: 1, data: { anchor: a.id } });
    }
    // Riding to an anchor at her hawse: the master does not take her surging back for sternway (crew/master.ts).
    const moored = v.anchors.some((a) => a.where === "down" && !a.lead);
    if (moored) v.crew.moored = true;
    else delete v.crew.moored;
    if (!v.anchors.some((a) => a.where === "down")) continue;
    // The sea's drift on her while she rides, toward where it runs (from the wind's quarter).
    const H = world.sea.waveHeight, drift = 0.5 * RHO_G_SEA * (H / 2) ** 2 * v.cls.hull.beam * driftShare(v.cls.hull.lwl);
    const toward = ((currentWind(world.wind).dir + 180) * Math.PI) / 180;
    if (drift > 0) addPull(v.ship, { from: "sea", fx: drift * Maths.sin(toward), fy: drift * Maths.cos(toward), x: 0, y: 0 });
    for (const a of v.anchors) {
      if (a.where !== "down" || !a.at) continue;
      out.push(...stepCable(world, v, a));
      if (a.spring && a.where === "down") out.push(...stepSpring(world, v, a));
    }
  }
  return told;
}

function stepCable(world: World, v: Vessel, a: AnchorState): GameEvent[] {
  const spec = specOf(v, a.id)!;
  const hawse = leadOf(v, a);
  const dx = hawse.x - a.at!.x, dy = hawse.y - a.at!.y, flat = Maths.hypot(dx, dy) || 1e-9;
  const depth = Math.max(0, depthAt(world, a.at!)) + HAWSE_HEIGHT;
  const d = Maths.hypot(flat, depth);
  // Opening: the distance's change since the last step (the anchor is still, so this is her hawse's motion).
  const rate = a.last === undefined ? 0 : (d - a.last) / DT;
  a.last = d;
  const strength = cableStrengthNow(v, a);
  const stiffness = cableStrength(spec.cable.circ) / (CABLE_STRETCH * Math.max(a.out, depth));
  // The sea surges her against the cable at its period, in groups (the tow's model).
  const H = world.sea.waveHeight, T = wavePeriod(H), w = (2 * Math.PI) / T;
  const group = 1 + GROUP * Maths.sin((w * world.t) / GROUP_WAVES + 2 * (a.phase ?? 0));
  const surge = ((Math.PI * H) / T) * RIDING_SURGE * group, swing = w * world.t + (a.phase ?? 0);
  const stretch = d - a.out + (surge / w) * Maths.sin(swing);
  const damping = 2 * CABLE_DAMPING * Math.sqrt(stiffness * v.cls.hull.displacement);
  // Short of straight, the hanging cable's weight; straight, its stretch and damping besides.
  const sag = sagPull(spec.cable.circ, a.out, -stretch);
  const tension = stretch > 0 ? Math.max(0, sag + stiffness * stretch + damping * (rate + surge * Maths.cos(swing))) : sag;
  a.tension = tension;
  a.peak = Math.max(a.peak ?? 0, tension);
  a.mean = (a.mean ?? 0) + (tension - (a.mean ?? 0)) * Math.min(1, DT / HOLD_MEAN_S);
  a.watch = (a.watch ?? 0) + (tension - (a.watch ?? 0)) * Math.min(1, DT / WATCH_MEAN_S);
  const ours = v === world.ships[0];
  const swung = watchSwing(world, v, a, (Maths.atan2(dx, dy) * 180) / Math.PI);
  // Chafe, while strained, at the hawse; and on rock.
  const rock = rocky(bottomAt(world, a.at!));
  a.wear = Math.min(0.9, (a.wear ?? 0) + (DT / 3600) * (CHAFE_PER_HOUR * (tension / cableStrength(spec.cable.circ)) + (rock && tension > 0 ? ROCK_CHAFE_PER_HOUR : 0)));
  if (tension > strength) {
    noteLoss(world, v, a, "parted");
    a.where = "lost";
    dropSpring(v, a);
    delete a.at;
    a.out = 0;
    a.tension = 0;
    if (a.work) { releaseParty(v, partyIdOf(a.id)); delete a.work; }
    freeOfAll(world, v, true);
    return ours ? [{ t: world.t, type: "CableParted", significance: 3, data: { anchor: a.id, tension, strength } }] : [];
  }
  // The pull on her, along the ground toward the anchor, at her hawse (its point on her: the bow).
  const horizontal = tension * (flat / d);
  addPull(v.ship, { from: "cable", fx: (-dx / flat) * horizontal, fy: (-dy / flat) * horizontal, x: ((a.lead === "stern" ? -1 : 1) * v.cls.hull.lwl) / 2, y: 0 });
  // The anchor: holds, drags or bites, against the tension as it has stood (along the ground).
  const events: GameEvent[] = swung;
  const hold = holdingOf(world, v, a), pull = (a.mean ?? 0) * (flat / d);
  const rng = rngOf(world, v);
  if (a.dragging) {
    const sliding = SLIDING * hold;
    if (pull > sliding) {
      const step = Math.min(DRAG_MAX, DRAG_RATE * (pull / Math.max(sliding, 1) - 1)) * DT;
      const counted = (!a.work && v.layingBack?.anchor !== a.id) || (a.lead && a.work?.kind === "heave");
      if (counted && a.slid === undefined) a.dragFrom = { ...a.at! };
      a.at = { x: a.at!.x + (dx / flat) * step, y: a.at!.y + (dy / flat) * step };
      // Dragged along while its cable is veered or hove is the work, not driving: counted only when left to ride.
      // An anchor laid out and hove on is another matter (T90): its coming home is what the heaving is watched for.
      if (counted) a.slid = (a.slid ?? 0) + step;
      if (!a.toldDrag && (a.slid ?? 0) > DRAG_TOLD && !(v.comingTo?.anchor === a.id && !a.bitten)) {
        a.toldDrag = true;
        a.drags = (a.drags ?? 0) + 1;
        if (ours) events.push({ t: world.t, type: "AnchorDragging", significance: 3, data: { anchor: a.id, ...laidOf(a) } });
      }
    }
    const angle = cableAngle(depthAt(world, a.at!), a.out);
    // It bites only once it has stopped sliding, with the strain on it.
    if (pull > 0.05 * hold && pull <= sliding && rng.next() < BOTTOM_BITE[bottomAt(world, a.at!)] * angleFactor(angle) * DT) {
      a.dragging = false;
      delete a.slid;
      delete a.dragFrom;
      const first = !a.bitten, told = !!a.toldDrag, upTold = !!a.upTold;
      delete a.toldDrag;
      delete a.upTold;
      a.bitten = true;
      // Coming to, the master reports her brought up himself, with the depth and the ground. Biting again after
      // a slip too short to tell is not told either.
      if (first && v.comingTo?.anchor === a.id) v.comingTo.bitten = true;
      // Laying her back on it, he says so as he takes the sail in (lay-back.ts).
      else if (first && v.layingBack?.anchor === a.id) { /* told there */ }
      else if (ours && ((first && !upTold) || told)) events.push({ t: world.t, type: first ? "AnchorBitten" : "AnchorHolding", significance: 1, data: { anchor: a.id, ...laidOf(a) } });
    }
  } else if (pull > hold) {
    // It comes home: told once it has slid DRAG_TOLD, above.
    a.dragging = true;
    a.slid = 0;
  }
  return events;
}

// ---------------------------------------------------------------------------------------------------------
// A4: the work at the anchors and who does it (anchoring.md, M6). Times and hands are ESTIMATES from the
// research note (sections 1, 2 and 5): a bower's cable bent by about ten men in ten minutes, the sheet's in
// fifteen (got over the side by tackles first); veering as fast as the stoppers let it run; heaving in at the
// capstan, the messenger and nippers, about two fathoms a minute with her full party in fair weather and slower
// against a strain, nothing past what the bars can hold; weighing from fifty fathoms about half an hour.
// ---------------------------------------------------------------------------------------------------------

/** Men to bend a cable, and how long (s) for a bower, the sheet, and the stream's or kedge's hawser. */
export const BEND_MEN = 10;
export const BEND_S: Record<AnchorId, number> = { "best-bower": 600, "small-bower": 600, sheet: 900, stream: 300, kedge: 300 };
/** Veering (m/s): a fathom every three or four seconds at the stoppers. */
export const VEER_RATE = 0.5;
/** The capstan's party as a share of her company: some 36 at the bars of a sloop and ten more about it. */
export const CAPSTAN_SHARE = 0.38;
/** Heaving in with her full party and no strain (m/s): about two fathoms a minute. */
export const HEAVE_RATE = (2 * FATHOM) / 60;
/** What each man at the capstan holds on the messenger (N): Boyd's 70 men to 4½ tons, a sloop's about 27 kN. */
export const PULL_PER_MAN = 600;
/** Catting and fishing an anchor a-weigh (s). */
export const CAT_S = 300;
/** Up and down: the cable within this of the depth (m). */
const UP_AND_DOWN = 2;

/** The party at an anchor's work. */
export const partyIdOf = (id: AnchorId): string => `anchor:${id}`;
/** The capstan's party for her company. */
export const capstanMen = (v: Vessel): number => Math.round(CAPSTAN_SHARE * v.cls.complement);

/**
 * Men to the capstan as a party: the sail trimmers not at quarters; at quarters (T131) the hands to spare, then the
 * sail trimmers she can spare, then the guns' crews for the rest, at once (the cable will not wait on a question).
 * How many came.
 */
function capstanDraw(world: World, v: Vessel, id: string): number {
  const men = capstanMen(v);
  if (!atQuarters(world, v)) { const r = drawParty(world, v, id, men, "trimmers"); return r.ok ? r.men : 0; }
  const o = drawInOrder(world, v, id, men);
  const r = o.short ? drawParty(world, v, id, o.short, "guns") : null;
  return o.spare + o.trimmers + (r?.ok ? r.men : 0);
}
const fathoms = (m: number): number => Math.round(m / FATHOM);

export type WorkAnswer<Why extends string> = { ok: true; seconds?: number } | { ok: false; why: Why };

/** An anchor laid out (A8), told as one to heave on (T90): the event's data says so. */
const laidOf = (a: AnchorState): { laid?: true } => (a.lead ? { laid: true } : {});

/** Hove taut on an anchor laid out with her aground and the capstan at a stand this long (s), she will not come: told. */
export const STAND_S = 120;

/**
 * Heaving on an anchor laid out, aground (T90): the bars at a stand, the cable coming in at less than a tenth of
 * its rate for STAND_S, and she does not come. The first lieutenant says so once; the men hold the strain.
 */
function capstanStand(world: World, v: Vessel, a: AnchorState, w: Extract<AnchorWork, { kind: "heave" }>, rate: number,
  say: (type: string, data?: Record<string, unknown>, significance?: GameEvent["significance"]) => GameEvent[]): GameEvent[] {
  if (!a.lead || !v.ship.aground || rate > 0.1 * HEAVE_RATE) { delete w.standSince; return []; }
  w.standSince ??= world.t;
  if (w.standTold || world.t - w.standSince < STAND_S) return [];
  w.standTold = true;
  return say("CapstanStand", { fathoms: fathoms(a.out) }, 2);
}

/** Bend an anchor's cable and cock-bill it (a bower or the sheet), or bend the stream's or kedge's hawser. */
export function bendCable(world: World, v: Vessel, id: AnchorId): WorkAnswer<"no such anchor" | "already" | "in hand"> {
  const a = tackleOf(v).find((x) => x.id === id);
  if (!a) return { ok: false, why: "no such anchor" };
  if (a.work) return { ok: false, why: "in hand" };
  if (a.bent) return { ok: false, why: "already" };
  drawParty(world, v, partyIdOf(id), BEND_MEN, "trimmers");
  a.work = { kind: "bend", until: world.t + BEND_S[id] };
  return { ok: true, seconds: BEND_S[id] };
}

/** Veer an anchor's cable to `to` m (at most its length). */
export function veerTo(world: World, v: Vessel, id: AnchorId, to: number): WorkAnswer<"no such anchor" | "not down"> {
  const a = tackleOf(v).find((x) => x.id === id), spec = specOf(v, id);
  if (!a || !spec) return { ok: false, why: "no such anchor" };
  if (a.where !== "down") return { ok: false, why: "not down" };
  if (a.work?.kind === "heave") releaseParty(v, partyIdOf(id));
  a.work = { kind: "veer", to: Math.min(to, spec.cable.length - (a.cableLost ?? 0)) };
  return { ok: true };
}

/** Heave an anchor's cable in at the capstan to `to` m; `weigh`, on until it is a-weigh, catted and fished. */
export function heaveTo(world: World, v: Vessel, id: AnchorId, to: number, weigh = false): WorkAnswer<"no such anchor" | "not down" | "no men"> {
  const a = tackleOf(v).find((x) => x.id === id);
  if (!a) return { ok: false, why: "no such anchor" };
  if (a.where !== "down") return { ok: false, why: "not down" };
  const party = partyOf(v, partyIdOf(id));
  let men = partyMen(party);
  if (!men) {
    const drawn = capstanDraw(world, v, partyIdOf(id));
    if (!drawn) return { ok: false, why: "no men" };
    men = drawn;
  }
  if (weigh) dropSpring(v, a);
  a.work = { kind: "heave", to: Math.max(0, to), men, weigh, at: world.t };
  return { ok: true };
}

/** The capstan stopped, for every anchor still down (belayed, T245): each holds by what cable is out, which is given (m). */
export function stopHeaving(v: Vessel): number[] {
  const coming = tackleOf(v).filter((a) => a.where === "down" && !a.lead && a.work?.kind === "heave");
  for (const a of coming) { delete a.work; releaseParty(v, partyIdOf(a.id)); }
  return coming.map((a) => a.out ?? 0);
}

/** Weigh an anchor: heave in to up and down, break it out, heave it up to the cathead, cat and fish it. */
export function weigh(world: World, v: Vessel, id: AnchorId): WorkAnswer<"no such anchor" | "not down" | "no men"> {
  return heaveTo(world, v, id, 0, true);
}

/**
 * How long till an anchor weighed now is off the bottom and she is free (s), with the full party at the bars. Catting it is `CAT_S` more, and holds her in
 * nothing: told of the two together, a captain with a tide to catch thought weighing three times as long as it is (the newcomer's play, 2026-12-27).
 */
export const freeIn = (world: World, a: AnchorState): number => Math.max(0, (a.out ?? 0) - (a.at ? Math.max(0, depthAt(world, a.at)) + HAWSE_HEIGHT : 0)) / HEAVE_RATE;

/**
 * Orders that mean her to sail, given at anchor (A10b; "get her under way"): the master weighs every anchor down
 * first (not one laid out to heave on), and gives the orders when the last is a-weigh. Null if she is not at
 * anchor, or no anchor can be weighed; else the seconds until the last is a-weigh.
 */
export function weighThen(world: World, v: Vessel, specs: OrderSpec[]): { seconds: number } | null {
  if (v.ship.aground) return null;
  const down = tackleOf(v).filter((a) => a.where === "down" && !a.lead);
  if (!down.length) return null;
  let seconds = 0;
  for (const a of down) {
    if (a.work?.kind !== "heave" || !a.work.weigh) { if (!weigh(world, v, a.id).ok) return null; }
    seconds = Math.max(seconds, freeIn(world, a));
  }
  v.afterWeigh = specs;
  return { seconds };
}

/** An anchor is coming up: a course or a passage ordered now waits on it (T218), and is not worked while the cable holds her. */
export function weighingNow(v: Vessel): boolean {
  const down = tackleOf(v).filter((a) => a.where === "down" && !a.lead);
  return down.length > 0 && down.every((a) => a.work?.kind === "heave" && a.work.weigh);
}

/**
 * She rode under bare poles, and what waited wants sail on her (T223: "heave to" at anchor, yes to weighing, and she lay
 * hove to with none): topsails set to heave to under, or got under way first, as a passage is (orders.ts, withSail). Not
 * in a gale, where the sail is the captain's to say.
 */
function sailFor(world: World, v: Vessel, specs: OrderSpec[]): OrderSpec[] {
  const first = specs[0]?.kind;
  // Between the pilot's sands she has the sweeps to go by, and no sail is set there that was not ordered (the newcomer's play, fault 6).
  if (first === "steer" && sweepsOut(v) && v === ours(world) && wayOut(world) !== null) return specs;
  if (v !== ours(world) || Object.values(v.ship.sails).some((x) => isSet(x)) || beaufortForce(toKnots(world.wind.meanSpeed)) >= 8) return specs;
  if (first === "heave-to") return [{ kind: "make-sail", preset: easySail(v.cls) }, ...specs];
  return first === "steer" || first === "full-and-by" || first === "tack" || first === "wear" ? [{ kind: "under-way" }, ...specs] : specs;
}

/** Free of her last anchor, the orders that waited on it are given (weighThen; or a course ordered as the cable was slipped). */
function giveWaiting(world: World, v: Vessel): GameEvent[] | null {
  if (!v.afterWeigh || tackleOf(v).some((x) => x.where === "down" && !x.lead)) return null;
  const specs = v.afterWeigh;
  delete v.afterWeigh;
  const asks = v === ours(world) ? questionLine(world, specs) : null; // free, and sail waiting to be set close to the lee sand: he asks first
  if (asks) return [asks];
  issueOrders(world, sailFor(world, v, specs), v);
  return [];
}

function stepWork(world: World, v: Vessel, a: AnchorState): GameEvent[] {
  const w = a.work!, ours = v === world.ships[0];
  const say = (type: string, data: Record<string, unknown> = {}, significance: GameEvent["significance"] = 1): GameEvent[] =>
    ours ? [{ t: world.t, type, significance, data: { anchor: a.id, ...data } }] : [];
  if (w.kind === "bend") {
    if (world.t < w.until - 1e-9) return [];
    delete a.work;
    releaseParty(v, partyIdOf(a.id));
    a.bent = true;
    if (a.where === "stowed" && (a.id === "best-bower" || a.id === "small-bower" || a.id === "sheet")) a.where = "cock-billed";
    const after = a.layAfter;
    delete a.layAfter;
    if (after) {
      const r = layOut(world, v, a.id, after);
      if (r.ok) return say("CableBent", { layingOut: r.seconds, astern: Math.abs(norm180(after.bearing - v.ship.heading)) > 90 });
    }
    return say("CableBent");
  }
  if (w.kind === "cat") {
    if (world.t < w.until - 1e-9) return [];
    delete a.work;
    releaseParty(v, partyIdOf(a.id));
    a.where = "stowed";
    return say("AnchorCatted");
  }
  if (w.kind === "lay-out") {
    // By the launch on the water (Decided here 23): her errand says where it went down, or that it never left.
    const at = w.boat ? launchLayOut(world, v, a, w) : world.t < w.until - 1e-9 ? null : w.to;
    if (!at) return [];
    if (at === "aboard") {
      delete a.work;
      a.where = w.from ?? "cock-billed";
      return say("AnchorNotLaidOut", { boat: w.boat }, 2);
    }
    delete a.work;
    const from = endOf(v, w.lead), vertical = Math.max(0, depthAt(world, at)) + HAWSE_HEIGHT;
    const flat = Maths.hypot(at.x - from.x, at.y - from.y);
    a.where = "down";
    a.at = { ...at };
    pencil(world, v, a);
    a.lead = w.lead;
    if (w.hauls) a.hauls = true; else delete a.hauls;
    a.out = Maths.hypot(flat, vertical) + LAID_SLACK;
    a.bitten = false;
    a.dragging = true;
    delete a.slid;
    delete a.dragFrom;
    delete a.toldDrag;
    a.tension = 0;
    a.mean = 0;
    a.watch = 0;
    a.peak = 0;
    a.phase = 2 * Math.PI * rngOf(world, v).next();
    delete a.last;
    return say("AnchorLaidOut", { side: w.way ?? (w.lead === "stern" ? "astern" : "ahead"), yards: Math.round(flat / YARD / 10) * 10 }, 2);
  }
  if (w.kind === "slip") {
    if (world.t < w.until - 1e-9) return [];
    delete a.work;
    a.where = "slipped";
    a.buoy = hawseOf(v);
    unbuoy(a);
    a.tension = 0;
    a.mean = 0;
    a.watch = 0;
    if (v.comingTo?.anchor === a.id) delete v.comingTo;
    const slipped = say("CableSlipped", {}, 2), given = giveWaiting(world, v);
    if (!given) freeOfAll(world, v, true);
    return [...slipped, ...(given ?? [])];
  }
  if (w.kind === "recover") {
    if (world.t < w.until - 1e-9) return [];
    delete a.work;
    const hawse = hawseOf(v), at = a.at!;
    const vertical = Math.max(0, depthAt(world, at)) + HAWSE_HEIGHT;
    delete a.loss;
    a.where = "down";
    a.bent = true;
    delete a.lead;
    delete a.hauls;
    a.out = Maths.hypot(Maths.hypot(hawse.x - at.x, hawse.y - at.y), vertical) + 2;
    a.bitten = true;
    a.dragging = false;
    a.tension = 0;
    a.mean = 0;
    a.watch = 0;
    delete a.last;
    delete a.buoy;
    const events = say("CableRecovered", {}, 2);
    weigh(world, v, a.id);
    return events;
  }
  if (w.kind === "veer") {
    a.out = Math.min(w.to, a.out + VEER_RATE * DT);
    if (a.out < w.to - 1e-9) return [];
    delete a.work;
    return say("CableVeered", { fathoms: fathoms(a.out) });
  }
  // Heaving: the rate falls as the strain nears what the bars hold, and with fewer men.
  const full = capstanMen(v), hold = w.men * PULL_PER_MAN;
  const rate = HEAVE_RATE * Math.min(1, w.men / full) * Math.max(0, 1 - (a.mean ?? 0) / hold);
  if (a.where === "weighing") {
    w.up = Math.max(0, (w.up ?? 0) - HEAVE_RATE * Math.min(1, w.men / full) * DT);
    if (w.up > 0) return [];
    a.work = { kind: "cat", until: world.t + CAT_S + (w.foul ? FOUL_CLEAR_S : 0) };
    return w.foul ? say("AnchorFoul", {}, 2) : [];
  }
  if (a.where !== "down" || !a.at) { delete a.work; releaseParty(v, partyIdOf(a.id)); return []; }
  const vertical = Math.max(0, depthAt(world, a.at)) + HAWSE_HEIGHT;
  a.out = Math.max(w.weigh ? vertical : w.to, a.out - rate * DT);
  if (!w.weigh) {
    if (a.out > w.to + 1e-9) return capstanStand(world, v, a, w, rate, say);
    delete a.work;
    releaseParty(v, partyIdOf(a.id));
    return say("CableHoveIn", { fathoms: fathoms(a.out) });
  }
  if (a.out > vertical + UP_AND_DOWN) return [];
  if (!w.upAndDown) { w.upAndDown = true; return say("AnchorUpAndDown"); }
  // Up and down: the next heave breaks it out of the ground, and it comes up to the cathead.
  if (a.out > vertical + 1e-9) return [];
  a.where = "weighing";
  w.up = vertical - HAWSE_HEIGHT;
  if (a.foul) { w.foul = true; delete a.foul; }
  delete a.at;
  unbuoy(a);
  a.out = 0;
  a.tension = 0;
  a.mean = 0;
  a.watch = 0;
  // The last anchor a-weigh with orders waiting on it (weighThen): she is free, and they are given now.
  const given = giveWaiting(world, v);
  if (given) return given.length ? [...say("AnchorAweigh"), ...given] : say("AnchorAweigh", { then: "under-way" });
  freeOfAll(world, v, false);
  return say("AnchorAweigh");
}

/** Our ship's last anchor weighed, or its cable gone, with no course waiting on it: the master asks to cast her (`castChecks`, officers.ts). */
function freeOfAll(world: World, v: Vessel, byCable: boolean): void {
  if (v !== world.ships[0] || tackleOf(v).some((x) => x.where === "down" && !x.lead)) return;
  v.weighedAt = world.t;
  if (byCable) v.byCable = true; else delete v.byCable;
}

// ---------------------------------------------------------------------------------------------------------
// A3: riding and swinging (anchoring.md, M5). She is stepped as always with her cable among her pulls, so the
// wind and the tide's stream (T74's streamAt, through her own step) lay her down-wind and down-tide of her
// anchor and swing her as they change. Swinging right over it with the cable slack (the turn of the tide in a
// calm) the cable may take a turn round its stock or fluke: the officer of the watch sheers her clear at slack
// water (Lever), so the seeded chance is small. A foul anchor holds a third as well, and comes up foul,
// which takes longer to clear at the cathead. The master's swinging circle is checked against the lowest water
// of the coming tide.
// ---------------------------------------------------------------------------------------------------------

/** The chance the cable fouls the anchor each time she swings right over it, the watch sheering her clear. */
export const FOUL_CHANCE = 0.01;
/** A foul anchor's share of its hold. */
export const FOUL_HOLD = 0.3;
/** Clearing a foul anchor at the cathead (s), besides catting and fishing it. */
export const FOUL_CLEAR_S = 600;
/** Below this averaged tension (N) the cable is slack: she is not lying to it. */
const SLACK_N = 500;
/** A change of her lie over a slack spell greater than this (deg) is a swing over the anchor. */
const SWING_OVER = 120;

const angleBetween = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

/** Keep her lie from the anchor; a swing right over it while slack may foul it (seeded). */
function watchSwing(world: World, v: Vessel, a: AnchorState, lie: number): GameEvent[] {
  if ((a.mean ?? 0) < SLACK_N) {
    if (a.slackLie === undefined && a.lie !== undefined) a.slackLie = a.lie;
    return [];
  }
  a.lie = (lie + 360) % 360;
  if (a.slackLie === undefined) return [];
  const over = angleBetween(a.lie, a.slackLie) > SWING_OVER;
  delete a.slackLie;
  if (!over) return [];
  a.swings = (a.swings ?? 0) + 1;
  if (a.foul || rngOf(world, v).next() >= FOUL_CHANCE) return [];
  a.foul = true;
  return [];
}

/** How far ahead (s) the master looks for the lowest water, and how finely. */
const LOW_WATER_AHEAD = 13 * 3600, LOW_WATER_STEP = 600;

/**
 * The master's swinging circle (anchoring.md, M5): its radius (the cable's reach along the ground and her length),
 * and the least water anywhere within it at the lowest of the coming tide (m), where that is, and when.
 */
export function swingRoom(world: World, v: Vessel, a: Pick<AnchorState, "out" | "at">, centre?: Pt, by: "truth" | "chart" = "truth"): { radius: number; least: number; at: Pt; lowAt: number } {
  const below = by === "chart" ? chartSays : chartedDepth;
  const at = centre ?? a.at ?? hawseOf(v);
  let low = Infinity, lowAt = world.t;
  for (let t = world.t; t <= world.t + LOW_WATER_AHEAD; t += LOW_WATER_STEP) {
    const h = tideHeight(world, t, at);
    if (h < low) { low = h; lowAt = t; }
  }
  const vertical = Math.max(0, below(world, at) + low) + HAWSE_HEIGHT;
  const radius = Math.sqrt(Math.max(0, a.out * a.out - vertical * vertical)) + v.cls.hull.lwl;
  let least = Infinity, where: Pt = at;
  for (let ring = 0; ring <= 5; ring++) {
    const r = (radius * ring) / 5, n = ring === 0 ? 1 : 36;
    for (let i = 0; i < n; i++) {
      const b = (2 * Math.PI * i) / n, p = { x: at.x + r * Maths.sin(b), y: at.y + r * Maths.cos(b) };
      const d = below(world, p) + low;
      if (d < least) { least = d; where = p; }
    }
  }
  return { radius, least, at: where, lowAt };
}

// ---------------------------------------------------------------------------------------------------------
// A5: coming to an anchor at the captain's spot (anchoring.md, M6; the user, 2026-12-16: the captain chooses the
// spot, the master does the work). "Anchor here": she is rounded to where she is. "Anchor in nine fathoms": the
// master stands on her heading with the lead going until it gives the depth. He shortens to topsails, heaves her
// to, lets go when her way is off, belays the heave-to with the helm amidships, furls, veers to five times the
// depth (seven in a strong breeze), and reports her brought up with the depth, the ground and the cable veered.
// ---------------------------------------------------------------------------------------------------------

/** The place an anchoring was ordered for ("make for the cove, then anchor"): the order's own words of it. */
export type AnchoringPlace = Pick<Extract<OrderSpec, { kind: "make-for" }>, "target" | "off">;

/** The master's evolution in hand. */
export interface ComingTo {
  anchor: AnchorId;
  /** The place it was ordered for, if she was sent to one (same-berth.ts). */
  place?: AnchoringPlace;
  /** The depth asked for (m); none, here. */
  depth?: number;
  phase: "standing-on" | "to-berth" | "rounding-to" | "veering";
  /** Taken in hand (s); and the next order's number when the master last gave one of his own for it, so that a later one for the helm is the captain's. */
  at?: number;
  since?: number;
  /** She has been hove to for it. */
  hove?: boolean;
  /** The berth he chose by his chart (berthFor), once. */
  berth?: Pt;
  /** Moved further out for her swing, not yet said: what fouled the nearer water, and how far (cables). */
  moved?: { why: "rock" | "drying" | "shoal"; cables: number };
  /** Which side of the depth asked she started (1 deeper, -1 shoaler). */
  side?: number;
  /** The anchor has bitten since it was let go. */
  bitten?: boolean;
  /** What the lead has against the place that she is brought to; that he has asked; and that the captain would have it let go there (doubtful-berth.ts). */
  against?: Against;
  asked?: true;
  anyway?: true;
  /** Her course as she came to it (deg), and the water that the chart gives there (fathoms). */
  course?: number;
  sought?: number;
  /** Hove to with way still on, how long (s); and whether he has laid her yards aback to take it off (T141). */
  wayOn?: number;
  aback?: boolean;
  /** The cable veered: since when, and how far the anchor had slid then (m); `last`, how far at the last step. */
  veered?: { t: number; slid: number; last?: number };
}

/**
 * Lying to her cable this long (s) once it is veered, the anchor not moving though not bitten (a light air: no strain
 * to make it bite), she is brought up. Slid DRAG_TOLD since it was veered, it is coming home, and he says so (T89:
 * 53 minutes on rock in a light air).
 */
export const BRING_UP_S = 300;

/** A cable (m), for the berth he looks for. */
const CABLE_M = 185.2;
/** The scope he veers, as a multiple of the depth: the common service, and the long service in a strong breeze (ESTIMATES). */
export const COMMON_SCOPE = 5, LONG_SCOPE = 7;
/** A strong breeze (kn): from here he veers to the long service. */
export const LONG_SCOPE_KN = 21;
/** He lets go when her way through the water is under this (m/s): about half a knot. */
const WAY_OFF = 0.3;
/** Hove to with way on, how long he waits before laying her yards aback to take it off (s). */
const WAY_ON_WAIT = 60;

/**
 * The scope he plans her swing for: the long service if it blows a strong breeze, or the level's orders look for a
 * gale (the coordinator, 2026-12-18: he weighs the circle the long service would sweep if one is forecast).
 */
export function plannedScope(world: World): number {
  return toKnots(currentWind(world.wind).speed) >= LONG_SCOPE_KN || world.levelOrders?.galeLooked ? LONG_SCOPE : COMMON_SCOPE;
}

/** The common or the long service, by the wind now. */
export const serviceNow = (world: World): number => (toKnots(currentWind(world.wind).speed) >= LONG_SCOPE_KN ? LONG_SCOPE : COMMON_SCOPE);

/**
 * What fouls the circle she would swing in, riding at `at` with `scope` times the depth veered, as his chart gives
 * it at low water (not the truth): a charted rock inside it, ground that dries, or less water than she draws. Null if clear.
 */
export function swingFoul(world: World, v: Vessel, at: Pt, scope: number): "rock" | "drying" | "shoal" | null {
  // The cable he will veer is by the lead's depth then: the chart's, with the tide as it stands.
  const depth = Math.max(0, chartSays(world, at) + tideHeight(world, world.t, at));
  const sw = swingRoom(world, v, { out: Math.round((scope * depth) / FATHOM) * FATHOM }, at, "chart");
  const c = coastPoint(world, at);
  if (chartDangers(world).some((r) => Maths.hypot(r.x - c.x, r.y - c.y) <= sw.radius + r.radius)) return "rock";
  if (sw.least <= 0) return "drying";
  return sw.least < draughtOf(v) ? "shoal" : null;
}

/** How far he looks for a clear berth (m), half a cable at a time; and how much deeper than asked he will take (m). */
const BERTH_SEARCH = 5 * CABLE_M, BERTH_DEEPER = 4 * FATHOM;

/**
 * Where the master brings her up for "anchor in N" (the coordinator, 2026-12-18): by his chart and the tide as it
 * stands, the nearest water of that depth (a fathom either way) whose swing at the scope he plans is clear, half a
 * cable at a time out to five cables. If the nearest such water is foul, he takes clear water up to four fathoms
 * deeper, further out, and `why` says what fouled the nearer. With a way to it among the shoals; null if none.
 */
function berthFor(world: World, v: Vessel, from: Pt, depth: number, scope: number): { point: Pt; legs: RouteLeg[]; why: "rock" | "drying" | "shoal" | null } | null {
  let why: "rock" | "drying" | "shoal" | null = null;
  for (const [least, most] of [[depth - FATHOM, depth + FATHOM], [depth, depth + BERTH_DEEPER]] as const) {
    for (let d = 0; d <= BERTH_SEARCH; d += CABLE_M / 2) {
      const ring = (d ? Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8) : [0]).map((b) => {
        const p = { x: from.x + d * Maths.sin(b), y: from.y + d * Maths.cos(b) };
        return { p, there: chartSays(world, p) + tideHeight(world, world.t, p) };
      }).sort((x, y) => (why ? y.there - x.there : Math.abs(x.there - depth) - Math.abs(y.there - depth)));
      for (const { p, there } of ring) {
        if (there < least || there > most) continue;
        const foul = swingFoul(world, v, p, scope);
        if (foul) { why ??= foul; continue; }
        const legs = d ? berthLegs(world, v, p) : [];
        if (legs) return { point: p, legs, why };
      }
    }
    if (!why) return null;
  }
  return null;
}

/** She is taken to the berth he chose: her heave-to (or course) ended, the route laid; at it already, she rounds to. */
function toBerth(world: World, v: Vessel, c: ComingTo, berth: { point: Pt; legs: RouteLeg[]; why: "rock" | "drying" | "shoal" | null }): void {
  c.berth = berth.point;
  if (berth.why) {
    const here = hawseOf(v);
    c.moved = { why: berth.why, cables: Math.max(1, Math.round(Maths.hypot(berth.point.x - here.x, berth.point.y - here.y) / CABLE_M)) };
  }
  if (!berth.legs.length) { roundTo(world, v, c); return; }
  c.phase = "to-berth";
  // Under bare poles there is nothing to take her there.
  if (presetSet(v.ship, v.cls) === "bare poles" && v.sailOrder?.status !== "active") issueOrder(world, { kind: "make-sail", preset: easySail(v.cls), own: true }, v);
  if (v.crew.manoeuvre) belay(world, v);
  followRoute(v.crew, berth.legs);
}

/** What he says of a berth moved for her swing, once. */
function movedTold(world: World, v: Vessel, c: ComingTo): GameEvent[] {
  const m = c.moved;
  if (!m) return [];
  delete c.moved;
  return v === world.ships[0] ? [{ t: world.t, type: "BerthMoved", significance: 2, data: { why: m.why, cables: m.cables, out: true } }] : [];
}

/** Her way to a berth among the shoals, as "make for" lays it (shoal-route.ts). */
function berthLegs(world: World, v: Vessel, p: Pt): RouteLeg[] | null {
  const way = shoalRoute(world, v, v.ship, p);
  return way ? way.points.map((q, i) => ({ kind: "reach" as const, point: q, arrival: i === way.points.length - 1 ? CABLE_M / 4 : CABLE_M, from: i ? way.points[i - 1]! : { x: v.ship.x, y: v.ship.y } })) : null;
}

export type ComeToAnswer = { ok: true } | { ok: false; why: "not bent"; seconds: number } | { ok: false; why: "no such anchor" | "already" };

/**
 * How he takes the way off her to let go: her yards laid aback, as ever; or by the helm alone (round-up.ts, T273) where she has no square sail set to back, or
 * would carry on to shoal ground hove to and has room to come up into the wind.
 */
export function comesUp(world: World, v: Vessel): boolean {
  if (v !== ours(world) || whyNotUp(world, v)) return false;
  const square = v.cls.sails.filter((s) => s.kind === "square");
  if (!square.length) return false;
  if (!square.some((s) => isSet(v.ship.sails[s.id]!))) return true;
  return shoalOn(world, v, carriesHoveTo(world, v) + v.cls.hull.lwl) !== null && !whereToTurn(world, v).foul;
}

/** The master brings her to, to let go. */
function roundTo(world: World, v: Vessel, c: ComingTo): void {
  c.phase = "rounding-to";
  issueOrder(world, { kind: comesUp(world, v) ? "round-up" : "heave-to" }, v);
  c.since = world.nextOrderId;
}

/**
 * The captain has ordered her elsewhere since, or filled her away, and no anchor is let go (a scripted evening in the pilot's channel, 2026-12-28: he let it
 * go twenty minutes after, at the next tack, as her way came off). Once it is down it is a cable to veer, and goes on.
 */
function countermanded(world: World, v: Vessel, c: ComingTo): boolean {
  if (c.phase === "veering") return false;
  if (v.order?.status === "active" && v.order.id >= (c.since ?? Infinity)) return true;
  const hove = v.crew.manoeuvre?.kind === "heave-to";
  if (c.phase === "rounding-to" && hove) c.hove = true;
  return c.phase === "rounding-to" && !!c.hove && !hove;
}

/** The captain's "anchor here" or "anchor in N": the master's evolution at that spot (with the anchor named, else the first bent bower). */
export function comeTo(world: World, v: Vessel, o: { depth?: number; anchor?: AnchorId }): ComeToAnswer {
  const tackle = tackleOf(v);
  if (!tackle.length) return { ok: false, why: "no such anchor" };
  if (v.comingTo) return { ok: false, why: "already" };
  const named = o.anchor ? tackle.find((a) => a.id === o.anchor) : tackle.find((a) => a.bent && a.where === "cock-billed") ?? tackle[0];
  if (!named) return { ok: false, why: "no such anchor" };
  // Being bent, he takes the order and waits for the anchor before he lets go (stepComingTo).
  if (!named.bent && named.work?.kind !== "bend") return { ok: false, why: "not bent", seconds: BEND_S[named.id] };
  const here = depthAt(world, hawseOf(v));
  v.comingTo = o.depth === undefined
    ? { anchor: named.id, phase: "rounding-to" }
    : { anchor: named.id, depth: o.depth, phase: "standing-on", side: Math.sign(here - o.depth) || 1 };
  v.comingTo.course = world.channel && v === ours(world) && outsideTheBar(world) ? world.channel.line : Math.round(v.ship.heading);
  if (v === ours(world) && world.coast) v.comingTo.sought = soughtHere(world);
  const set = presetSet(v.ship, v.cls), easy = easySail(v.cls);
  if (set !== easy && set !== "bare poles" && !(v.comingTo.phase === "rounding-to" && comesUp(world, v))) issueOrder(world, { kind: "make-sail", preset: easy, own: true }, v);
  // A depth asked: he chooses the berth by his chart, its swing clear (berthFor), and takes her there; with none in
  // reach he stands on her heading with the lead going, as before. Hove to, standing on her heading she only drifted
  // (the seed 3 play: an hour and a half before the drift found nine fathoms, and then by the western point's rocks).
  const berth = o.depth !== undefined ? berthFor(world, v, hawseOf(v), o.depth, plannedScope(world)) : null;
  if (berth) toBerth(world, v, v.comingTo, berth);
  else if (v.comingTo.phase === "rounding-to") roundTo(world, v, v.comingTo);
  Object.assign(v.comingTo, { at: world.t, since: world.nextOrderId });
  return { ok: true };
}

/**
 * An anchor let go while she is sailed somewhere ends that (a playtest, 2026-12-26: he went on making for the cove at the end of her cable, and wore her and box-hauled her there): her course, a
 * manoeuvre in hand and whatever he was keeping are done with, and the sail comes off her. False if she was not being sailed: hove to, she lies as the captain has her.
 */
export function anchorEndsSailing(world: World, v: Vessel): boolean {
  const c = v.crew, m = c.manoeuvre, turning = !!m && !m.done && m.kind !== "heave-to";
  if (!turning && !c.route && !c.task && !c.speed && !c.station && !c.underWay && v.order?.status !== "active") return false;
  if (m?.kind === "heave-to" && !c.route) return false;
  if (c.speed) stopSpeed(v);
  if (c.station) stopStation(world, v);
  if (c.task?.kind === "alongside") stopAlongside(v);
  belay(world, v);
  Object.assign(c, { task: null, route: null, herCourse: null, manoeuvre: null, underWay: null });
  orderHelm(c, { kind: "rudder", angle: 0 });
  if (v.cls.presets["bare poles"]) issueOrder(world, { kind: "make-sail", preset: "bare poles", own: true }, v);
  return true;
}

/** "Make for the cove, then anchor": kept until she is there, the cables bent on the way if they are not. Null if she is not under an order that takes her anywhere. */
export function anchorWhenThere(world: World, v: Vessel, o: { depth?: number; anchor?: AnchorId }): { bending: number } | null {
  const order = v.order;
  if (order?.status !== "active" || order.spec.kind !== "make-for") return null;
  v.anchorThere = { order: order.id, ...o, place: { target: order.spec.target, ...(order.spec.off ? { off: order.spec.off } : {}) } };
  const a = tackleOf(v).find((x) => x.id === o.anchor) ?? tackleOf(v)[0];
  if (!a || a.bent || a.work) return { bending: 0 };
  const r = bendCable(world, v, a.id);
  return { bending: r.ok ? r.seconds ?? 0 : 0 };
}

/** She is where she was sent, and is brought to; or she has been given another order since, and is not. */
function anchorIfThere(world: World, v: Vessel): GameEvent[] {
  const t = v.anchorThere;
  const near = !!t && !t.arrived && v.order?.id === t.order && v === ours(world) && v.order.spec.kind === "make-for" && v.order.spec.target === ENTRY && nearEnough(world);
  if (!t || (!t.arrived && v.order?.id === t.order && !near)) return [];
  delete v.anchorThere;
  if (!t.arrived && !near) return [];
  // Off the pilot's entry with no depth named: where she floats at low water (the whole mission played, 2026-12-28: in four fathoms, on ground that dries).
  if (t.depth === undefined && v === ours(world) && outsideTheBar(world)) Object.assign(t, berthDepth(world));
  // The depth he named is not to be had near where the master will lie: she is anchored there, and not left to drift about in search of it.
  const berth = t.depth === undefined || berthFor(world, v, hawseOf(v), t.depth, plannedScope(world));
  comeTo(world, v, { ...(berth && t.depth !== undefined ? { depth: t.depth } : {}), ...(t.anchor ? { anchor: t.anchor } : {}) });
  if (v.comingTo && t.place) v.comingTo.place = t.place;
  return berth ? [] : [{ t: world.t, type: "NoSuchBerth", significance: 1, data: { asked: Math.round(t.depth! / FATHOM) } }];
}

function stepComingTo(world: World, v: Vessel): GameEvent[] {
  const c = v.comingTo!, a = v.anchors?.find((x) => x.id === c.anchor);
  if (!a) { delete v.comingTo; return []; }
  if (countermanded(world, v, c)) {
    delete v.comingTo;
    return v === world.ships[0] && !v.ship.aground ? [{ t: world.t, type: "AnchoringGivenUp", significance: 1, data: {} }] : [];
  }
  if (c.phase === "standing-on") {
    const d = depthAt(world, hawseOf(v));
    if (Math.sign(d - c.depth!) === c.side && Math.abs(d - c.depth!) > 0.25) return [];
    // Before he lets go he weighs the circle she would swing in (the coordinator, 2026-12-18): foul, he takes her to
    // the nearest clear berth in about the depth asked, once, and says why.
    const scope = plannedScope(world), foul = c.berth ? null : swingFoul(world, v, hawseOf(v), scope);
    const berth = foul ? berthFor(world, v, hawseOf(v), c.depth!, scope) : null;
    if (berth) { toBerth(world, v, c, { ...berth, why: berth.why ?? foul }); return movedTold(world, v, c); }
    roundTo(world, v, c);
    return [];
  }
  if (c.phase === "to-berth") {
    if (c.moved) return movedTold(world, v, c);
    if (v.crew.route) return [];
    roundTo(world, v, c);
    return [];
  }
  if (c.phase === "rounding-to") {
    // Hove to she may still forereach (T141: the sloop at six points carries a knot in a fresh breeze): after a minute
    // he lays her head yards aback with the main, hove to as she is, and lets go as her way comes off.
    const m = v.crew.manoeuvre;
    if (!c.aback && m?.kind === "heave-to" && m.done && v.ship.u > WAY_OFF) c.wayOn = (c.wayOn ?? 0) + DT;
    if (!c.aback && m?.kind === "heave-to" && (c.wayOn ?? 0) >= WAY_ON_WAIT && v.cls.sails.some((x) => x.kind === "square")) {
      c.aback = true;
      m.allAback = true;
    }
    if (Math.abs(v.ship.u) > WAY_OFF) return [];
    // The cable still being bent: she lies hove to until the anchor is cock-billed.
    if (!a.bent || a.work?.kind === "bend") return [];
    if (waitsToLetGo(world, v, c)) return [];
    const depth = Math.max(0, depthAt(world, hawseOf(v)));
    // The scope by the breeze, not by the gust or lull of the moment he lets go (T141: in a 24-knot breeze a lull under
    // 21 at that moment gave the common scope).
    const scope = toKnots(world.wind.meanSpeed) >= LONG_SCOPE_KN ? LONG_SCOPE : COMMON_SCOPE;
    if (!letGo(world, v, c.anchor, depth + HAWSE_HEIGHT + 2).ok) { delete v.comingTo; return []; }
    veerTo(world, v, c.anchor, Math.round((scope * depth) / FATHOM) * FATHOM);
    belay(world, v);
    orderHelm(v.crew, { kind: "rudder", angle: 0 });
    if (v.cls.presets["bare poles"]) issueOrder(world, { kind: "make-sail", preset: "bare poles", own: true }, v);
    c.phase = "veering";
    return [];
  }
  if (a.where !== "down") { delete v.comingTo; return []; }
  if (a.work) return [];
  c.veered ??= { t: world.t, slid: a.slid ?? 0 };
  if (!c.bitten) {
    const slid = a.slid ?? 0, moving = c.veered.last !== undefined && slid > c.veered.last;
    c.veered.last = slid;
    if (a.dragging && slid - c.veered.slid > DRAG_TOLD) {
      // Coming home: he says so, and the watch takes it from there.
      delete v.comingTo;
      a.toldDrag = true;
      return v === world.ships[0] ? [{ t: world.t, type: "AnchorDragging", significance: 3, data: { anchor: a.id } }] : [];
    }
    if (world.t - c.veered.t < BRING_UP_S || (a.dragging && moving)) return [];
    a.upTold = true;
  }
  delete v.comingTo;
  if (v !== world.ships[0]) return [];
  const bottom = bottomAt(world, a.at!);
  return [{ t: world.t, type: "BroughtUp", significance: 2, data: { anchor: a.id, fathoms: Math.round(depthAt(world, a.at!) / FATHOM), bottom, veered: Math.round(a.out / FATHOM) } }];
}

// ---------------------------------------------------------------------------------------------------------
// A6: slipping, cutting and recovering (anchoring.md; the research note, 2.5). Slipping: a buoy bent to the
// cable's end, the clinch cast off and the cable run out end for end, about a minute; the anchor and its cable
// lie on the bottom, the buoy where her hawse was. Cutting: at once, at the hawse; the anchor keeps its own buoy
// and the cable outboard is lost. Recovering: with her near the buoy and her way off, a boat takes the cable's
// end (or the buoy rope) aboard, and it is weighed as any anchor is.
// ---------------------------------------------------------------------------------------------------------

/** Slipping (s): the buoy bent on, the clinch cast off, the cable run out. */
export const SLIP_S = 60;
/** Slipping a cable already buoyed (s): the stoppers and the clinch cast off, no more. And buoying it beforehand (s). ESTIMATES. */
export const SLIP_READY_S = 15, BUOY_S = 300;
/** How near the buoy she must be to recover it (m): two cables. */
export const RECOVER_RANGE = 370;
/** Recovering: hoisting out a boat and the cable's end brought aboard (s), and the boat's pull there and back (m/s). ESTIMATES. */
const RECOVER_BASE_S = 600, BOAT_PULL = 1.2;
/** With more way than this (m/s), about a knot, he cannot send the boat. */
const RECOVER_WAY = 0.6;

const anchorOf = (v: Vessel, id: AnchorId): AnchorState | undefined => tackleOf(v).find((x) => x.id === id);

/** Slip an anchor's cable with a buoy on its end. */
export function slip(world: World, v: Vessel, id: AnchorId): WorkAnswer<"no such anchor" | "not down"> {
  const a = anchorOf(v, id);
  if (!a) return { ok: false, why: "no such anchor" };
  if (a.where !== "down") return { ok: false, why: "not down" };
  if (a.work) releaseParty(v, partyIdOf(id));
  dropSpring(v, a);
  noteLoss(world, v, a, "slipped");
  const seconds = a.buoyed ? SLIP_READY_S : SLIP_S;
  a.work = { kind: "slip", until: world.t + seconds };
  return { ok: true, seconds };
}

/**
 * Pass a rope and a buoy to a cable's end beforehand (T178 part 3), so that it can be slipped "at a moment's warning" and
 * the anchor come back for: Steel has it done before a cable is slipped (1794, pp. 308-309), and ships on an open coast
 * lay so (Dana 1840, ch. IX; docs/references/anchors.md, 2.5). For an anchor down, or the one she is being brought to.
 */
export function buoyCable(world: World, v: Vessel, id: AnchorId): WorkAnswer<"no such anchor" | "not down" | "already" | "in hand"> {
  const a = anchorOf(v, id);
  if (!a) return { ok: false, why: "no such anchor" };
  if (a.where !== "down" && v.comingTo?.anchor !== id) return { ok: false, why: "not down" };
  if (a.buoyed) return { ok: false, why: "already" };
  if (a.buoying !== undefined) return { ok: false, why: "in hand" };
  a.buoying = world.t + BUOY_S;
  return { ok: true, seconds: BUOY_S };
}

/** The buoy is off the cable's end again: weighed, slipped or cut. */
function unbuoy(a: AnchorState): void {
  delete a.buoying;
  delete a.buoyed;
}

/** Cut an anchor's cable at the hawse: at once. */
export function cut(world: World, v: Vessel, id: AnchorId): WorkAnswer<"no such anchor" | "not down"> {
  const a = anchorOf(v, id);
  if (!a) return { ok: false, why: "no such anchor" };
  if (a.where !== "down") return { ok: false, why: "not down" };
  if (a.work) { releaseParty(v, partyIdOf(id)); delete a.work; }
  dropSpring(v, a);
  noteLoss(world, v, a, "cut");
  unbuoy(a);
  a.where = "slipped";
  a.buoy = { ...a.at! };
  a.cableLost = (a.cableLost ?? 0) + a.out;
  a.out = 0;
  a.tension = 0;
  a.mean = 0;
  a.watch = 0;
  if (v.comingTo?.anchor === id) delete v.comingTo;
  if (v.ship.pulls) dropPulls(v.ship, "cable");
  freeOfAll(world, v, true);
  return { ok: true };
}

/** Recover a slipped or cut anchor by its buoy: a boat, then the capstan. */
export function recover(world: World, v: Vessel, id: AnchorId): WorkAnswer<"no such anchor" | "not slipped" | "too far" | "too much way"> {
  const a = anchorOf(v, id);
  if (!a) return { ok: false, why: "no such anchor" };
  if (a.where !== "slipped" || !a.buoy) return { ok: false, why: "not slipped" };
  const hawse = hawseOf(v), range = Maths.hypot(a.buoy.x - hawse.x, a.buoy.y - hawse.y);
  if (range > RECOVER_RANGE) return { ok: false, why: "too far" };
  if (Math.abs(v.ship.u) > RECOVER_WAY) return { ok: false, why: "too much way" };
  const seconds = Math.round(RECOVER_BASE_S + (2 * range) / BOAT_PULL);
  a.work = { kind: "recover", until: world.t + seconds };
  return { ok: true, seconds };
}

// ---------------------------------------------------------------------------------------------------------
// A7: a spring on the cable (anchoring.md; the research note, 2.6). A hawser from her aftermost port to the
// anchor's ring (Steel p. 295), rigged before letting go at once, or afterwards with a boat in a quarter to half
// an hour (ESTIMATE). It pulls at her quarter as the cable pulls at her bow, so hove short it turns her side to
// the wind (Steel p. 297); a spring from the starboard quarter turns her head to larboard. The master, told to
// bring a broadside to bear on a bearing, heaves on it or veers it until the broadside bears and keeps it there as
// the wind shifts. Heaving draws the capstan's men, as the cable does.
// ---------------------------------------------------------------------------------------------------------

export interface Spring {
  /** Its quarter: 1 starboard, -1 larboard. */
  side: 1 | -1;
  /** Its length from the quarter port to the anchor's ring (m); unset until the anchor is down. */
  out?: number;
  /** Rigged afterwards: when the boat will have it on the cable (s). */
  rigUntil?: number;
  /** Being hove in or veered to (m). */
  to?: number;
  /** The true bearing the master keeps a broadside on, and which broadside. */
  bear?: number;
  broadside?: 1 | -1;
  /** He has said it bears. */
  told?: boolean;
  /** Hove on or veered by order: until then a spring rigged before letting go is veered with the cable (Steel p. 295). */
  worked?: boolean;
  tension?: number;
  last?: number;
}

/** Rigging a spring afterwards, with a boat (s). ESTIMATE: a quarter to half an hour. */
export const SPRING_RIG_S = 1200;
/** The slack it is rigged with (m), so she rides to her cable until it is hove on. */
const SPRING_SLACK = 5;
/** The hawser's size (in) when she has no stream cable to say it. */
const SPRING_CIRC = 8;
/** How far a spring turns her from her lie to the cable (deg), short of her stern to the anchor. */
const SPRING_TURN = 100;
/** The master's mark: it bears within this (deg); he looks ahead this far at her turning (s). */
const BEARS_WITHIN = 3, LOOK_AHEAD_S = 30;

const springId = (id: AnchorId): string => `spring:${id}`;
const springCirc = (v: Vessel): number => specOf(v, "stream")?.cable.circ ?? SPRING_CIRC;

/** Where the spring leads from her: the aftermost port on that side. */
export function quarterOf(v: Vessel, side: 1 | -1): Pt {
  const h = (v.ship.heading * Math.PI) / 180, aft = -v.cls.hull.lwl / 2, out = (side * v.cls.hull.beam) / 2;
  return { x: v.ship.x + aft * Maths.sin(h) + out * Maths.cos(h), y: v.ship.y + aft * Maths.cos(h) - out * Maths.sin(h) };
}

function dropSpring(v: Vessel, a: AnchorState): void {
  if (!a.spring) return;
  releaseParty(v, springId(a.id));
  delete a.spring;
}

/** Put a spring on an anchor's cable from a quarter: at once if it is not yet let go, else with a boat. */
export function rigSpring(world: World, v: Vessel, id: AnchorId, side: 1 | -1): WorkAnswer<"no such anchor" | "not down" | "already" | "too much sea"> {
  const a = anchorOf(v, id);
  if (!a) return { ok: false, why: "no such anchor" };
  if (a.spring) return { ok: false, why: "already" };
  if (a.where === "cock-billed" && a.bent) { a.spring = { side }; return { ok: true, seconds: 0 }; }
  if (a.where !== "down") return { ok: false, why: "not down" };
  // The spring is passed along the cable by a boat (T90): not in a sea she is at risk in (the boats' rule, seaRisk).
  if (seaRisk(toKnots(world.wind.meanSpeed))) return { ok: false, why: "too much sea" };
  a.spring = { side, rigUntil: world.t + SPRING_RIG_S };
  return { ok: true, seconds: SPRING_RIG_S };
}

/** Heave in or veer the spring to `to` m. */
export function heaveSpring(world: World, v: Vessel, id: AnchorId, to: number): WorkAnswer<"no such anchor" | "no spring" | "no men"> {
  const a = anchorOf(v, id);
  if (!a) return { ok: false, why: "no such anchor" };
  const s = a.spring;
  if (!s || s.out === undefined || s.rigUntil !== undefined) return { ok: false, why: "no spring" };
  if (to < s.out && !partyMen(partyOf(v, springId(id)))) {
    if (!capstanDraw(world, v, springId(id))) return { ok: false, why: "no men" };
  }
  delete s.bear;
  delete s.broadside;
  s.worked = true;
  s.to = Math.max(SPRING_SLACK, to);
  return { ok: true };
}

/**
 * Bring a broadside to bear on a true bearing with the spring: the broadside whose heading the spring can turn her
 * to from her lie to the cable. Returns which.
 */
export function bearOn(world: World, v: Vessel, id: AnchorId, bearing: number): { ok: true; side: "larboard" | "starboard" } | { ok: false; why: "no such anchor" | "no spring" | "cannot bear" } {
  const a = anchorOf(v, id);
  if (!a) return { ok: false, why: "no such anchor" };
  const s = a.spring;
  if (!s || a.where !== "down" || !a.at) return { ok: false, why: "no spring" };
  // Her lie to the cable: head to the anchor. A spring on the starboard quarter turns her head to larboard.
  const hawse = hawseOf(v), lie = (Maths.atan2(a.at.x - hawse.x, a.at.y - hawse.y) * 180) / Math.PI;
  for (const broadside of [-1, 1] as const) {
    const heading = bearing - broadside * 90, turn = norm180(heading - lie);
    if (Math.abs(turn) <= SPRING_TURN && (Math.abs(turn) < BEARS_WITHIN || Math.sign(turn) === -s.side)) {
      s.bear = bearing;
      s.broadside = broadside;
      s.worked = true;
      delete s.told;
      return { ok: true, side: broadside === 1 ? "starboard" : "larboard" };
    }
  }
  return { ok: false, why: "cannot bear" };
}

function stepSpring(world: World, v: Vessel, a: AnchorState): GameEvent[] {
  const s = a.spring!, ours = v === world.ships[0];
  const say = (type: string, data: Record<string, unknown> = {}, significance: GameEvent["significance"] = 1): GameEvent[] =>
    ours ? [{ t: world.t, type, significance, data: { anchor: a.id, side: s.side === 1 ? "starboard" : "larboard", ...data } }] : [];
  const q = quarterOf(v, s.side), at = a.at!;
  const dx = q.x - at.x, dy = q.y - at.y, flat = Maths.hypot(dx, dy) || 1e-9;
  const d = Maths.hypot(flat, Math.max(0, depthAt(world, at)) + HAWSE_HEIGHT);
  const events: GameEvent[] = [];
  if (s.rigUntil !== undefined) {
    if (world.t < s.rigUntil - 1e-9) return [];
    delete s.rigUntil;
    s.out = d + SPRING_SLACK;
    events.push(...say("SpringRigged"));
  }
  // Rigged before letting go, it is veered with the cable, slack, until it is worked.
  if (s.out === undefined || !s.worked) s.out = Math.max(s.out ?? 0, a.out + v.cls.hull.lwl + SPRING_SLACK, d + SPRING_SLACK);
  // The master keeping a broadside on its bearing: heave to turn her toward the spring's side, veer to let her back.
  if (s.bear !== undefined && s.broadside !== undefined) {
    const want = s.bear - s.broadside * 90;
    const ahead = v.ship.heading + ((v.ship.r * 180) / Math.PI) * LOOK_AHEAD_S;
    const err = norm180(want - ahead), now = norm180(want - v.ship.heading);
    if (Math.abs(now) < BEARS_WITHIN && !s.told) { s.told = true; events.push(...say("SpringBears", { broadside: s.broadside === 1 ? "starboard" : "larboard" }, 2)); }
    if (Math.abs(err) < BEARS_WITHIN) delete s.to;
    else if (Math.sign(err) === -s.side) {
      s.to = s.out - 1;
      if (!partyMen(partyOf(v, springId(a.id)))) capstanDraw(world, v, springId(a.id));
    } else s.to = s.out + 1;
  }
  // Heaving at the capstan, slower against the strain; veering at the stoppers.
  if (s.to !== undefined) {
    const party = partyOf(v, springId(a.id)), men = partyMen(party);
    if (s.to < s.out) {
      const rate = HEAVE_RATE * Math.min(1, men / capstanMen(v)) * Math.max(0, 1 - (s.tension ?? 0) / Math.max(1, men * PULL_PER_MAN));
      s.out = Math.max(s.to, s.out - rate * DT);
    } else s.out = Math.min(s.to, s.out + HEAVE_RATE * DT);
    if (Math.abs(s.out - s.to) < 1e-6 && s.bear === undefined) { delete s.to; releaseParty(v, springId(a.id)); }
  }
  // Its pull: a hawser's stretch and damping, at her quarter toward the anchor.
  const rate = s.last === undefined ? 0 : (d - s.last) / DT;
  s.last = d;
  const strength = cableStrength(springCirc(v));
  const stiffness = strength / (CABLE_STRETCH * Math.max(s.out, 1));
  const damping = 2 * CABLE_DAMPING * Math.sqrt(stiffness * v.cls.hull.displacement);
  const stretch = d - s.out;
  const tension = stretch > 0 ? Math.max(0, stiffness * stretch + damping * rate) : 0;
  s.tension = tension;
  if (tension > strength) {
    dropSpring(v, a);
    return [...events, ...say("SpringParted", {}, 2)];
  }
  if (tension > 0) {
    const horizontal = tension * (flat / d), body = { x: -v.cls.hull.lwl / 2, y: (s.side * v.cls.hull.beam) / 2 };
    addPull(v.ship, { from: "spring", fx: (-dx / flat) * horizontal, fy: (-dy / flat) * horizontal, ...body });
  }
  return events;
}

// ---------------------------------------------------------------------------------------------------------
// A8: laying out an anchor by boat, and heaving off (anchoring.md, M7). The kedge goes in a cutter and the stream
// in the launch; a bower only in the launch, slung under her stern, in smooth water (the user, 2026-12-16). The
// boat is hoisted out and pulls to the point, paying out the hawser, and lets the anchor go; its cable then leads
// in at the hawse or a stern port, whichever end is nearer, and the capstan heaves on it as on any cable. Aground,
// its pull goes into T74's grounding through her pulls, and the ground decides whether she moves; in sand the
// kedge and the stream come home before a ship hard aground moves, and a bower holds. For now the boat's work is
// timed, as recovering is: the launch is not yet one of `BoatsState`'s vessels (A8b).
// ---------------------------------------------------------------------------------------------------------

export type Lead = "bow" | "stern";

/** The boats that lay anchors out: hoisting out (s) and pulling laden (m/s); a bower slung, and the most sea it is done in (m). ESTIMATES. */
export const LAY_OUT = {
  cutter: { hoistS: 600, pull: 0.9 },
  launch: { hoistS: 900, pull: 0.6 },
  slung: { pull: 0.35, sea: 0.6 },
} as const;
/** The cable's slack when a boat lets the anchor go (m). */
const LAID_SLACK = 3;
/** The most of its cable a boat lays out (the rest to lead in and take to the capstan). */
const LAY_REACH = 0.9;
const BOWERS: readonly AnchorId[] = ["best-bower", "small-bower", "sheet"];

/**
 * An anchor on its way up (the user's game, 2026-12-27: asked of it, the master said only that we were not at anchor): its cable being hove in to weigh it, off the
 * bottom and coming to the bow, or there and being catted and fished; and how long till it is secured (s), with the hands as they are. Null with none.
 */
export function comingUp(world: World, v: Vessel): { id: AnchorId; stage: "hove in" | "a-weigh" | "at the bow"; seconds: number } | null {
  for (const a of tackleOf(v)) {
    const w = a.work;
    if (w?.kind === "cat") return { id: a.id, stage: "at the bow", seconds: Math.max(0, w.until - world.t) };
    if (w?.kind !== "heave" || a.lead) continue;
    const rate = HEAVE_RATE * Math.min(1, w.men / capstanMen(v));
    if (a.where === "weighing") return { id: a.id, stage: "a-weigh", seconds: (w.up ?? 0) / rate + CAT_S };
    if (a.where === "down" && w.weigh) return { id: a.id, stage: "hove in", seconds: a.out / rate + CAT_S };
  }
  return null;
}

/** Where an anchor's cable comes in to her. */
export function leadOf(v: Vessel, a: AnchorState): Pt {
  return a.lead === "stern" ? endOf(v, "stern") : hawseOf(v);
}

/** Why an anchor bent or to be bent cannot be laid out where asked, if it cannot. */
function cannotLayOut(world: World, a: AnchorState, spec: { cable: { length: number } }, where: { distance: number }): "not ready" | "too far" | "too much sea" | null {
  if ((a.where !== "stowed" && a.where !== "cock-billed") || a.work) return "not ready";
  if (BOWERS.includes(a.id) && world.sea.waveHeight > LAY_OUT.slung.sea) return "too much sea";
  if (where.distance > LAY_REACH * (spec.cable.length - (a.cableLost ?? 0))) return "too far";
  return null;
}

/**
 * T90: lay an anchor out whose cable or hawser is not bent: bend it first, and the boat carries it out when it is
 * (stepWork). The seconds are the bending's; the carrying out is told when it starts.
 */
export function bendAndLayOut(world: World, v: Vessel, id: AnchorId, where: LaidWhere): WorkAnswer<"no such anchor" | "already" | "not ready" | "too far" | "too much sea"> {
  const a = anchorOf(v, id), spec = specOf(v, id);
  if (!a || !spec) return { ok: false, why: "no such anchor" };
  if (a.bent) return { ok: false, why: "already" };
  const why = cannotLayOut(world, a, spec, where);
  if (why) return { ok: false, why };
  const r = bendCable(world, v, id);
  if (!r.ok) return { ok: false, why: r.why === "in hand" ? "not ready" : r.why };
  a.layAfter = { ...where };
  return r;
}

/** Why the launch cannot take an anchor out (A8b): away on other work, in tow astern of us, aboard and other boats' work before hers, or lost. */
export type LaunchWhy = "boat away" | "boat astern" | "boats busy" | "no boat";

/** The boat of ours that lays anchors out as a boat on the water: the launch (Decided here 23), if she is one. */
function layingBoat(world: World, v: Vessel): string | null {
  if (v !== world.ships[0]) return null;
  return v.cls.boats?.find((b) => b.heavy && b.vessel)?.id ?? null;
}

/**
 * Whether the launch can take an anchor out now, and if not why; nothing is begun by asking. A boat lying idle on the boat rope is no hindrance: she is
 * veered astern for her as she takes the water. Null where no launch of ours is a boat on the water, and the work is only timed.
 */
export function launchNow(world: World, v: Vessel): "free" | LaunchWhy | "too much sea" | null {
  const id = layingBoat(world, v), st = id === null ? undefined : v.boats.boats[id];
  if (id === null) return null;
  if (!st || st.stage === "stove") return "no boat";
  const afloat = boatVessel(world, id), o = boatOfficerOf(afloat);
  if (afloat) return o?.duty === "in-tow" && o.towedBy === v.id ? "boat astern" : o || !ropeOf(v, id) ? "boat away" : "free";
  const w = v.boats.work, turn = waitsFor(v.boats, id);
  if ((w?.boat === id && w.kind === "hoist-out") || (turn && !turn.clear)) return "free";
  if (tooMuchSeaToHoist(toKnots(world.wind.meanSpeed))) return "too much sea";
  // Being cleared away, or waiting for it, she is hoisted out from there, whichever boat waits after her.
  return ropeBusy(world, id) || (!turn && waiting(v.boats).length > 0 && w?.boat !== id) ? "boats busy" : "free";
}

/** The launch made ready to take the anchor: hoisted out (or next), or alongside already; else why not. */
function launchReady(world: World, v: Vessel, boat: string): { ok: true; seconds: number } | { ok: false; why: LaunchWhy | "too much sea" } {
  const now = launchNow(world, v), w = v.boats.work, turn = waitsFor(v.boats, boat);
  if (now !== "free") return { ok: false, why: now ?? "no boat" };
  if (boatVessel(world, boat)) return { ok: true, seconds: 0 };
  if ((w?.boat === boat && w.kind === "hoist-out") || (turn && !turn.clear)) return { ok: true, seconds: boatWorkInHand(v.boats)?.left ?? 0 };
  const r = hoistOutInTurn(world, boat, true);
  return r.ok ? { ok: true, seconds: r.seconds } : { ok: false, why: "boats busy" };
}

/** Clearing the ship's side, before the launch pulls out (s; ESTIMATE). */
const CLEARING_S = 60;

/**
 * The launch's part in a lay-out, each step (A8b): she takes the anchor once she lies alongside; where it went down
 * (where she let it go, or was last seen if she was lost with it); "aboard" if she never got away with it; else null.
 */
function launchLayOut(world: World, v: Vessel, a: AnchorState, w: LayOutWork): Pt | "aboard" | null {
  if (w.dropAt) return w.dropAt;
  const id = w.boat!, boat = boatVessel(world, id), o = boatOfficerOf(boat);
  if (!boat) {
    if (w.started) return w.last ?? "aboard";
    const st = v.boats.boats[id];
    const inHand = v.boats.work?.boat === id || !!waitsFor(v.boats, id);
    return !st || st.stage === "stove" || (!inHand && st.stage === "stowed") ? "aboard" : null;
  }
  const here = { x: boat.ship.x, y: boat.ship.y };
  if (w.started) {
    // Wrecked, or called back by the captain: her people let it go where she is.
    if (o?.wrecked !== undefined || o?.duty !== "laying-out") return here;
    w.last = here;
    return null;
  }
  if (o) return "aboard"; // sent away on other work before she took it
  if (!inPlace(v, id)) return null;
  startLayingOut(world, v, boat, a.id, w.to, BOWERS.includes(a.id) ? LAY_OUT.slung.pull : LAY_OUT.launch.pull);
  w.started = true;
  w.last = here;
  return null;
}

/** The least way a laden boat is reckoned to make good against a stream (m/s, ESTIMATE): she edges along the ship's side and the shoal. */
const LEAST_GOOD = 0.1;

/** How long (s) a boat pulling at `pull` takes over `distance` on a bearing, with the set the master knows of. */
function pulling(world: World, distance: number, bearing: number, pull: number): number {
  const c = setAllowed(world), b = (bearing * Math.PI) / 180;
  const along = c.east * Maths.sin(b) + c.north * Maths.cos(b), across = c.east * Maths.cos(b) - c.north * Maths.sin(b);
  return distance / Math.max(LEAST_GOOD, Math.sqrt(Math.max(0, pull * pull - across * across)) + along);
}

/** Lay an anchor out by boat, on a true bearing and at a distance (m) from her. */
export function layOut(world: World, v: Vessel, id: AnchorId, where: LaidWhere): WorkAnswer<"no such anchor" | "not bent" | "not ready" | "too far" | "too much sea" | LaunchWhy> {
  const a = anchorOf(v, id), spec = specOf(v, id);
  if (!a || !spec) return { ok: false, why: "no such anchor" };
  if (!a.bent) return { ok: false, why: "not bent" };
  const why = cannotLayOut(world, a, spec, where);
  if (why) return { ok: false, why };
  const bower = BOWERS.includes(id);
  const lead: Lead = Math.abs(norm180(where.bearing - v.ship.heading)) > 90 ? "stern" : "bow";
  const from = endOf(v, lead), b = (where.bearing * Math.PI) / 180;
  const to = { x: from.x + where.distance * Maths.sin(b), y: from.y + where.distance * Maths.cos(b) };
  // The launch on the water (Decided here 23): hoisted out, then her pull at the laden pace.
  const launch = layingBoat(world, v);
  if (launch) {
    const ready = launchReady(world, v, launch);
    if (!ready.ok) return ready;
    const seconds = Math.round(ready.seconds + CLEARING_S + pulling(world, where.distance, where.bearing, bower ? LAY_OUT.slung.pull : LAY_OUT.launch.pull));
    a.work = { kind: "lay-out", until: world.t + seconds, to, lead, boat: launch, from: a.where, ...(where.way ? { way: where.way } : {}), ...(v.ship.aground ? { hauls: true as const } : {}) };
    a.where = "laying-out";
    return { ok: true, seconds };
  }
  const boat = id === "kedge" ? LAY_OUT.cutter : LAY_OUT.launch;
  const seconds = Math.round(boat.hoistS + pulling(world, where.distance, where.bearing, bower ? LAY_OUT.slung.pull : boat.pull));
  a.where = "laying-out";
  a.work = { kind: "lay-out", until: world.t + seconds, to, lead, ...(where.way ? { way: where.way } : {}), ...(v.ship.aground ? { hauls: true as const } : {}) };
  return { ok: true, seconds };
}
