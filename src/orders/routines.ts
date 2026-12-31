/**
 * The captain's routines (the-opposing-captain.md, level 2): each plan carried out by code through
 * the order system (`issueOrder`, the gun orders), with its own test of success and of the
 * assumptions it rests on. A routine gives an order only when what it wants changes, so a plan held
 * steady gives few orders. Where no order fits (raking, bringing the broadside to bear, hauling off)
 * he steers for an aim point himself (decision 4).
 */
import * as Maths from "../core/maths.ts";
import { officerToTheRake } from "./remedies.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { bearingTo, relativeBearing, windwardOf } from "../core/relative.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { HOLD_ON_MOST } from "../crew/station.ts";
import type { Look, Plan } from "./captain.ts";
import { bestRange } from "./captain-rules.ts";
import { comesUp, holderToJoin, leash, outOfReach, quarterBeam, raking, recalled, UNDER_LEE } from "./consort.ts";
import { aimAt, ceaseFiring, fireAsTheyBear, setGunTarget, wantedOut, runOutAndFire } from "./firing.ts";
import { ensureGuns, gunsOf, loadWith } from "./guns.ts";
import type { ShotKind } from "../ship/guns.ts";
import { issueOrder, issueOrders } from "./orders.ts";
import { closestApproaches } from "./reckoning.ts";
import { atQuarters, beatToQuarters, clearedForAction } from "./quarters.ts";
import { BEAM_ARC, CLOSE, reachOf, TOO_CLOSE } from "./tactics.ts";
import { fightingCourses, FIGHTING_SAIL_RANGE, LIGHT_AIRS_KN } from "./fighting-sail.ts";
import { resolvePreset } from "../ship/ship.ts";
import type { OrderSpec } from "./types.ts";
import { Rng } from "../core/rng.ts";
import { envOf, seedFor, type Vessel, type World } from "./world.ts";
import { closestToWind } from "../crew/helmsman.ts";
import { windwardCourse, type WindwardHow } from "./windward-fight.ts";
import { chasePortInUse, chaseWanted, shiftChasers, type ChasePort } from "./chasers.ts";

export type RoutineStatus = "going" | "succeeded" | "failed";

/** How long a plan is given before its assumptions are judged (s). */
const GIVEN = 240;
/** The steering wanted is given again only when it moves this far (deg). */
const STEER_STEP = 5;

/** His own dice (the-imperfect-captain.md): his judgement and his delays, apart from every other draw. */
export function captainDice(world: World, v: Vessel): Rng {
  world.umpires ??= {};
  return (world.umpires[`captain:${v.id}`] ??= new Rng(seedFor(world.rng, `captain:${v.id}`)));
}

/** The spread of his delay about his figure (lognormal sigma). ESTIMATE. */
const REACT_SPREAD = 0.5;

/**
 * Give the orders for a key, unless they are the ones given last for this plan. A captain slow to act
 * (the-imperfect-captain.md) gives a change within his plan only when his delay is up, as things then stand; the
 * first orders of a plan (thought over already), and anything `urgent`, at once.
 */
function issue(l: Look, key: string, specs: OrderSpec[], urgent = false): void {
  const plan = l.c.plan!;
  if (plan.issued === key) { delete plan.wanting; return; }
  const react = l.c.character?.react;
  if (react && plan.issued !== undefined && !urgent) {
    if (plan.wanting === undefined) {
      const z = Math.max(-2.5, Math.min(2.5, captainDice(l.world, l.v).normal()));
      plan.wanting = l.world.t + react * Maths.exp(REACT_SPREAD * z - REACT_SPREAD ** 2 / 2);
    }
    if (l.world.t + 1e-9 < plan.wanting) return;
  }
  delete plan.wanting;
  plan.issued = key;
  l.c.orders += specs.length;
  if (specs.length === 1) issueOrder(l.world, specs[0]!, l.v);
  else issueOrders(l.world, specs, l.v);
}

/** Her weather beam (90 her starboard, -90 her larboard). */
function weatherBeam(l: Look): number {
  return norm180(l.f.wind.from - l.her.heading) >= 0 ? 90 : -90;
}

/** The beam of hers he keeps: his strategy's side, or the side he is on. Chosen once for the plan. */
function beamOf(l: Look): number {
  const plan = l.c.plan!;
  // The raker under the commodore's orders keeps her quarter away from the holder, weighed each look (T71).
  if (raking(l)) return plan.beam = quarterBeam(l, plan.beam);
  if (plan.beam === undefined) {
    const s = l.c.strategy;
    plan.beam = s === "weather-gauge" ? weatherBeam(l) : s === "leeward" ? -weatherBeam(l) : l.f.myAspect >= 0 ? 90 : -90;
  }
  return plan.beam;
}

