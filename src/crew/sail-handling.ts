/**
 * Sail handling: an order to change the sail plan becomes a job for each sail, and each job is a
 * few steps, done on deck or aloft (docs/design/working-the-sails.md, section 2).
 *
 * - Deck steps (clew up, which begins with the spill; sheet home and hoist) are manned by each
 *   sail's own hands, so every deck step in hand goes on at once.
 * - Aloft steps (loose, furl, tie in or shake out a reef) are done by the topmen, one lane per
 *   mast, one sail at a time: shortening sail from the top down, making sail from the deck up. A
 *   class may give a sail a lane of its own (`ShipClass.lanes`: a brig's boom mainsail).
 *
 * Taking in: clew up (spilled in its first 15 s, in its gear at the end), then furl aloft.
 * Setting from furled: loose aloft (it hangs in its gear), then sheet home and hoist. From its
 * gear: the hoist alone. Reefing: clew down, tie in the reef aloft, hoist again; the sail
 * draws nothing while the topmen are on the yard.
 *
 * A boat's lug has no one aloft: the yard is lowered into the boat, the sail stowed or its reef
 * points tied there, and the yard hoisted again. Every step is a deck step, so both lugs are
 * worked at once.
 *
 * Times are estimates for an average ship's company in moderate weather, scaled by training
 * and slowed in strong winds (docs/references/sail-handling.md, sections 2 and 3).
 */
import { beaufortForce } from "../weather/beaufort.ts";
import { handlingModifiers } from "../sailing/modifiers.ts";
import { presetPlan } from "../ship/ship.ts";
import type { CrewSkill, SailSpec, ShipClass, ShipState } from "../ship/types.ts";
import type { CrewEvent, SailOp } from "./events.ts";

export type StepKind = "clew" | "hoist" | "loose" | "furl" | "reef" | "shake";
export type Where = "deck" | "aloft";
export const STEP_WHERE: Record<StepKind, Where> = { clew: "deck", hoist: "deck", loose: "aloft", furl: "aloft", reef: "aloft", shake: "aloft" };

export interface SailStep {
  kind: StepKind;
  duration: number;
  /** For a clew-up: seconds until the sail is spilled and draws no more. */
  spill?: number;
  /** For a clew-up begun by letting fly: the sheets are let go, and it flogs let fly until clewed up. */
  letFly?: boolean;
  /** Where the step is done, when not where its kind is done aboard a ship: a lug's are all on deck. */
  where?: Where;
}

/** Where a step is done: on deck, or aloft by the topmen of its mast. */
export const stepWhere = (step: SailStep): Where => step.where ?? STEP_WHERE[step.kind];

export interface SailAction {
  sail: string;
  lane: string;
  op: SailOp;
  /** Reef to leave the sail at when done. */
  reef: number;
  steps: SailStep[];
  /** The step in hand. */
  step: number;
  /** Seconds into the step in hand. */
  stepElapsed: number;
  /** Seconds for the whole job, and seconds of it done. */
  duration: number;
  elapsed: number;
}

/** Where a sail is to end: set (with its reefs), in its gear, or furled; and whether to let it fly on the way. */
export interface SailAim {
  stage: "set" | "gear" | "furled";
  reef: number;
  letFly?: boolean;
}

/** Sail by sail, where the sails are to end. */
export type SailTarget = Record<string, SailAim>;

export interface SailHandling {
  /** The named plan the hands are making, if the order named one. */
  target: string | null;
  /** Where every sail is to end, while work is in hand; null when there is none. */
  plan: SailTarget | null;
  lanes: Record<string, SailAction[]>;
}

/** Seconds to haul up a course, the spill included: clew garnets and buntlines manned and hauled. */
export const COURSE_CLEW_UP = 45;

export type Category = "course" | "topsail" | "topgallant" | "staysail" | "spanker" | "studding" | "lug";

