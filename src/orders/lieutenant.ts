/**
 * The checks of the course and the objectives (docs/design/first-lieutenant.md): whether what she
 * is doing will get the captain what he wants. They were built as the first lieutenant's; the
 * master now speaks of dangers on the course and the first lieutenant of the captain's aims
 * (ROLE_OF). The reckoning (reckoning.ts: a forecast on its own random stream, so it does not know
 * the real gusts) is compared with the objectives (objectives.ts).
 *
 * At the competent baseline he leaves the master's pilotage alone: while the master is conning her
 * on a route or a beat (`make for`, `round`, `sail the course`, `bring to`, `beat to`), he checks
 * only what is nobody's steering, such as the time allowed. His other checks are of the captain's
 * own helm orders.
 *
 * His reckoning is made when an order is given or something material changes, and again every
 * minute of game time, unless she is still where his last one put her (it is then kept up to three
 * minutes). All of this reads only the world, so it is the same at any rate of time and in a replay.
 */
import { compassName, norm180, norm360, POINT } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import type { OrderSpec, GameEvent } from "./types.ts";
import { bestMadeGoodKn, estimateFinish, madeGoodKn, nextWaypoint, type Waypoint } from "./objectives.ts";
import type { FindingKind, OfficerRole, Seen } from "./officers.ts";
import { issueOrder } from "./orders.ts";
import { reckon, type Forecast } from "./reckoning.ts";
import { cloneWorld, meantVessels, type World, ours } from "./world.ts";
import { engaged } from "./quarters.ts";
import { trialInHand } from "../exercise/board.ts";
import { bearingFrom as bearingBetween, distanceWords, stationPoint } from "../exercise/orders.ts";
import { bearingTo, relativeBearing } from "../core/relative.ts";

export interface LieutenantState {
  /** His latest reckoning, or null if there is nothing to forecast against. */
  reckoning: Forecast | null;
  /** The latest order he has seen given (its id), and when. */
  orderId: number;
  orderAt: number;
  /** The proposal he worked out for the danger he sees, so he works it out once. */
  danger: { object: string; proposal: OrderSpec; facts: Record<string, string> } | null;
  /** Speed made good toward the next waypoint, as a fraction of the best she could make, smoothed. */
  progress: number | null;
  /** The leg she was on when he last looked (the next waypoint's), to see when she moves on. */
  leg: number | null;
  /** The captain's latest helm order and when he gave it, kept after it is carried out (for his account of the situation). */
  helm: { id: number; spec: OrderSpec; at: number } | null;
}

/**
 * How far ahead he reckons (s), how often (s), and how long he keeps one while she is where it said.
 * The horizon must be at least RECKON_KEPT + WARN_AHEAD, so that a danger just beyond one reckoning
 * is still WARN_AHEAD off when the next is made.
 */
export const RECKON_HORIZON = 360, RECKON_EVERY = 60, RECKON_KEPT = 180;
/** She is "where he reckoned" within this (m). */
const ON_TRACK = 50;
/**
 * Her track (midships) passing an object's footprint closer than this is danger (m): her half-beam
 * and a few metres, "very close aboard". Judged on the closest approach, not on a forecast touch,
 * because his gusts are a guess and a near miss in his reckoning may be a touch in fact.
 */
export const DANGER_CLEARANCE = 12;
/** He warns of danger this far ahead (s), after giving the captain this long since his last order to see it himself, and at once inside WARN_AT_ONCE. */
const WARN_AHEAD = 180, SEE_FOR_HIMSELF = 20, WARN_AT_ONCE = 90;
/** A danger this close in time (s) is a level worse: told no, he warns once more. Under a minute the officer of the watch cries out. */
const DANGER_NEARER = 120;
/** A forecast failure this close in time (s) is the last chance to prevent it: a level worse. */
const LAST_CHANCE = 90;

export function createLieutenant(world: World): LieutenantState {
  return { reckoning: null, orderId: world.nextOrderId, orderAt: world.t, danger: null, progress: null, leg: null, helm: null };
}

