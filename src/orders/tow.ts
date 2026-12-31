/**
 * Ships towing ships (docs/design/towing.md): a hawser from the tower's stern to the tow's bow, a
 * spring with damping that pulls only when stretched, jerked by the sea, parting over its strength.
 *
 * - **The pull** is added to both ships' pulls before the sailing step (`ShipState.pulls`), so the tow is
 *   dragged along, the tower slowed, and her stern drawn toward the tow.
 * - **The sea** swings the rope's stretch at its period, at the waves' orbital speed times how much
 *   the tow follows the sea: a hulk all of it, a ship that steers less, one with a little sail least.
 * - **The tow's state:** a hulk's rudder swings free and she sheers; a ship with people aboard steers
 *   for the tower's stern; one that can set sail sets a small plan besides.
 *
 * Figures marked ESTIMATE are not from a period source (towing.md).
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import { CABLE, KNOT, toKnots } from "../core/units.ts";
import { makeSail } from "../crew/master.ts";
import { setHelmOrder } from "../crew/helmsman.ts";
import { seaYawSpectrum } from "../sea/effects.ts";
import { presetSet } from "../ship/ship.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import type { GameEvent } from "./types.ts";
import { ours, rngOf, type Vessel, type World } from "./world.ts";
import { issueOrder } from "./orders.ts";
import { addPull, dropPulls } from "./pulls.ts";
import { streamAt } from "../coast/streams.ts";

/** The hawser's length (m): about 110 fathoms (ESTIMATE). */
export const TOW_LENGTH = 200;
/** The share of its length it stretches by before it parts, its sag and its hemp together (ESTIMATE). */
export const BREAK_STRETCH = 0.25;
/** Its damping, as a share of critical for the tow's mass (ESTIMATE). */
const DAMPING = 0.4;
/** Passing the tow: how near, how little way between them, and how long (ESTIMATES). */
export const PASS_RANGE = 1.5 * CABLE, PASS_SPEED_KN = 1.5, PASS_S = 600;
/** How much of the sea's surge the tow passes to the rope, by her state (ESTIMATES). */
export const FOLLOWS_SEA: Record<TowState, number> = { hulk: 1, steering: 0.6, sailing: 0.4 };
/**
 * The sea comes in groups: the swing grows and dies away over about eight waves, the highest
 * waves of a group some 1.6 times the mean (ESTIMATE, from the usual ratio of the highest waves in
 * a half hour to the significant height).
 */
export const GROUP = 0.6, GROUP_WAVES = 8;
/** A hulk's free rudder: how far it swings either way (deg) and over how long (s) (ESTIMATES). */
const FREE_RUDDER = 12, FREE_PERIOD = 90;
/** The small plans a tow under sail sets to steady her, the first she has (towing.md, model 4). */
const STEADYING = ["close-reefed topsails", "reefed topsails", "storm staysails", "topsails"];

/** What the tow can do for herself (towing.md, model 4). */
export type TowState = "hulk" | "steering" | "sailing";

export interface Tow {
  /** The ship towing, and the ship towed (ids). */
  by: string;
  towed: string;
  /** Its length (m), breaking strength (N) and stiffness (N/m). */
  length: number;
  strength: number;
  stiffness: number;
  /** The sea's swing's phase on this rope (rad), drawn when it was passed. */
  phase: number;
  /** The hawser is being passed until then (s); absent once it is fast. */
  passing?: number;
  /** Fast since (s). */
  since?: number;
  /** The master has shortened sail for this tow (allowForTow). */
  shortened?: boolean;
  /** The tension now, and the highest since it was made fast (N). */
  tension: number;
  peak: number;
}

/** A tower's hawser's strength (N) by her size: about 30 tons a frigate's, 15 a sloop's, 6 a small craft's (ESTIMATES). */
export function hawserStrength(v: Vessel): number {
  const t = v.cls.hull.displacement / 1000;
  return t >= 600 ? 300_000 : t >= 150 ? 150_000 : 60_000;
}

/**
 * What a ship in tow can do for herself (the user, 2026-12-11): nobody aboard, a hulk; manned, a hulk only
 * with neither sail nor rudder (her wheel shot away and the relieving tackles not yet rigged, at `t`); sails
 * she can set, sailing; else steering. A prize with a prize crew is manned.
 */
export function towState(v: Vessel, t?: number): TowState {
  if (v.hulk && !v.prize) return "hulk";
  const sail = steadyingPlan(v);
  if (sail) return "sailing";
  const wheel = v.rulings?.wheel;
  return wheel && t !== undefined && t < wheel.tackles ? "hulk" : "steering";
}

