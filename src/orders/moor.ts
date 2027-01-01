/**
 * Moored with her head out (T273; docs/design/anchoring.md, "One order for all of it"): brought to, the anchor let go, the sail taken in, the sweeps got out and
 * her head turned by them to the heading named, one after another with no more said. It took the user four orders, given in the right order (2026-12-28).
 *
 * The coming to is `comeTo` (anchors.ts), as for any anchor; what follows is an aim in hand (kept.ts, "moor"), seen done here. The sweeps are begun on as she
 * comes to, so that they are out soon after the anchor is down. Another order at any stage stops it there: a course or the sweeps laid in, once she is at
 * anchor; anything that takes her elsewhere, before.
 *
 * After each of the separate orders, when the next is plainly wanted, he asks: here, sail left on her at her anchor (`sailAtAnchorChecks`); her head turned out,
 * as she is weighed, turn-first.ts; letting go when she is rounded up, round-up.ts (`letGoChecks`).
 */
import { depthAt } from "../coast/coast.ts";
import { norm180 } from "../core/angles.ts";
import type { AnchorId } from "../ship/ground-tackle.ts";
import { isSet } from "../ship/ship.ts";
import { comeTo, serviceNow, stopHeaving, tackleOf, veerTo, weighingNow, type ComeToAnswer } from "./anchors.ts";
import { noticed } from "./findings.ts";
import { aimAbout, ANCHORS, dropAim, keepAim, type KeptAim } from "./kept.ts";
import type { Seen } from "./officers.ts";
import { issueOrder } from "./orders.ts";
import { enforce } from "./rulings.ts";
import { lieOnOars, orderSweeps, sweepsOut, sweepsPulling } from "./sweeps.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Her head within this of the heading (deg), so long (s), she is there. */
export const THERE = 11.25;
const ROUND_FOR = 60;
/** The sweeps out and her head brought no nearer by so much (deg) in so long (s), he says that they cannot bring it further: sooner with it nearly round, within `NEARLY` (deg). ESTIMATES. */
const NEARER = 3, TRIES = 300, NEARLY = 33.75, NEARLY_TRIES = 180;
/** Sail on her at her anchor, he waits so long for the captain's word (s). ESTIMATE. */
const SAIL_WAITS = 20;

const atAnchor = (v: Vessel): boolean => tackleOf(v).some((a) => a.where === "down" && !a.lead);

/** Her head being seen to by the one order: nobody asks about the sail or the sweeps meanwhile. */
export const mooring = (world: World): KeptAim | undefined => { const a = aimAbout(world, ANCHORS); return a?.want === "moor" ? a : undefined; };

/** The order given. At anchor already, there is only the rest of it to do. */
export function moorHer(world: World, heading: number, anchor?: AnchorId): ComeToAnswer | { ok: false; why: "no sweeps" } {
  const v = ours(world);
  if (!v.cls.sweeps) return { ok: false, why: "no sweeps" };
  const r: ComeToAnswer = atAnchor(v) || v.comingTo ? { ok: true } : comeTo(world, v, anchor ? { anchor } : {});
  // Being weighed: that is left off, and the cable veered to what holds her.
  if (r.ok && atAnchor(v) && weighingNow(v)) {
    stopHeaving(v);
    for (const a of tackleOf(v)) if (a.where === "down" && !a.lead) veerTo(world, v, a.id, serviceNow(world) * depthAt(world, v.ship));
  }
  if (r.ok) keepAim(world, { about: ANCHORS, want: "moor", heading, owner: "master" });
  return r;
}

/**
 * Her head ordered round at her anchor with the sweeps out: an aim, as mooring her is, so that he says when it is done, or that the cable will not let it be. She lay two hours
 * under forty-eight men with her head three to five points short of north by west, and nobody said a word of it (a newcomer's play, 2026-12-28).
 */
export function keepTurning(world: World, heading: number): void {
  const a = aimAbout(world, ANCHORS);
  if (a && (a.want !== "moor" || a.heading === heading)) return;
  Object.assign(keepAim(world, { about: ANCHORS, want: "moor", heading, sweeps: true, turnOnly: true, owner: "master" }), { turning: world.t, nearest: 360 });
}