/** The master is conning her: a route round marks or a beat to windward is his. */
export const masterConning = (world: World) => ours(world).crew.route !== null || ours(world).crew.task !== null;

/** A forecast failure (a wrong-side pass, a finish too early, losing the station) is raised this far ahead at most (s), after this long. */
const FAILURE_AHEAD = 300, FAILURE_GRACE = 60;
/** Overstood: the mark lies this far beyond the other tack's line (deg); clear at half of it. Not inside this range (m). */
const OVERSTOOD_BY = POINT / 2, OVERSTOOD_NEAR = 2 * 185.2;
/** Making no ground: under this fraction of the best she could make good toward it; clear above PROGRESS_OFF. Smoothed over PROGRESS_SMOOTHING s. */
const PROGRESS_ON = 0.25, PROGRESS_OFF = 0.4, PROGRESS_SMOOTHING = 20;
/** Grace (s) for overstanding, for making no ground, and for the time allowed. */
const OVERSTOOD_GRACE = 120, PROGRESS_GRACE = 180, TIME_GRACE = 300;
/** How far the estimate must come back before a time-at-risk finding clears (s). */
const TIME_SLACK = 120;
/** Over the time allowed by this much (s), and each doubling of it, is a level worse: he may warn again. */
const TIME_STEP = 600;

/** The findings about the course and the objectives, made here (the rest are the master's judgement of sail). */
export const COURSE_KINDS: FindingKind[] = ["standing-into-danger", "wrong-side", "finish-early", "overstood", "not-making-ground", "time-at-risk", "losing-station"];
/** His findings on the working-up board, between exercises (boardChecks): rules, not judgement, so outside the corpus. */
export const BOARD_KINDS: FindingKind[] = ["board-done", "next-station"];
/** His findings about quarters, and the master's warning at quarters (quarters.md): rules, outside the corpus. */
export const QUARTERS_KINDS: FindingKind[] = ["to-quarters", "stand-down", "coming-up-hard"];

/**
 * Who speaks of each. The 1808 Regulations (Master, art. XXVI) make it the master's duty to
 * "represent to the Captain every possible danger" on the course "and the way to avoid it": the
 * ship's track is his. The first lieutenant speaks for the captain's purpose: ground made toward it,
 * and the time allowed (docs/references/first-lieutenant-duties.md; decisions.md, 2026-12-04).
 */
export const ROLE_OF: Record<string, OfficerRole> = {
  "standing-into-danger": "master", "wrong-side": "master", "finish-early": "master", overstood: "master", "losing-station": "master",
  "not-making-ground": "first-lieutenant", "time-at-risk": "first-lieutenant",
  "board-done": "first-lieutenant", "next-station": "first-lieutenant",
  "coming-up-hard": "master", "to-quarters": "first-lieutenant", "stand-down": "first-lieutenant",
};

/** What the first lieutenant sees now. Keeps his reckoning up to date first. */
export function lieutenantChecks(world: World, events: GameEvent[]): Seen[] {
  const l = world.officers.lieutenant, o = world.officers;
  const ordered = world.nextOrderId !== l.orderId;
  if (ordered) { l.orderId = world.nextOrderId; l.orderAt = world.t; }
  const inForce = ours(world).order;
  if (inForce && inForce.id !== l.helm?.id) l.helm = { id: inForce.id, spec: inForce.spec, at: inForce.issuedAt };
  const leg = nextWaypoint(world)?.leg ?? null;
  l.leg = leg;
  const out: Seen[] = [];
  const time = timeAtRisk(world);
  if (time) out.push(time);
  out.push(...boardChecks(world), ...quartersChecks(world));
  if (masterConning(world)) { l.reckoning = null; l.danger = null; l.progress = null; return out; }
  const next = nextWaypoint(world);
  // His reckoning, when there is something in the sea she could reach within it.
  if (world.objects.length > 0 && withinReach(world)) {
    if (needsReckoning(world, l, ordered, events)) l.reckoning = reckon(world, RECKON_HORIZON);
    for (const check of [standingIntoDanger(world, l), comingUpHard(world, l), forecastFailure(world, l, next)]) if (check) out.push(check);
  } else { l.reckoning = null; l.danger = null; }
  // Hove to, she is not standing on at all: being hove to is the reason she makes no ground.
  const hoveTo = ours(world).crew.manoeuvre?.kind === "heave-to";
  const over = hoveTo ? null : overstood(world, next);
  if (over) out.push(over);
  // Standing on past the lay line is the reason she makes no ground: a captain who declined going about has answered both.
  else if (hoveTo || !Object.values(o.memory).some((r) => r.kind === "overstood")) { const slow = notMakingGround(world, l, next); if (slow) out.push(slow); }
  return out;
}

