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
 * An order with sail in it is the captain making sail, and is left as he gave it. The orders that name the sweeps (`moveBySweeps`) get them out first, and
 * take off what sail she has.
 */
import { norm180, norm360 } from "../core/angles.ts";
import { isSet } from "../ship/ship.ts";
import type { DeckIntent } from "./directive.ts";
import { issueOrder } from "./orders.ts";
import { enforce } from "./rulings.ts";
import { lyingOnOars, orderSweeps, sweepsOut, underSweeps } from "./sweeps.ts";
import type { OrderSpec } from "./types.ts";
import { envOf, ours, type Vessel, type World } from "./world.ts";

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
  const v = ours(world);
  if (!underSweeps(v) || v.ship.aground || specs.some(setsSail)) return specs;
  const out: OrderSpec[] = [];
  specs.forEach((x, i) => {
    const last = i === specs.length - 1 || (i === specs.length - 2 && specs[i + 1]!.kind === "heave-to"), before = out.at(-1);
    if (x.kind === "steer" && x.distanceNm !== undefined && !x.seaward) out.push({ ...x, ...(last ? { sweeps: "run" as const } : {}) });
    else if ((x.kind === "keep-on" || x.kind === "full-and-by") && x.distanceNm !== undefined) out.push({ kind: "steer", heading: goingOn(v), distanceNm: x.distanceNm, ...(last ? { sweeps: "run" as const } : {}) });
    else if ((x.kind === "keep-on" || x.kind === "full-and-by") && x.forS !== undefined && lyingOnOars(v)) out.push({ kind: "steer", heading: goingOn(v), forS: x.forS, regardless: true });
    else if (x.kind === "under-way") out.push({ kind: "steer", heading: x.heading ?? goingOn(v) });
    else if (x.kind === "tack" || x.kind === "wear") out.push({ kind: "steer", heading: otherTack(world, v), ...(lyingOnOars(v) ? { sweeps: "turn" as const } : {}) });
    else if (x.kind === "heave-to" && before?.kind === "steer" && before.sweeps === "run") return; // stopped there already
    else if (x.kind === "heave-to" && specs.length === 1) out.push({ kind: "sweeps", work: "stop" });
    else out.push(x);
  });
  return out;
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