/** He keeps his ship this far clear of a buoy or a boat (m), looking this far ahead by dead reckoning (s): ESTIMATES, ahead of our master's warning (three minutes). */
export const CLEAR_BY = 60, CLEAR_AHEAD = 240;

/**
 * A heading that takes his ship clear of a buoy or boat her track would pass too near, or null: he
 * bears away to pass it on the side it lies, and holds to that until it is abaft his beam (par's
 * fight sailed over the mark boat, keeping station on the Circe's beam).
 */
export function clearHeading(l: Look): number | null {
  const plan = l.c.plan, { world, v } = l;
  let o = plan?.clear ? world.objects.find((x) => x.id === plan.clear) : undefined;
  if (o && (Math.abs(relativeBearing(v.ship, o)) > 100 || Maths.hypot(o.x - v.ship.x, o.y - v.ship.y) > 4 * CLEAR_BY + 300)) o = undefined;
  if (!o) {
    const near = closestApproaches(world, CLEAR_AHEAD, v).find((a) => a.distance < CLEAR_BY && world.objects.some((x) => x.id === a.object));
    o = near ? world.objects.find((x) => x.id === near.object) : undefined;
  }
  if (plan) { if (o) plan.clear = o.id; else delete plan.clear; }
  if (!o) return null;
  const to = bearingTo(l.me, o), d = Math.max(1, Maths.hypot(o.x - v.ship.x, o.y - v.ship.y));
  const off = Math.min(90, (Maths.asin(Math.min(1, CLEAR_BY / d)) * 180) / Math.PI + 10);
  return norm360(to + (relativeBearing(v.ship, o) >= 0 ? -off : off));
}

/** A captain who judges the range by eye gives the station again only when it moves by this share of the range. ESTIMATE. */
const STATION_STEP = 0.1;

function station(l: Look, bearing: number, range: number): void {
  const clear = clearHeading(l);
  if (clear !== null) { steer(l, clear); return; }
  // He holds her where he judges the range is his: the truth he gives the keeper is his range over his judgement.
  let r = Math.round(range / (l.judge ?? 1) / 10) * 10;
  // Nor does he give the station again for a change in his range of less than a tenth: he keeps the one he gave.
  const [kind, b, given] = (l.c.plan?.issued ?? "").split(":");
  if (kind === "station" && Number(b) === bearing && Math.abs(Number(given) - r) < STATION_STEP * r) r = Number(given);
  issue(l, `station:${bearing}:${r}`, [{ kind: "keep-station", target: l.enemy.id, name: l.enemy.ship.name, mode: "station", at: { bearing, range: r }, tackWayKn: LIGHT_WAY_KN }]);
}

/** He steers this much freer than her close-hauled angle (deg). */
const SAILABLE_SPARE = 3;

/** The nearest heading to `want` she can steer: no nearer the wind than close-hauled. */
export function sailable(l: Look, want: number): number {
  if (becalmed(l)) return norm360(want);
  const close = l.v.crew.weatherliness.closeHauledTwa + SAILABLE_SPARE, from = l.f.wind.from;
  const off = norm180(want - from);
  if (Math.abs(off) >= close) return norm360(want);
  return norm360(from + (off >= 0 ? close : -close));
}

/**
 * Whether he stands on for way rather than tack now (`steer`): under LIGHT_WAY_KN of way, further than CLOSE from her,
 * and not yet HOLD_ON_MOST since he began to stand on. The time runs in the plan, from his first wish to tack.
 */
export function standsOnForWay(l: Look): boolean {
  const plan = l.c.plan;
  if (!plan || toKnots(Maths.hypot(l.me.east, l.me.north)) >= LIGHT_WAY_KN || l.f.range <= CLOSE) return false;
  plan.standingOn ??= l.world.t;
  return l.world.t - plan.standingOn < HOLD_ON_MOST;
}

/** The true wind where she is is under a knot: nothing to keep out of the wind's eye for. */
export const becalmed = (l: Look): boolean => closestToWind(1, envOf(l.world, l.v.ship)) === 0;

/** Steer for a heading she can sail; tacking first if the shorter way round is through the wind. */
/** Under this way (m/s, about two knots), a turn onto the other tack through the stern is a wear, not the helm alone (T164; ESTIMATE). */
export const WEAR_UNDER = 1;