/**
 * On the working-up board, between exercises: when today's results complete the Port Admiral's list
 * (and working up was not complete already), he says so and proposes standing in for the rendezvous;
 * otherwise, after each exercise, he names the nearest station still wanting, leaving out the one just
 * sailed. Nothing once the day has ended, and nothing with an exercise in hand.
 */
function boardChecks(world: World): Seen[] {
  const b = world.board;
  if (!b || b.ended || !b.results.length || trialInHand(world)) return [];
  const done = (id: string) => b.progress.tasks[id]?.accomplished || b.results.some((r) => r.trial === id && r.accomplished);
  const wanting = b.stations.filter((s) => !done(s.id));
  const role = ROLE_OF["board-done"]!;
  if (!wanting.length) {
    const spec = ours(world).order?.spec;
    const going = spec?.kind === "make-for" && spec.target === "rendezvous";
    if (b.progress.complete || going) return [];
    return [{ kind: "board-done", role, nature: "objective", facts: {}, matter: "board", proposal: { kind: "make-for", target: "rendezvous", name: "the rendezvous" } }];
  }
  const last = b.results[b.results.length - 1]!.trial;
  const choices = wanting.length > 1 ? wanting.filter((s) => s.id !== last) : wanting;
  const ship = { x: ours(world).ship.x, y: ours(world).ship.y };
  const dist = (s: (typeof choices)[number]) => { const p = stationPoint(world, s.exercise); return Math.hypot(p.x - ship.x, p.y - ship.y); };
  const next = choices.reduce((a, s) => (dist(s) < dist(a) ? s : a));
  const at = stationPoint(world, next.exercise);
  const facts = { station: next.short, distance: distanceWords(dist(next)), bearing: compassName(bearingBetween(ship, at)) };
  return [{ kind: "next-station", role, nature: "objective", facts, matter: String(b.results.length), proposal: null }];
}

/** Something in the sea she could reach within his horizon: otherwise there is nothing to reckon. */
function withinReach(world: World): boolean {
  const reach = (Math.hypot(ours(world).ship.u, ours(world).ship.v) + 3) * RECKON_HORIZON + 500;
  const next = nextWaypoint(world);
  return world.objects.some((o) => Math.hypot(o.x - ours(world).ship.x, o.y - ours(world).ship.y) < reach) || next?.kind === "station";
}

function needsReckoning(world: World, l: LieutenantState, ordered: boolean, events: GameEvent[]): boolean {
  const r = l.reckoning;
  if (!r || ordered || world.officers.conditionsAt > r.at) return true;
  if (events.some((e) => e.type === "SailPlanSet" || e.type === "ManoeuvreCompleted" || e.type === "ContactStarted")) return true;
  const age = world.t - r.at;
  if (age < RECKON_EVERY) return false;
  if (age >= RECKON_KEPT) return true;
  const p = r.track.find((x) => x.t >= world.t - 1e-6);
  return !p || Math.hypot(p.x - ours(world).ship.x, p.y - ours(world).ship.y) > ON_TRACK;
}

