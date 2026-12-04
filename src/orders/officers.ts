/**
 * Officers who notice (docs/design/officers-who-notice.md). The master watches how the ship is
 * sailing. When the course or the wind has changed and the sail no longer suits, he gives the
 * captain time to see to it himself, then asks.
 *
 * A finding is something an officer would notice, from the ship as he knows her: his own ship
 * exactly, the mean wind (not each gust), and the orders in force. Its clock starts at the latest
 * material change (the course or the wind's direction two points from where he last judged them,
 * a new point of sail, a change of force, a sail order completed), or when the finding first
 * appears if that is later. It must hold for its grace
 * period before he speaks.
 *
 * Every officer here is the competent baseline: he always notices what is real, never what is not,
 * and his judgement of sail is the master's (judgement.ts). Later, each officer's attributes will
 * lower this in specific places (the crew RPG, roadmap.md).
 */
import { norm180, norm360, POINT } from "../core/angles.ts";
import { presetSet } from "../ship/ship.ts";
import type { Telemetry } from "../sailing/step.ts";
import type { OrderSpec, GameEvent } from "./types.ts";
import { recommendSail, steeredTwa, type SailJudgement } from "./judgement.ts";
import type { World } from "./world.ts";

export type FindingKind = "studding-forward-of-beam" | "headed" | "could-carry-more" | "pressed-hard";
export type Nature = "harm" | "strain" | "opportunity";
export type OfficerRole = "master" | "officer-of-the-watch";
export type PointOfSail = "close-hauled" | "reaching" | "large" | "running";

/** Seconds an officer gives the captain before he asks: the user's figures (2026-12-03). */
export const GRACE: Record<Nature, number> = { harm: 120, strain: 60, opportunity: 300 };

export interface Finding {
  kind: FindingKind;
  role: OfficerRole;
  nature: Nature;
  /** When it was first seen, unbroken since. */
  since: number;
  /** When he will ask, if nothing changes: the grace period from the later of `since` and the latest material change. */
  dueAt: number;
  /** The facts behind his words (present/text.ts words them): the point of sail, the tack, the plan proposed. */
  facts: Record<string, string>;
  /** The order he would propose. */
  proposal: OrderSpec;
}

export interface Officers {
  /** False in a copy of the world sailed for par: nobody there to ask. */
  enabled: boolean;
  /** The latest material change, or the latest moment the crew was busy (no clock runs then). */
  changedAt: number;
  /** The latest change of course or wind, as opposed to of sail. */
  conditionsAt: number;
  /** When the captain last ordered a sail plan: under the same conditions it is his choice. */
  captainSailAt: number;
  /** The course he last saw her steered on (deg true), and its point of sail; the mean wind's direction then. */
  course: number;
  windDir: number;
  pointOfSail: PointOfSail;
  /** The apparent wind angle (deg, unsigned) and the busiest spar's stress, smoothed over the gusts. */
  awa: number | null;
  stress: number | null;
  findings: Finding[];
  /** The question put to the captain and not yet answered: one at a time. */
  inquiry: Inquiry | null;
  /** Kinds already raised since the latest material change, answered or not: he does not repeat himself. */
  raised: FindingKind[];
}

/** A question put to the captain: the finding as it stood when he asked. */
export interface Inquiry {
  kind: FindingKind;
  role: OfficerRole;
  nature: Nature;
  facts: Record<string, string>;
  proposal: OrderSpec;
  at: number;
}

/** When two come due together, the one that costs most if left goes first. */
const PRIORITY: Record<Nature, number> = { harm: 0, strain: 1, opportunity: 2 };

/** Two points of a change in the course steered is a new situation. */
const COURSE_CHANGE = 2 * POINT - 1e-6;
/** Smoothing time for the apparent wind and the strain (s): longer than a gust, shorter than a grace. */
const SMOOTHING = 20;
/** Studding sails stop drawing with the apparent wind forward of this (deg); back abaft STUDDING_OFF to clear. */
const STUDDING_ON = 95, STUDDING_OFF = 100;
/** Pressed hard above this fraction of the busiest spar's rating; clear below PRESSED_OFF. */
const PRESSED_ON = 0.85, PRESSED_OFF = 0.8;
/** Speed a larger plan must gain before he offers it (kn). */
const MORE_SAIL_GAIN = 0.5;

