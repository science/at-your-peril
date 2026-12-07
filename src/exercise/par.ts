/**
 * Par: the master's own time for a trial. A copy of the world (with its own copy of the random
 * stream, so the player's game is untouched) is sailed by the master under the trial's sail
 * plan, from the same start, in the same wind.
 */
import { boardersAway, grapple } from "../orders/grapnels.ts";
import { issueOrder } from "../orders/orders.ts";
import { boatInPlace, boatName, boatVessel, hoistIn, hoistOut } from "../orders/boats.ts";
import { awayBoat, recallBoat } from "../orders/boat-officer.ts";
import { atQuarters, beatToQuarters } from "../orders/quarters.ts";
import { knots } from "../core/units.ts";
import { cloneWorld, stepWorld, type World, ours } from "../orders/world.ts";
import { LEAD_ASTERN, PENALTY_PER_TOUCH } from "./exercise.ts";

const LIMIT = 3 * 3600; // s

export function computePar(world: World): { time: number | null; touches: number } {
  const ex0 = world.exercise;
  if (!ex0) return { time: null, touches: 0 };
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
  }
  return { time: finished, touches: ex.kind === "lead" ? ex.progress.touches : ex.progress.penalties / PENALTY_PER_TOUCH };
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
  const stage = me.boats.boats[id]?.stage, boat = boatVessel(w, id), duty = boat?.officer?.duty;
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
  } else if (duty === "lying-to") recallBoat(w, id); // hoisted once: asked again, nothing more goes up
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
