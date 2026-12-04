/**
 * The first lieutenant (docs/design/first-lieutenant.md). The master asks whether she is sailing
 * well; the first lieutenant asks whether what she is doing will get the captain what he wants. He
 * keeps a reckoning (reckoning.ts: a forecast on his own random stream, so he does not know the
 * real gusts) and compares it with the objectives (objectives.ts).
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
import { norm180, norm360, POINT } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import type { OrderSpec, GameEvent } from "./types.ts";
import { bestMadeGoodKn, estimateFinish, madeGoodKn, nextWaypoint, type Waypoint } from "./objectives.ts";
import type { FindingKind, Seen } from "./officers.ts";
import { issueOrder } from "./orders.ts";
import { reckon, type Forecast } from "./reckoning.ts";
import { cloneWorld, type World } from "./world.ts";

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
  /** His estimate of the finish when he last warned of the time allowed, and whether that warning stands raised. */
  timeWarned: number | null;
  timeRaised: boolean;
  /** The leg she was on when he last looked (the next waypoint's), to see when she moves on. */
  leg: number | null;
  /** The object each of his raised findings was about: a matter raised about one buoy is not raised about the next. */
  raisedFor: Partial<Record<FindingKind, string>>;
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

export function createLieutenant(world: World): LieutenantState {
  return { reckoning: null, orderId: world.nextOrderId, orderAt: world.t, danger: null, progress: null, timeWarned: null, timeRaised: false, leg: null, raisedFor: {}, helm: null };
}

/** The master is conning her: a route round marks or a beat to windward is his. */
export const masterConning = (world: World) => world.crew.route !== null || world.crew.task !== null;

/** A forecast failure (a wrong-side pass, a finish too early, losing the station) is raised this far ahead at most (s), after this long. */
const FAILURE_AHEAD = 300, FAILURE_GRACE = 60;
/** Overstood: the mark lies this far beyond the other tack's line (deg); clear at half of it. Not inside this range (m). */
const OVERSTOOD_BY = POINT / 2, OVERSTOOD_NEAR = 2 * 185.2;
/** Making no ground: under this fraction of the best she could make good toward it; clear above PROGRESS_OFF. Smoothed over PROGRESS_SMOOTHING s. */
const PROGRESS_ON = 0.25, PROGRESS_OFF = 0.4, PROGRESS_SMOOTHING = 20;
/** Grace (s) for overstanding, for making no ground, and for the time allowed. */
const OVERSTOOD_GRACE = 120, PROGRESS_GRACE = 180, TIME_GRACE = 300;
/** He warns of the time allowed again only when his estimate has grown this much since (s). */
/** How far the estimate must come back before a time-at-risk finding clears (s). */
const TIME_SLACK = 120;
const TIME_STEP = 600;

/** His findings. Once raised, each stays raised until the captain gives a new order or she moves on to the next leg. */
export const LIEUTENANT_KINDS: FindingKind[] = ["standing-into-danger", "wrong-side", "finish-early", "overstood", "not-making-ground", "time-at-risk", "losing-station"];

/** What the first lieutenant sees now. Keeps his reckoning up to date first. */
export function lieutenantChecks(world: World, events: GameEvent[]): Seen[] {
  const l = world.officers.lieutenant, o = world.officers;
  const ordered = world.nextOrderId !== l.orderId;
  if (ordered) { l.orderId = world.nextOrderId; l.orderAt = world.t; }
  if (world.order && world.order.id !== l.helm?.id) l.helm = { id: world.order.id, spec: world.order.spec, at: world.order.issuedAt };
  const leg = nextWaypoint(world)?.leg ?? null;
  if (ordered || leg !== l.leg) o.raised = o.raised.filter((k) => !LIEUTENANT_KINDS.includes(k));
  l.leg = leg;
  rememberRaisedFor(world);
  const out: Seen[] = [];
  const time = timeAtRisk(world, l);
  if (time) out.push(time);
  if (masterConning(world)) { l.reckoning = null; l.danger = null; l.progress = null; return out; }
  const next = nextWaypoint(world);
  // His reckoning, when there is something in the sea she could reach within it.
  if (world.objects.length > 0 && withinReach(world)) {
    if (needsReckoning(world, l, ordered, events)) l.reckoning = reckon(world, RECKON_HORIZON);
    for (const check of [standingIntoDanger(world, l), forecastFailure(world, l, next)]) if (check) out.push(check);
  } else { l.reckoning = null; l.danger = null; }
  const over = overstood(world, next);
  if (over) out.push(over);
  // Standing on past the lay line is the reason she makes no ground: a captain who declined going about has answered both.
  else if (!o.raised.includes("overstood")) { const slow = notMakingGround(world, l, next); if (slow) out.push(slow); }
  forgetRaisedAboutOthers(world, out);
  return out;
}

