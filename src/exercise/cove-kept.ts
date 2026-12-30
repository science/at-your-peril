/**
 * Whether the week has left a round of the coast militia on the beach at the cove by night (docs/design/the-rounds-at-the-cove.md; the user, 2026-12-29: the pickup "a little
 * harder after a raid at Erquy or an alarmed coast"), and the word of it on the last morning. Whatever is kept there he has been told of: the one is never without the other.
 */
import { ROUSED, UNEASY } from "../orders/cove-watch.ts";
import type { RoundsKept } from "../orders/cove-rounds.ts";
import type { Outcome, Week } from "./week.ts";

/** A party went ashore at it, whatever came of it. */
const MADE: readonly Outcome[] = ["destroyed", "spiked", "beaten-off", "failed"];

export function roundsAtCove(week: Week): RoundsKept | undefined {
  const raided = week.log.some((l) => l.choice.kind === "raid" && l.choice.battery === "erquy" && MADE.includes(l.outcome)), about = week.attention.erquy;
  const why = raided ? "raid" : week.alarmed ? "seen" : about >= UNEASY ? "soldiers" : null;
  return why ? { why, ...(about >= ROUSED ? { many: true } : {}) } : undefined;
}

/** The last morning's word of it: from the boats that she lay among, or from the man who was stopped. */
export function roundsWords(week: Week, saw: boolean): string {
  if (!roundsAtCove(week)) return "";
  return saw ? " One of the Erquy fishermen told us that there's a round of the militia goes along the beach at the cove by night, which there wasn't before." : " And there's a round of the militia goes along the beach at the cove by night, he says, which there wasn't before.";
}
