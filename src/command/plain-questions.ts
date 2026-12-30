/**
 * The plain questions of a captain who knows little of the sea, on mission 2's coast (docs/review/pilots-channel-newcomer.md, "Left, and why"): how many trips
 * the boats can make, how long they take and how many they carry; whether the wind will hold; how long till high water; when it gets light. Each is an `ask`
 * the game has, with what of it is asked (`of`). `readServiceAsk` (service-words.ts) asks here first. The answers are present/boat-answers.ts and sky-answers.ts.
 */
import type { Intent } from "../orders/directive.ts";

const BOAT = "(?:boats?|cutters?|first cutter|jolly boat|launch)", THE = "(?:the |our |each |a |one |1 |both |both the |both our )?";
const IN_TIME = "(?: (?:tonight|now|yet|still|today|in time|on this tide|this tide|in a night|in one night|before .+|by .+|for them|with (?:the )?boats?|in all))*";
const TRIP = "(?:trips?|loads?|journeys?|runs?|passages?|boat ?loads?)";

const TRIPS = [
  new RegExp(`^how many (?:more )?${TRIP}(?: (?:can|could|will|shall|do|may|have|should|must|might|would|are|does|is) (?:(?:${THE}${BOAT}|we|they|she|it|there)(?: (?:make|do|have|got|need|take|manage|get|time|left|to make|to|for|in|be|want))*|needed|left|wanted))?(?: to (?:get|bring|fetch|take|land) .+)?${IN_TIME}$`),
  new RegExp(`^(?:have we|is there|do we have|will there be) (?:the |enough )?time for (?:another|one more|1 more|2 more|more)(?: ${TRIP})?${IN_TIME}$`),
  new RegExp(`^(?:can|could|will|shall|might) (?:we|the boats?|they) (?:be able to |have time to )?(?:get|bring|fetch|take) (?:them all|all of them|all the (?:men|soldiers|royalists)|all (?:60|sixty)|everyone|everybody)(?: (?:off|out|aboard|away|on board|back))?${IN_TIME}$`),
  new RegExp(`^(?:is there|have we|do we have) (?:enough )?time (?:to|for) (?:get|bring|fetch|take|getting|bringing) (?:them all|all of them|everyone|everybody|them)(?: (?:off|out|aboard|away|on board|back))?${IN_TIME}$`),
];

const TAKES = [
  new RegExp(`^how long (?:will|does|do|would|should|is|are) ${THE}(?:${BOAT}|${TRIP}|boat trip)(?: (?:be|take|need|want|gone|away))*(?: (?:to (?:go|get|row|pull|come|make|do) .+|there and back|each way|over it|in|ashore|for (?:a|one|1|each) trip|on (?:a|one|1|each) trip|to (?:the )?(?:beach|shore|cove)))*$`),
  new RegExp(`^how long (?:between|for) (?:the |each |a |one |1 )?(?:${TRIP}|boats?)$|^how long (?:there and back|is it there and back|for (?:the boats?|the cutter) to (?:go|get) (?:in|there) and (?:back|come back))$`),
];

/** "How long is a trip from here?": each boat's, and how many there is time for (docs/review/mission-2-night-of-the-28th.md). */
TAKES.push(new RegExp(`^how long (?:is|does|will|would) (?:a|the|each|every|1|one) (?:boat )?${TRIP}(?: (?:take|be|last))?(?: (?:from here|now|to the beach|there and back))*$`));

const CARRIES = [
  new RegExp(`^how many(?: (?:men|people|soldiers|royalists|of them|passengers|marines|hands))? (?:can|will|does|do|could|would) (?:${THE}${BOAT}|she|they) (?:each )?(?:carry|hold|take|bring|fit|bring off|take in|have room for)(?: (?:off|each|at a time|at once|in a trip|in one trip|on each trip|a trip|each trip|every trip|altogether|between them|together))*$`),
  new RegExp(`^how many(?: (?:men|people|soldiers|of them))? (?:can (?:we|you) (?:take|bring|carry|get|fit|send|put|bring off|get off)(?: in)?|(?:go|fit|get|goes)(?: in| into)?|to)(?: (?:at a time|at once|in a trip|each trip|a trip|${THE}${BOAT}|in to ${THE}${BOAT}))+$`),
  new RegExp(`^how (?:big|large) (?:is|are) ${THE}${BOAT}$|^what (?:can|will|does|do) ${THE}${BOAT} (?:carry|hold)$`),
];

