/**
 * Alerts (T145, docs/design/alerts.md): what is open and wants the captain, as the pages show it. The session works
 * them out (`alertsOf` in src/cli/session.ts); the server sends them; the deck page and the god view draw them.
 */
import { clockWithSeconds } from "../core/clock.ts";

/** Something open that wants the captain (T145, docs/design/alerts.md): what the pages' Alerts filter and status show. */
export interface Alert {
  kind: "question" | "danger" | "orders" | "choice";
  /** When it was raised (game s): the question's asking, the matter's first telling, the clock's stop. */
  t: number;
  /** Who raised it, as the log names him: "Master", "First lieutenant". */
  who: string;
  text: string;
  /** The words that answer it, each sent as typed; none for a danger, which is answered by an order. */
  answers: string[];
  /** It cannot wait: a danger, the call for orders, a question of danger or strain or one the clock stopped for. */
  urgent: boolean;
}

/** An alert as one line of words: "[11:14] Master: She'll cross our bow within the minute, sir, and rake us." */
export function alertLine(a: Alert): string {
  return `[${clockWithSeconds(a.t).slice(0, 5)}] ${a.who}: ${a.text}`;
}

/** The urgent alerts first, then the rest, each kind in the order raised. */
export function byUrgency(alerts: readonly Alert[]): Alert[] {
  return [...alerts.filter((a) => a.urgent), ...alerts.filter((a) => !a.urgent)];
}
