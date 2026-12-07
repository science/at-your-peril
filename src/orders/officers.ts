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
import { isSet, presetSet } from "../ship/ship.ts";
import { toKnots } from "../core/units.ts";
import { makeSail } from "../crew/master.ts";
import { chanceOfStaying } from "../crew/manoeuvres.ts";
import { reckoningSeed } from "./reckoning.ts";
import { sailsInHand } from "../crew/sail-handling.ts";
import type { Telemetry } from "../sailing/step.ts";
import type { OrderSpec, GameEvent } from "./types.ts";
import { designWindKn, recommendSail, steeredTwa, type SailJudgement } from "./judgement.ts";
import { nameOfSails } from "../ship/groups.ts";
import { BOARD_KINDS, createLieutenant, COURSE_KINDS, lieutenantChecks, QUARTERS_KINDS, type LieutenantState } from "./lieutenant.ts";
import { createMidshipman, signalChecks, type MidshipmanState } from "./midshipman.ts";
import type { World } from "./world.ts";
import { ours } from "./world.ts";
import { atQuarters } from "./quarters.ts";

export type FindingKind =
  /** The master's: how she is sailing. */
  | "studding-forward-of-beam" | "headed" | "could-carry-more" | "pressed-hard"
  /** The master's: canvas flogging in a wind that will split it (working-the-sails.md, R6). */
  | "shaking-canvas" | "flogging-in-gear"
  /** The first lieutenant's: whether this will get the captain what he wants (lieutenant.ts). */
  | "standing-into-danger" | "wrong-side" | "finish-early" | "overstood" | "not-making-ground" | "time-at-risk" | "losing-station"
  /** The first lieutenant's, on the working-up board: every exercise performed, and the next station (lieutenant.ts). */
  | "board-done" | "next-station"
  /** The master's, at quarters: the ship will run aboard of the vessel engaged hard (quarters.md). */
  | "coming-up-hard"
  /** The first lieutenant's: beat to quarters for the action in hand, or beat the retreat with none (quarters.md). */
  | "to-quarters" | "stand-down"
  /** The signal midshipman's: a hoist he cannot read, and lying where he could not read one (midshipman.ts). */
  | "signal-unread" | "signals-blind" | "recall-unanswered"
  /**
   * The master's (out-of-irons.md): a tack the captain orders that he judges she will not stay
   * through, asked when the order is given (questionOrders); and her lying in irons, told the
   * captain ten minutes after she missed stays.
   */
  | "will-miss-stays" | "in-irons";
/** Danger: a forecast contact. Objective: a threat to what the captain wants. */
export type Nature = "danger" | "harm" | "objective" | "strain" | "opportunity";
export type OfficerRole = "master" | "officer-of-the-watch" | "first-lieutenant" | "signal-midshipman" | "lookout";
export type PointOfSail = "close-hauled" | "reaching" | "large" | "running";

/**
 * Seconds an officer gives the captain before he asks: the user's figures (2026-12-03). A check
 * may set its own (the first lieutenant's checks time themselves from the forecast).
 */
export const GRACE: Record<Nature, number> = { danger: 180, harm: 120, objective: 120, strain: 60, opportunity: 300 };

export interface Finding {
  kind: FindingKind;
  role: OfficerRole;
  nature: Nature;
  /** When it was first seen, unbroken since. */
  since: number;
  /** When he will ask, if nothing changes: the grace period from the later of `since` and the latest material change. */
  dueAt: number;
  /** The grace period that clock runs for (s). */
  grace: number;
  /** The facts behind his words (present/text.ts words them): the point of sail, the tack, the plan proposed. */
  facts: Record<string, string>;
  /** The order he would propose; null if he has none, and only mentions it (a `Remark`). */
  proposal: OrderSpec | null;
  /** What it is about, within its kind (matterOf): a no about one buoy or one sail plan is not a no about another. */
  matter?: string;
  /** How bad it is, 0 upward: a matter that has grown worse since he raised it may be raised again at once. */
  level?: number;
}

