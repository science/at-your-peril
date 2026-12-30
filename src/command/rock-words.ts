/** A lantern on the white rock, asked for in the captain's own words (orders/rock-light.ts): whoever is to set it, and however it is said. */
import type { DeckIntent } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";

const LAMP = "(?:lanterns?|lights?|lamps?|torch(?:es)?|bullseyes?|candles?)";
const THERE = "(?:on|upon|at|by|atop|behind|beside|over|to|for|near|on top of|out to)(?: (?:the|that|this|yon|yonder))?(?: top of(?: (?:the|that))?)?";
const SETS = "(?:put|set|leave|left|place|hang|hung|show|light|stand|mount|burn|keep|carry|take|have|get|want|send|rig|fix)";
const WHITE = "(?:white )?rock", MILL = "(?:wind ?)?mill";
const ON = (place: string): RegExp => new RegExp(`\\b${SETS}\\b.*\\b${LAMP}\\b.* ${THERE} ${place}\\b|\\b${LAMP} ${THERE} ${place}\\b.*\\b(?:for us|please|to steer by|to go out by)\\b|\\b(?:light(?: up)?|lit) (?:the )?${place}\\b|\\b${SETS} (?:the )?${place} (?:a )?(?:lit|lighted|light)\\b`);
const ROCK = ON(WHITE), AT_MILL = ON(MILL);
/** Asked what light there is, and not for one. */
const ASKS = /^(?:is|are|was|do (?:you|we|i)|did|what|where|why|how|who|when|can (?:you|we|i) (?:see|make out))\b/;

/** Null unless it is that; and nowhere but where the rock is one of the pilot's marks. */
export function readRockLight(said: string, ctx: ParseContext): DeckIntent | null {
  if (!ctx.marks.some((x) => x.place && x.id === "entry") || ASKS.test(said)) return null;
  return ROCK.test(said) ? { kind: "rock-light" } : AT_MILL.test(said) ? { kind: "rock-light", mill: true } : null;
}
