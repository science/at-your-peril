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
    case "guide": return act.kind === "guide" || (act.kind === "take-off" && act.boat === "jolly-boat");
    // The boats before the light: the boat he asked of sent all the same; and the four ordered in, or to stay.
    case "send-early": return (act.kind === "take-off" || act.kind === "land") && act.boat === asked.order.boat;
    case "four-in": return act.kind === "land";
    case "take-his-men": return act.kind === "take-his-men";
    case "morning-tide": return false;
    case "embark": return ((act.kind === "embark" || act.kind === "land") && (!asked.then || act.boat === asked.boat)) || (act.kind === "take-off" && act.without === true && act.boat === asked.boat);
    case "boats-ready": return act.kind === "hoist" && act.way === "out" && act.boat === "jolly-boat";
    case "darken": return act.kind === "lights" && !act.on;
    case "answer-light": return act.kind === "show-light" && act.to === undefined;
    case "leadsman-out": return act.kind === "lead" && act.what === "stop";
    case "repair": return act.kind === "repair" && act.what === asked.what;
    case "rally": return act.kind === "rally" && act.how === asked.deck.how;
    case "sweeps": return act.kind === "sweeps" && act.work === asked.work;
    case "bend": return act.kind === "bend" && !!act.up === !!asked.up && !!act.down === !!asked.down && act.storm === asked.storm;
    case "pumps": return act.kind === "pumps" && !act.stop === !asked.stop;
    case "signal-gun": return act.kind === "gun" && act.to === asked.to;
    case "shiver": return act.kind === "trim-sail" && act.work === "shiver" && covers(act.groups, asked.groups);
    case "fill": return act.kind === "trim-sail" && act.work === "fill" && covers(act.groups, asked.groups);
    case "back-sails": return act.kind === "trim-sail" && act.work === "back" && covers(act.groups, asked.groups);
    // The ship he would engage; not where the course goes with the guns (`from`), for the fire order moves the guns alone.
    case "go-for": return act.kind === "fire" && !asked.from && act.target === asked.target;
    case "make-for-port": return act.kind === "make-port";
    case "another-night": return act.kind === "another-night";
    // The helm's and the sails': any order of those closes the question (session.ts). A new kind of order must be put
    // in one list or the other, or this does not compile.
    case "steer": case "full-and-by": case "tack": case "wear": case "heave-to": case "round-up": case "refit": case "make-sail": case "carry-sail":
    case "handle-sail": case "beat-to": case "sail-course": case "round": case "make-for": case "chase": case "bring-to": case "lay-aboard":
    case "keep-station": case "keep-speed": case "match-course": case "under-way": case "keep-on":
    // Ended by a rule of its own (officers.ts, `hook-on-with-way`), or by nothing but an answer.
    case "hook-on": case "sound-in": case "leave-the-day": case "risk-boat": case "wait-for-light": case "call-for-light": case "tell-tomorrow": case "yaw-beyond":
      return false;
  }
}

/** Whether the sails ordered take in those asked about; none named is every sail. */
const covers = (ordered: readonly string[] | undefined, asked: readonly string[]): boolean => !ordered || asked.every((g) => ordered.includes(g));