/** Seconds for an average crew in moderate weather, by step. */
const BASE: Record<Category, { clew: number; hoist: number; loose: number; furl: number; reefBand: number; shakeBand: number }> = {
  course: { clew: COURSE_CLEW_UP, hoist: 45, loose: 90, furl: 180, reefBand: 300, shakeBand: 150 },
  topsail: { clew: 60, hoist: 60, loose: 70, furl: 180, reefBand: 240, shakeBand: 120 },
  topgallant: { clew: 30, hoist: 30, loose: 60, furl: 110, reefBand: 0, shakeBand: 0 },
  staysail: { clew: 20, hoist: 20, loose: 25, furl: 40, reefBand: 0, shakeBand: 0 },
  spanker: { clew: 30, hoist: 30, loose: 30, furl: 60, reefBand: 120, shakeBand: 60 },
  // A pair: booms rigged out along the yard and the sails sent up aloft, hauled out on deck;
  // hauled in on deck, the booms rigged in aloft.
  studding: { clew: 30, hoist: 60, loose: 90, furl: 60, reefBand: 0, shakeBand: 0 },
  // A boat's lug (estimates; no period source times it). Clew: the halyard let go and the yard
  // gathered into the boat. Furl: the sail rolled to its yard and stowed along the thwarts.
  // Loose: the gaskets off and the traveller hooked. A reef: the points tied along the foot.
  lug: { clew: 8, hoist: 12, loose: 12, furl: 25, reefBand: 40, shakeBand: 20 },
};
/** A lug stops drawing this soon after its halyard is let go (s). */
const LUG_SPILL = 3;
/** The first seconds of a clew-up: halyards let go, sheets started, weather brace rounded in. */
export const SPILL = 15;

/** The kind of sail, for the times of the work on it. */
export function sailCategory(spec: SailSpec, cls: ShipClass): Category {
  if (spec.lug) return "lug";
  if (spec.studding) return "studding";
  if (spec.kind === "fore-aft") return spec.trim === "spanker" ? "spanker" : "staysail";
  const level = cls.sections.find((s) => s.id === spec.section)?.level ?? 0;
  return level === 0 ? "course" : level === 1 ? "topsail" : "topgallant";
}

/** How much longer the work takes in strong winds. */
export function weatherFactor(windKn: number): number {
  return 1 + 0.15 * Math.max(0, beaufortForce(windKn) - 5);
}

/** Seconds to scale a figure by: the wind slows it, training speeds it. */
export function sailWorkScale(crew: CrewSkill, windKn: number): number {
  return weatherFactor(windKn) / handlingModifiers(crew).handling;
}

/** Seconds to clew up a sail, the spill included, for this crew and wind. */
export function clewUpTime(spec: SailSpec, cls: ShipClass, crew: CrewSkill, windKn: number): number {
  return BASE[sailCategory(spec, cls)].clew * sailWorkScale(crew, windKn);
}

/** Seconds to let a sail fly: its sheets and halyards let go at once. */
export const LET_FLY = 5;

/** Seconds to spill a sail, for this crew and wind. */
export function spillTime(crew: CrewSkill, windKn: number): number {
  return SPILL * sailWorkScale(crew, windKn);
}

export function createSailHandling(): SailHandling {
  return { target: null, plan: null, lanes: {} };
}

/** A preset as a target: its sails set with their reefs, the rest furled. */
export function presetTarget(cls: ShipClass, preset: string): SailTarget {
  const plan = presetPlan(cls, preset);
  return Object.fromEntries(Object.entries(plan).map(([id, p]) => [id, { stage: p.set ? "set" : "furled", reef: p.reef }]));
}

/**
 * Where the sails are going: the plan in hand if there is one, else each sail as it stands. A
 * sail let fly, or spilled, with no work on it is going into its gear (the crew clews it up).
 */
export function sailsInHand(h: SailHandling, ship: ShipState, cls: ShipClass): SailTarget {
  return h.plan ? structuredClone(h.plan) : sailsAsTheyStand(ship, cls);
}

/** sailsInHand to read only: the plan in hand itself, not a copy (T16). */
export function sailsInHandToRead(h: SailHandling, ship: ShipState, cls: ShipClass): Readonly<SailTarget> {
  return h.plan ?? sailsAsTheyStand(ship, cls);
}

/** Each sail as it stands, a sail flying with no work on it going into its gear. */
function sailsAsTheyStand(ship: ShipState, cls: ShipClass): SailTarget {
  return Object.fromEntries(cls.sails.map((spec) => {
    const s = ship.sails[spec.id]!;
    const stage = s.stage === "flying" ? "gear" : s.stage;
    return [spec.id, { stage, reef: s.reef }];
  }));
}

function action(spec: SailSpec, op: SailOp, reef: number, steps: SailStep[], cls?: ShipClass): SailAction {
  return { sail: spec.id, lane: cls?.lanes?.[spec.id] ?? spec.mast, op, reef, steps, step: 0, stepElapsed: 0, duration: steps.reduce((t, x) => t + x.duration, 0), elapsed: 0 };
}

