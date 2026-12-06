/**
 * Orders on deck, as the captain types them (docs/design/the-hoy.md): "shiver the main topsail",
 * "back the mizzen topsail", "fill the sails"; "grapple her", "boarders away", "cast off"; "beat to
 * quarters" and "beat the retreat" (docs/design/quarters.md). They run
 * alongside the order in force, and are session commands, read before the order parser, so the
 * command log replays them as typed.
 */
import { back, fillAll, SHIVER_GROUPS, shiver, spill, type ShiverGroup } from "../orders/deck.ts";
import { boardersAway, castOff, grapple, type DeckAnswer } from "../orders/grapnels.ts";
import type { World } from "../orders/world.ts";
import { beatRetreat, beatToQuarters, clearedForAction, clearingLeft, type QuartersAnswer } from "../orders/quarters.ts";
import { minutesWords } from "../present/view.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { ours } from "../orders/world.ts";

const SAIL_NAME: Record<ShiverGroup, string> = { fore: "the fore topsail", main: "the main topsail", mizzen: "the mizzen topsail", spanker: "the spanker" };
const MANOEUVRE_WORDS: Record<string, string> = { tack: "going about", wear: "wearing", "heave-to": "heaving to" };

/** The words of a line, lower case, without its closing stop or the word "the". */
const wordsOf = (line: string) => line.toLowerCase().replace(/[.!]+$/, "").trim().split(/\s+/).filter((w) => w !== "the");

const GRAPPLE_WORDS = ["grapple", "grapple her", "grapple hoy", "throw grapnels", "grapnels away", "away grapnels", "heave grapnels"];
const BOARD_WORDS = ["boarders away", "away boarders", "boarders", "send boarders", "send away boarders"];
const CAST_OFF_WORDS = ["cast off", "cast her off", "let go grapnels", "cast off grapnels", "let her go"];
// The words without "the", as `wordsOf` leaves them.
const QUARTERS_WORDS = ["beat to quarters", "clear for action", "clear ship for action", "beat to quarters and clear for action", "clear for action and beat to quarters", "all hands to quarters", "to quarters"];
const RETREAT_WORDS = ["beat retreat", "secure from quarters", "stand down from quarters", "beat retreat and secure from quarters"];

/** "Spill the sails", and the other ways of saying it (the rest of the words after the verb). */
const EVERY_SAIL = ["sails", "everything", "all", "all sails", "all the sails", "every sail", "her"];

type DeckOrder =
  | { kind: "sail"; verb: "shiver" | "fill" | "back"; groups: ShiverGroup[] | "all" }
  | { kind: "spill" }
  | { kind: "grapple" } | { kind: "boarders" } | { kind: "cast-off" }
  | { kind: "quarters"; beat: "to" | "retreat" };

/** "shiver the main topsail" → shiver, main; "fill the sails" → fill, all; "grapple her" → grapple. Null if it is not a deck order. */
function read(line: string): DeckOrder | null {
  const words = wordsOf(line), said = words.join(" ");
  if (GRAPPLE_WORDS.includes(said)) return { kind: "grapple" };
  if (BOARD_WORDS.includes(said)) return { kind: "boarders" };
  if (CAST_OFF_WORDS.includes(said)) return { kind: "cast-off" };
  if (QUARTERS_WORDS.includes(said)) return { kind: "quarters", beat: "to" };
  if (RETREAT_WORDS.includes(said)) return { kind: "quarters", beat: "retreat" };
  const [verb, ...rest] = words;
  if ((verb === "spill" || verb === "shiver") && (EVERY_SAIL.includes(rest.join(" ")) || (verb === "spill" && !rest.length))) return { kind: "spill" };
  if (verb !== "shiver" && verb !== "fill" && verb !== "back") return null;
  if (verb === "fill" && EVERY_SAIL.includes(rest.join(" "))) return { kind: "sail", verb, groups: "all" };
  const group = SHIVER_GROUPS.find((g) => rest[0] === g);
  if (!group || (verb === "back" && group === "spanker")) return null;
  if (!["", "topsail", "top-sail", "yards", "sail"].includes(rest.slice(1).join(" "))) return null;
  return { kind: "sail", verb, groups: [group] };
}