export function createOfficers(world: World): Officers {
  const course = intendedCourse(world);
  return {
    enabled: true, changedAt: world.t, conditionsAt: world.t, captainSailAt: -Infinity,
    course, windDir: meanWindDir(world), pointOfSail: pointOfSailOf(Math.abs(steeredTwa(world)), world.crew.weatherliness.closeHauledTwa, null),
    awa: null, stress: null, findings: [], inquiry: null, raised: [],
  };
}

/** The heading he means her to steer: the helm order's, not each yaw of the ship. */
function intendedCourse(world: World): number {
  const helm = world.crew.helm.order;
  if (helm.kind === "course") return helm.heading;
  if (helm.kind === "wind") return norm360(world.wind.meanDir + world.wind.veer - helm.twa);
  return world.ship.heading;
}

/** The point of sail, kept until the course is clearly into the next one (3° either side of a boundary). */
function pointOfSailOf(absTwa: number, closeHauled: number, prev: PointOfSail | null): PointOfSail {
  const of = (a: number): PointOfSail => (a < closeHauled + POINT ? "close-hauled" : a < 112.5 ? "reaching" : a < 157.5 ? "large" : "running");
  if (prev && (of(absTwa - 3) === prev || of(absTwa + 3) === prev)) return prev;
  return of(absTwa);
}

/** A change of force is material at once; a shift of the wind's direction, like a course change, at two points. */
const FORCE_REPORTS = ["WindRising", "WindFalling"];

const meanWindDir = (world: World) => norm360(world.wind.meanDir + world.wind.veer);

/** One step of the officers' watch, after the world has stepped. Returns what they say: an `Inquiry`, or nothing. */
export function stepOfficers(world: World, events: GameEvent[], tel: Telemetry, dt: number): GameEvent[] {
  const o = world.officers;
  if (!o.enabled) return [];
  const t = world.t;
  const close = world.crew.weatherliness.closeHauledTwa;

  const a = (k: number | null, x: number) => (k === null ? x : k + (x - k) * Math.min(1, dt / SMOOTHING));
  o.awa = a(o.awa, Math.abs(tel.awa));
  o.stress = a(o.stress, Math.max(0, ...Object.values(tel.sectionStress)));

  // Material changes restart every clock.
  const course = intendedCourse(world);
  const twa = steeredTwa(world);
  const pos = pointOfSailOf(Math.abs(twa), close, o.pointOfSail);
  const windDir = meanWindDir(world);
  const newCourse = Math.abs(norm180(course - o.course)) >= COURSE_CHANGE || pos !== o.pointOfSail;
  const newWind = Math.abs(norm180(windDir - o.windDir)) >= COURSE_CHANGE || events.some((e) => FORCE_REPORTS.includes(e.type));
  const newConditions = newCourse || newWind;
  if (newConditions) { o.course = course; o.pointOfSail = pos; o.windDir = windDir; }
  if (newConditions) o.conditionsAt = t;
  if (newConditions || events.some((e) => e.type === "SailPlanSet")) {
    o.changedAt = t;
    o.raised = [];
    o.inquiry = null; // the question no longer fits the situation
  }
  // Nothing is raised while sail is being made or taken in, or in stays: the clock waits.
  const m = world.crew.manoeuvre;
  if (world.crew.sails.target !== null || (m !== null && !m.done)) o.changedAt = t;

  // Hove to, she is stopped on purpose: nothing about her sailing to notice.
  const seen = m?.kind === "heave-to" ? [] : checks(world, twa);
  o.findings = seen.map((f) => {
    const since = o.findings.find((x) => x.kind === f.kind)?.since ?? t;
    return { ...f, since, dueAt: Math.max(since, o.changedAt) + GRACE[f.nature] };
  });
  // A question whose cause has gone (the captain saw to it himself) is dropped unasked-for.
  if (o.inquiry && !o.findings.some((f) => f.kind === o.inquiry!.kind)) o.inquiry = null;
  if (o.inquiry) return [];

  const due = o.findings
    .filter((f) => t >= f.dueAt && !o.raised.includes(f.kind))
    .sort((p, q) => PRIORITY[p.nature] - PRIORITY[q.nature]);
  const f = due[0];
  if (!f) return [];
  o.raised.push(f.kind);
  o.inquiry = { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal, at: t };
  return [{ t, type: "Inquiry", significance: 2, data: { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal } }];
}

