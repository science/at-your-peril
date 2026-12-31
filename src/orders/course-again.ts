/**
 * What the captain had ordered, taken up again once she is clear (a newcomer's play of mission 2, docs/review/mission-2-newcomer.md). The
 * master asks to turn her from shoal water or from something ahead; told yes, he turned her, and she stood on so, out to sea, for as long
 * as nobody said otherwise. So the order she was turned from is kept, and when she is clear he says so, and asks to go back to it.
 *
 * - **A course** is taken up again when it is clear as far as he looks. The lead having turned her from it, or the ground still lying across
 *   it, he does not offer it: he offers the place she was bound for, if she was, and otherwise to heave to, when she has sea room.
 * - **A place, or any other order with an end to it,** is made for again when she has stood off a few cables.
 * - **He asks it once.** Turned a second time from the same thing, he says how she stands and proposes nothing, or a yes to him and
 *   a yes to that would take her to and fro (scripts/yes-man.ts).
 *
 * Any order of the captain's for the helm ends it (orders.ts). In the pilot's channel the pilot has his own rule (channel.ts), and this has no part.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { closestApproach } from "../core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { noticed, type FindingKind, type OfficerRole } from "./findings.ts";
import { orderedPlace, placeTarget } from "./level-orders.ts";
import type { Inquiry, Seen } from "./officers.ts";
import { clearCourse, leeRoomPoint } from "./pilotage.ts";
import { shoalRoute } from "./shoal-route.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** The dangers he turns her from with the captain's yes. */
const TURNS_HER: ReadonlySet<FindingKind> = new Set<FindingKind>(["shoal-water", "shoaling-fast", "setting-down", "standing-into-danger"]);
/** The turns that leave her standing on by themselves: rounding a mark, or sailing the course, he goes on with what was ordered. */
const LEAVES_HER: ReadonlySet<OrderSpec["kind"]> = new Set<OrderSpec["kind"]>(["steer", "full-and-by", "under-way", "make-for", "heave-to"]);

/** She has stood on so long at the least (s), and the look is taken so often (s). ESTIMATES. */
const SETTLED = 60, LOOKS = 10;
/** Stood off so far (m), she may try for a place again: what the master takes in working her back to one (keep-off.ts). */
const OFF_AGAIN = 5 * CABLE;
/** A course is clear when there is no shoal by his chart for so far along it (m, ESTIMATE). */
const COURSE_CLEAR = NAUTICAL_MILE;
/** Stood off so far (m) with her course not clear yet, he speaks all the same: he does not let her run to sea. ESTIMATE. */
const FAR_OFF = NAUTICAL_MILE, TOO_FAR = 3 * NAUTICAL_MILE;
/** A thing passed by so much (m) on the old course is no danger on it: a cable. */
const PASSED = CABLE;
/** A place within this of her course (deg), and this far (m), is where she was bound; and lying to within this of one (m), she lay off it. ESTIMATES. */
const BOUND_WITHIN = 45, BOUND_FAR = 15 * NAUTICAL_MILE, LAY_OFF = 3 * NAUTICAL_MILE;

type Pt = { x: number; y: number };

export interface TurnedOff {
  /** What the captain had ordered. */
  was: OrderSpec;
  /** The place she was bound for, or lay off. */
  bound?: { target: string; name: string };
  /** Who took her off it, and for what; and the thing itself, if it was one. */
  by: OfficerRole;
  why: FindingKind | "stands-off";
  object?: { id: string; name: string };
  /** When, and where she was by his reckoning. */
  at: number;
  from: Pt;
  /** The turn the captain agreed to: the one order for the helm that does not end this (`helmOrdered`). */
  turn?: OrderSpec;
  /** The captain agreed to lie to for it: she is where he put her, and is not running off. */
  lies?: true;
  /** When he last looked, and what he will propose, once she is clear: null, to propose nothing. */
  looked?: number;
  offer?: OrderSpec | null;
}

/** What the captain has her doing: the order in hand, or the course, the wind or the place she keeps when it is carried out. */
function orderedNow(world: World): OrderSpec | null {
  const me = ours(world), o = me.order, helm = me.crew.helm.order, m = me.crew.manoeuvre;
  if (world.keepOff) return world.keepOff.spec;
  if (o?.status === "active" && !["tack", "wear", "under-way", "steer", "refit"].includes(o.spec.kind)) return o.spec;
  if (m?.kind === "heave-to") return { kind: "heave-to" };
  if (helm.kind === "course") return { kind: "steer", heading: Math.round(norm360(helm.ordered ?? helm.heading)) };
  if (helm.kind === "wind") return { kind: "full-and-by", tack: helm.twa >= 0 ? "starboard" : "larboard" };
  return null;
}

