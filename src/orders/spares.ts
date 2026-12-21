/**
 * Spare sails in the game (docs/design/balance-and-spares.md, S2 to S6): a split sail shifted for
 * the spare in the locker, by the captain's order or the master's own, and the sailmaker's work.
 *
 * - With the sails his and the ship not at quarters, the master has a split sail shifted of himself
 *   and says so: the topmen and the watch on deck have nothing better to do.
 * - At quarters, or with the sails the captain's, he asks first (the finding `spare-wanted`), for
 *   the topmen of that mast come off the sails for a quarter of an hour.
 * - Other ships' crews shift what they can, at once, when not at quarters, and at quarters when no enemy
 *   presses them (pressing.ts). A merchant carries no spares.
 *
 * A new sail is set when bent if it was drawing when it split, or if the plan in hand wants it; for ours, not when the
 * captain has named a plan since that leaves it out (T160: the plan is the master's ceiling).
 */
import { createBending, menToBend, orderBend, orderRouse, orderStorm, orderStrike, stepBending, sparesOf, type BendRefusal } from "../crew/bending.ts";
import { stormPlaces } from "../ship/storm.ts";
import { orderSailWork, presetTarget, sailsInHand } from "../crew/sail-handling.ts";
import { toKnots } from "../core/units.ts";
import { conOf } from "./con.ts";
import { untold } from "./damage.ts";
import { sailCeiling } from "./judgement.ts";
import { atQuarters } from "./quarters.ts";
import { pressing } from "./pressing.ts";
import { drawParty, releaseParty } from "./parties.ts";
import { refitting } from "./rig-work.ts";
import type { Env } from "../sailing/step.ts";
import type { GameEvent, Vessel, World } from "./world.ts";

/** The sails split that could be shifted: not lost, not already in hand. */
export function splitSails(v: Vessel): string[] {
  return v.cls.sails.filter((s) => {
    const st = v.ship.sails[s.id]!;
    return st.split && !st.lost && !v.crew.bending?.jobs.some((j) => j.sail === s.id);
  }).map((s) => s.id);
}

/** Split sails with a spare in the locker, not yet in hand. */
export function shiftable(v: Vessel): string[] {
  return splitSails(v).filter((id) => sparesOf(v.cls, v.ship, id) > 0);
}

/** Whether the new sail is to be set when bent: it was drawing when it split, or the plan in hand wants it. */
function wantSet(v: Vessel, id: string): boolean {
  const st = v.ship.sails[id]!;
  if (st.stage === "flying" || st.stage === "set") return true;
  const plan = v.crew.sails.plan?.[id] ?? (v.crew.sails.target ? presetTarget(v.cls, v.crew.sails.target)[id] : undefined);
  if (plan) return plan.stage === "set";
  const o = v.sailOrder?.spec;
  return o?.kind === "make-sail" ? presetTarget(v.cls, o.preset)[id]?.stage === "set" : false;
}

/** A square sail or studding sail the master's ceiling leaves out (T160); he works the fore-and-aft sails freely. */
function aboveCeiling(world: World, v: Vessel, id: string): boolean {
  const c = sailCeiling(world, v), s = v.cls.sails.find((x) => x.id === id);
  return !!c && !!s && (s.kind !== "fore-aft" || !!s.studding) && c.allowed[id] === undefined;
}

export interface BendResult { sail: string; refused: BendRefusal | null }

/** Shift these sails (every split one if none named) for their spares. */
export function bendSails(world: World, v: Vessel, ids?: string[]): BendResult[] {
  const which = ids ?? splitSails(v);
  const windKn = toKnots(world.wind.meanSpeed);
  const b = (v.crew.bending ??= createBending());
  return (b.last = which.map((sail) => {
    const refused = orderBend(b, v.ship, v.cls, sail, windKn, wantSet(v, sail), refitting(v));
    // The topmen of her mast and hands at the tackle: at quarters they come off the sail trimmers; not at quarters the watch does it.
    if (!refused) { const spec = v.cls.sails.find((s) => s.id === sail)!; drawParty(world, v, partyId(sail), menToBend(spec, v.cls), `topmen-of:${spec.mast}`); }
    return { sail, refused };
  }));
}

const partyId = (sail: string) => `bend:${sail}`;

/**
 * "Bend the storm canvas" (C8; the user's answer to Q5): storm canvas bent in each of its places, or the
 * ordinary canvas again; each by the topmen of its mast, as a split sail is shifted.
 */
export function bendStorm(world: World, v: Vessel, storm: boolean): BendResult[] {
  const windKn = toKnots(world.wind.meanSpeed);
  const b = (v.crew.bending ??= createBending());
  return (b.last = stormPlaces(v.cls).map((sail) => {
    const refused = orderStorm(b, v.ship, v.cls, sail, windKn, storm, wantSet(v, sail));
    if (!refused) { const spec = v.cls.sails.find((s) => s.id === sail)!; drawParty(world, v, partyId(sail), menToBend(spec, v.cls), `topmen-of:${spec.mast}`); }
    return { sail, refused };
  }));
}

