/**
 * Par: the master's own time for a trial. A copy of the world (with its own copy of the random
 * stream, so the player's game is untouched) is sailed by the master under the trial's sail
 * plan, from the same start, in the same wind. That is the normal way of sailing it; a trial may
 * have a smart way as well, which beats it (ways.ts, docs/design/the-smart-way.md).
 */
import { ropeOf } from "../orders/berths.ts";
import * as Maths from "../core/maths.ts";
import { comeTo } from "../orders/anchors.ts";
import { boardersAway, grapple } from "../orders/grapnels.ts";
import { belay, issueOrder } from "../orders/orders.ts";
import { createCaptain } from "../orders/captain.ts";
import { boatInPlace, boatName, boatVessel, hoistIn, hoistOut } from "../orders/boats.ts";
import { awayBoat, boatOfficerOf, recallBoat } from "../orders/boat-officer.ts";
import { atQuarters, beatToQuarters, clearedForAction } from "../orders/quarters.ts";
import { fireAsTheyBear, gunTarget } from "../orders/firing.ts";
import { gunsOf, runOut } from "../orders/guns.ts";
import { relativeBearing } from "../core/relative.ts";
import { knots } from "../core/units.ts";
import { cloneWorld, seedFor, stepWorld, type World, ours } from "../orders/world.ts";
import { Rng } from "../core/rng.ts";
import { LEAD_ASTERN, PENALTY_PER_TOUCH, type Exercise } from "./exercise.ts";

const LIMIT = 3 * 3600; // s

/**
 * A way of sailing a trial by the master (docs/design/the-smart-way.md): the captain's orders, given
 * at the start (`begin`) and looked at again after every step (`step`). The normal way sets par; a
 * smart way (ways.ts) must beat it.
 */
export interface Way {
  name: string;
  /** The idea, in a sentence a player could act on. */
  idea: string;
  begin(w: World): void;
  step?(w: World): void;
}

export interface Sailed { time: number | null; touches: number; hits: number | null; effective?: number | null; engage: { menOut: number; powderUsed: number } | null }

/**
 * The normal way: the trial's own sail plan and the plain orders for its kind. `carry`: the
 * standing order to carry all the sail she will bear, in place of the trial's sail plan.
 */
export function normalWay(ex: Exercise, opts: { carry?: boolean } = {}): Way {
  const sail = (w: World) => issueOrder(w, opts.carry ? { kind: "carry-sail" } : { kind: "make-sail", preset: w.exercise!.parSail });
  const way = (begin: (w: World) => void, step?: (w: World) => void): Way => ({
    name: "the normal way", idea: "The trial's own sail plan and the plain orders for it, as the master sails it for par.", begin, ...(step ? { step } : {}),
  });
  switch (ex.kind) {
    case "lead": return way(leadingOrders, leadingOrders); // he chooses his own sail to keep station; his orders are given as the exercise goes
    case "course": return way((w) => { sail(w); issueOrder(w, { kind: "sail-course" }); });
    case "board": return way((w) => {
      sail(w);
      issueOrder(w, { kind: "sail-course" }); // to the start line; then boardingOrders
      boardingOrders(w); // the drum beats at the start
    }, boardingOrders);
    case "mark": return way((w) => {
      sail(w);
      const mine = w.exercise!;
      if (mine.kind === "mark") issueOrder(w, { kind: "bring-to", target: mine.mark.target, name: mine.mark.target });
      markOrders(w);
    }, markOrders);
    case "engage": return way((w) => { sail(w); engageOrders(w); }, engageOrders);
    // The pilotage trial (the-coast.md, CS12): "make for" the berth, his way among the shoals; there, "come to".
    case "pilotage": return way((w) => {
      sail(w);
      const mine = w.exercise!;
      if (mine.kind === "pilotage") issueOrder(w, { kind: "make-for", target: mine.pilotage.berth.id, name: mine.pilotage.berth.name });
    }, pilotageOrders);
    default: return way((w) => {
      sail(w);
      const mine = w.exercise!;
      if (mine.kind === "station") issueOrder(w, { kind: "bring-to", target: mine.station.object, name: mine.station.object });
    });
  }
}

/**
 * Sail a trial by a way: a copy of the world (with its own copy of the random stream, so the
 * player's game is untouched) is sailed by the master alone, from the same start, in the same wind.
 */