function steer(l: Look, want: number, extra: OrderSpec[] = []): void {
  if (l.v.crew.manoeuvre && !l.v.crew.manoeuvre.done) return;
  const clear = l.c.plan?.kind !== "haul-off" || l.f.range >= TOO_CLOSE ? clearHeading(l) : null;
  if (clear !== null) want = clear;
  const urgent = clear !== null || l.c.plan?.kind === "haul-off";
  let h = Math.round(sailable(l, want) / STEER_STEP) * STEER_STEP % 360;
  const now = l.v.ship.heading, eye = norm180(l.f.wind.from - now);
  // No wind: no going about; the course is steered by her sweeps.
  let turn = norm180(h - now), throughWind = !becalmed(l) && Math.sign(eye) === Math.sign(turn) && Math.abs(eye) < Math.abs(turn);
  // Light airs, far from her: with too little way he stands on close-hauled to gather it before he tacks, for
  // HOLD_ON_MOST at the most (the review of the user's fight, item 3: six tacks and wears in half an hour in force 2).
  if (throughWind && !urgent && standsOnForWay(l)) {
    h = Math.round(sailable(l, l.f.wind.from - Math.sign(eye) * 90) / STEER_STEP) * STEER_STEP % 360;
    turn = norm180(h - now);
    throughWind = false;
  } else if (!throughWind && l.c.plan) delete l.c.plan.standingOn;
  // Onto the other tack through the stern with little way on her, the helm alone hardly turns her: she is worn, the
  // manoeuvre casting her first with the sails (T164: the Vigilante at a knot took a minute for fifteen degrees).
  const throughStern = !throughWind && !becalmed(l) && Math.sign(norm180(l.f.wind.from - h)) !== Math.sign(eye) && Math.abs(turn) > 30 && l.v.ship.u < WEAR_UNDER;
  const specs: OrderSpec[] = throughWind ? [{ kind: "tack" }, { kind: "steer", heading: h }] : throughStern ? [{ kind: "wear" }, { kind: "steer", heading: h }] : [{ kind: "steer", heading: h }];
  issue(l, `steer:${h}`, specs, urgent);
  for (const s of extra) issueOrder(l.world, s, l.v);
}

/** Steps down the ladder he takes in when his heel holds the guns of the side engaged from her. */
const HEEL_STEPS = 2;

/**
 * The canvas he fights under when he steers himself, by the wind (the Beaufort scale read down the
 * ladder); less when, within reach, his heel holds the side engaged from laying on her (the weather side
 * firing over a ship close aboard, the lee side falling short far off), and so for the rest of the plan,
 * so that he does not make and take in sail as she rolls (P9 matches: the Circe fired sixty rounds over
 * the Apollo at a cable).
 */
export function fightingSail(l: Look): string {
  const ladder = l.v.cls.sailLadder, base = fightingStep(l);
  if (heelAgainst(l) && l.c.plan) l.c.plan.shortened = true;
  if (!l.c.plan?.shortened) return ladder[base]!;
  const floor = ladder.includes("double-reefed topsails") ? ladder.indexOf("double-reefed topsails") : ladder.length - 1;
  return ladder[Math.max(base, Math.min(base + HEEL_STEPS, floor))]!;
}

/** His fighting canvas by the wind alone: a step of his ladder. */
function fightingStep(l: Look): number {
  const kn = l.f.wind.kn, ladder = l.v.cls.sailLadder;
  const plan = kn <= 16 ? "plain sail" : kn <= 21 ? "reefed topsails and topgallants" : kn <= 27 ? "reefed topsails" : "double-reefed topsails";
  return ladder.includes(plan) ? ladder.indexOf(plan) : Math.min(ladder.length - 1, 2);
}

/** Steps up the ladder from his fighting canvas he crowds to press home a chase (T66): royals, then studding sails. */
const CROWD_STEPS = 2;

/** All the sail he can carry in this wind, pressing home a chase (T66). */
export function chaseSail(l: Look): string {
  return l.v.cls.sailLadder[Math.max(0, fightingStep(l) - CROWD_STEPS)]!;
}

/** Within reach, his heel holds the side that bears (or would) from laying on her. */
const heelAgainst = (l: Look) => l.f.band !== "beyond" && l.f.myHeel !== "ok";

/**
 * Set his fighting canvas once for a plan he steers himself. Within a mile of her, above light airs and not crowding
 * sail, his courses hauled up (T125, the French as ours: James's Cléopâtre, Vestale, Neptune and the rest; Falconer's
 * "mettre les basses voiles sur les cargues").
 */
function sailFor(l: Look, plan: Plan, key = fightingSail(l), crowd = false): OrderSpec[] {
  return sailOrders(l, plan, key, crowd);
}