/** Note the object of each of his findings when it is first raised; forget the note once it is no longer raised. */
function rememberRaisedFor(world: World): void {
  const o = world.officers, l = o.lieutenant;
  for (const k of Object.keys(l.raisedFor) as FindingKind[]) if (!o.raised.includes(k)) delete l.raisedFor[k];
  for (const f of o.findings) {
    if (!LIEUTENANT_KINDS.includes(f.kind) || !o.raised.includes(f.kind) || l.raisedFor[f.kind] !== undefined) continue;
    if (f.facts.object !== undefined) l.raisedFor[f.kind] = f.facts.object;
  }
}

/** A finding about another object than the one raised is a new matter: it may be raised in its turn. */
function forgetRaisedAboutOthers(world: World, seen: Seen[]): void {
  const o = world.officers, l = o.lieutenant;
  for (const f of seen) {
    const was = l.raisedFor[f.kind];
    if (was === undefined || f.facts.object === undefined || f.facts.object === was) continue;
    o.raised = o.raised.filter((k) => k !== f.kind);
    delete l.raisedFor[f.kind];
  }
}

/** Something in the sea she could reach within his horizon: otherwise there is nothing to reckon. */
function withinReach(world: World): boolean {
  const reach = (Math.hypot(world.ship.u, world.ship.v) + 3) * RECKON_HORIZON + 500;
  const next = nextWaypoint(world);
  return world.objects.some((o) => Math.hypot(o.x - world.ship.x, o.y - world.ship.y) < reach) || next?.kind === "station";
}

function needsReckoning(world: World, l: LieutenantState, ordered: boolean, events: GameEvent[]): boolean {
  const r = l.reckoning;
  if (!r || ordered || world.officers.conditionsAt > r.at) return true;
  if (events.some((e) => e.type === "SailPlanSet" || e.type === "ManoeuvreCompleted" || e.type === "ContactStarted")) return true;
  const age = world.t - r.at;
  if (age < RECKON_EVERY) return false;
  if (age >= RECKON_KEPT) return true;
  const p = r.track.find((x) => x.t >= world.t - 1e-6);
  return !p || Math.hypot(p.x - world.ship.x, p.y - world.ship.y) > ON_TRACK;
}

/** The forecast puts her very close aboard something: he asks, giving the captain time to see it first. */
function standingIntoDanger(world: World, l: LieutenantState): Seen | null {
  const r = l.reckoning!;
  const now = world.t;
  const close = r.closest.filter((c) => c.distance < DANGER_CLEARANCE && c.t > now).sort((a, b) => a.t - b.t)[0];
  if (!close) { l.danger = null; return null; }
  const o = world.objects.find((x) => x.id === close.object)!;
  if (l.danger?.object !== o.id) l.danger = { object: o.id, ...proposalFor(world, o.id, close.t) };
  const due = Math.min(Math.max(close.t - WARN_AHEAD, l.orderAt + SEE_FOR_HIMSELF), close.t - WARN_AT_ONCE);
  return {
    kind: "standing-into-danger", role: "first-lieutenant", nature: "danger", due,
    facts: { object: o.id, name: o.name, touch: close.distance < 3 ? "yes" : "no", ...l.danger.facts },
    proposal: l.danger.proposal,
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
  const helm = world.crew.helm.order;
  const windDir = world.wind.meanDir + world.wind.veer;
  const base = helm.kind === "course" ? helm.heading : helm.kind === "wind" ? norm360(windDir - helm.twa) : world.ship.heading;
  const rel = norm180((Math.atan2(o.x - world.ship.x, o.y - world.ship.y) * 180) / Math.PI - world.ship.heading);
  const away = rel >= 0 ? -1 : 1; // alter away from it first
  for (const points of [away, -away, 2 * away, -2 * away]) {
    const heading = norm360(base + points * POINT);
    if (Math.abs(norm180(windDir - heading)) < world.crew.weatherliness.closeHauledTwa) continue; // she won't lie it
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

const bearingFrom = (world: World, p: { x: number; y: number }) => norm360((Math.atan2(p.x - world.ship.x, p.y - world.ship.y) * 180) / Math.PI);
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
        kind: "wrong-side", role: "first-lieutenant", nature: "objective", grace: FAILURE_GRACE, notBefore: wrong.t - FAILURE_AHEAD,
        facts: { object: next.id, name: next.name, side: next.side! },
        proposal: { kind: "round", mark: next.id, name: next.name, side: next.side! },
      };
    }
  }
  if (ex.kind === "course" && ex.progress.started) {
    const early = ahead("FinishEarly");
    if (early) {
      return {
        kind: "finish-early", role: "first-lieutenant", nature: "objective", grace: FAILURE_GRACE, notBefore: early.t - FAILURE_AHEAD,
        facts: { object: next.id, name: next.name, what: next.kind === "gate" ? "pass" : "round" },
        proposal: next.kind === "mark" ? { kind: "round", mark: next.id, name: next.name, side: next.side! } : { kind: "sail-course" },
      };
    }
  }
  if (ex.kind === "station" && ex.progress.heldFor > 0 && !ex.progress.finished) {
    const lost = ahead("StationLost");
    if (lost) {
      return {
        kind: "losing-station", role: "first-lieutenant", nature: "objective", grace: 30, notBefore: lost.t - FAILURE_AHEAD,
        facts: { object: next.id, name: next.name, inSeconds: String(Math.round(lost.t - world.t)), within: ex.station.within <= 190 ? "a cable" : `${Math.round(ex.station.within / 185.2)} cables` },
        proposal: { kind: "bring-to", target: next.id, name: next.name },
      };
    }
  }
  return null;
}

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
  if (Math.hypot(next.x - world.ship.x, next.y - world.ship.y) < OVERSTOOD_NEAR) return null;
  const { closeHauledTwa, madeGoodTwa } = world.crew.weatherliness;
  const windDir = windDirOf(world);
  const twa = norm180(windDir - world.ship.heading);
  // Once he has it in mind, each test clears only with a margin, so a gust that lets her fall off a little does not.
  const was = world.officers.findings.some((f) => f.kind === "overstood");
  if (Math.abs(twa) > closeHauledTwa + (was ? POINT : POINT / 2)) return null; // not beating
  const rel = norm180(bearingFrom(world, next) - windDir);
  if (Math.abs(rel) > (was ? 120 : 100)) return null; // it is not to windward
  const beyond = Math.sign(twa) * rel - madeGoodTwa;
  if (beyond <= (was ? OVERSTOOD_BY / 2 : OVERSTOOD_BY)) return null;
  return {
    kind: "overstood", role: "first-lieutenant", nature: "objective", grace: OVERSTOOD_GRACE,
    facts: { object: next.id, name: next.name, tack: twa > 0 ? "starboard" : "larboard" },
    proposal: { kind: "tack" },
  };
}