/**
 * When an officer may raise a matter again that the captain has not acted on (decisions.md,
 * 2026-12-04). The first time he waits `after` (s); each further time `factor` times as long, up
 * to `cap`. `after: Infinity` is once only. A matter that has grown worse (a higher `level`) may be
 * raised at once, whatever the wait. A matter gone for `forget` (s) is forgotten, and if it comes
 * back it is new. Discipline sets these: an officer reports, recommends, then obeys, and he
 * repeats himself only for the ship's safety.
 */
export interface Reask { after: number; factor: number; cap: number; forget: number }
export const REASK: Record<Nature, Reask> = {
  /** Danger to the ship: the reef ahead. */
  danger: { after: 120, factor: 2, cap: 480, forget: 600 },
  /** Harm to her sailing or her gear: studding sails forward of the beam, headed. */
  harm: { after: 600, factor: 2, cap: 1800, forget: 600 },
  /** The captain's own aims: the wrong hand, overstanding, the time allowed. */
  objective: { after: Infinity, factor: 1, cap: Infinity, forget: 300 },
  /** Strain on the spars. */
  strain: { after: 300, factor: 2, cap: 1200, forget: 600 },
  /** More sail she could carry. */
  opportunity: { after: 900, factor: 2, cap: 3600, forget: 1800 },
};

/** Kinds remembered longer than their nature's `forget`: the time allowed is one matter for the whole trial, and his estimate of it wavers. */
const FORGET_KIND: Partial<Record<FindingKind, number>> = { "time-at-risk": Infinity };

/** A matter he has raised: how often, when last and how bad it was then, and since when it has been gone. */
export interface Raised {
  kind: FindingKind;
  nature: Nature;
  raises: number;
  at: number;
  level: number;
  goneSince: number | null;
  /** The captain said he knows of it and means it: a longer wait, and only a greater worsening counts. */
  noted?: boolean;
  /** The captain said to say no more of it: never again while it lasts. */
  silenced?: boolean;
}

/**
 * The captain's answer to a question (command/replies.ts reads it from his words): yes; no;
 * noted ("I know it, I mean to pass close"); silence about this matter ("say no more of it");
 * silence about every matter of its kind ("don't trouble me with such things"), until he says
 * the officers may speak freely. None of them silences the officer of the watch's cry.
 */
export type ReplyKind = "yes" | "no" | "noted" | "silence" | "silence-kind";
export const REPLY_KINDS: ReplyKind[] = ["yes", "no", "noted", "silence", "silence-kind"];
/** After "noted": the wait is this many times as long, and the matter must grow this many levels worse. */
const NOTED_WAIT = 4, NOTED_LEVELS = 2;

/** What a finding is about within its kind: its object, else the plan proposed, else the tack. */
export const matterOf = (f: Pick<Finding, "kind" | "facts" | "matter">): string =>
  `${f.kind}|${f.matter ?? f.facts.object ?? f.facts.proposed ?? f.facts.tack ?? ""}`;

/** How long after he last raised it he may raise it again, if it has not grown worse (s). Infinity: not by time. */
export function reaskWait(r: Pick<Raised, "nature" | "raises" | "noted" | "silenced">, inAction = false): number {
  if (r.silenced) return Infinity;
  // At quarters he says a thing once, unless it grows worse; only danger to the ship is said again (quarters.md).
  if (inAction && r.nature !== "danger") return Infinity;
  const p = REASK[r.nature];
  return Math.min(p.cap, p.after * p.factor ** Math.max(0, r.raises - 1)) * (r.noted ? NOTED_WAIT : 1);
}

/** Never the same matter twice inside this (s), however fast it grows worse. */
export const REASK_GAP = 60;

/** He may raise this now: never raised, or grown worse, or the wait is over. */
function mayRaise(o: Officers, f: Finding, t: number, inAction: boolean): boolean {
  if (o.silenced.includes(f.kind)) return false;
  const r = o.memory[matterOf(f)];
  if (!r) return true;
  if (r.silenced) return false;
  const worse = (f.level ?? 0) >= r.level + (r.noted ? NOTED_LEVELS : 1);
  return t >= r.at + reaskWait(r, inAction) || (worse && t >= r.at + REASK_GAP);
}

