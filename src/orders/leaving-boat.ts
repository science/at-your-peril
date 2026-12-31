/**
 * The ship and the boat she has sent in (the week played, 2026-12-28, docs/review/mission-2-the-week-played.md). Told to stand off a shoal as the cutter shoved off,
 * she stood on northeast at eight knots for an hour and a half, and nobody said that she was running from her own boat, which came off three hours late.
 *
 * - **Running from her** (`leavingBoat`): with a boat away on an errand ashore and way on the ship that opens her from where the boat left her, the first lieutenant says so
 *   when she has run four cables, and again at one mile, three and six. He offers to heave to, where she can lie (pilotage.ts, `liesFor`: or the pilot would have her
 *   filled again); and where she cannot, when she has run a mile, to stand back and lie off the place. Not while the master stands her off a danger, nor making for a place,
 *   nor from the beach at daybreak with the night's work over.
 * - **Looking for her** (`looksForHer`): long overdue and not in sight, he asks to stand in and look for her; while she stands in for that, nobody asks to heave to for a
 *   boat that nobody sees.
 */
import * as Maths from "../core/maths.ts";
import { compassWords, norm360 } from "../core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { streamAt } from "../coast/streams.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { boatOfficerOf, TOO_MUCH_WAY, whereSeen } from "./boat-officer.ts";
import { boatName } from "./boats.ts";
import { noRoomToLieTo } from "./channel.ts";
import { noticed } from "./findings.ts";
import { errandBoat } from "./landing.ts";
import { makingFor, orderedPlace } from "./level-orders.ts";
import type { Seen } from "./officers.ts";
import { liesFor, ROOM_TO_LIE } from "./pilotage.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Overdue this long (s), the boat is spoken of again (T218: said once at eleven, and nothing more till daylight). */
export const LONG_OVERDUE = 1800;
/** Run so far from where the boat left her (m), he says it first, and each of these after is the matter grown worse. ESTIMATES. */
const RUN_FROM = [4 * CABLE, NAUTICAL_MILE, 3 * NAUTICAL_MILE, 6 * NAUTICAL_MILE];
/** So long after she was turned from a danger (s) he lets her get clear of it. ESTIMATE. */
const CLEAR_FIRST = 300;
/** Opening her from there at less than this (m/s) is no running away. */
const OPENING = KNOT;

/** A boat within this of us (m) has come up with us. */
const UP_WITH_US = 2 * CABLE;

/** Where the ship lay when her boat went in. */
export interface BoatLeft { boat: string; x: number; y: number; /** Sent from the ship as she stood out of the pilot's channel: she was to follow us, and he said so. */ follows?: true }

/**
 * Standing in by the captain's order for the place the boat was sent to, or for any once she is long overdue, and nobody sees her: it is what the first lieutenant asked
 * for, and there is no boat yet to heave to for.
 */
export function looksForHer(world: World, boat: Vessel): boolean {
  const o = boatOfficerOf(boat), making = ours(world).order?.spec, place = o?.landing?.place ?? world.landingsDue?.find((d) => d.boat === boat.id)?.landing?.place ?? world.service?.place;
  if (errandBoat(world) !== boat || !makingFor(world) || whereSeen(world, boat).where !== "unseen") return false;
  return (making?.kind === "make-for" && making.target === place) || (o?.due !== undefined && world.t >= (o.overdueAt ?? o.due) + LONG_OVERDUE);
}

/** Standing out of the pilot's channel with way on: a boat sent in from the ship now must come out after her. */
export const followsUs = (world: World): boolean => { const me = ours(world); return !!world.channel && !me.crew.moored && !me.ship.aground && me.crew.manoeuvre?.kind !== "heave-to" && toKnots(me.ship.u) > 1; };

/** Whether she runs from the boat she has sent in, and what he would do. */
export function leavingBoat(world: World): Seen | null {
  const o = world.officers, boat = errandBoat(world), me = ours(world), s = me.ship;
  if (!boat) { delete o.boatLeft; return null; }
  if (o.boatLeft?.boat !== boat.id) o.boatLeft = { boat: boat.id, x: s.x, y: s.y, ...(followsUs(world) ? { follows: true as const } : {}) };
  if (o.boatLeft.follows) return null;
  // Coming back, and close to us already: it is our way that keeps her off, and that is told (boat-officer.ts, comeAlongside).
  if (boatOfficerOf(boat)?.duty === "returning" && Maths.hypot(boat.ship.x - s.x, boat.ship.y - s.y) <= UP_WITH_US) return null;
  if (me.crew.moored || s.aground || me.quarters || Math.abs(toKnots(s.u)) <= TOO_MUCH_WAY || me.crew.manoeuvre?.kind === "heave-to") return null;
  if (makingFor(world) || world.keepOff || world.service?.ended || world.raidLevel?.ended || noRoomToLieTo(world)) return null;
  if (me.crew.underWay && me.order?.spec.kind === "under-way" && me.order.spec.standOff) return null;
  // Put about a moment ago for want of water, she is to have time to get clear before he would stop her.
  if (world.turnedOff && world.t - world.turnedOff.at < CLEAR_FIRST) return null;
  const dx = s.x - o.boatLeft.x, dy = s.y - o.boatLeft.y, far = Maths.hypot(dx, dy), level = RUN_FROM.filter((m) => far >= m).length;
  if (!level) return null;
  const g = groundVelocity(s, streamAt(world, s));
  if ((g.east * dx + g.north * dy) / far < OPENING) return null;
  const to = world.raid?.plan.place ?? world.service?.place ?? "cove", place = orderedPlace(world, to);
  const proposal: OrderSpec | null = liesFor(world) >= ROOM_TO_LIE ? { kind: "heave-to" } : level > 1 && place ? { kind: "make-for", target: to, name: place.name } : null;
  if (!proposal) return null; // the land too close yet: the pilot has her
  return noticed("leaving-boat", {
    due: world.t, matter: `leaving ${boat.id}`, level: level - 1, proposal,
    facts: { name: boatName(me.cls, boat.id), nm: (far / NAUTICAL_MILE).toFixed(2), kn: String(Math.round(toKnots(s.u) * 2) / 2), toward: compassWords(norm360(s.heading)), ...(proposal.kind === "make-for" ? { place: place!.name } : {}) },
  });
}
