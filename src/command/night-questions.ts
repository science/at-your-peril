/**
 * Three questions of a captain who talks in whole sentences, in the pilot's channel (docs/review/mission-2-rehearsal.md, "Left"): what is to be done if she is at the bar
 * before there is water on it, whether there is any way yet to bring the men off the beach, and where the pilot would put his pool.
 *
 * Each has one line of its own that the lexicon reads (`readNightAsk`), and the many ways of saying it are rows that give that line (`NIGHT`), tried by `plainAfter`
 * (plain-service.ts) only where nothing else has read the clause. So no line that is read already is taken from its reading. "The" is left out of the words.
 */
import type { ParseContext } from "./context.ts";
import type { Intent } from "../orders/directive.ts";

const EARLY = "what if we are too early for the bar", NO_WAY = "is there no way to get them off", WHERE = "where would you put the pool";

/** The lines of the lexicon's own. */
export function readNightAsk(said: string, ctx: ParseContext): Intent | null {
  if (!ctx.service || !ctx.marks.some((m) => m.place && m.id === "entry")) return null;
  if (said === EARLY) return { kind: "ask", about: "tide", of: "early" };
  if (said === NO_WAY) return { kind: "ask", about: "party", of: "way-off" };
  return said === WHERE ? { kind: "measure", what: "pool-marks" } : null;
}

// ---- Too early for the water ----

const SHE = "(?:we|i|she)", IS = "(?: are| am| is| were| was|'re|'m|'s| should| do)?";
const COME = "(?: (?:get|gets|got|come|comes|arrive|arrives|arrived|reach|reaches|turn up|fetch up|be))?";
const THERE = "(?: (?:up |down |out )?(?:there|(?:to |at |off )?(?:bar|entry|entrance|sands?|channel|mouth|way in|it)))?";
const THEIR_HOUR = "(?: (?:on bar|over bar|on it|over it|for us|for her|for ship|there|yet|to (?:float|take|carry) (?:us|her)(?: (?:in|over))?|to (?:get|go) (?:in|over|across)|to cross|is (?:in|up|there|enough|high enough)|serves|rises|comes(?: (?:in|up))?|makes|has (?:come|risen|made)))*";
/** "Before there's enough water on the bar", "ahead of the tide". */
const BEFORE = `(?:before|ahead of) (?:(?:there(?:'s| is| will be)|we(?:'ve| have)(?: got)?) )?(?:(?:enough|sufficient|any|plenty of) )?(?:water|tide|depth)(?: enough)?${THEIR_HOUR}|before bar (?:opens|is open|can be crossed|has (?:water|enough water)(?: on it)?)`;
const TOO_EARLY = `${SHE}${IS}${COME}${THERE}(?: (?:(?:(?:a bit|a little|much|far|rather|very) )?(?:too )?(?:early|soon)(?: for (?:bar|tide|water|it))?${THERE}|${BEFORE}))+`;
/** "There isn't enough water", "the bar is still shut", "the tide's not in". */
const WHEN_THERE = `(?: (?:when|once|by time|as) ${SHE}${IS}${COME}${THERE})?`;
const NO_WATER = `(?:(?:there(?:'s| is| will be|'ll be)?|we(?:'ve| have| find|'ll have)?(?: got)?) ?(?:isn't |aren't |won't be |haven't (?:got )?|not |no |too little |hardly |still |yet )+(?:enough |sufficient |any )?(?:water|tide|depth)(?: enough)?${THEIR_HOUR}`
  + `|(?:bar|it|entry|tide|water)(?:'s| is)(?: still| yet)? (?:shut|closed|dry|too shallow|too low|too shoal|not (?:in|up|open|deep enough|high enough|covered)|not (?:in|up|open) yet)|(?:bar|it|tide|water) (?:isn't|hasn't) (?:in|up|open|deep enough|high enough|covered|come(?: in| up)?|risen|made)(?: yet)?)${WHEN_THERE}`;
