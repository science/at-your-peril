/**
 * The captain's orders to a ship that is rowed and not sailed (T271; docs/design/sweeps.md, "Moved by the sweeps").
 *
 * The user, 2026-12-28, in the pilot's pool: sweeps out, "north" ordered to turn her round, and the master wore her on to the bank. With her sweeps out or
 * going out and no sail set (`underSweeps`), no order to move is carried out by making sail, tacking or wearing (`rowed`, the last thing done as an order is
 * compiled):
 *
 * - a distance is made and she is stopped there, unless another order follows it;
 * - "tack", "wear", "come about" turn her by the sweeps, on to the course she would have had on the other tack;
 * - "get her under way" is to give way on the heading she has; "heave to" is to stop her.
 *
 * With no sail set and the sweeps made ready ("ready the sweeps"), such an order gets them out by itself (T273; the user is "very worried that if I ask to move
 * forward 100 yards in a particular direction the master will raise the sails rather than using the sweeps"). With them in and not ready, no way on her and
 * the ground near, he asks (`questionRowing`); he does not set sail for it unasked.
 *
 * An order with sail in it is the captain making sail, and is left as he gave it. The orders that name the sweeps (`moveBySweeps`) get them out first, and
 * take off what sail she has.
 */
import { norm180, norm360 } from "../core/angles.ts";
import { isSet } from "../ship/ship.ts";
import type { DeckIntent } from "./directive.ts";
import { issueOrder } from "./orders.ts";
import { enforce } from "./rulings.ts";
import { cannotSweep, lyingOnOars, orderSweeps, sweepsOut, sweepsState, underSweeps } from "./sweeps.ts";
import type { OrderSpec } from "./types.ts";
import { envOf, ours, type GameEvent, type Vessel, type World } from "./world.ts";
import { CABLE, KNOT } from "../core/units.ts";
import { ofKind } from "./findings.ts";
import { shoalOn } from "./round-up.ts";

type Steer = Extract<OrderSpec, { kind: "steer" }>;

const setsSail = (x: OrderSpec): boolean => (x.kind === "make-sail" && x.preset !== "bare poles") || x.kind === "carry-sail" || (x.kind === "handle-sail" && (x.work === "set" || x.work === "shake-out"));
/** Within this (deg) of the course ordered, she goes on by that and not by her head. */
const NEAR_COURSE = 30;

/** The course she goes on by: the one in hand if her head is near it, else her head as it is. */
export function goingOn(v: Vessel): number {
  const helm = v.crew.helm.order;
  const by = helm.kind === "course" && v.crew.manoeuvre?.kind !== "heave-to" && Math.abs(norm180(helm.heading - v.ship.heading)) < NEAR_COURSE ? helm.heading : v.ship.heading;
  return Math.round(norm360(by)) % 360;
}

/** Her head as it would be on the other tack: as far from the wind on the other side of it. */
const otherTack = (world: World, v: Vessel): number => Math.round(norm360(2 * envOf(world, v.ship).wind.dir - v.ship.heading)) % 360;

/** The captain's orders as they are for a ship moved by her sweeps alone; as they were for one that is not, or with sail among them. */
export function rowed(world: World, specs: OrderSpec[]): OrderSpec[] {
  const v = ours(world), getOut = !underSweeps(v) && liesReady(world, v);
  if (!(underSweeps(v) || getOut) || v.ship.aground || specs.some(setsSail)) return specs;
  if (getOut && !specs.every(moves)) return specs;
  const out = asRowed(world, v, specs), first = out[0];
  return getOut && first?.kind === "steer" ? [{ ...first, getOut: true }, ...out.slice(1)] : out;
}

/** No sail on her, and the sweeps ready to go out, or being got ready. */
export const liesReady = (world: World, v: Vessel): boolean => bare(v) && !v.crew.moored && ["ready", "getting ready"].includes(sweepsState(world, v) ?? "") && !cannotSweep(world, v);
const bare = (v: Vessel): boolean => !Object.values(v.ship.sails).some(isSet) && !v.comingTo && (v.crew.sails.plan === null || (v.sailOrder?.spec.kind === "make-sail" && v.sailOrder.spec.preset === "bare poles"));
/** An order that is a move or a turn, and no more: a course to sea, or to get her under way, is for sail. */
const moves = (x: OrderSpec): boolean => (x.kind === "steer" && !x.seaward) || (x.kind === "keep-on" && x.distanceNm !== undefined) || x.kind === "tack" || x.kind === "wear" || x.kind === "round-up";