export function isDeckOrder(line: string): boolean {
  return read(line) !== null;
}

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const GRAPPLE_SAYS: Record<string, string> = {
  "nothing to grapple": "There's nothing to grapple, sir.",
  "not alongside": "She's not alongside yet, sir: the grapnels won't reach her.",
  "too much way": "There's too much way between us, sir: the lines would part.",
  "not parallel": "We're not lying alongside her, sir: her head's too far off ours.",
  throwing: "The grapnels are going across now, sir.",
  "fast already": "She's fast already, sir.",
};
const BOARD_SAYS: Record<string, string> = {
  "not fast": "She's not fast yet, sir.",
  "not at quarters": "We're not at quarters, sir: the boarders aren't called.",
  boarding: "The boarders are crossing now, sir.",
  taken: "She's ours already, sir.",
};
const CAST_OFF_SAYS: Record<string, string> = {
  "nothing fast": "We've no lines on her, sir.",
  "boarders across": "The boarders are still aboard her, sir.",
};
const answer = (r: DeckAnswer, yes: string, no: Record<string, string>) => [r.ok ? yes : no[r.why] ?? "Not now, sir."];

/** The time still to clear for action, in whole minutes rounded up: "four minutes". */
const clearingWords = (world: World) => minutesWords(Math.max(1, Math.ceil(clearingLeft(world) / 60)) * 60);

function quartersAnswer(world: World, r: QuartersAnswer): string[] {
  if (r.ok) return [r.seconds ? `Beat to quarters, aye aye, sir! She'll be cleared for action in ${minutesWords(r.seconds)}.` : "Beat the retreat, aye aye, sir."];
  if (r.why === "at quarters") return [clearedForAction(world) ? "We're at quarters already, sir, and cleared for action." : `We're at quarters already, sir: cleared for action in ${clearingWords(world)} more.`];
  return [r.why === "boarders across" ? "The boarders are still across, sir." : "We're not at quarters, sir."];
}

/** Carry out a deck order and answer it, or null if the line is not one. */
export function deckOrder(world: World, line: string): string[] | null {
  const order = read(line);
  if (!order) return null;
  if (order.kind === "grapple") return answer(grapple(world), "Grapnels away, sir!", GRAPPLE_SAYS);
  if (order.kind === "boarders") {
    const r = boardersAway(world);
    if (!r.ok && r.why === "clearing") return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    return answer(r, "Away boarders, aye aye, sir!", BOARD_SAYS);
  }
  if (order.kind === "quarters") return quartersAnswer(world, order.beat === "to" ? beatToQuarters(world) : beatRetreat(world));
  if (order.kind === "cast-off") return answer(castOff(world), "Cast off, aye aye, sir. Let go the grapnels.", CAST_OFF_SAYS);
  const busy = ours(world).crew.manoeuvre;
  if (busy) return [`Not now, sir: the yards are braced for ${MANOEUVRE_WORDS[busy.kind] ?? "the manoeuvre"}.`];
  if (order.kind === "spill") {
    const r = spill(world);
    if (!r.ok) return [r.why === "nothing" ? "There's no sail set to spill, sir." : "The sails are spilled already, sir."];
    const running = r.clewed?.length ? " She's before the wind: the yards won't spill it, so clew up the square sails!" : "";
    return [`Spill the sails, aye aye, sir. Let go the sheets and round in the weather braces!${running}`];
  }
  if (order.groups === "all") {
    const shivered = SHIVER_GROUPS.filter((g) => ours(world).ship.trim[g].mode === "luff" || ours(world).ship.trim[g].mode === "aback");
    const r = fillAll(world);
    if (!r.ok) return ["Every sail is drawing, sir."];
    if (r.groups!.length === TRIM_GROUPS.length || (r.groups!.some((g) => !SHIVER_GROUPS.includes(g as ShiverGroup)) || r.set!.length)) {
      return [`Fill the sails, aye aye, sir.${r.set!.length ? " Sheet home and hoist away!" : ""}`];
    }
    return [`Fill ${list(shivered.map((g) => SAIL_NAME[g]))}, aye aye, sir.`];
  }
  const g = order.groups[0]!, name = SAIL_NAME[g];
  const r = order.verb === "back" ? back(world, g as Exclude<ShiverGroup, "spanker">) : shiver(world, g, order.verb === "shiver");
  if (!r.ok) return [`${capital(name)} is ${order.verb === "shiver" ? "shivering" : order.verb === "back" ? "aback" : "drawing"} already, sir.`];
  return [`${capital(order.verb)} ${name}, aye aye, sir.`];
}