/** The course an order steers, if it steers one. */
function courseOf(world: World, spec: OrderSpec): number | null {
  if (spec.kind === "steer") return spec.heading;
  if (spec.kind !== "full-and-by") return null;
  const wind = world.wind.meanDir + world.wind.veer, close = ours(world).crew.weatherliness.closeHauledTwa;
  return norm360(wind - (spec.tack === "larboard" ? -close : close));
}

/** The place in his orders, or of his own marking, that she was bound for on a course, or lay to off; none once the night's work is ended. */
function boundFor(world: World, was: OrderSpec): TurnedOff["bound"] {
  if (was.kind === "make-for") return { target: was.target, name: was.name };
  if (world.service?.ended || world.raidLevel?.ended) return undefined;
  const r = reckonedOf(world), course = courseOf(world, was), lying = was.kind === "heave-to";
  if (course === null && !lying) return undefined;
  const ids = [...(world.levelOrders?.places ?? []).filter((p) => p.through === undefined && (p.anchor || world.shorePlaces?.some((s) => s.id === p.id))).map((p) => p.id), ...(world.waypoints ?? []).map((p) => p.id)];
  const near = ids.flatMap((id) => {
    const p = orderedPlace(world, id);
    if (!p) return [];
    const far = Maths.hypot(p.x - r.x, p.y - r.y), off = course === null ? 0 : Math.abs(norm180((Maths.atan2(p.x - r.x, p.y - r.y) * 180) / Math.PI - course));
    return far <= (lying ? LAY_OFF : BOUND_FAR) && off <= BOUND_WITHIN ? [{ target: id, name: p.name, key: lying ? far : off }] : [];
  }).sort((a, b) => a.key - b.key)[0];
  return near && { target: near.target, name: near.name };
}

/** She is about to be turned from what the captain ordered. Turned already, it is still what he ordered then. */
function keep(world: World, by: OfficerRole, why: TurnedOff["why"], was: OrderSpec | null, more: Partial<TurnedOff>): void {
  if (world.channel) return;
  const before = world.turnedOff, kept = before?.was ?? was;
  if (!kept) return;
  const bound = before ? before.bound : boundFor(world, kept), r = reckonedOf(world);
  world.turnedOff = { was: kept, ...(bound ? { bound } : {}), by, why, at: world.t, from: { x: r.x, y: r.y }, ...more };
}

/** The captain has said yes to an officer: if it turns her from a danger, what she was doing is kept; if it is to go back to that, it is not offered again. */
export function turnAgreed(world: World, q: Pick<Inquiry, "kind" | "role" | "facts" | "proposal">): void {
  if (q.kind === "course-again") offered(world, q.proposal);
  else if (TURNS_HER.has(q.kind) && LEAVES_HER.has(q.proposal.kind)) {
    keep(world, q.role, q.kind, orderedNow(world), { turn: q.proposal, ...(q.proposal.kind === "heave-to" ? { lies: true as const } : {}), ...(q.kind === "standing-into-danger" && q.facts.object ? { object: { id: q.facts.object, name: q.facts.name ?? "it" } } : {}) });
  }
}

/** He would rather she stood on as she does. */
export function turnDeclined(world: World, q: Pick<Inquiry, "kind" | "proposal">): void {
  if (q.kind !== "course-again") return;
  offered(world, q.proposal);
  delete world.turnedOff;
}

/** An order for the helm: any ends it, but the turn agreed to, and what gets her under way for that in the same moment (orders.ts). */
export function helmOrdered(world: World, spec: OrderSpec): void {
  const k = world.turnedOff;
  if (!k || (k.turn && (JSON.stringify(k.turn) === JSON.stringify(spec) || (spec.kind === "under-way" && k.at === world.t)))) return;
  delete world.turnedOff;
}

/** The master has put her about himself, making for a place, and has not said that he will try again (shoal-stop.ts). `before`: what she had been turned from already. */
export function masterTurned(world: World, was: OrderSpec, before?: TurnedOff): void {
  if (before) world.turnedOff = before;
  keep(world, "master", "stands-off", was, {});
}