/** The forecast puts her very close aboard something: he asks, giving the captain time to see it first. */
function standingIntoDanger(world: World, l: LieutenantState): Seen | null {
  const r = l.reckoning!;
  const now = world.t;
  // The vessel she is laying aboard, grappled to, or engaging at quarters, is meant to be close.
  const meant = meantVessels(world);
  const close = r.closest.filter((c) => c.distance < DANGER_CLEARANCE && c.t > now && !meant.has(c.object)).sort((a, b) => a.t - b.t)[0];
  if (!close) { l.danger = null; return null; }
  const o = world.objects.find((x) => x.id === close.object)!;
  if (l.danger?.object !== o.id) l.danger = { object: o.id, ...proposalFor(world, o.id, close.t) };
  const due = Math.min(Math.max(close.t - WARN_AHEAD, l.orderAt + SEE_FOR_HIMSELF), close.t - WARN_AT_ONCE);
  return {
    kind: "standing-into-danger", role: "master", nature: "danger", due, level: close.t - now <= DANGER_NEARER ? 1 : 0,
    facts: { object: o.id, name: o.name, touch: close.distance < 3 ? "yes" : "no", ...l.danger.facts },
    proposal: l.danger.proposal,
  };
}

/**
 * Quarters (quarters.md): with a boarding or the great guns at a mark in hand and the ship not at quarters, he asks a minute on
 * whether to beat to quarters; at quarters, with nothing engaged and no boarders across, whether to
 * beat the retreat. Each is asked once (its nature is the captain's objective), and a new spell at
 * quarters is a new matter.
 */
function quartersChecks(world: World): Seen[] {
  const role = ROLE_OF["to-quarters"]!;
  const ex = trialInHand(world);
  if (!world.quarters) {
    // A vessel to board, or a mark for the great guns (gunnery.md, D6).
    const id = ex?.kind === "board" && !ex.progress.taken ? ex.boarding.vessel : ex?.kind === "mark" && !ex.progress.finished ? ex.mark.target : null;
    if (!ex || !id) return [];
    const o = world.objects.find((x) => x.id === id);
    return [{ kind: "to-quarters", role, nature: "objective", grace: TO_QUARTERS_GRACE, facts: { object: id, name: o?.name ?? id }, matter: ex.trial, proposal: { kind: "quarters", beat: "to" } }];
  }
  if (engaged(world) || world.grapple?.phase === "boarding") return [];
  const quarry = world.exercise?.kind === "board" && world.exercise.progress.taken ? world.objects.find((x) => x.id === (world.exercise as { boarding: { vessel: string } }).boarding.vessel) : null;
  return [{ kind: "stand-down", role, nature: "objective", facts: quarry ? { taken: quarry.name } : {}, matter: String(world.quarters.since), proposal: { kind: "quarters", beat: "retreat" } }];
}
const TO_QUARTERS_GRACE = 60; // s

/**
 * At quarters, the forecast runs her aboard of the vessel engaged hard: a blow the exercise would
 * judge hard, which costs fifteen minutes (quarters.md). He proposes shivering a topsail to take
 * the way off her: the main, else the next not shivering already; failing that, heave to.
 */
function comingUpHard(world: World, l: LieutenantState): Seen | null {
  const id = engaged(world);
  if (!id) return null;
  const now = world.t;
  const blow = l.reckoning!.events.find((e) => e.type === "Struck" && e.data?.object === id && e.data?.how === "hard" && e.t > now);
  if (!blow) return null;
  const o = world.objects.find((x) => x.id === id)!;
  const sail = (["main", "fore", "mizzen"] as const).find((g) => ours(world).ship.trim[g].mode === "auto");
  const due = Math.min(Math.max(blow.t - WARN_AHEAD, l.orderAt + SEE_FOR_HIMSELF), blow.t - WARN_AT_ONCE);
  return {
    kind: "coming-up-hard", role: "master", nature: "danger", due, level: blow.t - now <= DANGER_NEARER ? 1 : 0,
    facts: { object: id, name: o.name, speedKn: Number(blow.data!.speedKn).toFixed(1) },
    proposal: sail ? { kind: "shiver", groups: [sail], name: `the ${sail} topsail` } : { kind: "heave-to" },
  };
}