/** The small plan she would set in tow, if her class has one and its sails are whole. */
function steadyingPlan(v: Vessel): string | null {
  for (const p of STEADYING) {
    const plan = v.cls.presets[p];
    if (!plan) continue;
    const ids = plan.map((e) => e.sail);
    if (ids.length && ids.every((id) => !v.ship.sails[id]?.lost && !v.ship.sails[id]?.split)) return p;
  }
  return null;
}

/** The tows a ship is in, towing or towed. */
export const towsOf = (world: World, v: Vessel): Tow[] => (world.tows ?? []).filter((t) => t.by === v.id || t.towed === v.id);

/** Where a ship's stern (or bow) is (m, world frame). */
export function endOf(v: Vessel, end: "bow" | "stern"): Pt {
  const h = (v.ship.heading * Math.PI) / 180, along = (end === "bow" ? 1 : -1) * v.cls.hull.lwl / 2;
  return { x: v.ship.x + along * Maths.sin(h), y: v.ship.y + along * Maths.cos(h) };
}

/** The ground velocity (m/s) of a point of her, her turning included. */
function velocityAt(world: World, v: Vessel, p: Pt): { east: number; north: number } {
  const g = groundVelocity(v.ship, streamAt(world, v.ship)), r = v.ship.r;
  const dx = p.x - v.ship.x, dy = p.y - v.ship.y;
  // Turning clockwise (r > 0 to starboard) at r rad/s: a point at (dx, dy) moves at r × (dy, -dx).
  return { east: g.east + r * dy, north: g.north - r * dx };
}

export type TowAnswer =
  | { ok: true; seconds: number }
  | { ok: false; why: "unseen" | "too far" | "too much way" | "already" | "ourselves" };

/** Pass a tow to `towed` from `by` ("take the brig in tow"): near and slow, it takes its time. */
export function passTow(world: World, towed: Vessel, by: Vessel = ours(world)): TowAnswer {
  if (towed === by) return { ok: false, why: "ourselves" };
  if (towsOf(world, by).some((t) => t.towed === towed.id)) return { ok: false, why: "already" };
  if (rangeTo(by.ship, towed.ship) > PASS_RANGE) return { ok: false, why: "too far" };
  const a = groundVelocity(by.ship, streamAt(world, by.ship)), b = groundVelocity(towed.ship, streamAt(world, towed.ship));
  if (Maths.hypot(a.east - b.east, a.north - b.north) > PASS_SPEED_KN * KNOT) return { ok: false, why: "too much way" };
  const rng = rngOf(world, by);
  const strength = hawserStrength(by) * (0.9 + 0.2 * rng.next());
  (world.tows ??= []).push({
    by: by.id, towed: towed.id, length: TOW_LENGTH, strength, stiffness: strength / (BREAK_STRETCH * TOW_LENGTH),
    phase: 2 * Math.PI * rng.next(), passing: world.t + PASS_S, tension: 0, peak: 0,
  });
  return { ok: true, seconds: PASS_S };
}

/** Cast off the tow `by` has: at once. False if she has none. */
export function castOffTow(world: World, by: Vessel = ours(world)): Tow | null {
  const t = (world.tows ?? []).find((x) => x.by === by.id);
  if (!t) return null;
  world.tows = world.tows!.filter((x) => x !== t);
  for (const id of [t.by, t.towed]) { const v = world.ships.find((s) => s.id === id); if (v) dropPulls(v.ship, "tow"); }
  return t;
}

/** The tow's helm and sail, by her state (towing.md, model 4): set just before her crew is stepped. */
export function steerTow(world: World, v: Vessel): void {
  const t = (world.tows ?? []).find((x) => x.towed === v.id && x.since !== undefined);
  if (!t) return;
  const by = world.ships.find((s) => s.id === t.by);
  if (!by) return;
  const state = towState(v, world.t);
  if (state === "hulk") {
    setHelmOrder(v.crew.helm, { kind: "rudder", angle: FREE_RUDDER * Maths.sin((2 * Math.PI * world.t) / FREE_PERIOD + t.phase) });
    return;
  }
  const want = bearingTo(v.ship, endOf(by, "stern"));
  const o = v.crew.helm.order;
  if (o.kind !== "course" || Math.abs(((o.heading - want + 540) % 360) - 180) > 2) setHelmOrder(v.crew.helm, { kind: "course", heading: want });
  const plan = state === "sailing" ? steadyingPlan(v) : null;
  if (plan && presetSet(v.ship, v.cls) !== plan && v.crew.sails.target !== plan) makeSail(v.crew, v.ship, v.cls, plan, toKnots(world.wind.meanSpeed));
}

/** The sea (m) in which the master shortens sail for the tow (towing.md Q4; the user, 2026-12-11). */
export const TOW_SHORTEN_SEA = 2;
/** The share of the rudder's travel the helm is held to while she tows, so she turns wider (ESTIMATE). */
export const TOW_HELM = 0.5;

