/**
 * The desk between the opposing captain and whoever answers for him (the-opposing-captain.md,
 * P4): Jev, and Claude when Jev is unsure (`src/command/captain-mind.ts`), or a stub in tests.
 *
 * - When a decision is raised in the world, the desk sends it at once. The answer comes back some
 *   wall time later and is put on the decision while it is still pending.
 * - If it falls due first, the clock waits (`Clock.waiting`): game time stands still, so history
 *   never depends on how fast the answer came. While it waits on Claude, the console says so.
 * - Each answer is written to the command log at the game time it arrived, so a replay puts the
 *   same answer on the same decision and calls nothing.
 * - No answer (a fault, or "none of these fits"): the decision is marked so, and the coded rules
 *   take it when it falls due.
 */
import { answerDecision, awaitingAnswer, openDecisions, type Answer, type Captain, type Decision } from "../orders/captain.ts";
import type { Vessel, World } from "../orders/world.ts";

export interface CaptainRequest {
  world: World;
  vessel: Vessel;
  captain: Captain;
  decision: Decision;
}

/** Whoever answers for a captain. `escalating` is called when the question goes on to Claude. */
export interface CaptainMind {
  decide(req: CaptainRequest, notify: { escalating(): void }): Promise<Answer | null>;
}

/** An answer as the command log keeps it. */
export interface DecisionEntry { vessel: string; id: number; answer: Answer }

/** The console's line while the clock waits on Claude (decisions.md, 2026-12-07: a stopgap until the UX is redone). */
export const WAITING_ALERT = "[System alert: game paused, waiting for advanced AI decision-making]";

export interface Desk {
  mind: CaptainMind;
  /** Decisions sent and not yet answered, by vessel and id: whether gone on to Claude. */
  asked: Map<string, { claude: boolean }>;
  /** The decisions the alert has been given for. */
  alerted: Set<string>;
  /** Called with each answer as it is put on its decision, and the game time it arrived. */
  onAnswer: (t: number, entry: DecisionEntry) => void;
}

const keyOf = (vessel: string, id: number) => `${vessel}#${id}`;

export function createDesk(mind: CaptainMind, onAnswer: Desk["onAnswer"] = () => {}): Desk {
  return { mind, asked: new Map(), alerted: new Set(), onAnswer };
}

/** Send every decision raised and not yet sent. */
export function poll(desk: Desk, world: World): void {
  for (const { vessel, captain, decision } of openDecisions(world)) {
    const key = keyOf(vessel.id, decision.id);
    if (desk.asked.has(key)) continue;
    const state = { claude: false };
    desk.asked.set(key, state);
    const settle = (a: Answer | null) => {
      desk.asked.delete(key);
      const answer: Answer = a ?? { probs: {}, by: "rules" };
      if (answerDecision(world, vessel.id, decision.id, answer)) desk.onAnswer(world.t, { vessel: vessel.id, id: decision.id, answer });
    };
    desk.mind.decide({ world, vessel, captain, decision: structuredClone(decision) }, { escalating: () => { state.claude = true; } })
      .then(settle, () => settle(null));
  }
}

/** Whether game time must stand still: a decision due within the step, its answer not yet come. */
export function deskWaiting(desk: Desk, world: World): boolean {
  poll(desk, world);
  return awaitingAnswer(world) !== null;
}

/** The alert to print once, if the clock is waiting on a question gone on to Claude. */
export function waitingAlert(desk: Desk, world: World): string | null {
  const d = awaitingAnswer(world);
  if (!d) return null;
  for (const [key, st] of desk.asked) {
    if (!st.claude || desk.alerted.has(key) || !key.endsWith(`#${d.id}`)) continue;
    desk.alerted.add(key);
    return WAITING_ALERT;
  }
  return null;
}
