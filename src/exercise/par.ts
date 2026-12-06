/**
 * Par: the master's own time for a trial. A copy of the world (with its own copy of the random
 * stream, so the player's game is untouched) is sailed by the master under the trial's sail
 * plan, from the same start, in the same wind.
 */
import { boardersAway, grapple } from "../orders/grapnels.ts";
import { issueOrder } from "../orders/orders.ts";
import { atQuarters, beatToQuarters } from "../orders/quarters.ts";
import { cloneWorld, stepWorld, type World, ours } from "../orders/world.ts";
import { PENALTY_PER_TOUCH } from "./exercise.ts";

const LIMIT = 3 * 3600; // s

export function computePar(world: World): { time: number | null; touches: number } {
  const ex0 = world.exercise;
  if (!ex0) return { time: null, touches: 0 };
  const w = cloneWorld(world);
  const ex = w.exercise!;
  w.officers.enabled = false; // the master sails it alone: nobody to notice for
  issueOrder(w, { kind: "make-sail", preset: ex.parSail });
  if (ex.kind === "course") issueOrder(w, { kind: "sail-course" });
  else if (ex.kind === "board") {
    issueOrder(w, { kind: "sail-course" }); // to the start line; then boardingOrders
    boardingOrders(w); // the drum beats at the start
  }
  else issueOrder(w, { kind: "bring-to", target: ex.station.object, name: ex.station.object });
  let finished: number | null = null;
  for (const end = w.t + LIMIT; w.t < end; ) {
    for (const e of stepWorld(w)) if (e.type === "Finished") finished = Number(e.data!.total);
    if (finished !== null) break;
    if (ex.kind === "board") boardingOrders(w);
  }
  return { time: finished, touches: ex.progress.penalties / PENALTY_PER_TOUCH };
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
