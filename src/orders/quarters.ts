/**
 * Quarters (docs/design/quarters.md). "Beat to quarters": the drum beats, every man goes to his
 * station at once, and the ship clears for action, which takes time: the bulkheads struck, the
 * boarders armed and mustered. Ten minutes for now; when the ship's company comes
 * (ships-company.md) it will depend on the crew. "Beat the retreat" stands her down.
 *
 * Being at quarters is the gate the officers' noticing turns on: in action, the vessel engaged is
 * meant to be close.
 */
import type { GameEvent, World } from "./world.ts";

/** How long she takes to clear for action (s). Fixed until the ship's company comes. */
export const CLEAR_FOR_ACTION = 600;

export interface Quarters {
  /** When the drum beat, and when she will be cleared for action (s). */
  since: number;
  readyAt: number;
  /** Whether the clearing has been reported. */
  reported?: boolean;
}

export type QuartersAnswer = { ok: true; seconds?: number } | { ok: false; why: "at quarters" | "not at quarters" | "boarders across" };

export function atQuarters(world: World): boolean {
  return !!world.quarters;
}

export function clearedForAction(world: World): boolean {
  return !!world.quarters && world.t >= world.quarters.readyAt - 1e-9;
}

/** Seconds still to clear for action: 0 when cleared, or when she is not at quarters. */
export function clearingLeft(world: World): number {
  return world.quarters ? Math.max(0, world.quarters.readyAt - world.t) : 0;
}

/**
 * What she is engaging, at quarters: for now the quarry of the boarding in hand, until she is taken,
 * or the mark at the great guns, until the last shot falls (gunnery.md, D6). In milestone 2, the
 * enemy. Null when not at quarters.
 */
export function engaged(world: World): string | null {
  if (!world.quarters) return null;
  const ex = world.exercise;
  if (ex?.kind === "mark" && !ex.progress.finished) return ex.mark.target; // the mark is engaged until the last shot falls
  return ex?.kind === "board" && !ex.progress.taken ? ex.boarding.vessel : null;
}

/** "Beat to quarters": at once, and how long until she is cleared for action. */
export function beatToQuarters(world: World): QuartersAnswer {
  if (world.quarters) return { ok: false, why: "at quarters" };
  world.quarters = { since: world.t, readyAt: world.t + CLEAR_FOR_ACTION };
  return { ok: true, seconds: CLEAR_FOR_ACTION };
}

/** "Beat the retreat": not while the boarders are across. */
export function beatRetreat(world: World): QuartersAnswer {
  if (!world.quarters) return { ok: false, why: "not at quarters" };
  if (world.grapple?.phase === "boarding") return { ok: false, why: "boarders across" };
  world.quarters = null;
  return { ok: true };
}

/** One step: the report, once, that she is cleared for action. */
export function stepQuarters(world: World): GameEvent[] {
  const q = world.quarters;
  if (!q || q.reported || !clearedForAction(world)) return [];
  q.reported = true;
  return [{ t: world.t, type: "ClearedForAction", significance: 1 }];
}
