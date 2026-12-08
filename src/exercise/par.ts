/**
 * Par: the master's own time for a trial. A copy of the world (with its own copy of the random
 * stream, so the player's game is untouched) is sailed by the master under the trial's sail
 * plan, from the same start, in the same wind.
 */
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
import { cloneWorld, stepWorld, type World, ours } from "../orders/world.ts";
import { LEAD_ASTERN, PENALTY_PER_TOUCH } from "./exercise.ts";

const LIMIT = 3 * 3600; // s

export function computePar(world: World): { time: number | null; touches: number; hits: number | null; engage: { menOut: number; powderUsed: number } | null } {
  const ex0 = world.exercise;
  if (!ex0) return { time: null, touches: 0, hits: null, engage: null };
  const w = cloneWorld(world);
  const ex = w.exercise!;
  w.officers.enabled = false; // the master sails it alone: nobody to notice for
  if (ex.kind === "lead") leadingOrders(w); // he chooses his own sail to keep station
  else issueOrder(w, { kind: "make-sail", preset: ex.parSail });
  if (ex.kind === "lead") { /* his orders are given as the exercise goes */ }
  else if (ex.kind === "course") issueOrder(w, { kind: "sail-course" });
  else if (ex.kind === "board") {
    issueOrder(w, { kind: "sail-course" }); // to the start line; then boardingOrders
    boardingOrders(w); // the drum beats at the start
  }
  else if (ex.kind === "mark") {
    issueOrder(w, { kind: "bring-to", target: ex.mark.target, name: ex.mark.target });
    markOrders(w);
  }
  else if (ex.kind === "engage") engageOrders(w);
  else issueOrder(w, { kind: "bring-to", target: ex.station.object, name: ex.station.object });
  let finished: number | null = null;
  for (const end = w.t + LIMIT; w.t < end; ) {
    let failed = false;
    for (const e of stepWorld(w)) {
      if (e.type === "Finished") finished = Number(e.data!.total);
      if (e.type === "ExerciseFailed") failed = true;
    }
    if (finished !== null || failed) break;
    if (ex.kind === "board") boardingOrders(w);
    if (ex.kind === "lead") leadingOrders(w);
    if (ex.kind === "mark") markOrders(w);
    if (ex.kind === "engage") engageOrders(w);
  }
  return {
    time: finished, touches: ex.kind === "lead" ? ex.progress.touches : ex.progress.penalties / PENALTY_PER_TOUCH,
    hits: ex.kind === "mark" && finished !== null ? ex.progress.hits : null,
    engage: ex.kind === "engage" && finished !== null ? { menOut: ex.progress.menOut, powderUsed: ex.progress.powderUsed } : null,
  };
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
    const windOn = relativeBearing(me.ship, { x: me.ship.x + Math.sin((w.wind.meanDir * Math.PI) / 180), y: me.ship.y + Math.cos((w.wind.meanDir * Math.PI) / 180) });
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
  if (stage === "stowed") {
    if (p.started) return;
    const hove = me.crew.manoeuvre?.kind === "heave-to" && me.crew.manoeuvre.phase === "hove to";
    if (hove && Math.abs(me.ship.u) <= HOIST_OUT_WAY) hoistOut(w, id); // with way on she might be stove
    else if (!me.order && !me.crew.manoeuvre) issueOrder(w, { kind: "heave-to" });
    return;
  }
  if (stage !== "afloat" || !boat) return;
  if (!boat.officer) {
    if (p.awayT === null) awayBoat(w, id);
    else if (boatInPlace(w) === id) hoistIn(w, id);
  } else if (duty === "leading") {
    const keeping = me.crew.station || me.order?.spec.kind === "keep-station" || me.sailOrder?.spec.kind === "keep-station";
    if (!keeping && me.boatRope?.vessel !== id) issueOrder(w, { kind: "keep-station", target: id, name: `the ${boatName(me.cls, id)}`, mode: "station", at: { astern: LEAD_ASTERN } });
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