function asRowed(world: World, v: Vessel, specs: OrderSpec[]): OrderSpec[] {
  const out: OrderSpec[] = [];
  specs.forEach((x, i) => {
    const last = i === specs.length - 1 || (i === specs.length - 2 && specs[i + 1]!.kind === "heave-to"), before = out.at(-1);
    if (x.kind === "steer" && x.distanceNm !== undefined && !x.seaward) out.push({ ...x, ...(last ? { sweeps: "run" as const } : {}) });
    else if ((x.kind === "keep-on" || x.kind === "full-and-by") && x.distanceNm !== undefined) out.push({ kind: "steer", heading: goingOn(v), distanceNm: x.distanceNm, ...(last ? { sweeps: "run" as const } : {}) });
    else if ((x.kind === "keep-on" || x.kind === "full-and-by") && x.forS !== undefined && lyingOnOars(v)) out.push({ kind: "steer", heading: goingOn(v), forS: x.forS, regardless: true });
    else if (x.kind === "under-way") out.push({ kind: "steer", heading: x.heading ?? goingOn(v) });
    else if (x.kind === "tack" || x.kind === "wear") out.push({ kind: "steer", heading: otherTack(world, v), ...(lyingOnOars(v) ? { sweeps: "turn" as const } : {}) });
    // Turned to the wind where she lies (T273).
    else if (x.kind === "round-up") out.push({ kind: "steer", heading: Math.round(norm360(envOf(world, v.ship).wind.dir)) % 360, sweeps: "turn" });
    else if (x.kind === "heave-to" && before?.kind === "steer" && before.sweeps === "run") return; // stopped there already
    else if (x.kind === "heave-to" && specs.length === 1) out.push({ kind: "sweeps", work: "stop" });
    else out.push(x);
  });
  return out;
}

/** Under this much way (m/s) the helm does nothing for her. */
const NO_WAY = 0.5 * KNOT;
/** Ground within this of her (m), sail is not made on her without a word. ESTIMATE. */
const NEAR_GROUND = 2 * CABLE;

/** A move ordered with no sail on her, no way, the sweeps in and the ground near: whether to get them out for it. Yes, and she is rowed there; no, the order as given. */
export function questionRowing(world: World, specs: OrderSpec[]): GameEvent | null {
  const v = ours(world), o = world.officers, first = specs[0];
  if (!first || !specs.every(moves) || !o.enabled || world.forecast || !v.cls.sweeps || sweepsOut(v) || v.crew.moored || v.ship.aground || !bare(v)) return null;
  if (Math.abs(v.ship.u) >= NO_WAY || !["in", null].includes(sweepsState(world, v)) || (first.kind === "steer" && first.regardless) || cannotSweep(world, v)) return null;
  const near = [0, 45, 90, 135, 180, 225, 270, 315].some((h) => shoalOn(world, v, NEAR_GROUND, h) !== null);
  if (!near) return null;
  const his = ofKind("row-her"), facts = { does: first.kind === "steer" || first.kind === "keep-on" ? (first.distanceNm !== undefined ? "move" : "turn") : "turn" };
  const proposal: OrderSpec = { kind: "sweeps", work: "out" };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: "row-her|", orders: specs, offered: true };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/** Yes: the sweeps are got out, and the order is theirs to carry out. The orders to give; or why they cannot go out. */
export function rowThen(world: World, orders: OrderSpec[]): { specs: OrderSpec[] } | { why: string } {
  const v = ours(world), got = orderSweeps(world, v, "out");
  enforce(world, v);
  return sweepsOut(v) ? { specs: rowed(world, orders) } : { why: got.master };
}

type SweepsMove = Extract<DeckIntent, { kind: "sweeps" }>;
/** What an order that names the sweeps came to: the course they pull or turn her on, and what was said of getting them out; or why it cannot be. */
export type Moved = { ok: false; master: string } | { ok: true; spec: Steer; got: { master: string; lieutenant?: string } | null; sail: boolean };

/** "Use the sweeps to move us forward 100 yards", "have the sweeps turn us around": they are got out if they are not, what sail she has is taken in, and it is done. */
export function moveBySweeps(world: World, i: SweepsMove, course: number | null): Moved {
  const v = ours(world), { ship, crew } = v;
  if (ship.aground) return { ok: false, master: "She's fast on the ground, sir: the sweeps won't move her till she floats." };
  if (crew.moored) return { ok: false, master: "We're riding to our anchor, sir. The sweeps can turn her head as she lies, and once we've weighed they can move her. (weigh anchor)" };
  const got = sweepsOut(v) ? null : orderSweeps(world, v, "out");
  if (got) enforce(world, v);
  if (!sweepsOut(v)) return { ok: false, master: got!.master };
  const still = lyingOnOars(v), sail = !underSweeps(v) && Object.values(ship.sails).some(isSet);
  if (sail) issueOrder(world, { kind: "make-sail", preset: "bare poles" });
  const about = i.turn === "about", heading = about ? Math.round(norm360(ship.heading + 180)) % 360 : course ?? goingOn(v);
  const spec: Steer = { kind: "steer", heading, ...(i.run !== undefined ? { distanceNm: i.run, sweeps: "run" as const } : about && still ? { sweeps: "turn" as const } : {}) };
  issueOrder(world, spec);
  return { ok: true, spec, got, sail };
}