/**
 * What he would propose: a mark of the course still to come rounded by the master on its proper
 * side; the master to sail the course, if it is a buoy of the next line or gate; otherwise the smallest
 * alteration (a point or two, away from it first) that his reckoning shows clearing it; failing that,
 * heave to.
 */
function proposalFor(world: World, id: string, passAt: number): { proposal: OrderSpec; facts: Record<string, string> } {
  const next = nextWaypoint(world);
  const o = world.objects.find((x) => x.id === id)!;
  const ex = world.exercise;
  if (next && ex?.kind === "course") {
    const c = ex.course, p = ex.progress;
    // A mark still to be rounded: rounded on its proper side, which also keeps her clear of it.
    const leg = c.legs.slice(p.started ? p.leg : 0).find((l) => l.kind === "mark" && l.mark === id);
    if (leg?.kind === "mark") return { proposal: { kind: "round", mark: id, name: o.name, side: leg.side }, facts: { side: leg.side } };
    const ends: string[] = next.kind === "line" ? (p.started ? c.finish : c.start) : next.kind === "gate" ? (c.legs[next.leg] as { ends: [string, string] }).ends : [];
    if (ends.includes(id)) return { proposal: { kind: "sail-course" }, facts: {} };
  }
  const helm = ours(world).crew.helm.order;
  const windDir = world.wind.meanDir + world.wind.veer;
  const base = helm.kind === "course" ? helm.heading : helm.kind === "wind" ? norm360(windDir - helm.twa) : ours(world).ship.heading;
  const rel = relativeBearing(ours(world).ship, o);
  const away = rel >= 0 ? -1 : 1; // alter away from it first
  for (const points of [away, -away, 2 * away, -2 * away]) {
    const heading = norm360(base + points * POINT);
    if (Math.abs(norm180(windDir - heading)) < ours(world).crew.weatherliness.closeHauledTwa) continue; // she won't lie it
    const c = cloneWorld(world);
    c.officers.enabled = false;
    issueOrder(c, { kind: "steer", heading });
    const f = reckon(c, Math.min(RECKON_HORIZON, passAt - world.t + 60));
    if (f.closest.every((x) => x.distance >= (x.object === id ? 2 : 1) * DANGER_CLEARANCE)) {
      const n = Math.abs(points);
      return { proposal: { kind: "steer", heading }, facts: { alter: `${n === 1 ? "a point" : "two points"} to ${points > 0 ? "starboard" : "larboard"}` } };
    }
  }
  return { proposal: { kind: "heave-to" }, facts: {} };
}

const bearingFrom = (world: World, p: { x: number; y: number }) => bearingTo(ours(world).ship, p);
const windDirOf = (world: World) => world.wind.meanDir + world.wind.veer;

/** The order that sees to the course from here: the master to sail it, or to bring her to by the station. */
function courseProposal(world: World, next: Waypoint): OrderSpec {
  return next.kind === "station" ? { kind: "bring-to", target: next.id, name: next.name } : { kind: "sail-course" };
}