/** The matters he has raised: still present ones are kept, ones gone for long enough forgotten. */
function keepMemory(o: Officers, t: number): void {
  const present = new Set(o.findings.map(matterOf));
  for (const [key, r] of Object.entries(o.memory)) {
    if (present.has(key)) { r.goneSince = null; continue; }
    r.goneSince ??= t;
    if (t - r.goneSince >= (FORGET_KIND[r.kind] ?? REASK[r.nature].forget)) delete o.memory[key];
  }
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
  /** The matters raised and not acted on, by matterOf: he does not repeat himself before REASK allows. */
  memory: Record<string, Raised>;
  /** Kinds of finding the captain will hear no more of, until he says the officers may speak freely. */
  silenced: FindingKind[];
  /** Under "all the sail she can carry": when the master last judged the sail (he judges again only after a material change). */
  carrying: { judgedAt: number } | null;
  /** The first lieutenant's reckoning and memory (lieutenant.ts). */
  lieutenant: LieutenantState;
  /** The lookout's and the signal midshipman's dealings with other vessels' hoists (midshipman.ts). */
  midshipman: MidshipmanState;
}

/** A question put to the captain: the finding as it stood when he asked. */
export interface Inquiry {
  kind: FindingKind;
  role: OfficerRole;
  nature: Nature;
  facts: Record<string, string>;
  proposal: OrderSpec;
  at: number;
  /** matterOf the finding. */
  matter: string;
  /**
   * A question about the captain's own orders (questionOrders): the orders as he gave them, carried
   * out on any answer but yes. Such a question belongs to no finding, and only an answer or another
   * order closes it.
   */
  orders?: OrderSpec[];
  /**
   * Offered in answer to the captain's own words ("prepare boarders", not at quarters), not raised
   * from a finding: it stands until he answers, gives another order, or it is done some other way.
   */
  offered?: true;
}

/** The signal midshipman's matters: a change of sail or course does not answer them. */
export const SIGNAL_KINDS: FindingKind[] = ["signal-unread", "signals-blind", "recall-unanswered"];

/** When two come due together, the one that costs most if left goes first. */
const PRIORITY: Record<Nature, number> = { danger: 0, harm: 1, objective: 2, strain: 3, opportunity: 4 };

/** Two points of a change in the course steered is a new situation. */
const COURSE_CHANGE = 2 * POINT - 1e-6;
/** Smoothing time for the apparent wind and the strain (s): longer than a gust, shorter than a grace. */
const SMOOTHING = 20;
/** Studding sails stop drawing with the apparent wind forward of this (deg); back abaft STUDDING_OFF to clear. */
const STUDDING_ON = 95, STUDDING_OFF = 100;
/** Pressed hard above this fraction of the busiest spar's rating; clear below PRESSED_OFF. */
const PRESSED_ON = 0.85, PRESSED_OFF = 0.8;
/** Near breaking: a level worse than pressed hard. */
const PRESSED_WORSE = 0.95;
/** Speed a larger plan must gain before he offers it (kn). */
const MORE_SAIL_GAIN = 0.5;
/** The master's findings about flogging canvas. */
const CANVAS_KINDS: FindingKind[] = ["shaking-canvas", "flogging-in-gear"];
/** Flogging canvas: the master speaks a minute after he sees it, the danger being quick (working-the-sails.md, R6). */
const FLOGGING_GRACE = 60;
/** Flogging canvas at risk above this ratio of wind to its limit at the top of the force; clear below FLOGGING_OFF. */
const FLOGGING_ON = 1, FLOGGING_OFF = 0.97;
/** Under the standing order, seconds after a material change before he judges the sail afresh: she settles first. */
const SETTLE = 30;