const WIND = "(?:the |this )?(?:wind|breeze)", BLOWS = "(?:hold|last|change|shift|drop|die|fall|rise|get up|go round|veer|back|stay|keep|serve|freshen|increase|fail|turn|stand|blow)";
const HOLDS = [
  new RegExp(`^(?:will|might|could|may|does|shall|do you think|would) ${WIND} (?:will )?(?:be going to )?${BLOWS}(?: (?:up|down|away|round|out|as it is|steady|like this|harder|there|true|for us|us))*(?: (?:tonight|until .+|till .+|all night|long|much longer|for long|soon|again|through the night))*$`),
  new RegExp(`^is ${WIND} (?:going|likely|about) to ${BLOWS}(?: (?:up|down|away|round|out|as it is|steady|like this|harder|there|true|for us|us))*(?: (?:tonight|until .+|till .+|all night|long|soon|again))*$`),
  new RegExp(`^how long will ${WIND} (?:hold|last|stay|serve|stand|keep)(?: .+)?$|^can we (?:count|rely|depend) on (?:the |this )?wind$|^what (?:does|is) the (?:glass|barometer)(?: (?:say|do|doing|like))?$|^how(?:'s| is| stands) the (?:glass|barometer)$|^is the (?:glass|barometer) (?:falling|rising|steady|high|low)$`),
  /^(?:will|is) (?:it|there) (?:going to )?(?:be )?(?:blow(?: up| harder| hard| a gale)?|a gale|a storm|a blow|more wind)(?: (?:tonight|later|before .+))*$/,
];

const TACKS = "(?:tack|stay|go about|come about|go round|come round|tack her)", AT_THIS = "(?: (?:at this speed|at this pace|like this|as we are|as she is|now|here|yet|with this way on(?: her)?|in this wind|in this sea|under this sail))*";
const STAYS = [
  new RegExp(`^(?:can|will|would|could|shall) (?:we|she|the ship) (?:be able to )?${TACKS}${AT_THIS}$`), new RegExp(`^will (?:we|she) miss stays${AT_THIS}$`),
  new RegExp(`^(?:have we|has she|is there|do we have|does she have) (?:got )?(?:the |enough )?(?:way|speed)(?: enough)?(?: on(?: her)?)? to ${TACKS}${AT_THIS}$`),
  new RegExp(`^(?:are we|is she) (?:going |moving |sailing )?(?:fast|quick|slow) ?(?:enough )?to ${TACKS}${AT_THIS}$`), new RegExp(`^(?:are we|is she) (?:going |moving |sailing )?too slow(?:ly)? to ${TACKS}${AT_THIS}$`),
];

const HOW_LONG = "(?:how long(?: is it| have we| will it be| do we have)?|how much (?:time|longer)(?: is there| have we)?)(?: got)?(?: left)? (?:till|until|to|before)", WHEN = "(?:when|what time|at what time|how soon)";
const TIDES: readonly (readonly ["high" | "low" | "turn", RegExp])[] = [
  ["high", new RegExp(`^${HOW_LONG} (?:it is |it's )?(?:the )?(?:high water|top of (?:the )?tide|tide is (?:high|full|in|up)|ebb(?: (?:makes|starts|begins|sets in))?|tide (?:goes out|falls|starts to (?:fall|go out|ebb)))$|^${WHEN} (?:does|will|is) (?:the )?(?:ebb|tide) (?:to )?(?:make down|start (?:to (?:fall|ebb|go out)|falling|ebbing|going out)|begin(?: to (?:fall|ebb|go out))?|go out|fall)$|^${WHEN} (?:does|will) the ebb (?:make|start|begin|set in)$`)],
  ["low", new RegExp(`^${HOW_LONG} (?:it is |it's )?(?:the )?(?:low water|tide is (?:low|out|down)|flood(?: (?:makes|starts|begins|sets in))?|tide (?:comes in|rises|starts to (?:rise|come in|flood|make)))$|^${WHEN} (?:does|will) the (?:flood (?:make|start|begin|set in)|tide (?:start (?:to (?:rise|flood|come in)|rising|coming in)|come in|rise))$`)],
  ["turn", new RegExp(`^${HOW_LONG} (?:the )?(?:tide (?:turns|changes)|turn of (?:the )?tide|slack(?: water)?)$|^how (?:long|much longer) will the (?:tide|flood|ebb) (?:make|run|last|serve|hold|flow)$|^${WHEN} (?:is|will be) (?:the turn of the tide|slack water|the tide turning)$`)],
];