/**
 * The master allows for the tow (towing.md Q4; the user, 2026-12-11; agreed with the first-command session):
 * a ship towing, with the tow fast, in a sea of TOW_SHORTEN_SEA or more, has her sail shortened one step down
 * her class's ladder, once for each tow. Called before her crew is stepped.
 */
export function allowForTow(world: World, v: Vessel): GameEvent[] {
  const t = (world.tows ?? []).find((x) => x.by === v.id && x.since !== undefined);
  if (!t || t.shortened || world.sea.waveHeight < TOW_SHORTEN_SEA) return [];
  t.shortened = true;
  const ladder = v.cls.sailLadder, now = presetSet(v.ship, v.cls) ?? v.crew.sails.target, i = now ? ladder.indexOf(now) : -1;
  const next = i >= 0 ? ladder[i + 1] : undefined;
  if (!next || next === "bare poles") return [];
  issueOrder(world, { kind: "make-sail", preset: next, own: true }, v);
  return v === world.ships[0] ? [{ t: world.t, type: "TowSailShortened", significance: 2, data: { preset: next } }] : [];
}

/** While she tows, her helm is held to TOW_HELM of its travel: called after her crew is stepped, before she sails. */
export function easeHelmForTow(world: World, v: Vessel): void {
  if (!(world.tows ?? []).some((x) => x.by === v.id && x.since !== undefined)) return;
  const most = v.cls.rudder.maxAngle * TOW_HELM;
  v.ship.rudderCmd = Math.max(-most, Math.min(most, v.ship.rudderCmd));
}

/**
 * Each step, before the ships are stepped: the hawsers passed and made fast, and each fast one's
 * pull set on both ships; a rope over its strength parts.
 */
export function stepTows(world: World): GameEvent[] {
  const out: GameEvent[] = [];
  if (!world.tows?.length) return out;
  const H = world.sea.waveHeight, T = seaYawSpectrum(H).period, w = (2 * Math.PI) / T;
  const orbital = (Math.PI * H) / T;
  for (const t of [...world.tows]) {
    const by = world.ships.find((s) => s.id === t.by), towed = world.ships.find((s) => s.id === t.towed);
    if (!by || !towed) { world.tows = world.tows.filter((x) => x !== t); continue; }
    if (t.passing !== undefined) {
      if (world.t < t.passing - 1e-9) continue;
      delete t.passing;
      t.since = world.t;
      // Made fast, the hawser is veered to the distance between them if they have drifted apart while it was passed.
      const gap = Maths.hypot(endOf(towed, "bow").x - endOf(by, "stern").x, endOf(towed, "bow").y - endOf(by, "stern").y);
      if (gap > t.length) { t.length = gap; t.stiffness = t.strength / (BREAK_STRETCH * gap); }
      out.push({ t: world.t, type: "TowFast", significance: 2, data: { by: by.id, byName: by.ship.name, ours: by === world.ships[0], towed: towed.id, name: towed.ship.name, state: towState(towed, world.t) } });
    }
    const a = endOf(by, "stern"), b = endOf(towed, "bow");
    const dx = b.x - a.x, dy = b.y - a.y, d = Maths.hypot(dx, dy) || 1e-9, ux = dx / d, uy = dy / d;
    const va = velocityAt(world, by, a), vb = velocityAt(world, towed, b);
    const opening = (vb.east - va.east) * ux + (vb.north - va.north) * uy;
    const group = 1 + GROUP * Maths.sin((w * world.t) / GROUP_WAVES + 2 * t.phase);
    const surge = orbital * FOLLOWS_SEA[towState(towed, world.t)] * group, swing = w * world.t + t.phase;
    const stretch = d - t.length + (surge / w) * Maths.sin(swing);
    const rate = opening + surge * Maths.cos(swing);
    const c = 2 * DAMPING * Math.sqrt(t.stiffness * towed.cls.hull.displacement);
    const tension = stretch > 0 ? Math.max(0, t.stiffness * stretch + c * rate) : 0;
    t.tension = tension;
    t.peak = Math.max(t.peak, tension);
    if (tension > t.strength) {
      world.tows = world.tows.filter((x) => x !== t);
      out.push({ t: world.t, type: "TowParted", significance: 3, data: { by: by.id, towed: towed.id, name: towed.ship.name, tension, strength: t.strength } });
      continue;
    }
    // The pull: on the tower at her stern toward the tow, on the tow at her bow toward the tower.
    addPull(by.ship, { from: "tow", fx: tension * ux, fy: tension * uy, x: -by.cls.hull.lwl / 2, y: 0 });
    addPull(towed.ship, { from: "tow", fx: -tension * ux, fy: -tension * uy, x: towed.cls.hull.lwl / 2, y: 0 });
  }
  return out;
}
