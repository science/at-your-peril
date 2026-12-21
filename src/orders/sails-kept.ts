/**
 * T160 (the user's UAT, 2026-12-20): a sail plan the captain names is the master's to keep. The plan is a ceiling: he
 * carries what serves her point of sail and the wind under it, as under "all she'll bear", and never more. A course,
 * topgallant, royal or studding sail taken in while he keeps the sails narrows the ceiling (fighting sail is the courses
 * hauled up and the topgallants taken in); any other single sail ordered is the captain's hand on it, and the master
 * leaves it as ordered. With the sails the captain's, the courses hauled up are a plan named too ("up courses", and
 * fighting sail, which is read as the courses hauled up and the topgallants taken in), and the master takes the sails
 * under it; any other sail ordered singly leaves them the captain's, as before.
 */
import { ceilingOf, type SailCeiling } from "./judgement.ts";
import { fightingCourses } from "./fighting-sail.ts";
import { sailsInHand } from "../crew/sail-handling.ts";
import type { ShipClass } from "../ship/types.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The captain names a plan: it is the master's ceiling, and every sail he held singly is the master's again. */
export function planNamed(world: World, v: Vessel, preset: string): void {
  if (v !== ours(world)) return;
  world.officers.carrying = { judgedAt: world.t, ceiling: ceilingOf(v.cls, preset), plan: preset };
}

/** The sails that narrow the ceiling when taken in: the courses, and the light sails above the topsails. */
function narrows(cls: ShipClass, id: string): boolean {
  const s = cls.sails.find((x) => x.id === id);
  return !!s && (s.studding === true || fightingCourses(cls).includes(id) || /topgallant|royal/.test(id));
}

/**
 * The captain orders sails singly (handle-sail), before the order is carried out. While the master keeps the sails,
 * taking in a course or a light sail narrows his ceiling, and any other is the captain's: he leaves it as ordered. With
 * the sails the captain's, hauling up the last of the courses gives the master the sails under what she has left.
 */
export function sailsOrdered(world: World, v: Vessel, spec: Extract<OrderSpec, { kind: "handle-sail" }>): void {
  if (v !== ours(world)) return;
  const c = world.officers.carrying;
  const carrying = v.sailOrder?.spec.kind === "carry-sail" && v.sailOrder.status === "active";
  const taking = spec.work === "clew-up" || spec.work === "furl";
  const narrowed = taking ? spec.sails.filter((id) => narrows(v.cls, id)) : [];
  const courses = fightingCourses(v.cls);
  const base: SailCeiling = c?.ceiling ?? (carrying ? allSail(v.cls) : inHand(v));
  const allowed = { ...base.allowed };
  for (const id of narrowed) delete allowed[id];
  const coursesUp = courses.length > 0 && courses.some((id) => narrowed.includes(id)) && courses.every((id) => allowed[id] === undefined);
  if (!c?.ceiling && !carrying && !coursesUp) return; // the captain has the sails, and keeps them
  const held = (c?.held ?? []).filter((id) => !narrowed.includes(id));
  for (const id of spec.sails) if (!narrowed.includes(id) && !held.includes(id)) held.push(id);
  const name = narrowed.length && courses.length && courses.every((id) => allowed[id] === undefined) ? "fighting sail" : base.name;
  world.officers.carrying = { judgedAt: world.t, ceiling: { name, allowed }, ...(c?.plan ? { plan: c.plan } : {}), ...(held.length ? { held } : {}) };
}

/** The sails the captain holds singly, which the master leaves as ordered. */
export function heldSails(world: World): string[] {
  return world.officers.carrying?.ceiling ? world.officers.carrying.held ?? [] : [];
}

/** Every sail, unreefed: "all she'll bear" as a ceiling. */
function allSail(cls: ShipClass): SailCeiling {
  return { name: "all sail", allowed: Object.fromEntries(cls.sails.map((s) => [s.id, 0])) };
}

/** The sails she carries or is making, as a ceiling: no more than she has. */
function inHand(v: Vessel): SailCeiling {
  const plan = sailsInHand(v.crew.sails, v.ship, v.cls), allowed: Record<string, number> = {};
  for (const s of v.cls.sails) if (plan[s.id]?.stage === "set") allowed[s.id] = plan[s.id]!.reef;
  return { name: "the sail she has", allowed };
}