/** His canvas `key`, and his courses hauled up for the fight where they should be (T125). */
export function sailOrders(l: Look, plan: Plan | null, key: string, crowd = false): OrderSpec[] {
  const up = crowd || l.f.wind.kn <= LIGHT_AIRS_KN || l.f.range > FIGHTING_SAIL_RANGE ? []
    : fightingCourses(l.v.cls).filter((id) => resolvePreset(l.v.cls, key)[id]?.set);
  if (plan) {
    if (plan.sail === key && !!plan.coursesUp === up.length > 0) return [];
    plan.sail = key;
    plan.coursesUp = up.length > 0 || undefined;
  }
  const out: OrderSpec[] = [{ kind: "make-sail", preset: key }];
  if (up.length) out.push({ kind: "handle-sail", work: "clew-up", sails: up, name: "the courses" });
  return out;
}

const age = (l: Look) => l.world.t - l.c.plan!.since;

/**
 * Where to steer to come up with her station `R` off her beam: the station as it will be when he
 * could reach it at his present speed (no more than ten minutes ahead), her course and speed held.
 */
function intercept(l: Look, beam: number, R: number): { x: number; y: number } {
  const h = ((l.her.heading + beam) * Math.PI) / 180;
  const at = { x: l.her.x + R * Maths.sin(h), y: l.her.y + R * Maths.cos(h) };
  const speed = Math.max(2, Maths.hypot(l.me.east, l.me.north));
  const s = Math.min(600, Maths.hypot(at.x - l.me.x, at.y - l.me.y) / speed);
  return { x: at.x + l.her.east * s, y: at.y + l.her.north * s };
}

/** Her bearing off his bow while he opens the range (deg): abaft the beam, inside the arc his guns train through (25°). */
const OPENING = 110;
/** The other slant must lie this much nearer the holder (deg) for the raker to turn onto it under the enemy's guns (T205). ESTIMATE. */
const JOIN_GAIN = 30;

/**
 * A course that opens the range with her on his quarter, on the side already engaged if he can sail
 * it, else on the other; if neither can be sailed (it lies in the wind's eye), her put abeam on the
 * engaged side, to fight at the range she has come to rather than run.
 */
export function openingCourse(l: Look): number {
  const to = bearingTo(l.me, l.her), now = l.v.ship.heading;
  const course = (side: "larboard" | "starboard", off: number) => to + (side === "larboard" ? off : -off); // her on that side
  const can = (h: number) => Math.abs(norm180(sailable(l, h) - h)) < 5;
  const nearer = Math.abs(norm180(course("larboard", OPENING) - now)) <= Math.abs(norm180(course("starboard", OPENING) - now)) ? "larboard" : "starboard";
  const first = l.f.mySide ?? engagedSideOf(l) ?? nearer, other = first === "larboard" ? "starboard" : "larboard";
  // The raker, hunted alone (T205): the slant she is on leading away from the holder and the other to him, she takes the
  // other; or, that one in the wind's eye, as near it as she lies, if the enemy is still in her broadside's arc and drops astern.
  const join = holderToJoin(l);
  if (join) {
    const off = (h: number) => Math.abs(norm180(h - bearingTo(l.me, join))), there = sailable(l, course(other, OPENING)), abaft = Math.abs(norm180(there - to));
    if (off(course(first, OPENING)) > 90 && off(there) < off(course(first, OPENING)) - JOIN_GAIN && abaft >= 90 && abaft < 90 + BEAM_ARC) return there;
  }
  if (can(course(first, OPENING))) return course(first, OPENING);
  if (can(course(other, OPENING))) return course(other, OPENING);
  return sailable(l, course(first, 90));
}

/** The side his guns are run out on, if only one. */
function engagedSideOf(l: Look): "larboard" | "starboard" | null {
  const out = Object.entries(gunsOf(l.v).state).filter(([, s]) => s.want === "run-out").map(([id]) => (l.v.cls.armament ?? []).find((g) => g.id === id)?.side);
  const sides = new Set(out);
  return sides.size === 1 ? ([...sides][0] ?? null) : null;
}

/** The heading nearer his own that puts her abeam, his broadside to her. */
function broadsideOn(l: Look): number {
  const to = bearingTo(l.me, l.her), now = l.v.ship.heading;
  const a = sailable(l, to - 90), b = sailable(l, to + 90);
  // How far from his beam she would lie on each (deg). A heading in the wind, held to what she can sail, may come back
  // as his own close-hauled course with her far abaft the beam: the nearer turn, but his guns would hardly bear, or not
  // at all as she crosses his stern (T164, the user's game: the Vigilante stood on five minutes, raked). Such a heading
  // is put by for the other side's, though that means wearing round.
  const off = (h: number, side: number) => Math.abs(norm180(to - h - side));
  const offA = off(a, 90), offB = off(b, -90);
  const goodA = offA <= BEAR_WELL, goodB = offB <= BEAR_WELL;
  if (goodA !== goodB) return goodA ? a : b;
  if (!goodA) return offA <= offB ? a : b;
  return Math.abs(norm180(a - now)) <= Math.abs(norm180(b - now)) ? a : b;
}

