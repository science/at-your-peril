/**
 * "Belay", as the captain types it (docs/design/alongside-by-hand.md, A6; the belay manager is
 * `src/orders/belay.ts`). Bare ("belay", "belay that", "as you were", "avast") it means whatever is
 * in hand: with one thing in hand that is stopped; with several the game pauses and the officer
 * asks which. A thing may be named outright ("belay the sail", "belay grappling", "avast heaving"),
 * or "the last order", or "everything". The answer to his question is the name, "the last" or "all".
 */
import { belayables, belayThing, type Belayable, type BelayKey } from "../orders/belay.ts";
import type { World } from "../orders/world.ts";

export type BelayAsk = { what: "any" | "last" | "all" | BelayKey };

/** How a belay may begin. */
const VERBS = ["belay", "avast", "cancel", "stop", "as you were"];
/** Words that carry nothing in it: "belay THAT order", "belay MY last", "avast THERE". */
const FILL = new Set(["the", "that", "this", "order", "orders", "my", "our", "of", "it", "her", "sir", "there", "now", "please"]);
const ALL = new Set(["all", "everything", "both", "every", "lot"]);
/** The words each thing answers to. */
const WORDS: Record<BelayKey, ReadonlySet<string>> = {
  course: new Set(["course", "helm", "heading", "turn", "turning", "tack", "tacking", "wear", "wearing", "manoeuvre", "maneuver", "station", "chase",
    "laying", "aboard", "alongside", "steering", "heaving", "to"]),
  sail: new Set(["sail", "sails", "canvas", "reef", "reefs", "reefing", "making", "shortening", "setting", "furling", "matching", "speed", "carrying", "hands"]),
  sequence: new Set(["rest", "sequence", "what", "was", "is", "to", "follow", "follows", "next", "after", "comes"]),
  grapnels: new Set(["grapnels", "grapnel", "grappling", "grapple", "heaving", "throwing", "lines", "irons", "hooks"]),
  firing: new Set(["firing", "fire", "guns", "gunnery", "broadside"]),
};
/** Checked in this order: "avast heaving" is the grapnels, "belay heaving to" the course. */
const ORDER: BelayKey[] = ["grapnels", "sail", "firing", "sequence", "course"];

const wordsOf = (line: string) => line.toLowerCase().replace(/[^a-z' ]+/g, " ").split(" ").filter(Boolean);

/** What the words after the verb name: nothing in particular, the last, all, or one thing. Null if they name none of these. */
function named(words: string[]): BelayAsk | null {
  // "Wearing ship" is the manoeuvre; "the ship" alone names nothing that can be belayed.
  const wearing = words.some((w) => w === "wear" || w === "wearing");
  const rest = words.filter((w) => !FILL.has(w) && !(wearing && w === "ship"));
  if (rest.length === 0) return wearing || words.every((w) => FILL.has(w)) ? { what: "any" } : null;
  if (rest.length === 1 && rest[0] === "last") return { what: "last" };
  if (rest.every((w) => ALL.has(w))) return { what: "all" };
  // "heaving to" is the ship's; "heaving" alone, the grapnels'.
  if (rest.join(" ").includes("heaving to")) return rest.every((w) => WORDS.course.has(w)) ? { what: "course" } : null;
  for (const key of ORDER) if (rest.every((w) => WORDS[key].has(w)) && rest.some((w) => w !== "to" && w !== "what" && w !== "was" && w !== "is")) return { what: key };
  return null;
}

/** A line that belays something, or null: "belay", "belay the sail", "avast heaving". Any other line is for the order parser. */
export function readBelay(line: string): BelayAsk | null {
  const text = wordsOf(line).join(" ");
  const verb = VERBS.find((v) => text === v || text.startsWith(`${v} `));
  if (!verb) return null;
  const rest = wordsOf(text.slice(verb.length));
  // "Stop" and "cancel" belay only what they name, or "that": "stop" alone is no order.
  if ((verb === "stop" || verb === "cancel") && rest.length === 0) return null;
  if (verb === "as you were" && rest.length) return null;
  const ask = named(rest);
  if (verb === "stop" && ask && (ask.what === "any" || ask.what === "last")) return null;
  return ask;
}

/** The answer to "Belay which, sir?": one of those named, "the last" (or "that"), or "all". Null if it is no answer. */
export function readBelayAnswer(line: string, asked: readonly Belayable[]): BelayAsk | null {
  const words = wordsOf(line);
  // A figure names no order to belay: "course 270" is a new course (UAT, 2026-12-11), for the order parser.
  if (words.length === 0 || words.length > 5 || /\d/.test(line)) return null;
  const verb = VERBS.find((v) => words.join(" ").startsWith(v));
  const ask = named(verb ? wordsOf(words.join(" ").slice(verb.length)) : words);
  if (!ask || ask.what === "any") return null;
  if (ask.what !== "last" && ask.what !== "all" && !asked.some((b) => b.key === ask.what)) return null;
  return ask;
}

const andList = (items: string[]) => (items.length <= 2 ? items.join(" and ") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const orList = (items: string[]) => `${items.slice(0, -1).join(", ")}, or ${items.at(-1)}`;

/** What he says of a thing named that is not in hand. */
function notInHand(world: World, key: BelayKey): string {
  switch (key) {
    case "course": return "There's no course or manoeuvre in hand, sir: she holds her head.";
    case "sail": return "There's no sail order in hand, sir.";
    case "sequence": return "There's nothing to follow, sir.";
    case "firing": return "The guns are not firing, sir.";
    case "grapnels": {
      const g = world.grapple;
      if (g && (g.fore || g.aft || g.phase !== "throwing")) return g.phase === "boarding" ? "The boarders are across, sir." : "A grapnel holds her, sir: \"cast off\" lets her go.";
      return "There are no grapnels going across, sir.";
    }
  }
}

/** What follows the acknowledgement, by the thing stopped. */
const AFTER: Partial<Record<BelayKey, string>> = { course: "Steady as she goes.", sail: "The sails stay as they are." };

export type BelayOutcome =
  /** Stopped: what he says. */
  | { done: string }
  /** Several things in hand and none named: his question, and the things he asks about. */
  | { asked: string; among: Belayable[] }
  /** Nothing was stopped: what he says. */
  | { refused: string };

/** Carry out a belay: stop what it names, or ask which when it names nothing and there is more than one thing in hand. */
export function carryOutBelay(world: World, ask: BelayAsk): BelayOutcome {
  const inHand = belayables(world);
  if (ask.what !== "any" && ask.what !== "last" && ask.what !== "all" && !inHand.some((b) => b.key === ask.what)) return { refused: notInHand(world, ask.what) };
  if (inHand.length === 0) return { refused: "There's nothing in hand to belay, sir." };
  if (ask.what === "any" && inHand.length > 1) {
    return { asked: `Belay which, sir: ${orList(inHand.map((b) => b.label))}? (name one; "the last"; or "all")`, among: inHand };
  }
  const stop = ask.what === "all" ? inHand : ask.what === "any" || ask.what === "last" ? [inHand[0]!] : inHand.filter((b) => b.key === ask.what);
  for (const b of stop) belayThing(world, b.key);
  // Belaying the course takes what was to follow with it: it is not named as well.
  const told = stop.filter((b) => !(b.key === "sequence" && stop.some((x) => x.key === "course")));
  const after = stop.some((b) => b.key === "course") ? AFTER.course : told.length === 1 ? AFTER[told[0]!.key] : undefined;
  return { done: `Belay ${andList(told.map((b) => b.label))}, aye aye, sir.${after ? ` ${after}` : ""}` };
}
