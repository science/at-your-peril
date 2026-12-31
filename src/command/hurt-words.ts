/** The hurt and the sound among the soldiers on the pilot's beach (orders/hurt-first.ts): the sound men asked for before the hurt, and how many there are of either. */
import type { DeckIntent, Intent } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";

const WHO = "(?:men|ones?|soldiers|royalists|bretons|fellows|lads|troops|people|cases)";
const SOUND = `(?:(?:sound|fit|fittest|healthy|healthiest|able bodied|able|unhurt|unwounded|uninjured|strong|strongest|fighting) ${WHO}|(?:sound|fit|healthy|unhurt|unwounded|able bodied)|(?:men|those|ones) (?:who|that) (?:can|are able to|could|are fit to) (?:fight|walk|stand|carry|bear|use|serve)(?: (?:arms|a musket))?|(?:men|those|ones) (?:who|that) are (?:fit|sound|healthy|well|unhurt|not hurt|not wounded))`;
const HURT = `(?:(?:wounded|hurt|sick|injured|ill|lame)(?: ${WHO})?)`;
const FIRST = [
  new RegExp(`\\b${SOUND}\\b.*\\b(?:first|before|ahead of|instead of|rather than|sooner than)\\b`),
  new RegExp(`\\b(?:only|just|none but|nobody but|nothing but)(?: (?:the|his|your))? ${SOUND}\\b|\\b${SOUND} only\\b`),
  new RegExp(`\\b${SOUND}\\b.*\\b(?:and|not) (?:.* )?(?:leave|not|without)?(?: (?:the|his))? ?${HURT}\\b`),
  new RegExp(`\\b(?:leave|keep|hold)(?: back)? (?:the |his )?${HURT}(?: back)? (?:till|until|to|for|behind)\\b|^leave (?:the |his )?${HURT}$`),
  new RegExp(`\\b${HURT} (?:can|could|must|may|should|will|shall|will have to|are to|to) (?:wait|go last|come last|be left|follow|stay)\\b|\\b${HURT} (?:last|afterwards?)\\b`),
];
const ASKS = /^(?:how|why|what|when|where|who|which|is|are|was|were|do|does|did|have|has)\b/;

/** Null unless it is that; and nowhere but where there are soldiers to be brought off by loads. */
export function readSoundFirst(said: string, ctx: ParseContext): DeckIntent | null {
  return ctx.soldiers && !ASKS.test(said) && FIRST.some((f) => f.test(said)) ? { kind: "sound-first" } : null;
}

const COUNTED = [
  new RegExp(`^(?:how many|are there(?: any| many)?|have we(?: got)?(?: any| many)?|is there any)(?: of)?(?: (?:the|them|these|those|more|soldiers|royalists))*(?: (?:are|is))? (?:${HURT}|${SOUND})\\b(?!.* (?:we|our)\\b(?! (?:got|have|brought)))`),
];
/** How many of them are hurt, or sound. */
export function readHurtAsked(said: string, ctx: ParseContext): Intent | null {
  return ctx.soldiers && COUNTED.some((f) => f.test(said)) ? { kind: "ask", about: "party", of: "soldiers" } : null;
}