/** Hands to rouse up one spare topsail from the sail room and sway it into the top (ESTIMATE). */
export const MEN_TO_ROUSE = 6;
const ROUSE_PARTY = "rouse-spares";

/**
 * "Get the spare topsails up" (C5; the user's answer to Q13): every topsail's spare still in the sail room
 * roused up into its top, ready to bend. At quarters the hands come off the sail trimmers; not at quarters
 * the watch does it. Returns the sails sent for.
 */
export function rouseSpares(world: World, v: Vessel): string[] {
  const b = (v.crew.bending ??= createBending());
  const ids = orderRouse(b, v.ship, v.cls, toKnots(world.wind.meanSpeed));
  b.roused = ids;
  if (ids.length) { releaseParty(v, STRIKE_PARTY); drawParty(world, v, ROUSE_PARTY, MEN_TO_ROUSE * ids.length, "trimmers"); }
  return ids;
}

const STRIKE_PARTY = "strike-spares";

/**
 * "Strike the spare topsails below" (T33): every spare topsail in the tops, or on its way up, struck down into
 * the sail room by a party of the watch (off the sail trimmers at quarters), as many hands as got them up.
 * Returns the sails sent down.
 */
export function strikeSpares(world: World, v: Vessel): string[] {
  const b = (v.crew.bending ??= createBending());
  const ids = orderStrike(b, v.ship, v.cls, toKnots(world.wind.meanSpeed));
  b.struck = ids;
  if (ids.length) { releaseParty(v, ROUSE_PARTY); drawParty(world, v, STRIKE_PARTY, MEN_TO_ROUSE * ids.length, "trimmers"); }
  return ids;
}

/** Step the work on spare sails for one ship; events only for ours. */
export function keepSpares(world: World, v: Vessel, env: Env, dt: number): GameEvent[] {
  if (v.crew.boat) return [];
  // A merchant carries no spare canvas (C2, the user's answer to Q9).
  if (!v.ship.locker && world.convoy?.vessels.some((x) => x.id === v.id && x.role === "merchant")) v.ship.locker = Object.fromEntries(v.cls.sails.map((s) => [s.id, 0]));
  const mine = v === world.ships[0];
  const out: GameEvent[] = [];
  // Ours bends no sail he has not yet reported shot away (T81), as he offers none (officers.ts, spareChecks).
  const free = shiftable(v).filter((id) => !mine || !untold(v, (f) => f.what === "sail" && f.sail === id));
  // Not at quarters: at quarters our master asks first. Another ship's crew bends at quarters only when no
  // enemy presses her, by her captain's judgement (balance-and-spares.md, C4; the user's answer to Q10).
  const may = mine ? !atQuarters(world, v) && conOf(world, v).sails === "master" : !atQuarters(world, v) || !pressing(world, v);
  if (free.length && may) {
    for (const r of bendSails(world, v, free)) {
      if (mine && !r.refused) out.push({ t: world.t, type: "SailShifting", significance: 1, data: { role: "master", sail: r.sail, own: true } });
    }
  }
  const b = v.crew.bending;
  if (!b) return out;
  const events = stepBending(b, v.ship, v.cls, dt);
  // A party whose sail is bent, or carried away meanwhile, goes back to its stations.
  for (const p of [...(v.parties ?? [])]) if (p.id.startsWith("bend:") && !b.jobs.some((j) => partyId(j.sail) === p.id)) releaseParty(v, p.id);
  // The spare topsails up: the hands go back, and the first lieutenant says so when the last is in its top.
  if (!b.rousing?.length && v.parties?.some((p) => p.id === ROUSE_PARTY)) {
    releaseParty(v, ROUSE_PARTY);
    if (mine && events.some((e) => e.type === "SpareRoused")) out.push({ t: world.t, type: "SparesRoused", significance: 1, data: { role: "first-lieutenant" } });
  }
  if (!b.striking?.length && v.parties?.some((p) => p.id === STRIKE_PARTY)) {
    releaseParty(v, STRIKE_PARTY);
    if (mine && events.some((e) => e.type === "SpareStruck")) out.push({ t: world.t, type: "SparesStruck", significance: 1, data: { role: "first-lieutenant" } });
  }
  for (const e of events) {
    if (e.type === "SpareRoused" || e.type === "SpareStruck") continue;
    if (e.type === "SailBent" && e.set && aboveCeiling(world, v, e.sail)) e.set = false;
    if (e.type === "SailBent" && e.set) {
      const target = sailsInHand(v.crew.sails, v.ship, v.cls);
      target[e.sail] = { stage: "set", reef: v.ship.sails[e.sail]!.reef };
      orderSailWork(v.crew.sails, v.ship, v.cls, target, toKnots(env.wind.speed), v.crew.sails.target);
    }
    if (mine) out.push({ t: world.t, type: e.type, significance: 1, data: { role: e.type === "SailBent" ? "master" : "sailmaker", sail: e.sail, set: !!e.set, ...(e.storm !== undefined ? { storm: e.storm } : {}) } });
  }
  return out;
}
