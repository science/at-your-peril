/**
 * Their night signals made back to them from our own deck (docs/design/the-false-lights.md): the rocket or the lanterns, the
 * guns after it, a gun put in on the tail of one of the admiral's, and a cask with a lantern on it. What it costs: rockets
 * and casks are few, and every light and gun shows us to all who are near.
 */
import { easySail } from "../ship/ship.ts";
import { bearingTo, interceptTime, rangeTo, type Pt } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { along, clearOf, followers, makeSignal, meaningOf, sailable, SIGNAL_ENDS, turned, type Call, type Meaning } from "./night-fleet.ts";
import { weSee, wouldBelieve } from "./night-fleet-watch.ts";
import { issueOrder } from "./orders.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** A gun stands ready with powder in it: so long to fire it on the word (s). ESTIMATE. */
export const READY_GUN = 5;
/** A cask with a lantern burns so long (s), and is got over the side in so long. ESTIMATES. */
export const CASK_BURNS = 2700;
/** A rocket or a hoist of lanterns wants so long to make ready (s). ESTIMATE. */
const READY_CALL = 5;

export type SignalAnswer =
  | { ok: true; call?: Call; guns: number; seconds: number; rockets: number; added?: "his" | "ours"; means?: Meaning; lies?: number }
  | { ok: false; why: "no fleet" | "busy" | "no rockets" | "not on the slate" | "nothing to add to"; means?: Meaning };

const busy = (world: World): boolean => world.nightFleet!.making.some((m) => m.by === ours(world).id);

/** Make a signal: by its call and guns, or by what it means on the slate (a turn by rocket, the rest by lanterns, as he makes them). */
export function counterfeit(world: World, o: { call?: Call; guns?: number; means?: Meaning }): SignalAnswer {
  const n = world.nightFleet;
  if (!n || n.ended) return { ok: false, why: "no fleet" };
  if (busy(world)) return { ok: false, why: "busy" };
  let { call, guns } = o;
  if (o.means) {
    const known = Object.entries(n.watch.learned).find(([, m]) => m === o.means);
    if (!known) return { ok: false, why: "not on the slate", means: o.means };
    guns = Number(known[0]);
    call ??= o.means === "hold" ? "lanterns" : "rocket";
  }
  if (call === "rocket" && n.rockets <= 0) return { ok: false, why: "no rockets" };
  if (call === "rocket") n.rockets--;
  n.sent++;
  n.lastSent = world.t;
  const last = makeSignal(world, ours(world).id, call, guns ?? 0, call ? READY_CALL : READY_GUN);
  const means = o.means ?? (call && guns ? n.watch.learned[guns] : undefined);
  // A turn that the wind will not let them make: how near they can come to it.
  const from = n.watch.admiral.course, asked = means === "starboard" || means === "larboard" ? turned(from, means) : null, lies = asked === null ? null : sailable(world, ours(world), asked);
  return { ok: true, ...(call ? { call } : {}), guns: guns ?? 0, seconds: last - world.t, rockets: n.rockets, ...(means ? { means } : {}), ...(lies !== null && Math.abs(norm180(lies - asked!)) > 15 ? { lies } : {}) };
}

/** Guns put in on the tail of the last signal, his or ours, while they still count. */
export function addGuns(world: World, guns: number): SignalAnswer {
  const n = world.nightFleet;
  if (!n || n.ended) return { ok: false, why: "no fleet" };
  if (busy(world)) return { ok: false, why: "busy" };
  const l = n.watch.slate.at(-1);
  if (!l || l.guns === 0 && !l.call || world.t - l.lastGun > SIGNAL_ENDS - READY_GUN) return { ok: false, why: "nothing to add to" };
  if (l.by === "admiral") n.sent++;
  n.lastSent = world.t;
  const last = makeSignal(world, ours(world).id, undefined, guns, READY_GUN), sum = l.guns + guns, means = l.call ? meaningOf(n, sum) && n.watch.learned[sum] : undefined;
  return { ok: true, guns, seconds: last - world.t, rockets: n.rockets, added: l.by === "admiral" ? "his" : "ours", ...(means ? { means } : {}) };
}

export function caskOver(world: World): { ok: true; left: number } | { ok: false; why: "no fleet" | "none" } {
  const n = world.nightFleet, me = ours(world).ship;
  if (!n || n.ended) return { ok: false, why: "no fleet" };
  if (n.casksLeft <= 0) return { ok: false, why: "none" };
  n.casksLeft--;
  n.casks.push({ id: 3 - n.casksLeft, x: me.x, y: me.y, t: world.t, until: world.t + CASK_BURNS });
  return { ok: true, left: n.casksLeft };
}

/** So far ahead of a ship, on the line from her to her admiral, the master would lie (m): beyond where the flash shows our hull, and well short of his lanterns. */
const AHEAD_OF_HER = 0.75 * NAUTICAL_MILE;
/** He looks at it so often (s), and has her there within this (m). */
const CHOOSES_EVERY = 300, CONS_EVERY = 30, THERE = 2.5 * CABLE;
/** She makes this (m/s) under plain sail, for his reckoning; and a ship more is worth so long a run (s). ESTIMATES. */
const MAKES = 4, WORTH_ONE = 500;

/** "Put us between them and their admiral": the master takes the helm for it, till the captain orders another course. */
export function keepBetween(world: World, target?: string): { ok: boolean; name?: string } {
  const n = world.nightFleet, v = target ? followers(world).find((x) => x.id === target) : undefined;
  if (!n || n.ended || (target && (!v || !weSee(world, v)))) return { ok: false, ...(v ? { name: v.ship.name } : {}) };
  n.between = { ...(target ? { target } : {}), next: world.t };
  return { ok: true, ...(v ? { name: v.ship.name } : {}) };
}