/** Each step (seeing-done.ts). */
export function moorAim(world: World, aim: KeptAim): GameEvent[] {
  const v = ours(world), helm = v.crew.helm.order;
  const say = (type: string, data: Record<string, unknown>): GameEvent[] => { dropAim(world, ANCHORS); return [{ t: world.t, type, significance: 2, data: { role: "master", ...data } }]; };
  if (v.ship.aground) { dropAim(world, ANCHORS); return []; }
  const down = atAnchor(v);
  // Weighed again, or her cable slipped: that is what she is about now.
  if (tackleOf(v).some((a) => a.where === "down" && ((a.work?.kind === "heave" && a.work.weigh) || a.work?.kind === "slip"))) { dropAim(world, ANCHORS); return []; }
  // Given up before the anchor was let go, or weighed again since: he has said so himself.
  if (!down && !v.comingTo && !v.anchorThere) { dropAim(world, ANCHORS); return []; }
  if (!sweepsOut(v)) {
    // Laid in by the captain's order: the rest is left.
    if (aim.sweeps) return say("MooringLeft", {});
    // Her helm down, or hove to: she is coming to, and they are out by the time she has done.
    const comes = down || v.order?.up?.down !== undefined || v.crew.manoeuvre?.kind === "heave-to";
    if (!comes) return [];
    const said = orderSweeps(world, v, "out");
    enforce(world, v);
    if (!sweepsOut(v)) return down ? say("MooringLeft", { why: said.master }) : [];
    aim.sweeps = true;
    if (!down) lieOnOars(v);
    return [];
  }
  aim.sweeps = true;
  if (!down) return [];
  if (!aim.turning) {
    Object.assign(aim, { turning: world.t, moved: world.t, nearest: 360 });
    issueOrder(world, { kind: "steer", heading: aim.heading! }, v);
    return [];
  }
  // Another course for her head: it is the captain's, and an aim of its own (`keepTurning`).
  if (helm.kind !== "course" || Math.abs(norm180(helm.heading - aim.heading!)) > 1) { dropAim(world, ANCHORS); return []; }
  if (!sweepsPulling(world, v)) { aim.turning = world.t; aim.moved = world.t; return []; }
  const off = Math.abs(norm180(v.ship.heading - aim.heading!));
  if (off > THERE) aim.moved = world.t;
  if (off < (aim.nearest ?? 360) - NEARER) { aim.nearest = off; aim.turning = world.t; }
  const told = { heading: v.ship.heading, to: aim.heading, ...(aim.turnOnly ? { only: true } : {}) };
  if (world.t - aim.moved >= ROUND_FOR) return say("HeadTurned", told);
  return world.t - aim.turning >= (aim.nearest! <= NEARLY ? NEARLY_TRIES : TRIES) && off > THERE ? say("HeadTurned", { ...told, short: true }) : [];
}

/** At anchor with sail set, and no order about it since the anchor went: he asks whether to take it in. */
export function sailAtAnchorChecks(world: World): Seen[] {
  const v = ours(world), a = tackleOf(v).find((x) => x.where === "down" && !x.lead);
  if (!a || v.ship.aground || v.comingTo || v.layingBack || mooring(world) || a.work?.kind === "heave" || a.work?.kind === "slip" || aimAbout(world, ANCHORS)) return [];
  if (!Object.values(v.ship.sails).some(isSet) || !v.cls.presets["bare poles"] || a.letGoAt === undefined || (world.officers.captainSailAt ?? -Infinity) >= a.letGoAt) return [];
  // The hands are at it already: coming off her, by his own work (anchors.ts) or the captain's.
  if (v.crew.sails.plan !== null && v.crew.sails.target === "bare poles") return [];
  return [noticed("sail-at-anchor", { due: a.letGoAt + SAIL_WAITS, matter: String(Math.round(a.letGoAt)), facts: {}, proposal: { kind: "make-sail", preset: "bare poles" } })];
}