export function createOfficers(world: World): Officers {
  const course = intendedCourse(world);
  return {
    enabled: true, changedAt: world.t, conditionsAt: world.t, captainSailAt: -Infinity,
    course, windDir: meanWindDir(world), pointOfSail: pointOfSailOf(Math.abs(steeredTwa(world)), ours(world).crew.weatherliness.closeHauledTwa, null),
    awa: null, stress: null, findings: [], inquiry: null, memory: {}, silenced: [], carrying: null,
    lieutenant: createLieutenant(world),
    midshipman: createMidshipman(),
  };
}

/** The heading he means her to steer: the helm order's, not each yaw of the ship. */
function intendedCourse(world: World): number {
  const helm = ours(world).crew.helm.order;
  if (helm.kind === "course") return helm.heading;
  if (helm.kind === "wind") return norm360(world.wind.meanDir + world.wind.veer - helm.twa);
  return ours(world).ship.heading;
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
  const close = ours(world).crew.weatherliness.closeHauledTwa;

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
    // A question about the sail no longer fits the situation. One about the course and the objectives
    // does: a wind shift or a sail set does not change them.
    // Nor does it make flogging canvas safe: that question closes when the canvas is.
    if (o.inquiry && !o.inquiry.orders && !COURSE_KINDS.includes(o.inquiry.kind) && !BOARD_KINDS.includes(o.inquiry.kind) && !QUARTERS_KINDS.includes(o.inquiry.kind) && !CANVAS_KINDS.includes(o.inquiry.kind) && !SIGNAL_KINDS.includes(o.inquiry.kind)) o.inquiry = null;
  }
  // Nothing is raised while sail is being made or taken in, or in stays: the clock waits.
  const m = ours(world).crew.manoeuvre;
  if (ours(world).crew.sails.plan !== null || (m !== null && !m.done)) o.changedAt = t;

  const said: GameEvent[] = [];
  // Under "all the sail she can carry" the master shifts sail himself, once something material has changed.
  const busy = ours(world).crew.sails.plan !== null || (m !== null && !m.done);
  if (carryingSail(world) && o.carrying && !busy && m?.kind !== "heave-to" && o.conditionsAt > o.carrying.judgedAt && t >= o.changedAt + SETTLE) {
    o.carrying.judgedAt = t;
    const shift = shiftSail(world);
    if (shift) said.push({ t, type: "SailShifted", significance: 1, data: { role: "master", ...shift, pointOfSail: o.pointOfSail } });
  }

  // Hove to, she is stopped on purpose: nothing about her sailing to notice. The first lieutenant
  // still minds the objectives: the clock may be running.
  // At quarters the captain's fighting sail is his own choice: more sail she could carry is not raised.
  // Nor with a boat in the tackles, lying alongside on her boat rope, or recalled and coming back: she is stopped on purpose.
  const inAction = atQuarters(world);
  const boatsOut = !!ours(world).boats.work || !!ours(world).boatRope || world.ships.slice(1).some((v) => v.officer?.duty === "returning");
  const seen = [...(m?.kind === "heave-to" ? [] : checks(world, twa)), ...canvasChecks(world, tel), ...lieutenantChecks(world, events), ...signalChecks(world), ...ironsChecks(world)]
    .filter((f) => !((inAction || boatsOut) && f.nature === "opportunity"));
  o.findings = seen.map(({ due, notBefore, grace: own, ...f }) => {
    const since = o.findings.find((x) => x.kind === f.kind)?.since ?? t;
    const grace = own ?? GRACE[f.nature];
    if (due !== undefined) return { ...f, since, grace: Math.max(0, due - since), dueAt: due };
    return { ...f, since, grace, dueAt: Math.max(notBefore ?? -Infinity, Math.max(since, o.changedAt) + grace) };
  });
  keepMemory(o, t);
  // A question whose cause has gone (the captain saw to it himself) is dropped unasked-for.
  if (o.inquiry && !o.inquiry.orders && !o.inquiry.offered && !o.findings.some((f) => f.kind === o.inquiry!.kind)) o.inquiry = null;
  if (o.inquiry?.offered && o.inquiry.kind === "to-quarters" && world.quarters) o.inquiry = null; // the drum has beaten
  if (o.inquiry) return said;

  const due = o.findings
    .filter((f) => t >= f.dueAt && mayRaise(o, f, t, inAction))
    .sort((p, q) => PRIORITY[p.nature] - PRIORITY[q.nature]);
  const f = due[0];
  if (!f) return said;
  const matter = matterOf(f);
  const before = o.memory[matter];
  o.memory[matter] = { kind: f.kind, nature: f.nature, raises: (before?.raises ?? 0) + 1, at: t, level: f.level ?? 0, goneSince: null };
  // Nothing to propose: he mentions it, and asks nothing.
  if (!f.proposal) return [...said, { t, type: "Remark", significance: 1, data: { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts } }];
  o.inquiry = { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal, at: t, matter };
  return [...said, { t, type: "Inquiry", significance: 2, data: { kind: f.kind, role: f.role, nature: f.nature, facts: f.facts, proposal: f.proposal } }];
}