const DAY = "(?:daylight|dawn|daybreak|sunrise|sun ?up|first light|morning|day|the dawn|the morning|the sunrise)";
const LIGHT = [
  new RegExp(`^${WHEN} (?:(?:does|will|is) it (?:going to )?(?:be |get |become |grow )?(?:fully |full )?(?:light|day|daylight|morning)|(?:is|'s|will be|comes) ${DAY}|does (?:the )?(?:day|dawn|morning) (?:break|come|dawn)|(?:does|will) the sun (?:rise|come up|get up|be up))(?: (?:again|here|tomorrow|in the morning|enough))*$`),
  new RegExp(`^${HOW_LONG} (?:${DAY}|it (?:is|gets|will be) (?:light|day|daylight)|it's (?:light|day)|the sun (?:rises|comes up|is up)|day (?:breaks|comes))(?: again)?$`),
  /^how long (?:is|will) (?:the )?night(?: (?:be|last))?$|^how (?:long|much) (?:darkness|dark|night)(?: (?:have we|is left|is there|do we have))*(?: left)?$/,
];

const WE = "(?:we|she|the ship)", WE_ARE = `(?:${WE}(?: are| is| were|'re|'s)?|we're|she's)`;
/** "What becomes of us if we're still here at daybreak?", "what if it gets light and we're still here?" (docs/review/mission-2-rehearsal.md). */
const BY_DAY = new RegExp(`^what(?: (?:becomes|will become|would become|happens|will happen|would happen|comes)(?: (?:of|to) (?:us|her|the ship))?)? if ${WE_ARE}(?: (?:are|still|sat|sitting|lying|left|caught|stuck|fast|be|found|seen|get caught|here|there|in here|in the pool|at anchor|on the sand|inside|yet))* (?:at|by|in|when|come|till|until|after) (?:${DAY}|it(?:'s| is| gets)? (?:light|day)|the sun(?:'s| is) up)$`);
/** "Is there still daylight enough for it?", "have we light enough to go in?" */
const LIGHT_LEFT = [
  /^(?:is|have|has|do|will|would)(?: (?:there|we|it|be|still|yet|have|got))* (?:day)?light enough(?: (?:left|yet|still|for (?:it|that|us|this)|to (?:go|get|stand|take her|run) in(?: by)?|to do it(?: by)?|to see by))*$/,
  /^(?:is|have|has|do|will|would)(?: (?:there|we|it|be|still|yet|have|got))* enough (?:day)?light(?: (?:left|yet|still|for (?:it|that|us|this)|to (?:go|get|stand|take her|run) in(?: by)?|to do it(?: by)?|to see by))*$/,
];
/** "What's that on the land, to the left?", "what can we see on the shore?" */
const ON_LAND = /^what(?:'s| is| are| do| can) (?:(?:that|this|it|those|we|you|i|there|see|make|out|over|can|big|tall|white|dark|thing|shape|building|make of that)\b ?)*(?:up )?(?:on|upon|along|above) (?:the|that) (?:land|shore|coast|cliffs?|hills?|hillside|headland)(?: over there)?(?: (?:to|on|over to|off to) (?:the |our )?(left|right|larboard|starboard|port)(?: hand| side| bow)?)?$/;

const any = (fs: readonly RegExp[], said: string) => fs.some((f) => f.test(said));

/** "How long would it take to weigh?", "how long to get the anchor up?" (T284). */
const WEIGH = /^how (?:long|soon|quickly)(?: (?:will|would|does|can|could|is))?(?: (?:it|we|you|she))?(?: (?:take|need|be))?(?: (?:us|you|her))?(?: (?:to|for))? (?:weigh(?:ing)?|(?:get|getting|have|heave|bring|raise|raising)(?: up)? the anchor)(?: anchor| the anchor)?(?: (?:up|off the bottom|now|from here))*$/;

/** The question, or null when it is none of these. */
export function readPlainAsk(said: string): Intent | null {
  if (WEIGH.test(said)) return { kind: "ask", about: "anchor", of: "weigh" };
  if (any(TRIPS, said)) return { kind: "ask", about: "party", of: "trips" };
  if (any(TAKES, said)) return { kind: "ask", about: "party", of: "trip" };
  if (any(CARRIES, said)) return { kind: "ask", about: "party", of: "holds" };
  if (any(HOLDS, said)) return { kind: "ask", about: "weather", of: "hold" };
  if (any(STAYS, said)) return { kind: "ask", about: "weather", of: "stays" };
  const tide = TIDES.find(([, f]) => f.test(said))?.[0];
  if (tide) return { kind: "ask", about: "tide", of: tide };
  if (any(LIGHT, said)) return { kind: "ask", about: "hour", of: "day" };
  if (BY_DAY.test(said)) return { kind: "ask", about: "hidden", of: "day" };
  if (any(LIGHT_LEFT, said)) return { kind: "ask", about: "hour", of: "light" };
  const land = ON_LAND.exec(said);
  if (land) return { kind: "ask", about: "sight", of: "land", ...(land[1] ? { side: /^(?:right|starboard)$/.test(land[1]) ? "starboard" as const : "larboard" as const } : {}) };
  return null;
}