/** The clock running and she makes little or no ground toward where she is to go next. */
function notMakingGround(world: World, l: LieutenantState, next: Waypoint | null): Seen | null {
  const ex = world.exercise;
  const running = ex && !ex.progress.finished && (ex.kind === "station" || ex.progress.started);
  if (!next || !running) { l.progress = null; return null; }
  if (ex.kind === "station") {
    const s = ex.station, o = world.objects.find((x) => x.id === s.object)!;
    if (Math.hypot(o.x - world.ship.x, o.y - world.ship.y) <= s.within) { l.progress = null; return null; } // on her station
  }
  const bearing = bearingFrom(world, next);
  const best = bestMadeGoodKn(world, bearing);
  if (best === null || best <= 0.1) return null;
  const now = madeGoodKn(world, bearing) / best;
  const dt = 0.5;
  l.progress = l.progress === null ? now : l.progress + (now - l.progress) * Math.min(1, dt / PROGRESS_SMOOTHING);
  const was = world.officers.findings.some((f) => f.kind === "not-making-ground");
  if (l.progress >= (was ? PROGRESS_OFF : PROGRESS_ON)) return null;
  const heaveTo = world.crew.manoeuvre?.kind === "heave-to";
  const how = heaveTo ? "she's hove to, and the clock running" : l.progress < 0 ? "she's opening the distance" : "she's making little ground toward it";
  return {
    kind: "not-making-ground", role: "first-lieutenant", nature: "objective", grace: PROGRESS_GRACE,
    facts: { object: next.id, name: next.name, how }, proposal: courseProposal(world, next),
  };
}

/**
 * His estimate of the finish is past the time allowed. Whoever is conning her: this is the
 * captain's objective, not anyone's steering. Once raised he does not raise it again until his
 * estimate has grown by TIME_STEP, however the course and wind change meanwhile.
 */
function timeAtRisk(world: World, l: LieutenantState): Seen | null {
  const ex = world.exercise;
  const running = ex && ex.limit !== null && !ex.expired && !ex.progress.finished && (ex.kind === "station" || ex.progress.started);
  const raisedNow = world.officers.raised.includes("time-at-risk");
  if (!running) { l.timeRaised = raisedNow; return null; }
  const est = estimateFinish(world);
  if (raisedNow && !l.timeRaised && est !== null) l.timeWarned = est;
  l.timeRaised = raisedNow;
  // Once he has it in mind, it clears only when the estimate comes back by a margin: it wavers with every gust.
  const slack = world.officers.findings.some((f) => f.kind === "time-at-risk") ? TIME_SLACK : 0;
  if (est === null || est <= ex.limit! - slack) return null;
  if (l.timeWarned !== null && est < l.timeWarned + TIME_STEP - slack) return null;
  const next = nextWaypoint(world);
  const proposal: OrderSpec | null = !masterConning(world) && next ? courseProposal(world, next)
    : world.sailOrder?.spec.kind !== "carry-sail" ? { kind: "carry-sail" } : null;
  return {
    kind: "time-at-risk", role: "first-lieutenant", nature: "objective", grace: TIME_GRACE,
    facts: { overBy: String(Math.round(est - ex.limit!)), knots: toKnots(Math.hypot(world.ship.u, world.ship.v)).toFixed(1) },
    proposal,
  };
}