/**
 * The place about their admiral from which most of the ships in sight would be taken in, less what it costs in time to come
 * to: all of them go along together, so a place that lies so from him will still lie so when she is there.
 */
function bestSpot(world: World): Pt | null {
  const me = ours(world).ship, a = world.nightFleet!.watch.admiral, go = along({ x: 0, y: 0 }, a.course, a.speed);
  const others = world.ships.filter((v) => v !== ours(world) && weSee(world, v));
  let best: Pt | null = null, worth = 0;
  for (const nm of [0.6, 0.8, 1, 1.25, 1.5, 1.8, 2.2]) for (let b = 0; b < 360; b += 15) {
    const p = along(a, b, nm * NAUTICAL_MILE), n = wouldBelieve(world, p).length;
    if (n < 1 || others.some((v) => rangeTo(p, v.ship) < 4 * CABLE)) continue;
    const t = rangeTo(me, p) < THERE ? 0 : interceptTime({ x: p.x - me.x, y: p.y - me.y }, { east: go.x, north: go.y }, MAKES);
    if (t === null || t > 2400) continue;
    const w = n - t / WORTH_ONE;
    if (best === null || w > worth) { best = p; worth = w; }
  }
  return best;
}

/** Where he is taking her: the point on the line from the ship named to her admiral, or the place from which most would be taken in. */
function mark(world: World): Pt | null {
  const n = world.nightFleet!, a = n.watch.admiral, v = n.between!.target ? followers(world).find((x) => x.id === n.between!.target) : undefined;
  if (v) return along(v.ship, bearingTo(v.ship, a), Math.min(AHEAD_OF_HER, 0.65 * rangeTo(v.ship, a)));
  if (n.between!.target) return null;
  // As many as may be: the place chosen, kept as it lies from their admiral, and chosen again every few minutes, or when it serves no longer.
  const b = n.between!, there = b.spot && { x: a.x + b.spot.x, y: a.y + b.spot.y };
  if (!b.spot || world.t - b.spot.t > CHOOSES_EVERY || wouldBelieve(world, there!).length === 0) {
    // With none of them to be taken in from anywhere he can come to: astern of their admiral, where the fleet was last, to find them again.
    const p = bestSpot(world), at = p ?? along(a, a.course + 180, NAUTICAL_MILE);
    b.spot = { x: at.x - a.x, y: at.y - a.y, t: world.t };
    b.lost = p === null;
  }
  return { x: a.x + b.spot.x, y: a.y + b.spot.y };
}

/** Each step: the master's helm for it. He says when she is there, and gives it up when the captain orders another course. */
export function stepBetween(world: World): { what: "between-there" | "between-rejoin" | "between-waits" | "between-lost"; name?: string; n?: number } | null {
  const n = world.nightFleet!, b = n.between, me = ours(world);
  if (!b || n.ended) return null;
  if (world.t < b.next) return null;
  b.next = world.t + CONS_EVERY;
  const to = mark(world), name = b.target ? world.ships.find((v) => v.id === b.target)!.ship.name : undefined;
  if (!to || (b.target && !weSee(world, world.ships.find((v) => v.id === b.target)!))) { delete n.between; return { what: "between-lost", ...(name ? { name } : {}) }; }
  // Laid off for the way the fleet is going: where the place will be when she comes to it.
  const with_ = b.target ? world.ships.find((v) => v.id === b.target)!.ship : null, course = with_ ? with_.heading : n.watch.admiral.course, speed = with_ ? with_.u : n.watch.admiral.speed;
  const off = rangeTo(me.ship, to), there = off < THERE;
  const finding = !!b.lost && !b.finding && !there;
  b.finding = !!b.lost;
  const order = (spec: OrderSpec) => { b.masters = true; issueOrder(world, spec); delete b.masters; };
  // Too far ahead of the place, on their way: he lies by and lets them come down to him, for to beat back to it would take longer.
  const early = !there && Math.abs(norm180(bearingTo(me.ship, to) - course)) > (b.lying ? 80 : 115) && off > (b.lying ? 0.6 : 1.4) * THERE;
  if (early) { if (!b.lying) { b.lying = true; delete b.heading; delete b.sail; order({ kind: "heave-to" }); return { what: "between-waits" }; } return null; }
  let want: number;
  if (there) want = course;
  else { const s = Math.max(me.ship.u, 2.5), rel = { x: to.x - me.ship.x, y: to.y - me.ship.y }, v = along({ x: 0, y: 0 }, course, speed), t = interceptTime(rel, { east: v.x, north: v.y }, s) ?? off / 1.5, lead = Math.min(t, 1200); want = bearingTo({ x: 0, y: 0 }, { x: rel.x + v.x * lead, y: rel.y + v.y * lead }); }
  const h = Math.round(clearOf(world, me, sailable(world, me, want), 4.5 * CABLE) ?? sailable(world, me, want)) % 360;
  if (b.heading === undefined || Math.abs(norm180(h - b.heading)) >= 5) {
    // Ordered once; after that he cons her by his own word to the helm, and does not call each course.
    if (b.heading === undefined) order({ kind: "steer", heading: h });
    else me.crew.helm.order = { kind: "course", heading: h };
    b.heading = h;
  }
  delete b.lying;
  const plan = there ? easySail(me.cls) : off > 5 * CABLE || b.sail === undefined ? "plain sail" : null;
  if (plan && b.sail !== plan && !b.captains) { b.sail = plan; order({ kind: "make-sail", preset: plan }); }
  if (there && !b.there && !b.lost) { b.there = true; return { what: "between-there", n: wouldBelieve(world, me.ship).length, ...(name ? { name } : {}) }; }
  if (!there && off > 6 * CABLE) delete b.there;
  if (finding) return { what: "between-rejoin" };
  return null;
}