const carryingSail = (world: World) => ours(world).sailOrder?.spec.kind === "carry-sail";

/** The captain orders all the sail she can carry: the master sets what he judges best now. */
export function startCarrying(world: World): void {
  world.officers.carrying = { judgedAt: world.t };
  shiftSail(world);
}

/** Set the master's judgement of sail, if it is not set already. Returns the change, or null. */
function shiftSail(world: World): { from: string | null; to: string; smaller: boolean } | null {
  const j = recommendSail(world);
  const from = presetSet(ours(world).ship, ours(world).cls);
  if (from === j.preset) return null;
  const area = (p: string | null) => (p === null ? Infinity : j.plans.find((x) => x.preset === p)?.area ?? Infinity);
  makeSail(ours(world).crew, ours(world).ship, ours(world).cls, j.preset, toKnots(world.wind.meanSpeed));
  return { from, to: j.preset, smaller: area(j.preset) < area(from) };
}

/**
 * The captain answers the question put to him (true is yes, false no). Yes: the officer's
 * proposal, for the caller to issue as the captain's order, and the matter is closed. Otherwise
 * nothing, and the officer lets it be as the reply allows (ReplyKind, REASK). Either way the
 * question is closed.
 */
export function answerInquiry(world: World, reply: boolean | ReplyKind): OrderSpec | null {
  return answerQuestion(world, reply)?.[0] ?? null;
}

/**
 * As answerInquiry, with every order the answer calls for. To a question about the captain's own
 * orders (questionOrders), yes is the officer's proposal in place of the first of them, and any
 * other answer is the orders as the captain gave them.
 */
export function answerQuestion(world: World, reply: boolean | ReplyKind): OrderSpec[] | null {
  const o = world.officers, q = o.inquiry;
  const kind: ReplyKind = reply === true ? "yes" : reply === false ? "no" : reply;
  o.inquiry = null;
  if (!q) return null;
  if (kind === "yes") { delete o.memory[q.matter]; return [q.proposal, ...(q.orders?.slice(1) ?? [])]; }
  const r = o.memory[q.matter];
  if (r && kind === "noted") r.noted = true;
  if (r && kind === "silence") r.silenced = true;
  if (kind === "silence-kind" && !o.silenced.includes(q.kind)) o.silenced.push(q.kind);
  return q.orders ?? null;
}

/**
 * The master hears the captain's orders before they are put in hand, and questions a tack he
 * judges she will not stay through (out-of-irons.md, the user's input): "I think we'll end up in
 * irons if we tack now." He judges it in the mean wind (chanceOfStaying), as he judges the sail.
 * Returns the question, now open, or null: carry the orders out. Not asked of a tack the captain
 * has insisted on, nor while a manoeuvre is in hand, nor once he has been told not to.
 */