/** How far she lies from his nearer beam (deg). */
function offBeam(l: Look): number {
  const rel = Math.abs(norm180(bearingTo(l.me, l.her) - l.v.ship.heading));
  return Math.abs(rel - 90);
}

/**
 * Bringing his broadside to bear, a heading that leaves her within this of his beam serves (deg): well inside the guns'
 * arc (BEAM_ARC, 45), so that she does not pass out of it as she moves (ESTIMATE, T164).
 */
export const BEAR_WELL = 25;

/**
 * Engaging within reach, his broadside has not borne on her for this long (s): he turns it to her
 * rather than keep on for his station. Two ships each keeping station on the other's beam can end in
 * a stern chase where neither bears (the sham fight demo at seed 4: fifty minutes): ESTIMATE.
 */
export const UNBORNE_S = 30;

/** Passing her, he lets her lie this far either side of his beam before he alters to keep her there (deg): ESTIMATE, well
 * inside the arc his guns train through. Held exactly abeam, she asked a new heading every few seconds and the helm
 * answered each with fifteen to thirty degrees (T57). */
export const PASS_SLACK = 20;

/** Passing her: his present heading, while it keeps her within PASS_SLACK of his beam; else the nearest that does. */
function keepingBroadside(l: Look): number {
  const b = broadsideOn(l), off = norm180(l.v.ship.heading - b);
  return norm360(b + Math.max(-PASS_SLACK, Math.min(PASS_SLACK, off)));
}

/** Her course this far from his, or further, is a counter-course; within this, he has come round to it (deg): ESTIMATES. */
export const COUNTER = 100, PASSED = 60;

/** Holding a success for `s` seconds. */
function held(l: Look, ok: boolean, s: number): boolean {
  const plan = l.c.plan!;
  if (!ok) { delete plan.holding; return false; }
  plan.holding ??= l.world.t;
  return l.world.t - plan.holding >= s;
}

/** An escort keeps within this of the merchants in his care (the convoy-and-the-summons.md, 1b: ESTIMATE). */
export const COVERING = 0.5 * NAUTICAL_MILE;
/** Merchants within this of him, making for him or under his guns, are in his care. */
export const IN_CARE = 1 * NAUTICAL_MILE;
/** Gone too far, he steers back until within this share of COVERING, then fights again. */
const BACK_WITHIN = 0.7;

/** The middle of the merchants in his care, if he is an escort of a convoy and has any. */
function chargesOf(l: Look): { x: number; y: number } | null {
  const c = l.world.convoy;
  if (!c?.vessels.some((x) => x.id === l.v.id && x.role === "escort")) return null;
  const ps = c.vessels
    .filter((x) => x.role === "merchant" && (x.state === "gathering" || x.state === "covering"))
    .map((x) => l.world.ships.find((s) => s.id === x.id)?.ship)
    .filter((p): p is NonNullable<typeof p> => !!p && Maths.hypot(p.x - l.me.x, p.y - l.me.y) <= IN_CARE);
  if (!ps.length) return null;
  return { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length };
}

/**
 * The escort's duty to cover (the-convoy-and-the-summons.md, 1b): gone further than COVERING from the
 * merchants in his care, the place to steer for, between them and the sloop; else null, and he fights
 * as his plan would. With no convoy (the sham fight) it is always null.
 */
export function coverGuard(l: Look): { x: number; y: number } | null {
  // The raker leaves the convoy's guard to the holder, keeping within reach of him (T71).
  if (raking(l)) return leash(l);
  // Recalled by his signal, she closes the holder and keeps under his guns (T71, E5).
  if (recalled(l)) return leash(l, UNDER_LEE);
  const plan = l.c.plan, m = chargesOf(l);
  const d = m ? Maths.hypot(l.me.x - m.x, l.me.y - m.y) : 0;
  if (!m || (plan?.guarding ? d < BACK_WITHIN * COVERING : d <= COVERING)) {
    if (plan) delete plan.guarding;
    return null;
  }
  if (plan) plan.guarding = true;
  const toHer = Maths.hypot(l.her.x - m.x, l.her.y - m.y), k = toHer > 0 ? Math.min(0.5 * COVERING, toHer / 2) / toHer : 0;
  return { x: m.x + (l.her.x - m.x) * k, y: m.y + (l.her.y - m.y) * k };
}