const keyOf = (p: OrderSpec): string => (p.kind === "make-for" ? `make-for ${p.target}` : p.kind === "steer" ? `steer ${p.heading}` : JSON.stringify(p));
function offered(world: World, p: OrderSpec): void {
  if (!world.coursesAgain?.includes(keyOf(p))) (world.coursesAgain ??= []).push(keyOf(p));
}

/** Nothing in the way of the course as far as he looks: no ground, and the thing she was turned from well clear of it. */
function courseClear(world: World, k: TurnedOff, course: number): boolean {
  const me = ours(world), way = Math.max(me.ship.u, 3 * KNOT), rad = (course * Math.PI) / 180;
  if (!clearCourse(world, me, course, way, COURSE_CLEAR)) return false;
  const o = k.object === undefined ? undefined : world.objects.find((x) => x.id === k.object!.id);
  if (!o) return true;
  // As she would go on the old course, and the thing as it lies.
  const pass = closestApproach({ x: me.ship.x, y: me.ship.y, east: way * Maths.sin(rad), north: way * Maths.cos(rad) }, { x: o.x, y: o.y, east: 0, north: 0 });
  return pass.distance >= PASSED || pass.t <= 0;
}

/** Lying to: she was made for room to lie in, and has come there. */
const lyingTo = (world: World): boolean => { const m = ours(world).crew.manoeuvre; return m?.kind === "heave-to" && m.done; };

/** What he would do with her now: null while she is not clear yet; `null` in `offer`, to say how she stands and propose nothing. */
function whatServes(world: World, k: TurnedOff): { offer: OrderSpec } | null {
  const me = ours(world), r = reckonedOf(world), lying = lyingTo(world), run = lying ? FAR_OFF : Maths.hypot(r.x - k.from.x, r.y - k.from.y), course = courseOf(world, k.was);
  if (course !== null && k.why !== "shoaling-fast" && courseClear(world, k, course)) return { offer: k.was };
  if (course === null && k.was.kind !== "heave-to" && k.was.kind !== "make-for") return run >= OFF_AGAIN && (k.object === undefined || courseClear(world, k, me.ship.heading)) ? { offer: k.was } : null;
  // To a place again with a few cables' more room; but a course that may yet come clear is waited for a little longer.
  const place = k.bound && run >= (course === null || k.why === "shoaling-fast" ? OFF_AGAIN : FAR_OFF) ? placeTarget(world, k.bound.target) : null;
  if (place && k.bound) {
    const spec: OrderSpec = k.was.kind === "make-for" ? k.was : { kind: "make-for", ...k.bound };
    if (!world.coast || shoalRoute(world, me, me.ship, leeRoomPoint(world, me, place))) return { offer: spec };
  }
  if (run < FAR_OFF || lying) return null;
  // Nowhere to take her: hove to where she has room to leeward, and in any case before she has run far.
  const lie = world.coast ? leeRoomPoint(world, me, me.ship) : me.ship;
  return run >= TOO_FAR || Maths.hypot(lie.x - me.ship.x, lie.y - me.ship.y) < CABLE ? { offer: { kind: "heave-to" } } : null;
}

/** Clear of what she was turned from, and standing on: shall she go back to what the captain had ordered? */
export function courseAgainChecks(world: World): Seen[] {
  const k = world.turnedOff, me = ours(world), m = me.crew.manoeuvre;
  if (!k) return [];
  if (me.crew.moored || me.comingTo || me.ship.aground) { delete world.turnedOff; return []; }
  if (k.offer === undefined) {
    if (world.t < k.at + SETTLED || (k.looked !== undefined && world.t - k.looked < LOOKS)) return [];
    k.looked = world.t;
    // Being turned, or got under way; at quarters; making for the room he asked for; or lying to where the captain agreed to lie: she is not running off.
    if ((m && !m.done) || (k.lies && lyingTo(world)) || me.crew.underWay || me.quarters || (me.order?.spec.kind === "make-for" && !lyingTo(world))) return [];
    const serves = whatServes(world, k);
    if (!serves) return [];
    k.offer = world.coursesAgain?.includes(keyOf(serves.offer)) ? null : serves.offer;
  }
  const facts: Record<string, string> = {
    clearOf: k.object?.name ?? "the shoal water", heading: String(Math.round(me.ship.heading)), ...(k.offer ? {} : { again: "yes" }), ...(lyingTo(world) ? { lying: "yes" } : {}),
  };
  return [{ ...noticed("course-again", { grace: 0, facts, matter: `turned at ${k.at}`, proposal: k.offer }), role: k.by }];
}