/** The jobs needed to go from the present sails to a preset, in working order per lane. */
export function planSailChange(ship: ShipState, cls: ShipClass, preset: string, windKn: number): SailAction[] {
  return planSailWork(ship, cls, presetTarget(cls, preset), windKn);
}

/** The jobs needed to go from the present sails to a target, in working order per lane. */
export function planSailWork(ship: ShipState, cls: ShipClass, plan: SailTarget, windKn: number): SailAction[] {
  const scale = sailWorkScale(ship.crew, windKn);
  const reduce: { a: SailAction; z: number }[] = [];
  const increase: { a: SailAction; z: number }[] = [];
  for (const spec of cls.sails) {
    const now = ship.sails[spec.id]!;
    const want = plan[spec.id]!;
    if (now.lost) continue;
    const b = BASE[sailCategory(spec, cls)];
    // A lug's steps are all done in the boat.
    const inBoat = spec.lug ? { where: "deck" as const } : {};
    const st = (kind: StepKind, seconds: number): SailStep =>
      kind === "clew"
        ? { kind, duration: seconds * scale, spill: Math.min(spec.lug ? LUG_SPILL : SPILL, seconds) * scale, ...inBoat }
        : { kind, duration: seconds * scale, ...inBoat };
    const set = now.stage === "set" || now.stage === "flying";
    if (want.stage === "gear" && !now.split) {
      // Clewed up and left hanging in its gear: from set or flogging only, a furled sail stays furled.
      if (!set) continue;
      const clew = want.letFly && now.stage === "set"
        ? { kind: "clew" as const, duration: b.clew * scale, spill: Math.min(LET_FLY, b.clew) * scale, letFly: true, ...inBoat }
        : st("clew", b.clew);
      reduce.push({ a: action(spec, want.letFly ? "let-fly" : "clew", now.reef, [clew], cls), z: spec.ceZ });
      continue;
    }
    const wanted = want.stage === "set" && !now.split; // a split sail is never set again: its rags are furled
    if (!wanted) {
      if (now.stage === "furled") { now.reef = want.reef; continue; } // tie or shake reefs in a furled sail: no time at sea
      const steps = now.stage === "gear" ? [st("furl", b.furl)] : [st("clew", b.clew), st("furl", b.furl)];
      reduce.push({ a: action(spec, "furl", want.reef, steps, cls), z: spec.ceZ });
    } else if (now.stage !== "set") {
      // Reefs are tied in or shaken out while she is loosed, before she is hoisted.
      const reefing = want.reef > now.reef ? b.reefBand * (want.reef - now.reef) : b.shakeBand * (now.reef - want.reef);
      const steps = now.stage === "furled" ? [st("loose", b.loose + reefing)] : reefing > 0 ? [st(want.reef > now.reef ? "reef" : "shake", reefing)] : [];
      increase.push({ a: action(spec, "set", want.reef, [...steps, st("hoist", b.hoist)], cls), z: spec.ceZ });
    } else if (want.reef > now.reef) {
      reduce.push({ a: action(spec, "reef", want.reef, [st("clew", b.clew), st("reef", b.reefBand * (want.reef - now.reef)), st("hoist", b.hoist)], cls), z: spec.ceZ });
    } else if (want.reef < now.reef) {
      increase.push({ a: action(spec, "shake", want.reef, [st("clew", b.clew), st("shake", b.shakeBand * (now.reef - want.reef)), st("hoist", b.hoist)], cls), z: spec.ceZ });
    }
  }
  reduce.sort((p, q) => q.z - p.z);
  increase.sort((p, q) => p.z - q.z);
  return [...reduce, ...increase].map((x) => x.a);
}

/**
 * Order a new sail plan. Work already under way is kept where the new plan still wants it: a
 * job on the same sail doing the same thing, whose new first step is the step the men are at,
 * keeps that step's time. Such a job goes to the head of its lane. Any other job is dropped,
 * and its sail left as it is: a sail spilled for a clew-up no longer wanted is sheeted home
 * again from there.
 */
export function orderSailPlan(h: SailHandling, ship: ShipState, cls: ShipClass, preset: string, windKn: number): void {
  orderSailWork(h, ship, cls, presetTarget(cls, preset), windKn, preset);
}

/**
 * Order the sails to a target, sail by sail (a named plan, or some sails changed from the sails
 * in hand). Work under way is kept as `orderSailPlan` keeps it; a job whose first step is the
 * one the men are at keeps that step's time, even if the job ends differently (a clew-up begun
 * for a furl, now to leave the sail in its gear).
 */