/**
 * He changes the range he means to fight at only once the rules have given the new figure for this long, times his
 * hold figure (s): 40 to 80 s (the user's fight, docs/review/vigilante-fight-analysis.md: weighed each look, the
 * escorts' draw switched his range between four cables and two six times in two minutes as the sloop's broadside
 * came to bear on his consort and went off it). ESTIMATE.
 */
export const RANGE_SETTLE = 20;
/** Figures within this of each other are one range to him (m). */
const SAME_RANGE = 1;

/**
 * The range he means within the plan in hand: its first figure at once, and a new one only when it has held
 * RANGE_SETTLE times his hold figure. A captain without the imperfect figures (`react` unset: par's and most tests')
 * takes the rules' figure each look, as before.
 */
export function settledRange(l: Pick<Look, "world" | "c">, R: number): number {
  const plan = l.c.plan!, ch = l.c.character, t = l.world.t;
  if (plan.range === undefined || ch?.react === undefined) return R;
  if (Math.abs(R - plan.range) < SAME_RANGE) { delete plan.rangeWanted; return plan.range; }
  const w = plan.rangeWanted;
  if (!w || Math.abs(w.m - R) >= SAME_RANGE) { plan.rangeWanted = { m: R, since: t }; return plan.range; }
  if (t - w.since < RANGE_SETTLE * ch.hold - 1e-9) return plan.range;
  delete plan.rangeWanted;
  return R;
}

/**
 * Light airs (docs/review/vigilante-fight-analysis.md, item 3): with less way than this (kn) he does not throw it away.
 * His keeper stands on for way before going about, far from her, and he does not turn for a rake he foresees
 * (captain.ts, RAKE_WAY). ESTIMATE.
 */
export const LIGHT_WAY_KN = 2;