export function sailBy(world: World, way: Way, again = 0): Sailed {
  if (!world.exercise) return { time: null, touches: 0, hits: null, engage: null };
  const w = cloneWorld(world);
  // Sailed again: the same start and wind, with fresh dice drawn by name (the world's own untouched).
  if (again > 0) {
    w.rng = new Rng(seedFor(world.rng, `par-again:${again}`));
    for (const v of w.ships) if (v.rng) v.rng = new Rng(seedFor(world.rng, `par-again:${again}:${v.id}`));
  }
  const ex = w.exercise!;
  w.officers.enabled = false; // the master sails it alone: nobody to notice for
  way.begin(w);
  let finished: number | null = null;
  for (const end = w.t + LIMIT; w.t < end; ) {
    let failed = false;
    for (const e of stepWorld(w)) {
      if (e.type === "Finished") finished = Number(e.data!.total);
      if (e.type === "ExerciseFailed") failed = true;
    }
    if (finished !== null || failed) break;
    way.step?.(w);
  }
  return {
    time: finished, touches: ex.kind === "lead" ? ex.progress.touches : ex.progress.penalties / PENALTY_PER_TOUCH,
    hits: ex.kind === "mark" && finished !== null ? ex.progress.hits : null,
    effective: ex.kind === "mark" && finished !== null ? ex.progress.effective : null,
    engage: ex.kind === "engage" && finished !== null ? { menOut: ex.progress.menOut, powderUsed: ex.progress.powderUsed } : null,
  };
}

/** How often the sham fight's par is fought again with fresh dice when the master's own fight is lost. */
export const PAR_TRIES = 5;

/**
 * Par: the master's own run by the normal way. In the sham fight a lucky ball may lose it, as it may
 * lose the player's (the user, 2026-12-08: "sometimes a lucky ball damages the rudder or takes a mast
 * and the superior ship loses"): it is then fought again with fresh dice, so that par is a winning
 * time by the doctrine.
 */
export function computePar(world: World): Sailed {
  const ex = world.exercise;
  if (!ex) return { time: null, touches: 0, hits: null, engage: null };
  let sailed = sailBy(world, normalWay(ex));
  for (let again = 1; ex.kind === "engage" && sailed.time === null && again < PAR_TRIES; again++) sailed = sailBy(world, normalWay(ex), again);
  return sailed;
}

/** The captain's part in the pilotage trial, as the master's run plays it: at the berth, "come to". */
export function pilotageOrders(w: World): void {
  const me = ours(w);
  if (me.crew.route || me.crew.moored || me.comingTo) return;
  comeTo(w, me, {});
}

/**
 * The captain's part at the mark, as the master and gunner's run plays it (called after each step):
 * beat to quarters at once; once cleared, run out the guns of her lee side, where the cask will lie
 * when she is hove to at her station; and when she lies hove to there, fire as they bear.
 */
export function markOrders(w: World): void {
  const ex = w.exercise;
  if (ex?.kind !== "mark" || ex.progress.finished) return;
  if (!atQuarters(w)) beatToQuarters(w);
  if (!clearedForAction(w)) return;
  const me = ours(w), st = gunsOf(me), target = gunTarget(w);
  if (!target) return;
  const wantOut = Object.values(st.state).some((s) => s.want === "run-out");
  if (!wantOut) {
    const windOn = relativeBearing(me.ship, { x: me.ship.x + Maths.sin((w.wind.meanDir * Math.PI) / 180), y: me.ship.y + Maths.cos((w.wind.meanDir * Math.PI) / 180) });
    runOut(w, windOn < 0 ? "starboard" : "larboard"); // the side away from the wind
  }
  const hove = me.crew.manoeuvre?.kind === "heave-to" && me.crew.manoeuvre.phase === "hove to";
  if (hove && !me.order && !st.fire) fireAsTheyBear(w);
}

/**
 * The captain's part in the sham fight, as the master and first lieutenant's fight plays it (called
 * after each step; gunnery.md, decision 4): beat to quarters at once; sail for the start line; once
 * across, the fight is theirs by the same coded tactics her captain uses (the-opposing-captain.md),
 * eager, firing into her hull, and taking no rumour on trust: they fight her as if her people were
 * smart at their guns, and so do not close where she could hurt them (believing her raw, the coded
 * captain closed and lost one fight in four).
 */