const PLAN = `(?:what(?:'s| is| was| will be| would be)? (?:our |your |my )?plan|what (?:do|should|shall|would|will|can|must|could) (?:we|i|you|she)(?: have (?:us|me|her))?(?: (?:do|advise|suggest|recommend|say))?(?: (?:then|with her))?|what'll (?:we|you|i) do|what do you (?:advise|suggest|propose)|what(?: (?:happens(?: to (?:us|her))?|becomes of (?:us|her)|then|about it))?|how (?:do|shall|will) (?:we|i) manage|where (?:do|should|shall|will|can) (?:we|i|she) (?:wait|lie|go|stay))`;
const JOINS = "(?:(?:and|but|so|well|then) )*", END = "(?: (?:then|sir|pilot|renouf))*";
const WAITS = "(?: (?:out|outside|off|out there|out here|there|here|bar|entry|sands?|for|water|tide|on|on it|till|until|enough|there's|there is))*";

// ---- The men on the beach ----

const SORRY = "(?:(?:those|these|our|his|all|poor|wretched|unhappy|unlucky|unfortunate|brave|other|remaining|rest of|last of|others of|\\d+) )*";
const MEN = `(?:them all|all of them|them|those|others|rest|${SORRY}(?:devils|men|soldiers|royalists|fellows|people|souls|wretches|lads|bretons|frenchmen|chouans|beggars|chaps|troops|them|others)(?: (?:on beach|on sand|in wood|behind|left behind|left|over there|there))*)`;
const OFF = "(?: (?:off|out|away|aboard|on board|back|from there|out of there|off beach|from beach|to ship|tonight|now|yet|still|alive|safe|safely|in time|after all|at all|before (?:day|dawn|daybreak|daylight|9|nine|morning)))*";
const SAVE = `(?:(?:get(?:ting)?|bring(?:ing)?|fetch(?:ing)?|tak(?:e|ing)|sav(?:e|ing)|rescu(?:e|ing)|help(?:ing)?|reach(?:ing)?|collect|have|pull|lift|carry|pick up|go back(?: in)? for|go in for|(?:send|send (?:a |our )?(?:boats?|cutter))(?: (?:back|in))* for|do(?: (?:anything|something|more|else))* (?:for|about)|(?:be )?done(?: more)? (?:for|about)) ${MEN}${OFF})`;
const TRULY = "(?: (?:truly|really|honestly|absolutely|still|now|then|even|possibly))*";

// ---- The pilot's pool ----

const POOL = "(?:this |that |your |our |his )?pool(?: of (?:yours|his))?";
const ON_CHART = "(?: (?:(?:on|in|upon) (?:my |our |your |this )?(?:chart|map)|exactly|precisely|then|now|for me|for us|by (?:your |his )?marks|if you (?:had|have) to))*";
/** "Mark it for me", after the question: the same thing asked. */
const MARK_IT = "(?: (?:(?:and|then|so|please|just|can you|could you|will you|would you) )*(?:mark|put|pencil|show|draw|prick)(?: me| us)? (?:it|that|place|spot|where)(?: (?:down|in|off))?" + ON_CHART + "(?: (?:will you|would you|if you (?:would|will|please)))?)?";
const EXACTLY = "(?: (?:exactly|precisely|abouts|about|then|on earth|(?:on|in|upon) (?:my |our |your |this )?(?:chart|map)))*";