/** His reckoning shows the next mark passed on the wrong hand, the finish crossed too soon, or the station lost. */
function forecastFailure(world: World, l: LieutenantState, next: Waypoint | null): Seen | null {
  if (!next) return null;
  const ahead = (type: string) => l.reckoning!.events.find((e) => e.type === type && e.t > world.t && e.t - world.t <= RECKON_HORIZON);
  const ex = world.exercise!;
  if (next.kind === "mark") {
    const wrong = ahead("WrongSide") ?? wrongHand(world, l.reckoning!, next);
    if (wrong) {
      return {
        kind: "wrong-side", role: "master", nature: "objective", grace: FAILURE_GRACE, notBefore: wrong.t - FAILURE_AHEAD, level: lastChance(world, wrong.t),
        facts: { object: next.id, name: next.name, side: next.side! },
        proposal: { kind: "round", mark: next.id, name: next.name, side: next.side! },
      };
    }
  }
  if (ex.kind === "course" && ex.progress.started) {
    const early = ahead("FinishEarly");
    if (early) {
      return {
        kind: "finish-early", role: "master", nature: "objective", grace: FAILURE_GRACE, notBefore: early.t - FAILURE_AHEAD, level: lastChance(world, early.t),
        facts: { object: next.id, name: next.name, what: next.kind === "gate" ? "pass" : "round" },
        proposal: next.kind === "mark" ? { kind: "round", mark: next.id, name: next.name, side: next.side! } : { kind: "sail-course" },
      };
    }
  }
  if (ex.kind === "station" && ex.progress.heldFor > 0 && !ex.progress.finished) {
    const lost = ahead("StationLost");
    if (lost) {
      return {
        kind: "losing-station", role: "master", nature: "objective", grace: 30, notBefore: lost.t - FAILURE_AHEAD, level: lastChance(world, lost.t),
        facts: { object: next.id, name: next.name, inSeconds: String(Math.round(lost.t - world.t)), within: distanceWords(ex.station.within) },
        proposal: { kind: "bring-to", target: next.id, name: next.name },
      };
    }
  }
  return null;
}

const lastChance = (world: World, at: number) => (at - world.t <= LAST_CHANCE ? 1 : 0);

/** Passing abeam of a mark this close counts as passing it (m); farther off, she is not passing it at all. */
const PASSING = 4 * 185.2;

/**
 * Where his reckoning carries her abeam of the next mark, within PASSING of it: if the mark is then
 * on her wrong hand, she will pass it on the wrong side. (A pass that sails on never crosses the
 * rounding ray, so the course's own WrongSide event comes only if she turns back.) A pass within
 * twice the danger clearance is too close to call: his guessed gusts could put her either side.
 */
function wrongHand(world: World, r: Forecast, next: Waypoint): { t: number } | null {
  // Only his forecast track: her present position is not on it (his gusts are a guess), and mixing the
  // two over a step or two would give her a false heading.
  const pts = r.track.filter((p) => p.t > world.t);
  let best = { d: Infinity, i: -1 };
  for (let i = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i]!.x - next.x, pts[i]!.y - next.y);
    if (d < best.d) best = { d, i };
  }
  if (best.i < 1 || best.i >= pts.length - 1 || best.d > PASSING) return null; // not abeam ahead of her within his horizon
  if (best.d < 2 * DANGER_CLEARANCE) return null; // too close to call the side: that is danger, not the wrong hand
  const a = pts[best.i - 1]!, b = pts[best.i + 1]!;
  const cross = (b.x - a.x) * (next.y - a.y) - (b.y - a.y) * (next.x - a.x); // > 0: the mark is to her left
  const hand = cross > 0 ? "larboard" : "starboard";
  return hand === next.side ? null : { t: pts[best.i]!.t };
}

/**
 * Beating to the next mark or gate, she has stood on past the lay line: the other tack would fetch
 * it with room to spare, so every minute more on this one is ground lost. The lay line is the
 * master's own (crew/master.ts): the angle she makes good close-hauled.
 */
function overstood(world: World, next: Waypoint | null): Seen | null {
  if (!next || (next.kind !== "mark" && next.kind !== "gate")) return null;
  const ex = world.exercise!;
  if (ex.kind !== "course" || !ex.progress.started) return null;
  if (Math.hypot(next.x - ours(world).ship.x, next.y - ours(world).ship.y) < OVERSTOOD_NEAR) return null;
  const { closeHauledTwa, madeGoodTwa } = ours(world).crew.weatherliness;
  const windDir = windDirOf(world);
  const twa = norm180(windDir - ours(world).ship.heading);
  // Once he has it in mind, each test clears only with a margin, so a gust that lets her fall off a little does not.
  const was = world.officers.findings.some((f) => f.kind === "overstood");
  if (Math.abs(twa) > closeHauledTwa + (was ? POINT : POINT / 2)) return null; // not beating
  const rel = norm180(bearingFrom(world, next) - windDir);
  if (Math.abs(rel) > (was ? 120 : 100)) return null; // it is not to windward
  const beyond = Math.sign(twa) * rel - madeGoodTwa;
  if (beyond <= (was ? OVERSTOOD_BY / 2 : OVERSTOOD_BY)) return null;
  const tack = twa > 0 ? "starboard" : "larboard";
  // Each point and a half more she has stood on past the lay line is a level worse, and his words grow with it.
  const level = beyond < 1.5 * POINT ? 0 : beyond < 3 * POINT ? 1 : 2;
  return {
    kind: "overstood", role: "master", nature: "objective", grace: OVERSTOOD_GRACE, level, matter: `${next.id} ${tack}`,
    facts: { object: next.id, name: next.name, tack, far: String(level) },
    proposal: { kind: "tack" },
  };
}