export function engageOrders(w: World): void {
  const ex = w.exercise, me = ours(w);
  if (ex?.kind !== "engage" || ex.progress.finished) return;
  if (!atQuarters(w)) beatToQuarters(w);
  if (!ex.progress.started) { if (!me.order) issueOrder(w, { kind: "sail-course" }); return; }
  if (me.officer?.kind !== "captain") {
    if (me.order?.spec.kind === "sail-course") belay(w);
    me.officer = createCaptain(ex.engage.enemy, { temperament: "eager", believes: "smart" });
  }
}

/** The master hoists a boat out with no more way on than this (m/s): half a knot. */
const HOIST_OUT_WAY = knots(0.5);

/**
 * The captain's part in following the boat, as the master's run plays it (called after each step):
 * heave to; hoist her out; when she lies manned alongside, send her away; when she has cast off,
 * keep station two cables astern of her (the signal midshipman answers her signals of himself);
 * when she lies to at the end of her course, recall her; when she is alongside again, hoist her in.
 */
export function leadingOrders(w: World): void {
  const ex = w.exercise;
  if (ex?.kind !== "lead" || ex.progress.finished || ex.progress.lost) return;
  const me = ours(w), id = ex.leading.boat, p = ex.progress;
  const stage = me.boats.boats[id]?.stage, boat = boatVessel(w, id), duty = boatOfficerOf(boat)?.duty;
  if (me.boats.work) return; // the hands are at the tackles
  if (stage === "stowed" || stage === "cleared away") { // cleared away by the captain's foresight (T43)
    if (p.started) return;
    const hove = me.crew.manoeuvre?.kind === "heave-to" && me.crew.manoeuvre.phase === "hove to";
    if (hove && Math.abs(me.ship.u) <= HOIST_OUT_WAY) hoistOut(w, id); // with way on she might be stove
    else if (!me.order && !me.crew.manoeuvre) issueOrder(w, { kind: "heave-to" });
    return;
  }
  if (stage !== "afloat" || !boat) return;
  if (!boat.officer) {
    if (p.awayT === null) awayBoat(w, id);
    else if (boatInPlace(w, id)) hoistIn(w, id);
  } else if (duty === "leading") {
    const keeping = me.crew.station || me.order?.spec.kind === "keep-station" || me.sailOrder?.spec.kind === "keep-station";
    if (!keeping && !ropeOf(me, id)) issueOrder(w, { kind: "keep-station", target: id, name: `the ${boatName(me.cls, id)}`, mode: "station", at: { astern: LEAD_ASTERN } });
  } else if (duty === "lying-to") {
    // She lies to at the end of her course: heave to where we are, and when the ship is hove to, recall her. A boat
    // cannot come alongside a ship with way on her (recalled sooner she stands off, and has run foul of the bow
    // coming in again), and a ship still keeping station on the boat would follow her about as she came back.
    // (Found: left to work up to his station first, the master sometimes passed it wide, with too little way on
    // to turn back for it.) The recall is hoisted once: asked again, nothing more goes up.
    const heaving = me.crew.manoeuvre?.kind === "heave-to";
    if (!heaving && me.order?.spec.kind !== "heave-to") issueOrder(w, { kind: "heave-to" });
    else if (heaving && me.crew.manoeuvre!.phase === "hove to") recallBoat(w, id);
  }
}

/**
 * The captain's part in boarding the hoy, as the master's run plays it (called after each step):
 * beat to quarters at once (docs/design/quarters.md); once she is across the start line, lay her
 * aboard; when he reports her alongside, grapple; if the lines part, grapple again; when she is
 * fast, boarders away, as soon as she is cleared for action.
 */
export function boardingOrders(w: World): void {
  const ex = w.exercise;
  if (ex?.kind === "board" && !ex.progress.taken && !atQuarters(w)) beatToQuarters(w);
  if (ex?.kind !== "board" || !ex.progress.started || ex.progress.taken) return;
  const inHand = ours(w).crew.task;
  const task = inHand?.kind === "alongside" ? inHand : null;
  const g = w.grapple;
  if (g?.phase === "fast") boardersAway(w);
  else if (g) return;
  else if (task?.reported) grapple(w);
  else if (!task && !ours(w).order) issueOrder(w, { kind: "lay-aboard", target: ex.boarding.vessel, name: ex.boarding.vessel });
}