export function runRoutine(l: Look): RoutineStatus {
  const plan = l.c.plan!, f = l.f;
  // Covering his convoy comes first: he gives up the range his guns favour rather than leave it.
  const guard = coverGuard(l);
  if (guard) {
    steer(l, bearingTo(l.me, guard), sailFor(l, plan));
    return "going";
  }
  switch (plan.kind) {
    case "close":
    case "engage-abeam":
    case "stand-off": {
      // Closing or engaging, the range he means is weighed each look: winning, he goes in within the plan he has (T67).
      const R = plan.kind === "stand-off" ? (plan.range ??= Math.min(5 * CABLE, 0.85 * reachOf(l.v.cls).long)) : (plan.range = settledRange(l, bestRange(l)));
      // Closing, she comes on bows-on and her broadside is not meant to bear until she is nearly there.
      const engaging = (plan.kind === "engage-abeam" || (plan.kind === "close" && f.range <= 1.4 * R)) && f.range <= reachOf(l.v.cls).long;
      if (engaging && !f.mySide) plan.unborne ??= l.world.t;
      else delete plan.unborne;
      // Passing her on a counter-course, his broadside bearing, he keeps it on her and comes round with her as she
      // passes, rather than turn round for his station on her beam in mid-pass, his helm hard over and his stern to
      // her (T57). Once near her course, or his guns long without bearing, his station again.
      const apart = Math.abs(norm180(l.her.heading - l.v.ship.heading));
      if (!engaging || apart < PASSED || (plan.unborne !== undefined && l.world.t - plan.unborne >= UNBORNE_S)) delete plan.passing;
      else if (apart > COUNTER && f.mySide) plan.passing = true;
      // A chase that does not gain, beyond his reach: he presses home under all the sail he can carry, steering to
      // cut her off (T66). Within reach, his fighting canvas again.
      // So does the holder, his consort threatened, until he is within reach (T205).
      if (comesUp(l)) plan.comingUp = true;
      else if (!outOfReach(l)) delete plan.comingUp;
      if (plan.comingUp || (l.c.chase?.crowded !== undefined && f.range > reachOf(l.v.cls).long)) steer(l, bearingTo(l.me, intercept(l, beamOf(l), R)), sailFor(l, plan, chaseSail(l), true));
      // Far off, he steers to cut her off under his fighting canvas: keeping station closes only slowly.
      else if (f.range > Math.max(3 * R, 6 * CABLE)) steer(l, bearingTo(l.me, intercept(l, beamOf(l), R)), sailFor(l, plan));
      else if (plan.passing) steer(l, keepingBroadside(l), sailFor(l, plan));
      else if (plan.unborne !== undefined && l.world.t - plan.unborne >= UNBORNE_S) steer(l, broadsideOn(l), sailFor(l, plan));
      // Standing off with her inside his range, he opens it on a slant, her bearing held well abaft his beam
      // but inside his broadside's arc, so that his guns still bear and he never shows her his stern.
      else if (plan.kind === "stand-off" && f.range < 0.75 * R) steer(l, openingCourse(l), sailFor(l, plan));
      else station(l, beamOf(l), R);
      if (plan.kind === "close") {
        if (held(l, Math.abs(f.range - R) < 0.3 * R && !!f.mySide, 10)) return "succeeded";
        // She outsails him: after a while the range has not come down by a tenth of what it had to.
        if (age(l) > GIVEN && plan.range0 - f.range < 0.1 * Math.max(0, plan.range0 - R)) return "failed";
        return "going";
      }
      if (plan.kind === "stand-off") return age(l) > GIVEN && f.range < 0.6 * R ? "failed" : "going";
      return age(l) > GIVEN + 60 && f.range > 1.8 * R ? "failed" : "going";
    }
    case "weather-gauge": {
      const R = plan.range ??= Math.min(6 * CABLE, Math.max(3 * CABLE, f.range * 0.8));
      station(l, Math.sign(weatherBeam(l)) * 45, R);
      if (f.gauge === "mine") return "succeeded";
      return age(l) > GIVEN + 60 && windwardOf(l.me, l.her, f.wind.from) <= plan.windward0 + 50 ? "failed" : "going";
    }
    case "rake": {
      plan.rake ??= f.iRake ?? f.iWillRake ?? (Math.abs(f.myAspect) > 90 ? "stern" : "bow");
      if (f.iRake) plan.crossing = true;
      if (plan.crossing) {
        // Across her end: hold her abeam on the side that bears, and let the guns fire as they bear.
        const side = f.mySide ?? (f.herBearing >= 0 ? "starboard" : "larboard");
        steer(l, bearingTo(l.me, l.her) - (side === "starboard" ? 90 : -90), sailFor(l, plan));
      } else {
        const h = (l.her.heading * Math.PI) / 180, lead = plan.rake === "stern" ? -1.2 * CABLE : 1.5 * CABLE + 60 * Maths.hypot(l.her.east, l.her.north);
        const aim = { x: l.her.x + lead * Maths.sin(h), y: l.her.y + lead * Maths.cos(h) };
        steer(l, bearingTo(l.me, aim), sailFor(l, plan));
      }
      if (held(l, !!f.iRake, 15)) return "succeeded";
      if (age(l) > GIVEN || f.sheWillRake) return "failed";
      return "going";
    }
    case "bring-to-bear": {
      steer(l, broadsideOn(l), sailFor(l, plan));
      // Brought to bear when she lies well within the arc, not at its edge as she crosses his stern (T164).
      if (held(l, !!f.mySide && offBeam(l) <= BEAR_WELL, 10)) return "succeeded";
      // Not given up in the middle of the wear that brings it round (T164).
      return age(l) > 120 && !(l.v.crew.manoeuvre && !l.v.crew.manoeuvre.done) ? "failed" : "going";
    }
    case "haul-off": {
      // Inside the half-cable limit's margin he opens the range the quickest way, straight away from her.
      // Further off he opens it on a slant, her held on his quarter where his guns still bear, and does
      // not show her his stern to be raked (captain-by-the-labels.md, L5: seed 3 of the coded matches).
      // Once a haul-off has failed under his fighting canvas, he crowds sail to open the range, as in a chase (the
      // user's fight: the Vigilante hauled off half an hour with the sloop at her own speed on her quarter).
      steer(l, f.range < TOO_CLOSE ? bearingTo(l.her, l.me) : openingCourse(l), l.c.crowdToOpen ? sailFor(l, plan, chaseSail(l), true) : sailFor(l, plan));
      if (f.range >= Math.max(3 * CABLE, plan.range0) && f.closingKn <= 0) { delete l.c.crowdToOpen; return "succeeded"; }
      if (age(l) > 300 && f.range < plan.range0) { l.c.crowdToOpen = true; return "failed"; }
      return "going";
    }
  }
}

/**
 * Keeping the weather gauge and not close-hauled, she alters course only for this much (deg; T171): the sloop yaws a few
 * degrees each way, and he is not to follow every yaw. ESTIMATE, well inside the arc his guns train through.
 */
const WINDWARD_STEP = 10;

