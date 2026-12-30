/**
 * "Belay", as the captain types it (docs/design/alongside-by-hand.md, A6; the belay manager is
 * `src/orders/belay.ts`). Bare ("belay", "belay that", "as you were", "avast") it means whatever is
 * in hand: with one thing in hand that is stopped; with several the game pauses and the officer
 * asks which. A thing may be named outright ("belay the sail", "belay grappling", "avast heaving"),
 * or "the last order", or "everything". The answer to his question is the name, "the last" or "all".
 */
import { conOf } from "../orders/con.ts";
import { boatNow } from "../present/boat-now.ts";
import { whoHasTheShip } from "../present/con.ts";
import { belayables, belayMarks, belayThing, boatsGiven, boatsInHand, type BoatInHand, type Belayable, type Belayed, type BelayKey } from "../orders/belay.ts";
import { boatInPlace, boatName } from "../orders/boats.ts";
import { comingUp } from "../orders/anchors.ts";
import { ours, type World } from "../orders/world.ts";

/**
 * What a belay asks for: whatever is in hand ("belay", "belay that"), the last order, all, one thing; or "which", a line
 * that begins "belay" and names nothing known (T113): the officer asks which, and nothing is stopped.
 */
export type BelayAsk = { what: "any" | "last" | "all" | "which" | BelayKey; /** The boat named: "belay the jolly boat". */ boat?: string; /** "The boats", "both boats": every one of them. */ boats?: true };

/** How a belay may begin. */
const VERBS = ["belay", "avast", "cancel", "stop", "as you were"];
/** Words that carry nothing in it: "belay THAT order", "belay MY last", "avast THERE". */
const FILL = new Set(["the", "that", "this", "order", "orders", "my", "our", "of", "it", "her", "sir", "there", "now", "please"]);
const ALL = new Set(["all", "everything", "both", "every", "lot"]);
/** The words each thing answers to. */
const WORDS: Record<BelayKey, ReadonlySet<string>> = {
  run: new Set(["run", "running", "distance", "mile", "miles", "time"]),
  course: new Set(["course", "helm", "heading", "turn", "turning", "tack", "tacking", "wear", "wearing", "manoeuvre", "maneuver", "station", "chase",
    "laying", "aboard", "alongside", "steering", "heaving", "to"]),
  sail: new Set(["sail", "sails", "canvas", "reef", "reefs", "reefing", "making", "shortening", "setting", "furling", "matching", "speed", "carrying", "hands"]),
  sequence: new Set(["rest", "sequence", "what", "was", "is", "to", "follow", "follows", "next", "after", "comes"]),
  grapnels: new Set(["grapnels", "grapnel", "grappling", "grapple", "heaving", "throwing", "lines", "irons", "hooks"]),
  firing: new Set(["firing", "fire", "guns", "gunnery", "broadside"]),
  // T113: "belay readying the cutter", "belay hoisting out the cutter", "avast lowering the boat".
  boat: new Set(["boat", "boats", "cutter", "cutters", "first", "second", "launch", "jolly", "barge", "pinnace", "hoisting", "hoist", "out", "readying", "ready",
    "lowering", "lower", "hauling", "haul", "up", "sending", "ashore", "towing", "alongside", "swaying", "sway", "clearing", "away", "getting", "her", "in", "water", "both"]),
  // T245: "belay weighing", "stop weighing the anchor", "avast heaving in".
  anchor: new Set(["anchor", "anchors", "weighing", "weigh", "capstan", "cable", "heaving", "heave", "in", "at", "best", "small", "bower", "sheet"]),
};
/** The boats by the word that tells them apart. */
const BOATS: [string, string][] = [["jolly", "jolly-boat"], ["second", "second-cutter"], ["cutter", "first-cutter"], ["cutters", "first-cutter"], ["launch", "launch"], ["barge", "barge"], ["pinnace", "pinnace"]];
/** Checked in this order: "avast heaving" is the grapnels, "belay heaving to" the course. */
const ORDER: BelayKey[] = ["run", "grapnels", "sail", "firing", "sequence", "course", "boat", "anchor"];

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
  for (const key of ORDER) if (rest.every((w) => WORDS[key].has(w)) && rest.some((w) => w !== "to" && w !== "what" && w !== "was" && w !== "is")) {
    const boat = key === "boat" ? BOATS.find(([w]) => rest.includes(w))?.[1] : undefined;
    return { what: key, ...(boat ? { boat } : {}), ...(key === "boat" && !boat && rest.includes("boats") ? { boats: true as const } : {}) };
  }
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

