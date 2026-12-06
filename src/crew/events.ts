/** What the crew reports as it works: the raw material for the orders layer's events. */
export type SailOp = "set" | "furl" | "reef" | "shake";
export type ManoeuvreKind = "tack" | "wear" | "heave-to";

export type CrewEvent =
  | { type: "SailHandled"; sail: string; op: SailOp }
  | { type: "SailPlanSet"; preset: string }
  | { type: "ManoeuvrePhase"; kind: ManoeuvreKind; phase: string }
  | { type: "ManoeuvreCompleted"; kind: ManoeuvreKind }
  | { type: "MissedStays" }
  | { type: "MarkReached" }
  /** Laying her aboard: close alongside the vessel at her speed (crew/alongside.ts). */
  | { type: "Alongside"; side: "larboard" | "starboard" }
  | { type: "RouteLegDone"; index: number }
  | { type: "RouteDone" };
