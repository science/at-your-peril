/**
 * Making for a vessel under way, and intercepting her (docs/design/make-for-and-intercept.md):
 * the point the master steers for, worked again as she moves, from what the ship knows of her and
 * never her truth.
 *
 * The chase is sailed as a route of one `reach` leg (`src/crew/pilot.ts`), whose point is moved
 * here each step: straight for it when she can lie the course, beating up to it when it lies in
 * the wind's eye. Far off, intercepting, he steers for where the two would meet; the leg cannot be
 * reached there, only when he is within a cable of her.
 */
import { ropesOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import type { RouteLeg } from "../crew/pilot.ts";
import { bestMadeGoodKn } from "./objectives.ts";
import { roundVessels } from "./clear-way.ts";
import { sightOf } from "./sight.ts";
import { armedEnemy } from "./enemies.ts";
import { reachOf } from "./tactics.ts";
import { trackedVessel } from "./tracked.ts";
import type { GameEvent, OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

export type ChaseSpec = Extract<OrderSpec, { kind: "chase" }>;

/** Within this of her, intercepting, he steers for her and no longer for the meeting point (m). */
export const CLOSE_IN = 3 * CABLE;
/** Her course seen this much nearer the wind than we can lie (deg), she lies closer. ESTIMATE: what an eye tells from the deck. */
const CLOSER_BY = 3;
/** The chase is done within this of her (m). */
export const UP_WITH = CABLE;

/**
 * Where the ship has her quarry, and how she moves. `figured`: the watch has given a course and speed
 * for her (`the-watch-on-vessels.md`), and `east` and `north` are its figure; else they are nothing to
 * steer by. `lost`: since when she has been out of sight, the rest as she was last seen.
 */
export interface Quarry extends Pt { east: number; north: number; figured: boolean; lost?: number }

/**
 * The vessel `id` as `v`'s people have her: where, by her book (a ship) or as she is seen (a boat or
 * hoy); how she moves, by the watch's figure while she is in sight, by her last sighting once lost.
 * Null if neither.
 */
export function quarryOf(world: World, v: Vessel, id: string): Quarry | null {
  const ship = world.ships.find((s) => s.id === id);
  const at = ship ? sightOf(world, v, ship) : trackedVessel(world, id, v);
  if (!at) return null;
  if (ship && "lost" in at && at.lost !== undefined) return { x: at.x, y: at.y, east: at.east, north: at.north, figured: true, lost: at.lost };
  const est = v.crew.watch.on[id]?.est;
  if (est?.ready) return { x: at.x, y: at.y, east: est.east!, north: est.north!, figured: true };
  return { x: at.x, y: at.y, east: 0, north: 0, figured: false };
}

/** Where she would be now, lost since `lost`, by her last course and speed (dead reckoning). */
function reckoned(q: Quarry, now: number): Pt {
  if (q.lost === undefined) return { x: q.x, y: q.y };
  const dt = now - q.lost;
  return { x: q.x + q.east * dt, y: q.y + q.north * dt };
}

/** The best speed she could make good toward a bearing (m/s), or the speed she makes now if better and she can lie that way. */
function ourSpeed(world: World, toward: number): number {
  const v = ours(world), table = bestMadeGoodKn(world, toward), now = Maths.hypot(v.ship.u, v.ship.v);
  return table === null ? now : Math.max(table * KNOT, liesTo(world, v, toward) ? now : 0);
}

/** Whether she can lie a course toward a bearing, and need not beat up to it. */
const liesTo = (world: World, v: Vessel, toward: number): boolean => Math.abs(norm180(toward - (world.wind.meanDir + world.wind.veer))) >= v.crew.weatherliness.madeGoodTwa;

/** He reckons the meeting so far ahead and no further (s), by times each so much longer than the last. */
const REACH_S = 4 * 3600, STEP = 1.15;

/**
 * The meeting point for our ship: the first place on her course that we can be at as soon as she, at the speed we can make to that
 * place (to windward of us, and coming down, she is met where she will be and not beaten up to where she is). Null if there is none. Unfigured, she is steered for as she lies.
 */
export function meetingPoint(world: World, q: Quarry): Pt | null {
  if (!q.figured) return { x: q.x, y: q.y };
  const m = nearestTo(world, q);
  return m.met ? m.at : null;
}

/** Where we can meet her, or else the place on her course where we should come nearest to her, she being too fast to be met. */
function nearestTo(world: World, q: Quarry): { at: Pt; met: boolean; after: number } {
  const me = ours(world).ship, at = reckoned(q, world.t);
  const then = (t: number): Pt => ({ x: at.x + q.east * t, y: at.y + q.north * t });
  const spare = (t: number): number => { const p = then(t); return ourSpeed(world, bearingTo(me, p)) * t - rangeTo(me, p); };
  let before = 0, most = spare(0), after = 0;
  for (let t = 30; t <= REACH_S; before = t, t *= STEP) {
    const s = spare(t);
    if (s < 0) { if (s > most + 1) { most = s; after = t; } continue; }
    let late = t;
    for (let i = 0; i < 8; i++) { const mid = (before + late) / 2; if (spare(mid) < 0) before = mid; else late = mid; }
    return { at: then(late), met: true, after: late };
  }
  return { at: then(after), met: false, after };
}

/** Raking her: how far abaft her stern he crosses her wake (m), and how far out on her quarters he works round and runs on (m). */
export const RAKE_ASTERN = CABLE / 2;
const RAKE_OUT = 3 * CABLE;

/** Her centre's frame for the rake: her heading's unit, her starboard's unit, and where her stern is, abaft her centre (m). */
function herFrame(world: World, q: Quarry, id: string): { u: Pt; p: Pt; stern: number } {
  const her = world.ships.find((s) => s.id === id);
  const h = ((her?.ship.heading ?? 0) * Math.PI) / 180; // her heading as the watch sees her
  return { u: { x: Maths.sin(h), y: Maths.cos(h) }, p: { x: Maths.cos(h), y: -Maths.sin(h) }, stern: (her?.cls.hull.lwl ?? 30) / 2 };
}

/** Where we lie from her: abaft her centre (m, + astern) and out on her side (m, + starboard). */
export function fromHer(world: World, v: Vessel, spec: ChaseSpec, q: Quarry): { aft: number; out: number } {
  const at = reckoned(q, world.t), f = herFrame(world, q, spec.target);
  const d = { x: v.ship.x - at.x, y: v.ship.y - at.y };
  return { aft: -(d.x * f.u.x + d.y * f.u.y), out: d.x * f.p.x + d.y * f.p.y };
}

/** Raking her, he comes up on her quarter this far out from her line (m) before he turns across her wake. */
const RAKE_QUARTER = 1.5 * CABLE;

/**
 * The leg for raking her (the-masters-close-orders.md), in three parts: from forward of her stern, out and astern on
 * the quarter we are on, never across her bows; then up on that quarter, just abaft her stern and a cable and a half
 * out; then across her wake half a cable under her stern, running on to the other side.
 */
function rakeLeg(world: World, v: Vessel, spec: ChaseSpec, q: Quarry): Extract<RouteLeg, { kind: "reach" }> {
  const at = reckoned(q, world.t), f = herFrame(world, q, spec.target), rake = v.order?.rake, from = rake?.from ?? 1;
  const { aft, out } = fromHer(world, v, spec, q);
  const astern = f.stern + RAKE_ASTERN;
  let along: number, side: number;
  if (rake?.across) { along = astern; side = -from * RAKE_OUT; }
  else if (aft < astern - CABLE / 2) { along = astern + 2 * CABLE; side = from * 2 * CABLE; }
  else {
    along = astern; side = from * RAKE_QUARTER;
    // On her quarter, abreast of the point: he turns across.
    if (rake && Math.abs(aft - astern) < CABLE && Math.abs(out - side) < CABLE) rake.across = true;
  }
  return { kind: "reach", point: { x: at.x - f.u.x * along + f.p.x * side, y: at.y - f.u.y * along + f.p.y * side }, arrival: 0 };
}

/** A place so far off (m) on a course (the one she makes now), or as near it as she can lie on that tack. */
function ahead(world: World, v: Vessel, far: number, course = v.ship.heading): Pt {
  const wind = world.wind.meanDir + world.wind.veer, off = norm180(course - wind), least = v.crew.weatherliness.madeGoodTwa + 1;
  const h = ((Math.abs(off) >= least ? course : wind + (off < 0 ? -least : least)) * Math.PI) / 180;
  return { x: v.ship.x + far * Maths.sin(h), y: v.ship.y + far * Maths.cos(h) };
}

/** She turns about so fast under her helm (deg/s), near enough for choosing when to begin. ESTIMATE. */
const TURNS = 1.7;
/** He edges in on her by so much from her own course at the most (deg), this far out from her track and more (m); and not at all with this little between them (m). */
const EDGE = 50, EDGE_FROM = 2.5 * CABLE, EDGE_TO = 0.6 * CABLE;
/** He is not up with her till he is on her course, or within this of it (deg): else she is by while he says so. */
const ON_COURSE = 30;
/** Once on her course he keeps it till he is this far round toward her stern (deg from her head): to point at her from just abaft her beam is to drop astern of her. */
const LET_GO = 130;
/** Slower than this (m/s) she has no course to speak of, and is steered for where she is. */
const STIRS = 1.5;

/** How far he turns from one course to another (deg, + to starboard), bearing away round before the wind and never through it: a tack would lay him stopped in her road. */
export function offTheWind(world: World, from: number, to: number): number {
  const turn = norm180(to - from), wind = norm180(world.wind.meanDir + world.wind.veer - from);
  return turn !== 0 && Math.sign(wind) === Math.sign(turn) && Math.abs(wind) < Math.abs(turn) ? turn - 360 * Math.sign(turn) : turn;
}
/** Turning further than this (deg), he steers for a course so far round at a time, so that he goes round by the side he means to. */
export const LEADS = 120;

/** To go about and gather way again takes so long (s). She nearer than that in time, he does not begin it: it would lay him stopped as she went by. ESTIMATE. */
const ABOUT = 240;
/** Steering for that place from the course she makes now, she must go about. */
function goesAbout(world: World, v: Vessel, to: Pt): boolean {
  const wind = world.wind.meanDir + world.wind.veer, now = norm180(v.ship.heading - wind), then = norm180(bearingTo(v.ship, to) - wind);
  return Math.sign(now) !== Math.sign(then) && Math.abs(now) + Math.abs(then) < 180;
}

/**
 * The course by which he meets her on her own (docs/design/level-3-the-fight.md): she coming up from astern of where he will be, he turns onto her course before they meet, edging in
 * as she comes abreast. Steering for the meeting place to the last, he met a ship running at him on the opposite course: one broadside, and she was by, with as good a ship as his.
 * Null while there is time yet, when he is abaft her beam and has her to catch, and when she hardly moves.
 */
function ontoHerCourse(world: World, v: Vessel, q: Quarry, at: Pt): number | null {
  const speed = Maths.hypot(q.east, q.north), me = v.ship, range = rangeTo(me, at);
  if (!q.figured || q.lost !== undefined || speed < STIRS) return null;
  const hers = (Maths.atan2(q.east, q.north) * 180) / Math.PI, from = norm180(bearingTo(at, me) - hers);
  if (Math.abs(from) >= (v.order?.onto ? LET_GO : 90)) { if (v.order) delete v.order.onto; return null; }
  const h = (me.heading * Math.PI) / 180, b = (bearingTo(me, at) * Math.PI) / 180, turn = Math.abs(offTheWind(world, me.heading, hers));
  const closing = (me.u * Maths.sin(h) - q.east) * Maths.sin(b) + (me.u * Maths.cos(h) - q.north) * Maths.cos(b);
  if (!v.order?.onto && range > Math.max(CLOSE_IN, (closing * turn) / TURNS + UP_WITH) && !(closing * ABOUT > range && goesAbout(world, v, nearestTo(world, q).at))) return null;
  if (v.order) v.order.onto = true;
  const wide = range * Math.abs(Maths.sin((from * Math.PI) / 180)), edge = EDGE * Math.max(0, Math.min(1, (wide - EDGE_TO) / (EDGE_FROM - EDGE_TO)));
  const course = hers - Math.sign(from) * edge, round = offTheWind(world, me.heading, course);
  return Math.abs(round) > LEADS ? me.heading + Math.sign(round) * LEADS : course;
}

/** The leg he sails now, for the chase in hand: her place (pursuit, or close in), or where they meet. */
export function chaseLeg(world: World, v: Vessel, spec: ChaseSpec, q: Quarry): Extract<RouteLeg, { kind: "reach" }> {
  if (spec.how === "rake") return rakeLeg(world, v, spec, q);
  const at = reckoned(q, world.t);
  const course = spec.how === "intercept" ? ontoHerCourse(world, v, q, at) : null;
  if (course !== null && (rangeTo(v.ship, at) > UP_WITH || Math.abs(norm180(v.ship.heading - course)) > ON_COURSE)) return { kind: "reach", point: ahead(world, v, NAUTICAL_MILE, course), arrival: 0 };
  if (spec.how === "intercept" && rangeTo(v.ship, at) > CLOSE_IN) {
    // Her course not yet made out, and she to windward: he holds the tack he is on till it is, and does not go about for where she lies.
    if (!q.figured && !liesTo(world, v, bearingTo(v.ship, at))) return { kind: "reach", point: ahead(world, v, rangeTo(v.ship, at)), arrival: 0 };
    // Unreachable as a leg: he is up with her only near her, not at the point.
    if (q.figured) { const m = nearestTo(world, q); if (m.met || m.after > 0) return { kind: "reach", point: m.at, arrival: 0 }; }
  }
  return { kind: "reach", point: at, arrival: UP_WITH };
}

/** She drawing ahead, the master says so again only when the range has opened by this much more since he last did (m). */
const AHEAD_WORSE = NAUTICAL_MILE / 2;

/**
 * What the master says of the chase as it goes (the user, 2026-12-11): intercepting, once, that the meeting point is
 * dead to windward (inside her close-hauled angle: he will beat up to it); and, in any chase, that she draws ahead
 * when no meeting point remains at our best speed, once, and again only when the range has opened by a further half
 * mile. He keeps the chase either way: it is the captain's to change.
 */
function chaseWords(world: World, v: Vessel, spec: ChaseSpec, q: Quarry): GameEvent[] {
  if (!q.figured) return [];
  const order = v.order!, at = reckoned(q, world.t), range = rangeTo(v.ship, at);
  const meet = meetingPoint(world, q);
  const out: GameEvent[] = [];
  if (spec.how === "intercept" && !order.windwardTold && meet && range > CLOSE_IN) {
    const off = Math.abs(norm180(bearingTo(v.ship, meet) - (world.wind.meanDir + world.wind.veer)));
    if (off < v.crew.weatherliness.closeHauledTwa) {
      order.windwardTold = true;
      out.push({ t: world.t, type: "ChaseWindward", significance: 1, data: { vessel: spec.target, name: spec.name } });
    }
  }
  if (!meet && (order.aheadAt === undefined || range > order.aheadAt + AHEAD_WORSE)) {
    const again = order.aheadAt !== undefined;
    order.aheadAt = range;
    out.push({ t: world.t, type: "ChaseDrawingAhead", significance: 2, data: { vessel: spec.target, name: spec.name, range, ...(again ? { again } : {}) } });
  }
  return out;
}

/**
 * The range opened by this much (m) since it was least, and this long since (s): she is plainly getting away (T185). In
 * chases of the lugger at eight seeds it opened steadily from the first, by a cable in five to twenty minutes; in light
 * airs a chase neither won nor lost wanders by a cable either way. ESTIMATES.
 */
const OPENED = 2 * CABLE, OPENING_FOR = 900;

/** The enemy our orders go after, making for her, intercepting her or closing her; null with none. */
export function pursued(world: World): { target: string; name: string } | null {
  const o = ours(world).order, spec = o?.spec;
  if (o?.status !== "active" || !spec || !("target" in spec)) return null;
  if (!(spec.kind === "chase" && spec.how !== "rake") && !(spec.kind === "keep-station" && spec.mode !== "separate" && spec.mode !== "match")) return null;
  const her = world.ships.find((v) => v.id === spec.target);
  return her && armedEnemy(world, ours(world), her) ? { target: spec.target, name: spec.name } : null;
}

/**
 * The master on a chase plainly getting away (T185), by the ranges seen from our deck: once, when she has opened OPENED
 * from the least range of the chase in OPENING_FOR or more. Never while she lies within our guns' reach: a shot at her
 * rigging might yet bring her to. He says why when it is her pointing that saves her. We gaining as much on her again,
 * the chase has come good, and he judges it afresh. `Officers.losing` keeps it and not the order, so that the same order
 * given again does not have it said again.
 */
export function watchLosing(world: World): GameEvent[] {
  const me = ours(world), o = world.officers, chase = pursued(world);
  if (o.losing && chase && o.losing.vessel !== chase.target) delete o.losing;
  const q = chase && quarryOf(world, me, chase.target);
  if (!chase || !q || q.lost !== undefined) return [];
  const range = rangeTo(me.ship, q), reach = reachOf(me.cls), level = noNearer(world, chase, range, reach.carronade);
  if (level) return [level];
  if (range <= Math.max(reach.long, reach.carronade)) { delete o.losing; return []; }
  const l = (o.losing ??= { vessel: chase.target, least: range, at: world.t });
  if (l.told !== undefined) { if (range < l.told - OPENED) delete o.losing; return []; }
  if (range < l.least) { l.least = range; l.at = world.t; }
  if (!q.figured || range < l.least + OPENED || world.t - l.at < OPENING_FOR) return [];
  l.told = range;
  delete o.noNearer; // (the half hour from now)
  const course = (Maths.atan2(q.east, q.north) * 180) / Math.PI;
  const closer = Math.abs(norm180(course - world.wind.meanDir)) <= me.crew.weatherliness.closeHauledTwa - CLOSER_BY;
  return [{ t: world.t, type: "ChaseHopeless", significance: 2, data: { vessel: chase.target, name: chase.name, ...(closer ? { closer } : {}) } }];
}

/**
 * The master on a chase that gains nothing: half an hour after her and not a cable and a half nearer, he says so, once (level-3-the-fight.md, "Played by another": one "next" ran
 * an hour and fifty minutes in such a chase, with a frigate five miles off, and nobody spoke). Out of our carronades' reach only.
 * He has said that she is leaving us, and the captain holds on: half an hour later he says this of it (`still`).
 */
const HALF_HOUR = 1800, NEARER = 1.5 * CABLE;
function noNearer(world: World, chase: { target: string; name: string }, range: number, reach: number): GameEvent | null {
  const o = world.officers;
  if (range <= reach) { delete o.noNearer; return null; }
  if (o.noNearer?.vessel !== chase.target) o.noNearer = { vessel: chase.target, range, at: world.t };
  const n = o.noNearer;
  if (world.t - n.at < HALF_HOUR) return null;
  const gained = n.range - range;
  n.at = world.t; n.range = range;
  if (gained >= NEARER) { delete n.told; return null; }
  if (n.told) return null;
  n.told = true;
  return { t: world.t, type: "ChaseNoNearer", significance: 2, data: { vessel: chase.target, name: chase.name, range, ...(o.losing?.told !== undefined ? { still: true } : {}) } };
}

/** Each step of a chase: the leg moved to where she is, or where they will meet; told once if she is lost. */
export function followChase(world: World, v: Vessel): GameEvent[] {
  const spec = v.order?.spec;
  const route = v.crew.route;
  if (spec?.kind !== "chase" || v.order?.status !== "active" || !route || route.legs.length !== 1) return [];
  const q = quarryOf(world, v, spec.target);
  if (!q) return [];
  const leg = chaseLeg(world, v, spec, q);
  const round = roundVessels(world, v, leg.point, [spec.target, ...ropesOf(v).map((r) => r.vessel)], v.order!);
  route.legs[0] = round ? { kind: "reach", point: round, arrival: 0 } : leg;
  const out: GameEvent[] = spec.how === "rake" ? [] : chaseWords(world, v, spec, q);
  const order = v.order!;
  // Raking her: turned across her wake and out on her other side, he has crossed her stern (the order is then done).
  // Before he turns across, she turning under us may put us on her other side without our crossing anything: the
  // quarter we are on is then that one, and he works up on it (ticket T20: she turned through 140 degrees, and he
  // said he had crossed her stern with her 650 m off and not a gun fired).
  if (spec.how === "rake" && order.rake && !order.rake.done) {
    const { aft, out: side } = fromHer(world, v, spec, q);
    if (order.rake.across) { if (aft > 0 && side * order.rake.from < -CABLE / 2) order.rake.done = true; }
    else if (side * order.rake.from < -CABLE / 2) order.rake.from = -order.rake.from;
  }
  if (q.lost !== undefined && !order.lostTold) {
    order.lostTold = true;
    out.push({ t: world.t, type: "ChaseLost", significance: 2, data: { vessel: spec.target, name: spec.name } });
  } else if (q.lost === undefined && order.lostTold) {
    order.lostTold = false;
    out.push({ t: world.t, type: "ChaseSighted", significance: 2, data: { vessel: spec.target, name: spec.name } });
  }
  return out;
}
