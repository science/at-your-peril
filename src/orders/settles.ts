/**
 * Whether an order on deck does what an officer has asked leave to do (T193, 1): the captain's own "send the cutter" is
 * his answer to "Shall I send the cutter?". An order for the helm or the sails closes any question (session.ts); an order
 * on deck closes only the question it settles, for most have nothing to do with what was asked.
 */
import type { DeckIntent } from "./directive.ts";
import type { OrderSpec } from "./types.ts";

/** Orders at the anchors that serve for the one proposed. */
const SERVES: Record<string, string> = { "let-go": "come-to", cut: "slip" };

export function settles(act: DeckIntent, asked: OrderSpec): boolean {
  switch (asked.kind) {
    // The boat for a struck vessel: any boat of ours sent to her, or her own hailed.
    case "colours": {
      const then = asked.then;
      if (then?.how !== "possess") return false;
      return ((act.kind === "boat" && act.what === "possess") || act.kind === "hail-boat") && (act.vessel === undefined || act.vessel === then.target);
    }
    case "hail-boat": return act.kind === "hail-boat" && (act.vessel === undefined || act.vessel === asked.vessel);
    case "recall-boat": return act.kind === "boat" && act.what === "recall" && act.boat === asked.boat;
    case "quarters": return act.kind === "quarters" && act.beat === asked.beat;
    case "guns": return act.kind === "guns" && act.work === asked.work && (act.side === undefined || act.side === asked.side);
    case "cease-fire": return act.kind === "cease-fire";
    case "repel-boarders": return act.kind === "repel-boarders";
    case "draw": return act.kind === "load" && (act.shot === undefined || act.shot === asked.shot);
    case "tow": return act.kind === "tow" && act.what === "take" && act.vessel === asked.vessel;
    case "anchor": return act.kind === "anchor" && (act.what === asked.deck.what || SERVES[act.what] === asked.deck.what);
    case "deep-sea-lead": return act.kind === "lead" && act.what === "deep";
    case "leadsman-out": return act.kind === "lead" && act.what === "stop";
    case "repair": return act.kind === "repair" && act.what === asked.what;
    case "rally": return act.kind === "rally" && act.how === asked.deck.how;
    case "sweeps": return act.kind === "sweeps" && act.work === asked.work;
    case "bend": return act.kind === "bend" && !!act.up === !!asked.up && !!act.down === !!asked.down && act.storm === asked.storm;
    default: return false;
  }
}