export function questionOrders(world: World, specs: OrderSpec[]): GameEvent | null {
  const o = world.officers, first = specs[0], v = ours(world);
  if (!o.enabled || first?.kind !== "tack" || first.regardless || o.silenced.includes("will-miss-stays")) return null;
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return null;
  const env = { wind: { dir: meanWindDir(world), speed: world.wind.meanSpeed }, waveHeight: world.sea.waveHeight, current: world.current };
  const chance = chanceOfStaying(v.ship, v.crew.helm, v.cls, env, v.crew.weatherliness.closeHauledTwa, reckoningSeed(world), v.crew.boat);
  if (chance >= 0.5) return null;
  const facts = { chance: chance.toFixed(1), way: toKnots(v.ship.u) < 2 ? "little" : "some" };
  const proposal: OrderSpec = { kind: "wear" };
  o.inquiry = {
    kind: "will-miss-stays", role: "master", nature: "harm", facts, proposal, at: world.t, matter: matterOf({ kind: "will-miss-stays", facts }),
    orders: [{ kind: "tack", regardless: true }, ...specs.slice(1)],
  };
  return { t: world.t, type: "Inquiry", significance: 2, data: { kind: "will-miss-stays", role: "master", nature: "harm", facts, proposal } };
}

/** Out of irons (out-of-irons.md, I4): she has lain in irons this long since she missed stays, and he tells the captain (s). */
export const OUT_OF_COMMAND = 600;

/**
 * Ten minutes after she missed stays, not yet round, the master tells the captain what he is doing
 * to get her out. He has no proposal: getting her out is his work in hand. He says it again as
 * REASK allows for harm.
 */
function ironsChecks(world: World): Seen[] {
  const m = ours(world).crew.manoeuvre;
  if (!m || m.done || m.inIrons === undefined) return [];
  const facts = { phase: m.phase, minutes: String(Math.round(m.inIrons / 60)) };
  return [{ kind: "in-irons", role: "master", nature: "harm", due: world.t - m.inIrons + OUT_OF_COMMAND, matter: "", facts, proposal: null }];
}

/**
 * The captain asked after the boarders with the ship not at quarters (alongside-by-hand.md, A7):
 * the first lieutenant offers to beat to quarters, and yes does it.
 */
export function offerQuarters(world: World): void {
  world.officers.inquiry = {
    kind: "to-quarters", role: "first-lieutenant", nature: "objective", facts: {}, proposal: { kind: "quarters", beat: "to" },
    at: world.t, matter: "boarders asked after", offered: true,
  };
}

/** The captain tells his officers they may speak freely again: every silenced kind is lifted. */
export function speakFreely(world: World): FindingKind[] {
  const lifted = world.officers.silenced;
  world.officers.silenced = [];
  return lifted;
}

/** The captain gave an order of his own instead: that closes any question (it stays raised, as if he had said no). */
export function closeInquiry(world: World): void {
  world.officers.inquiry = null;
}

/**
 * A finding as a check sees it, before the clock is put on it. `grace` replaces the usual grace
 * period from the latest material change; `notBefore` holds it until then as well (a forecast
 * failure still far off); `due` sets the time outright.
 */
export type Seen = Omit<Finding, "since" | "dueAt" | "grace"> & { due?: number; notBefore?: number; grace?: number };

/**
 * Canvas shivering or hanging in its gear that will split in this wind: now, or at the top of the
 * force, judged from the mean wind as he judges the sail. Canvas let fly, or spilled while it is
 * clewed up, he leaves to the crew, who are at it already. A shivered sail he would fill, unless a
 * manoeuvre has the yards; canvas in its gear he would furl.
 */