/** The weatherly escort worked to windward (T171, windward-fight.ts): running under all the sail she can carry, or keeping the gauge under her fighting canvas. */
export function runWindward(l: Look, how: WindwardHow): RoutineStatus {
  const running = how === "run", close = l.v.crew.weatherliness.closeHauledTwa + SAILABLE_SPARE, given = /^steer:(\d+)$/.exec(l.c.plan!.issued ?? "")?.[1];
  let course = windwardCourse(l, how, close);
  // Off the wind, the course he gave serves while it is within WINDWARD_STEP of the one he wants.
  const hauled = Math.abs(norm180(course - l.f.wind.from)) <= close + STEER_STEP;
  if (!hauled && given !== undefined && Math.abs(norm180(course - Number(given))) <= WINDWARD_STEP) course = Number(given);
  steer(l, course, running ? sailFor(l, l.c.plan!, chaseSail(l), true) : sailFor(l, l.c.plan!));
  return "going";
}

/**
 * Chain shot is loaded for her rigging within this range (m; T105 item 5, the user's decision 2026-12-18): Douglas's
 * 400 m for dismantling shot, about two cables. It was four (raking-fire.md, R5).
 */
const CHAIN_REACH = 2 * CABLE;

/**
 * His shot and aim (raking-fire.md, R5; T105 item 5): round shot to rake her, at any range (Douglas: single shot
 * and full charges for raking fire); else grape inside a cable and a half, laid on her deck; else round at her hull,
 * but for a careful captain's chain at her rigging within its reach. Every gun of a broadside takes the one kind of
 * shot (the user: a mix of chain and ball is an advanced tactic for later, for either side). A careful captain fires as
 * his side rises (`GunsState.rising`, set in `workGuns`), the French manual's rule.
 */
export function shotAndAim(l: Look): { shot: ShotKind; aim: "hull" | "rigging" } {
  const { c, f } = l;
  // Running to windward (T171), ball at the chasing sloop's rigging and sails, at any range (the user, 2026-12-21).
  if (c.windward?.how === "run") return { shot: "round", aim: "rigging" };
  if (f.iRake || f.iWillRake) return { shot: "round", aim: "hull" };
  if (f.range <= CLOSE) return { shot: "grape", aim: "hull" };
  if (c.temperament === "careful" && f.range <= CHAIN_REACH) return { shot: "chain", aim: "rigging" };
  return { shot: "round", aim: "hull" };
}

/**
 * His guns: quarters beaten at once; the enemy named as the target; the side that bears run out and
 * firing as they bear while she is within his long guns' reach; the shot and aim as `shotAndAim`
 * says (gunnery.md, section 6), each gun taking a new shot as it is next loaded.
 */
export function workGuns(l: Look): void {
  const { world, v, c, f } = l;
  if (!atQuarters(world, v)) { beatToQuarters(world, v); return; }
  if (!clearedForAction(world, v)) return;
  // Raked, or about to be, an officer to the guns it will reach (T139 part 4, with nerve on).
  officerToTheRake(world, v, f.sheRakes ?? f.sheWillRake);
  const st = gunsOf(v);
  if (st.target !== c.enemy) setGunTarget(world, c.enemy, v);
  // A careful captain fires by the French manual, as his side rises (T105 item 5).
  if (c.temperament === "careful") ensureGuns(v).rising = true;
  else if (v.guns?.rising) delete v.guns.rising;
  // The chase guns (the-convoy-orders.md, 11): shifted to the bow with her ahead, chasing, or to the stern with
  // her astern, fleeing; back when she draws abeam. Laid on her rigging, to slow her. Never in an exercise.
  const chasing = world.exercise ? null : workChasers(l);
  const want = chasing ? { shot: shotAndAim(l).shot, aim: "rigging" as const } : shotAndAim(l);
  if (st.aim !== want.aim) aimAt(world, want.aim, v);
  if (f.mySide && !wantedOut(v, f.mySide)) runOutAndFire(world, f.mySide, "as-they-bear", v);
  if (f.mySide && (v.cls.armament ?? []).some((g) => g.side === f.mySide && st.state[g.id]?.shot !== want.shot)) loadWith(world, want.shot, f.mySide, v);
  const inReach = f.range <= reachOf(v.cls).long;
  if (inReach && wantedOut(v) && gunsOf(v).fire !== "as-they-bear") fireAsTheyBear(world, v);
  if (!inReach && gunsOf(v).fire === "as-they-bear") ceaseFiring(world, v);
}

/** His chase guns shifted as `chaseWanted` says; the port in use after it. */
function workChasers(l: Look): ChasePort | null {
  const { world, v, f } = l;
  if (!v.cls.chasers?.length) return null;
  const now = chasePortInUse(v);
  const wanted = chaseWanted(v, relativeBearing(v.ship, l.her), f.range, l.her.heading - v.ship.heading, now, l.c.windward?.how === "run");
  if (wanted === now) return now;
  // Another port wanted: those in use go back first, and he shifts to it at a later look.
  const r = shiftChasers(world, now && wanted ? null : wanted, v);
  return r.ok ? r.port : now;
}