/**
 * The captain answers the question put to him. Yes: the officer's proposal, for the caller to
 * issue as the captain's order. No: nothing, and the officer lets it be until something material
 * changes. Either way the question is closed.
 */
export function answerInquiry(world: World, yes: boolean): OrderSpec | null {
  const q = world.officers.inquiry;
  world.officers.inquiry = null;
  return yes && q ? q.proposal : null;
}

/** The captain gave an order of his own instead: that closes any question (it stays raised). */
export function closeInquiry(world: World): void {
  world.officers.inquiry = null;
}

type Seen = Omit<Finding, "since" | "dueAt">;

/** What the competent master sees now. */
function checks(world: World, twa: number): Seen[] {
  const o = world.officers, { ship, cls } = world;
  const was = (k: FindingKind) => o.findings.some((f) => f.kind === k);
  const out: Seen[] = [];
  const close = world.crew.weatherliness.closeHauledTwa;
  const tack = twa >= 0 ? "starboard" : "larboard";
  const facts = { pointOfSail: o.pointOfSail, tack };

  // Headed: under a course order, the wind has come inside the closest she will lie.
  if (world.order?.spec.kind === "steer") {
    const inside = Math.abs(twa) < close - (was("headed") ? POINT / 4 : POINT / 2);
    if (inside) out.push({ kind: "headed", role: "master", nature: "harm", facts, proposal: { kind: "full-and-by", tack } });
  }

  // The sail plan: the captain's own, under the same conditions, is his choice.
  if (o.captainSailAt > o.conditionsAt) return out;
  let judged: SailJudgement | null = null;
  const judge = () => (judged ??= recommendSail(world));
  const current = presetSet(ship, cls);
  const proposal = (preset: string): OrderSpec => ({ kind: "make-sail", preset });

  const studding = cls.sails.some((s) => s.studding && ship.sails[s.id]!.set && !ship.sails[s.id]!.lost);
  if (studding && o.awa! < (was("studding-forward-of-beam") ? STUDDING_OFF : STUDDING_ON)) {
    const rec = judge().preset;
    out.push({ kind: "studding-forward-of-beam", role: "master", nature: "harm", facts: { ...facts, proposed: rec }, proposal: proposal(rec) });
  }

  // Pressed hard: straining now, or carrying more than will bear at the top of the force.
  {
    const j = current || o.stress! > PRESSED_OFF ? judge() : null;
    const now = j && current ? j.plans.find((p) => p.preset === current) : undefined;
    const straining = o.stress! > (was("pressed-hard") ? PRESSED_OFF : PRESSED_ON);
    const overRated = now !== undefined && now.maxStress > 1;
    if (j && (straining || overRated)) {
      const rec = j.plans.find((p) => p.preset === j.preset)!;
      if (j.preset !== current && (!now || rec.area < now.area)) {
        out.push({ kind: "pressed-hard", role: "master", nature: "strain", facts: { ...facts, proposed: j.preset, why: straining ? "straining" : "gusts" }, proposal: proposal(j.preset) });
      }
    }
  }

  if (current) {
    const j = judge();
    const now = j.plans.find((p) => p.preset === current);
    const rec = j.plans.find((p) => p.preset === j.preset)!;
    if (now && j.preset !== current && rec.area > now.area && rec.speedKn - now.speedKn >= MORE_SAIL_GAIN) {
      out.push({ kind: "could-carry-more", role: "master", nature: "opportunity", facts: { ...facts, proposed: j.preset, gainKn: (rec.speedKn - now.speedKn).toFixed(1) }, proposal: proposal(j.preset) });
    }
  }
  return out;
}


