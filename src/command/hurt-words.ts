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
const SOUND_ALONE = new RegExp(`\\b${SOUND}\\b.* or (?:none|nobody|no men|no one|not at all)\\b`);
const ASKS = /^(?:how|why|what|when|where|who|which|is|are|was|were|do|does|did|have|has)\b/;

/** Null unless it is that; and nowhere but where there are soldiers to be brought off by loads. */
export function readSoundFirst(said: string, ctx: ParseContext): DeckIntent | null {
  return ctx.soldiers && !ASKS.test(said) && (FIRST.some((f) => f.test(said)) || SOUND_ALONE.test(said)) ? { kind: "sound-first" } : null;
}

const COUNTED = [
  new RegExp(`^(?:how many|are there(?: any| many)?|have we(?: got)?(?: any| many)?|is there any)(?: of)?(?: (?:the|them|these|those|more|soldiers|royalists))*(?: (?:are|is))? (?:${HURT}|${SOUND})\\b(?!.* (?:we|our)\\b(?! (?:got|have|brought)))`),
];
/** How many of them are hurt, or sound. */
export function readHurtAsked(said: string, ctx: ParseContext): Intent | null {
  return ctx.soldiers && COUNTED.some((f) => f.test(said)) ? { kind: "ask", about: "party", of: "soldiers" } : null;
}

const SEES = "(?:sees?|saw|thinks?|please|pleases|likes?|wish|wishes|wants?|sends?|choose|chooses|will|would)";
const NAMED = "(?:him|m\\.? de kergoat|monsieur de kergoat|de kergoat|kergoat|(?:the |their )?officer)";
const BOATS = /\b(?:boats?|cutter|launch|jolly)\b/;
const TAKE = [
  new RegExp(`\\b(?:take|have|bring|send|accept|receive)\\b.*\\b(?:them|men|soldiers|royalists|${HURT})\\b.*\\bas (?:he|you|they) ${SEES}\\b`),
  new RegExp(`^(?:tell|send word to|say to|let) ${NAMED}\\b.*(?:\\bas (?:he|you) ${SEES}\\b|\\b(?:he|you) (?:has|have) (?:my |the captain's )?(?:leave|permission)\\b|\\b(?:i'll|i will|we'll|we will|he may|he can) (?:take|have|bring) (?:them|(?:all )?(?:his|your|the) men|${HURT}|everybody|everyone)\\b|\\b(?:yes|i agree|i've changed my mind|i have changed my mind)$)`),
  new RegExp(`^(?:let |take |have |(?:i'll|we'll|i will|we will) take )?(?:the |his |your )?${HURT}(?: (?:come|go|may come|may go|can come))* first(?: then)?$`),
  /\b(?:he|you) (?:has|have) my (?:leave|permission)\b/,
];
const tidy = (text: string): string => {
  let said = text.toLowerCase().replace(/’/g, "'").replace(/[.,!?;:]+/g, " ").replace(/\bsir\b/g, " ").replace(/\s+/g, " ").trim();
  for (const lead = /^(?:(?:very )?well|then|no|yes|aye|and|but|(?:my )?monsieur(?! de)|m de kergoat|tell (?:him|m de kergoat|monsieur de kergoat)(?: that)?|say(?: that)?) (?=.)/; lead.test(said);) said = said.replace(lead, "");
  return said.replace(/ (?:please|monsieur|m de kergoat)$/, "");
};
/** M. de Kergoat's men taken as he sends them (orders/kergoat-leave.ts): his leave, or word to him ashore that he has it. */
export function readTakeHisMen(said: string, ctx: ParseContext): DeckIntent | null {
  return ctx.soldiers && !ASKS.test(said) && !BOATS.test(said) && !FIRST.some((f) => f.test(said)) && !REFUSES.some((r) => r.test(said)) && TAKE.some((t) => t.test(said)) ? { kind: "take-his-men" } : null;
}

const REFUSES = [
  /\b(?:none|nobody|no one|not one|no men|no man)\b/,
  new RegExp(`\\b(?:won't|will not|can't|cannot|shan't|shall not|don't|do not|refuse|never|not have|not take)\\b.*\\b(?:hurt|wounded|sick|invalids|cripples|them|men|leave|aboard|board|that)\\b`),
  /^(?:leave|permission) (?:is )?(?:refused|denied)\b|^you (?:have not|haven't|may not|can't|cannot)\b/,
  /^(?:put|take|send) (?:him|them|yourself|yourselves|your men)(?: all)? (?:ashore|back|away|on shore|to the beach)\b|^(?:keep|leave) them (?:in the boat|where they are)$/,
];
const GRANTS = [
  new RegExp(`\\bas (?:he|you|they) ${SEES}\\b`),
  new RegExp(`\\b${HURT}\\b.*\\b(?:first|before)\\b`),
  /\b(?:he|you|they) (?:has|have|may have) (?:(?:my|the captain's) )?(?:leave|permission|it)\b/,
  /^(?:leave|permission)(?: is)? (?:granted|given)\b|^granted$|^by all means$|^of course$|^certainly$|^(?:come|welcome) (?:up|aboard|on board)\b/,
  new RegExp(`^(?:please )?(?:(?:you|he|they) (?:may|can|must|shall) |(?:i'll|we'll|i will|we will) |do )?(?:bring|have|get|let|send|take|help) (?:them|him|(?:all )?(?:your|his|the) men|(?:all|every one|every man) of them|everyone|everybody|(?:the |your )?${HURT})(?: all)?(?: come)?(?: (?:up|aboard|on board|in|off|up the side|over the side))?(?: then| now| at once)?$`),
  /^(?:they|you|he) (?:may|can|shall) (?:all )?come (?:up|aboard|on board)\b/,
];
/** What the captain says to him, asked for his leave: yes, or the sound men first or none. Null for a line that is no answer to it. */
export function readLeave(text: string): "yes" | "no" | null {
  const said = tidy(text);
  if (BOATS.test(said) && !/in the boat$/.test(said)) return null;
  if (FIRST.some((f) => f.test(said)) || REFUSES.some((r) => r.test(said))) return "no";
  return GRANTS.some((g) => g.test(said)) ? "yes" : null;
}