const row = (re: string): RegExp => new RegExp(`^${re}$`);
export const NIGHT: readonly (readonly [RegExp, string])[] = [
  [row(`${JOINS}${PLAN} (?:if|when|should|supposing|suppose) (?:${TOO_EARLY}|${NO_WATER})${END}`), EARLY],
  [row(`${JOINS}(?:if|supposing|suppose) (?:${TOO_EARLY}|${NO_WATER})(?: (?:then )?${PLAN})?${END}`), EARLY],
  [row(`${JOINS}how long (?:do|must|will|would|should|might) (?:we|i|she) (?:have to |need to )?(?:wait|lie off|stand off|lie to)${WAITS}${END}`), EARLY],
  [row(`${JOINS}(?:can|could|may|should|must|do|will) (?:we|she|i) (?:have to |need to )?(?:wait|lie off|stand off|lie to|heave to)(?: (?:outside|off|out there|there|out here|here|off (?:bar|entry|sands?)))* (?:for|till|until) (?:there(?:'s| is) )?(?:enough )?(?:water|tide)(?: enough)?${THEIR_HOUR}${END}`), EARLY],

  [row(`${JOINS}(?:is|isn't|was) there${TRULY} (?:no|any|some|not any|not some|a|nothing|anything|something|no other|another|not|no earthly)(?: (?:way|chance|hope|means|possibility|possible|other|else|left|more|at all))*(?: (?:to|of|for us to|that|which|we|you|i|can|could|might|be))*${TRULY} ${SAVE}${END}`), NO_WAY],
  [row(`${JOINS}(?:can't|cannot|couldn't|can|could)(?: not)? (?:we|i|(?:our |both )?boats?|they|anyone|anybody|nobody)(?: not)?${TRULY} ${SAVE}${END}`), NO_WAY],
  [row(`${JOINS}(?:can't|cannot|couldn't|(?:can|could)(?= you (?:not|still|really|truly))) you(?: not)?${TRULY} ${SAVE}${END}`), NO_WAY],
  [row(`${JOINS}(?:can|could|is|can't|isn't)(?: there)? (?:nothing|anything|something)(?: (?:more|else))? (?:be |to be )(?:done|managed|tried)(?: more)? (?:for|about) ${MEN}${END}`), NO_WAY],
  [row(`${JOINS}(?:do|must|shall|are|have) (?:we|i)${TRULY}(?: (?:just|simply|have to|got to|going to|to))* (?:leave|abandon|lose|forsake|give up|desert) ${MEN}(?: (?:there|here|behind|ashore|to (?:die|french|be taken|their fate|it)))*${END}`), NO_WAY],
  [row(`${JOINS}what (?:about|of|becomes of|will become of|will happen to|happens to) (?!(?:them|those|others|rest)\\b)${MEN}${END}`), NO_WAY],
  [row(`${JOINS}how (?:can|do|could|might|are|shall|will) (?:we|i) (?:going to )?${SAVE}${END}`), NO_WAY],

  [row(`${JOINS}(?:where|whereabouts)${EXACTLY} (?:would|should|do|shall|will|must|could|might|ought) (?:you|i|we) (?:to )?(?:put|place|mark|set|draw|look for|have|pencil|say|reckon|expect|find|plot) ${POOL}(?: (?:is|lies|to be))?${ON_CHART}${MARK_IT}${END}`), WHERE],
  [row(`${JOINS}(?:where|whereabouts)${EXACTLY}(?:'s| is| does) ${POOL}(?: (?:lie|to be))?${ON_CHART}${MARK_IT}${END}`), WHERE],
  [row(`${JOINS}(?:(?:can|could|will|would) you )?(?:show|tell) (?:me|us) (?:where|whereabouts)${EXACTLY} ${POOL}(?: (?:is|lies))?${ON_CHART}${END}`), WHERE],
  [row(`${JOINS}how (?:will|shall|do|would|can|am|are|should) (?:we|i|you) (?:to )?(?:know|tell|recognise|recognize)(?: (?:when|that|if|it is|it's|it|we are|we're|she is|she's|we have reached|we reach|we've reached|we come to|in|at|over|off))* ${POOL}(?: when (?:we|i) (?:see|get|come|are|reach)(?: (?:it|there|to it|in it))?)?${END}`), WHERE],
  [row(`${JOINS}(?:what|which)(?: are| is|'s)? (?:marks?|angles?|bearings?)(?: (?:for|of|gives?|shows?|to|do|should|we|i|find|use|will|tell us))* ${POOL}${END}`), WHERE],
];