/** The clock running and she makes little or no ground toward where she is to go next. */
function notMakingGround(world: World, l: LieutenantState, next: Waypoint | null): Seen | null {
  const ex = world.exercise;
  const running = ex && !ex.progress.finished && ex.progress.started;
  if (!next || !running) { l.progress = null; return null; }
  if (ex.kind === "station") {
    const s = ex.station, o = world.objects.find((x) => x.id === s.object)!;
    if (Math.hypot(o.x - ours(world).ship.x, o.y - ours(world).ship.y) <= s.within) { l.progress = null; return null; } // on her station
  }
  const bearing = bearingFrom(world, next);
  const best = bestMadeGoodKn(world, bearing);
  if (best === null || best <= 0.1) return null;
  const now = madeGoodKn(world, bearing) / best;
  const dt = 0.5;
  l.progress = l.progress === null ? now : l.progress + (now - l.progress) * Math.min(1, dt / PROGRESS_SMOOTHING);
  const was = world.officers.findings.some((f) => f.kind === "not-making-ground");
  if (l.progress >= (was ? PROGRESS_OFF : PROGRESS_ON)) return null;
  const heaveTo = ours(world).crew.manoeuvre?.kind === "heave-to";
  const how = heaveTo ? "hove-to" : l.progress < 0 ? "opening" : "little";
  return {
    kind: "not-making-ground", role: "first-lieutenant", nature: "objective", grace: PROGRESS_GRACE,
    facts: { object: next.id, name: next.name, how }, proposal: courseProposal(world, next),
  };
}

/** 0 under TIME_STEP over; then 1, 2, 3 at one, two, four times it. */
const timeLevel = (over: number) => (over < TIME_STEP ? 0 : Math.floor(Math.log2(over / TIME_STEP)) + 1);

/**
 * His estimate of the finish is past the time allowed. Whoever is conning her: this is the
 * captain's objective, not anyone's steering. It is a level worse for each TIME_STEP more it is
 * over, so once told no he warns again only when it has grown that much, however the course and
 * wind change meanwhile.
 */
function timeAtRisk(world: World): Seen | null {
  const ex = world.exercise;
  const running = ex && ex.limit !== null && !ex.expired && !ex.progress.finished && ex.progress.started;
  if (!running) return null;
  const est = estimateFinish(world);
  // Once he has it in mind, it clears only when the estimate comes back by a margin: it wavers with every gust.
  const slack = world.officers.findings.some((f) => f.kind === "time-at-risk") ? TIME_SLACK : 0;
  if (est === null || est <= ex.limit! - slack) return null;
  const next = nextWaypoint(world);
  const proposal: OrderSpec | null = !masterConning(world) && next ? courseProposal(world, next)
    : ours(world).sailOrder?.spec.kind !== "carry-sail" ? { kind: "carry-sail" } : null;
  return {
    kind: "time-at-risk", role: "first-lieutenant", nature: "objective", grace: TIME_GRACE, level: timeLevel(est - ex.limit!),
    facts: { overBy: String(Math.round(est - ex.limit!)), knots: toKnots(Math.hypot(ours(world).ship.u, ours(world).ship.v)).toFixed(1) },
    proposal,
  };
}