/** "I have the sails", "I'll take the helm", "I have the sails and the course" (the user's play, 2026-12-29): the captain takes them out of the master's hands. Null for any other line. */
export function takesOver(line: string): ("helm" | "sails")[] | null {
  const m = /^(?:mr \w+ |master )?(?:i|i'll|i will|i shall|i'm) (?:have|take|take over|taking|will have|got) ((?:(?:the|her|ship|con|conn|helm|course|steering|sails?|trim|and|now|back|again|myself|sir|from you|then) ?)+)(?:mr \w+|master)?$/.exec(wordsOf(line).join(" "));
  if (!m) return null;
  const said = m[1]!, ship = /\b(?:ship|con|conn)\b/.test(said);
  if (!ship && !/helm|course|steering|sail|trim/.test(said)) return null;
  if (/\bship\b/.test(said) && / take (?!over)/.test(` ${wordsOf(line).join(" ")}`)) return null; // "I'll take the ship" may be a prize
  return [...(ship || /helm|course|steering/.test(said) ? ["helm" as const] : []), ...(ship || /sail|trim/.test(said) ? ["sails" as const] : [])];
}

/** The master gives up what he holds of them, and says who has what; what the captain has already stands as he ordered it. */
export function takeOver(world: World, what: readonly ("helm" | "sails")[]): string {
  const con = conOf(world), his = what.filter((x) => con[x] === "master");
  if (his.includes("helm")) belayThing(world, "course");
  if (his.includes("sails")) belayThing(world, "sail");
  return whoHasTheShip(world);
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
    case "anchor": {
      const up = comingUp(world, ours(world));
      return up && up.stage !== "hove in" ? "It's off the bottom already, sir: to stop her I must let go again." : "There's no cable coming in, sir.";
    }
    case "boat": return alongside(world) ? "She's in the water, sir: shall I hoist her in?" : "There's no boat being cleared away or hoisted out, sir.";
    case "run": return "There's no distance being run, sir.";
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
const AFTER: Partial<Record<BelayKey, string>> = { run: "She goes on as she is.", course: "Steady as she goes.", sail: "The sails stay as they are." };

/** A boat of ours lying alongside on her boat rope, in the water and not being worked: the one he offers to hoist in. */
function alongside(world: World, named?: string): string | null {
  const id = boatInPlace(world);
  return id && (!named || named === id) && ours(world).boats.boats[id]?.stage === "afloat" && !ours(world).boats.work ? id : null;
}

export type BelayOutcome =
  /** Stopped: what he says, the things stopped, and a boat in the water he offers to hoist in (T113). */
  | { done: string; stopped: BelayKey[]; offerHoistIn?: string }
  /** Several things in hand and none named: his question, and the things he asks about. */
  | { asked: string; among: Belayable[] }
  /** Nothing was stopped: what he says, and a boat in the water he offers to hoist in. */
  | { refused: string; offerHoistIn?: string };

/** "Belay which, sir?" of these things. */
const whichOf = (inHand: Belayable[]) => (inHand.length === 1
  ? `Belay which, sir: ${inHand[0]!.label}? (name it; or "the last")`
  : `Belay which, sir: ${orList(inHand.map((b) => b.label))}? (name one; "the last"; or "all")`);

/**
 * Carry out a belay: stop what it names. Bare, or "that" or "the last" (T113), it is the last order the captain gave
 * while that is still in hand: every thing it put in hand (`before`, the marks of what was in hand just before he gave
 * it, belayMarks). Bare with one thing in hand, that one. Otherwise, with several in hand, he asks which.
 */
export function carryOutBelay(world: World, ask: BelayAsk, before?: ReadonlyMap<BelayKey, unknown>): BelayOutcome {
  const inHand = belayables(world), boatAsked = ask.what === "boat" && ask.boat ? boatsInHand(world, ask.boat).find((b) => b.boats.includes(ask.boat!)) : undefined;
  if (boatAsked && !inHand.some((b) => b.key === "boat")) inHand.push({ key: "boat", label: boatAsked.label, at: boatAsked.at });
  // "Avast heaving" is said at the capstan as of the grapnels: whichever is in hand (T245).
  if (ask.what === "grapnels" && !inHand.some((b) => b.key === "grapnels") && inHand.some((b) => b.key === "anchor")) ask = { what: "anchor" };
  // The boat he names, and no other: nothing to stop with her, it is said how she lies.
  if (ask.what === "boat" && ask.boat && !boatAsked && ours(world).boats.boats[ask.boat]) {
    const lies = alongside(world, ask.boat);
    return { refused: lies ? notInHand(world, "boat") : boatNow(world, ask.boat) ?? notInHand(world, "boat"), ...(lies ? { offerHoistIn: lies } : {}) };
  }
  if (ask.what !== "any" && ask.what !== "last" && ask.what !== "all" && ask.what !== "which" && !inHand.some((b) => b.key === ask.what)) {
    const boat = ask.what === "boat" ? alongside(world, ask.boat) : null;
    return { refused: notInHand(world, ask.what), ...(boat ? { offerHoistIn: boat } : {}) };
  }
  if (inHand.length === 0) return { refused: "There's nothing in hand to belay, sir." };
  if (ask.what === "which") return { asked: whichOf(inHand), among: inHand };
  const marks = before ? belayMarks(world) : null;
  const last = marks ? inHand.filter((b) => marks.get(b.key) !== before!.get(b.key)) : [];
  if (ask.what === "any" && inHand.length > 1 && last.length === 0) return { asked: whichOf(inHand), among: inHand };
  const stop = ask.what === "all" ? inHand
    : ask.what === "any" || ask.what === "last" ? (last.length ? last : [inHand[0]!])
    : inHand.filter((b) => b.key === ask.what);
  if (boatAsked) stop[0] = { ...stop[0]!, label: boatAsked.label };
  // Two boats by one order, or "the boats", or everything: each of them is stopped, and told by her name.
  const several = !ask.boat && stop.some((b) => b.key === "boat") ? (ask.what === "all" || ask.boats ? boatsInHand(world) : last.length ? boatsGiven(world, before) : []) : [];
  if (several.length > 0) { const i = stop.findIndex((b) => b.key === "boat"); stop[i] = { ...stop[i]!, label: andList(several.map((b) => b.label)) }; }
  const said = stop.map((b) => ({ b, r: b.key === "boat" && several.length > 0 ? stopBoats(world, several) : belayThing(world, b.key, ask.boat) }));
  // Belaying the course takes what was to follow with it: it is not named as well.
  const told = stop.filter((b) => !(b.key === "sequence" && stop.some((x) => x.key === "course" || x.key === "run")));
  const boat = said.find((x) => x.b.key === "boat")?.r;
  const after = stop.some((b) => b.key === "course") ? AFTER.course : told.length === 1 ? (AFTER[told[0]!.key] ?? said.find((x) => x.b.key === told[0]!.key)?.r.after) : undefined;
  return {
    done: `Belay ${andList(told.map((b) => b.label))}, aye aye, sir.${after ? ` ${after}` : ""}`, stopped: stop.map((b) => b.key),
    ...(boat?.offerHoistIn ? { offerHoistIn: boat.offerHoistIn } : {}),
  };
}

/** Several boats stopped, and how each lies: "The cutter will stay aboard. The jolly boat will tow astern as she is." */
function stopBoats(world: World, several: readonly BoatInHand[]): Belayed {
  if (several.length === 1) return belayThing(world, "boat", several[0]!.boats[0]);
  const each = several.map((b) => ({ b, r: belayThing(world, "boat", b.boats[0]) })), name = (id: string) => `The ${boatName(ours(world).cls, id)}`;
  const offer = each.find((x) => x.r.offerHoistIn)?.r.offerHoistIn, said = each.map((x) => x.r.after).filter((x): x is string => !!x);
  if (said.length === each.length && new Set(said).size === 1 && /^She'll [^:?(]*\.$/.test(said[0]!) && !/\bher\b|\bshe\b/.test(said[0]!)) return { after: said[0]!.replace(/^She'll/, "They'll both"), ...(offer ? { offerHoistIn: offer } : {}) };
  return { after: each.flatMap((x) => (x.r.after ? [x.r.after.replace(/^She('ll|'s)? /, (_m, short?: string) => `${name(x.b.boats[0]!)} ${short === "'ll" ? "will " : short === "'s" ? "is " : ""}`)] : [])).join(" "), ...(offer ? { offerHoistIn: offer } : {}) };
}

/** The boat he offered to hoist in, by name: for the session's question (T113). */
export const offeredBoat = (world: World, id: string): string => boatName(ours(world).cls, id);
