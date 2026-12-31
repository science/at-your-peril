/**
 * What a captain waits for besides the light, the dark, the boat and an hour (docs/review/misread-orders.md, "What newcomers ask for that the game has no
 * order for"): water on the bar, the tide's turns, the moon, both boats, the surf, the flood to float her. `readWait` (service-words.ts) asks here last.
 * What each comes to, and whether it is to be had at all, is orders/waits.ts.
 */
import type { WaitThing } from "../orders/waits.ts";

const PLACE = "(?: (?:here|to|off|off here|where we are|off the (?:cove|entry|beach)|at the entry))*";
/** "Wait until", "heave to until", "stop here and wait for", "keep the offing till". */
const TILL = new RegExp(`^(?:(?:can|could|shall|should|may) we |let's |let us |we'll |we will |please |now )?(?:(?:stop|stay|lie|lie to|heave to|hold|remain|wait|hold on|bide)${PLACE}(?: and)? )?`
  + `(?:(?:wait|watch and wait|stand by|hold on|stay|stop|lie|lie to|heave to|remain|bide|keep (?:the |our |a good )?offing)${PLACE} )?(?:for|until|till) (?:it'?s |it is |it gets )?(.+)$`);

const US = "(?:us|her|the ship)";
const FALLS = "(?:goes?|gone|going|dies?|died|drops?|dropped|calms?|calmed|settles?|to go|to die|to drop|to calm|to settle) ?(?:down|away)?|(?:is|are|gets?) (?:down|calmer|calm|calm enough|smaller|lower|less|quieter|easier|smoother)|eases?|to ease|moderates?|to moderate";

/** She is off the ground: "she's off", "she floats", "we come off the sand". */
const OFF = "(?:she|the ship|we)(?:'s| is|'re| are)? (?:off|afloat|floating|floats?|lifts?|comes? off|clear|free)(?: (?:of )?the (?:ground|sands?|bank|mud))?(?: again)?";
const WHEN = "(?:when|once|as soon as|the moment)";
const THEN_AFTER = new RegExp(`^(.+?) ${WHEN} ${OFF}$`), THEN_BEFORE = new RegExp(`^${WHEN} ${OFF} (.+)$`);

/** "Set the topsails when she's off": the order that is to wait till she floats, as he would have it by "wait until she floats, then set the topsails". Null if nothing is put off till then. */
export function orderOnceAfloat(said: string): string | null {
  return THEN_AFTER.exec(said)?.[1] ?? THEN_BEFORE.exec(said)?.[1] ?? null;
}