export function orderSailWork(h: SailHandling, ship: ShipState, cls: ShipClass, plan: SailTarget, windKn: number, preset: string | null = null): void {
  const started = Object.values(h.lanes).flatMap((q) => q.filter((a) => a.elapsed > 0));
  const jobs = planSailWork(ship, cls, plan, windKn);
  const kept: SailAction[] = [];
  for (const old of started) {
    const same = jobs.find((a) => a.sail === old.sail);
    const doing = old.steps[old.step];
    if (!same || !doing || same.steps[0]?.kind !== doing.kind) continue;
    same.stepElapsed = Math.min(old.stepElapsed, same.steps[0]!.duration);
    same.elapsed = same.stepElapsed;
    kept.push(same);
  }
  h.target = preset;
  h.plan = structuredClone(plan);
  h.lanes = {};
  for (const a of [...kept, ...jobs.filter((j) => !kept.includes(j))]) (h.lanes[a.lane] ??= []).push(a);
}

export interface WorkInHand {
  lane: string;
  sail: string;
  op: SailOp;
  kind: StepKind;
  where: Where;
  /** Of the step in hand, 0 to 1. */
  progress: number;
}

/** The jobs being worked now: every deck step in hand, and the head aloft step of each lane. */
function working(h: SailHandling): SailAction[] {
  const out: SailAction[] = [];
  for (const queue of Object.values(h.lanes)) {
    let aloftTaken = false;
    for (const a of queue) {
      const step = a.steps[a.step];
      if (!step) continue;
      if (stepWhere(step) === "deck") out.push(a);
      else if (!aloftTaken) { out.push(a); aloftTaken = true; }
    }
  }
  return out;
}

/** What the hands are at, for the officers and the god view. */
export function workInHand(h: SailHandling): WorkInHand[] {
  return working(h).map((a) => {
    const step = a.steps[a.step]!;
    return { lane: a.lane, sail: a.sail, op: a.op, kind: step.kind, where: stepWhere(step), progress: step.duration > 0 ? Math.min(1, a.stepElapsed / step.duration) : 1 };
  });
}

/** Leave these sails as they are: drop any jobs on them from the plan in hand. */
export function leaveSails(h: SailHandling, ids: string[]): void {
  for (const lane of Object.keys(h.lanes)) h.lanes[lane] = h.lanes[lane]!.filter((a) => !ids.includes(a.sail));
}

export function sailPlanDone(h: SailHandling): boolean {
  return Object.values(h.lanes).every((q) => q.length === 0);
}

export function stepSailHandling(h: SailHandling, ship: ShipState, dt: number): CrewEvent[] {
  if (h.plan === null) return [];
  const events: CrewEvent[] = [];
  // A sail carried away needs no more work; a split one is never set again, only furled.
  for (const queue of Object.values(h.lanes)) {
    for (let i = queue.length - 1; i >= 0; i--) {
      const a = queue[i]!, s = ship.sails[a.sail]!;
      if (s.lost || (s.split && a.op !== "furl")) queue.splice(i, 1);
    }
  }
  for (const a of working(h)) {
    const s = ship.sails[a.sail]!;
    const step = a.steps[a.step]!;
    a.stepElapsed += dt;
    a.elapsed += dt;
    if (step.kind === "clew" && s.stage === "set" && a.stepElapsed >= (step.spill ?? 0)) { // spilled, or let fly
      s.stage = "flying";
      if (step.letFly) s.letFly = true;
    }
    if (a.stepElapsed < step.duration) continue;
    // The step is done.
    if (step.kind === "clew" || step.kind === "loose") { s.stage = "gear"; s.letFly = false; }
    if (step.kind === "reef" || step.kind === "shake") s.reef = a.reef;
    if (step.kind === "hoist") s.stage = "set";
    if (step.kind === "furl") s.stage = "furled";
    a.step += 1;
    a.stepElapsed = 0;
    if (a.step >= a.steps.length) {
      s.reef = a.reef;
      const q = h.lanes[a.lane]!;
      q.splice(q.indexOf(a), 1);
      events.push({ type: "SailHandled", sail: a.sail, op: a.op });
    }
  }
  if (sailPlanDone(h)) {
    events.push({ type: "SailPlanSet", preset: h.target });
    h.target = null;
    h.plan = null;
  }
  return events;
}