function canvasChecks(world: World, tel: Telemetry): Seen[] {
  const o = world.officers, { cls } = ours(world);
  const was = (k: FindingKind) => o.findings.some((f) => f.kind === k);
  const nowKn = toKnots(world.wind.meanSpeed + world.wind.gust), meanKn = toKnots(world.wind.meanSpeed);
  if (nowKn < 1) return [];
  const atTop = designWindKn(meanKn) / nowKn, atMean = meanKn / nowKn;
  // Canvas the hands are about to take in or set he leaves to them: only what is meant to stay as it is.
  const meant = sailsInHand(ours(world).crew.sails, ours(world).ship, cls);
  const stays = { shivering: "set", gear: "gear" } as const;
  const risky = (how: "shivering" | "gear", kind: FindingKind) => cls.sails.filter((spec) => {
    const c = tel.canvas[spec.id];
    return c?.flogging === how && meant[spec.id]!.stage === stays[how] && (c.rate > 0 || c.ratio * atTop > (was(kind) ? FLOGGING_OFF : FLOGGING_ON));
  });
  const out: Seen[] = [];
  const raise = (kind: FindingKind, sails: typeof cls.sails, proposal: Extract<OrderSpec, { kind: "fill" | "handle-sail" }>) => {
    const ids = sails.map((x) => x.id);
    // Worse when it is at risk in the mean wind now, not only in the gusts at the top of the force.
    const level = sails.some((x) => tel.canvas[x.id]!.ratio * atMean > 1) ? 1 : 0;
    const { name, plural } = nameOfSails(cls, ids);
    // His clock runs from when he saw it, not from the latest change: the hands at other work, or a
    // new sail order, do not make flogging canvas any safer.
    const since = o.findings.find((f) => f.kind === kind)?.since ?? world.t;
    out.push({ kind, role: "master", nature: "harm", due: since + FLOGGING_GRACE, level, matter: ids.join(","), facts: { sails: name, plural: plural ? "yes" : "no" }, proposal: { ...proposal, name } });
  };
  const shaking = ours(world).crew.manoeuvre ? [] : risky("shivering", "shaking-canvas");
  if (shaking.length) raise("shaking-canvas", shaking, { kind: "fill", groups: [...new Set(shaking.map((x) => x.trim))], name: "" });
  const gear = risky("gear", "flogging-in-gear");
  if (gear.length) raise("flogging-in-gear", gear, { kind: "handle-sail", work: "furl", sails: gear.map((x) => x.id), name: "" });
  return out;
}

/** What the competent master sees now. */
function checks(world: World, twa: number): Seen[] {
  const o = world.officers, { ship, cls } = ours(world);
  const was = (k: FindingKind) => o.findings.some((f) => f.kind === k);
  const out: Seen[] = [];
  const close = ours(world).crew.weatherliness.closeHauledTwa;
  const tack = twa >= 0 ? "starboard" : "larboard";
  const facts = { pointOfSail: o.pointOfSail, tack };

  // Headed: under a course order, the wind has come inside the closest she will lie.
  if (ours(world).order?.spec.kind === "steer") {
    const inside = Math.abs(twa) < close - (was("headed") ? POINT / 4 : POINT / 2);
    if (inside) out.push({ kind: "headed", role: "master", nature: "harm", facts, proposal: { kind: "full-and-by", tack } });
  }

  // The sail plan: under "all she can carry" the master sees to it himself; the captain's own plan,
  // under the same conditions, is his choice.
  // Keeping station, holding a speed of our own or laying a vessel aboard, he works the sail for it himself.
  if (carryingSail(world) || ours(world).crew.station || ours(world).crew.speed || ours(world).crew.task?.kind === "alongside" || o.captainSailAt > o.conditionsAt) return out;
  let judged: SailJudgement | null = null;
  const judge = () => (judged ??= recommendSail(world));
  const current = presetSet(ship, cls);
  const proposal = (preset: string): OrderSpec => ({ kind: "make-sail", preset });

  const studding = cls.sails.some((s) => s.studding && isSet(ship.sails[s.id]!));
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
        // Straining now is worse than more than she will bear at the top of the force; near breaking, worse again.
        const level = o.stress! > PRESSED_WORSE ? 2 : straining ? 1 : 0;
        out.push({ kind: "pressed-hard", role: "master", nature: "strain", level, facts: { ...facts, proposed: j.preset, why: straining ? "straining" : "gusts" }, proposal: proposal(j.preset) });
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