const THINGS: readonly (readonly [WaitThing, RegExp])[] = [
  ["bar", new RegExp(`^(?:there(?:'s| is| will be) )?(?:enough |more |some |deep )?water (?:enough )?(?:for ${US} )?(?:on|over|at) (?:the )?bar(?: for ${US})?$|^(?:the )?bar (?:opens?|is open|to open|is covered|covers|has (?:enough )?water(?: (?:on|over) it)?|will (?:take|float|carry) ${US})$`
    + `|^(?:we|she|the ship) can (?:get|go|cross|pass|sail|come)(?: (?:in|out))?(?: over)? (?:the )?bar$|^there(?:'s| is) (?:enough water|water enough)(?: (?:for ${US}|to (?:go|get|take ${US}) in(?: over (?:the )?bar)?))?$`)],
  ["afloat", new RegExp(`^(?:the )?(?:tide|flood|water) (?:to )?(?:lifts?|floats?) ${US}(?: off)?$|^(?:we|she|the ship) (?:floats?|lifts?|(?:is|are) (?:afloat|floating))(?: again)?$|^(?:we're|she's) (?:afloat|floating)(?: again)?$|^(?:enough water|there(?:'s| is) (?:enough water|water enough)) to float ${US}(?: off)?$|^${OFF}$`)],
  ["high-water", /^(?:near |nearly |about )?(?:the )?(?:high water|top of (?:the )?tide|full tide|height of the tide)$|^(?:the )?tide(?: is|'s) (?:high|full|in|up)$|^(?:the )?tide to (?:be (?:high|full)|come in|fill)$/],
  ["low-water", /^(?:near |nearly |about )?(?:the )?(?:low water|bottom of (?:the )?tide|dead low water)$|^(?:the )?tide(?: is|'s) (?:low|out|down)$/],
  ["ebb", /^(?:the )?ebb(?: tide)?(?: (?:makes|to make|starts|to start|begins|to begin|sets in|to set in|runs|to run|has (?:made|begun|started)))?$|^(?:the )?tide (?:ebbs|to ebb|falls|to fall|goes out|to go out|is (?:ebbing|falling|going out)|(?:starts|begins) (?:to (?:ebb|fall|go out)|ebbing|falling|going out))$/],
  ["flood", /^(?:the )?flood(?: tide)?(?: (?:makes|to make|starts|to start|begins|to begin|sets in|to set in|runs|to run|has (?:made|begun|started)))?$|^(?:the )?tide (?:floods|to flood|makes|to make|rises|to rise|comes in|is (?:flooding|making|rising|coming in)|(?:starts|begins) (?:to (?:flood|make|rise|come in)|flooding|making|rising|coming in))$/],
  ["tide", /^(?:the )?tide (?:turns|to turn|has turned|is turning|changes|to change)$|^(?:the )?turn of (?:the )?tide$|^(?:the )?slack(?: water| tide)?$|^slack water$/],
  ["rock", /^(?:you|we|i|he|they|the lookout) (?:can |could )?(?:see|sight|spot|make out|(?:catch|get|have) (?:a )?(?:sight|glimpse) of) (?:the )?(?:white )?rock(?: again)?$|^(?:the )?(?:white )?rock (?:shows?(?: itself)?|appears|comes (?:out|in sight|into sight)|is (?:seen|visible|in sight|showing)|can be (?:seen|made out))(?: again)?$/],
  ["moonset", /^(?:the )?moon (?:sets|to set|has set|is set|(?:goes|to go|is|has gone) (?:down|in|away)|is gone|goes)$|^(?:the )?moon's (?:down|set|gone)$|^moonset$|^there(?:'s| is) no moon$/],
  ["moonrise", /^(?:the )?moon (?:rises|to rise|has risen|is risen|(?:comes|to come|is) (?:up|out))$|^(?:the )?moon's (?:up|out|risen)$|^moonrise$|^there(?:'s| is) (?:a|some) moon$/],
  ["boats", /^(?:(?:both|all|both of|all of|the 2)(?: of)? )?(?:the |our )?boats(?: to)?(?: (?:both|all))?(?: (?:come|get|be|return|are|have come|have returned|have got))?(?: (?:both|all))?(?: (?:back|home|in|alongside|aboard|off))?(?: again)?$|^(?:both|all) (?:of them )?(?:are |come |to come |get |to be )(?:back|in|alongside|aboard|home)$/],
  ["way", new RegExp(`^(?:the |her |our |all )*way(?:'s| is| has| comes| goes| to come| to go| to be)? (?:all )?(?:off|come off|gone off|gone|lost)(?: (?:of )?${US})?$|^(?:she|the ship|we)(?:'s| is|'re| are| has|'ve| have)? (?:(?:lost|loses|lose) (?:all )?(?:her |our |the )?way|(?:stopped|stops|stop)(?: moving)?|dead in the water|lying still|still|at rest|no (?:more )?way(?: left)?(?: on)?(?: ${US})?)$`)],
  ["surf", new RegExp(`^(?:the )?(?:surf|sea|seas|swell|waves?|breakers)(?: on (?:the|that) beach)? (?:${FALLS})(?: a (?:bit|little))?$|^(?:the )?(?:sea|surf)'s (?:down|gone down|calmer|calm)$|^(?:calmer|calm|calm enough|safe|safe enough)(?: (?:to land|to send (?:the boat|her|them)(?: in)?|on (?:the )?beach|for the boat))$|^(?:a )?(?:calm|calmer|smoother|lighter|less) (?:sea|surf)$`)],
];

/** The thing named after "until" or "for", or null. */
export function readThing(said: string): WaitThing | null {
  const what = TILL.exec(said)?.[1];
  return what ? THINGS.find(([, f]) => f.test(what))?.[0] ?? null : null;
}

/** The same, from words in any order (Jev's `wait_for`). */
export function thingIn(said: string): WaitThing | null {
  if (/\bwhite rock\b/.test(said) && !/\b(?:lights?|lantern)\b/.test(said)) return "rock";
  if (/\bbar\b/.test(said)) return "bar";
  if (/\b(?:float|floats|afloat|lifts?)\b/.test(said)) return "afloat";
  if (/\bmoon(?:set|rise)?\b/.test(said)) return /\b(?:rises?|risen|up|out|moonrise)\b/.test(said) ? "moonrise" : "moonset";
  if (/\b(?:high water|top of (?:the )?tide|full tide)\b/.test(said)) return "high-water";
  if (/\blow water\b/.test(said)) return "low-water";
  if (/\bebb(?:s|ing)?\b/.test(said)) return "ebb";
  if (/\bflood(?:s|ing)?\b/.test(said)) return "flood";
  if (/\b(?:tide|slack)\b/.test(said)) return "tide";
  if (/\b(?:surf|swell|breakers|waves|sea) \b/.test(`${said} `)) return "surf";
  if (/\bboats\b/.test(said)) return "boats";
  if (/\bway\b.*\b(?:off|gone|lost)\b|\b(?:lost|loses|no)\b.*\bway\b/.test(said)) return "way";
  return null;
}
