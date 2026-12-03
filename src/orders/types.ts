/** The captain's orders as the simulation executes them. */

export type OrderSpec =
  /** Steer a compass course (degrees true). */
  | { kind: "steer"; heading: number }
  /** Close-hauled on the present tack, or the one named. */
  | { kind: "full-and-by"; tack?: "starboard" | "larboard" }
  | { kind: "tack" }
  | { kind: "wear" }
  | { kind: "heave-to" }
  /** Set a sail plan (runs alongside the helm order). */
  | { kind: "make-sail"; preset: string }
  /** Work up to a point this far away on this bearing from where she is now. */
  | { kind: "beat-to"; bearing: number; distanceNm: number };

export type OrderStatus = "active" | "completed" | "belayed";

export interface Order {
  id: number;
  spec: OrderSpec;
  issuedAt: number;
  status: OrderStatus;
}

/**
 * Something that happened, for the log, the officers' reports and the time controller.
 * Significance: 0 log only; 1 worth a report; 2 a decision may be wanted; 3 the captain must know now.
 */
export interface GameEvent {
  t: number;
  type: string;
  significance: 0 | 1 | 2 | 3;
  data?: Record<string, unknown>;
}
