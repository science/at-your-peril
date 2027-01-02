/**
 * A night's service in an ordinary player's words (T218, docs/review/landing-words.md): what is asked of us, the light
 * ashore, the passengers, whether we are seen, how near we can get and how long it will take; and the orders to stand in
 * nearer, to wait for something, and to be gone. Each reads the whole clause, as the normaliser leaves it.
 */
import { readHurtAsked } from "./hurt-words.ts";
import type { ParseContext } from "./context.ts";
import type { Intent } from "../orders/directive.ts";
import { numberWords } from "./normalise.ts";
import { findOffPlace, parseMark } from "./slots.ts";
import { readBoatChannel } from "./boat-channel.ts";
import { readNightAsk } from "./night-questions.ts";
import { readPlainAsk } from "./plain-questions.ts";
import { readThing, thingIn } from "./wait-words.ts";

const any = (fs: readonly RegExp[], said: string) => fs.some((f) => f.test(said));

const WE = "(?:we|i|you|us)";
const PEOPLE = "(?:passengers|agents|guests|count(?: and (?:the )?(?:others|rest))?|party|landing party|others|gentlemen|friends|gold|chest|money)";
const LIGHT = "(?:light|lights|lantern|signal|signals|flash|flashes)";

/** What is asked of us now. "What should I do?" is the master's advice, read elsewhere. */
const TASK = [
  /^what(?: do| must| have| should| am| are| can| could)? (?:we|i)(?: have| got| supposed| meant| ordered| need| to)* (?:to )?(?:do|be doing)(?: (?:here|next|first|tonight|then|now))?$/,
  /^what(?:'s| is| are|'re)? (?:my|our|the|your|his) (?:orders?|mission|task|job|objectives?|goals?|aims?|business|purpose|instructions|assignment)(?: (?:here|now|tonight|again))?$/,
  /^what(?:'s| is) (?:my|our|the) situation(?: (?:here|now))?$|^(?:how|where) do we stand(?: now)?$/,
  /^what(?:'s| is)? (?:next|now|to do(?: (?:now|next))?|to be done(?: (?:now|next))?|left(?: to do)?|the plan|the next (?:thing|step))$/,
  /^(?:what|and) (?:now|next)$|^now what$|^and now$/,
  /^is there (?:anything|something) (?:else|more|left)(?: (?:to do|to be done|for us(?: to do)?|we (?:need|have) to do))?$|^(?:anything|what) else(?: to do)?$/,
  /^(?:mission|job|task|service|work) (?:is )?(?:complete|completed|done|accomplished|over|finished)$|^(?:are|have) we (?:done|finished)(?: here)?$|^(?:is|was) (?:that|it) (?:it|all|over)$/,
  /^(?:why|what) are we (?:here|here for|doing here|doing)$|^remind me (?:of )?(?:what )?(?:my |our |the )?(?:orders|we are here for|what to do|we have to do)$/,
  /^i (?:do not|don't) know what to do$|^(?:please )?help me(?: please)?$|^i(?:'m| am) (?:lost|stuck|confused)$/,
  /^what (?:should|must|shall|do) (?:we|i) (?:do|be doing)(?: (?:now|next|here|tonight|until then|till then))*$/,
];

/** The friends' light: when, where, what it is, whether it has shown, and whether they have seen ours. */
const LIGHT_ASKED = [
  new RegExp(`^(?:can|could|will|would|shall|should) (?:we|you|the lookouts?) (?:be able to )?(?:see|make out|sight) (?:the |their |any |a )?${LIGHT} from (?:here|this far(?: out)?|where we (?:are|lie)|this distance)$`),
  /^(?:should|shall|must|do|can) (?:i|we) (?:answer|reply to|signal back to|flash back to|signal|reply|signal back|flash back|flash)(?: (?:them|it|now|yet|the light|their light|the signal|back))*$|^(?:how|what) (?:do|shall|should|can|must|could) (?:i|we) (?:answer|reply|signal)(?: (?:them|it|back|the light|to them))*$|^what(?:'s| is) (?:our|the) answer$/,
  new RegExp(`^(?:when|what time|at what time|how soon|what hour)(?: will| do| does| should| shall| can| is| are| would)? (?:\\S+ ){0,4}${LIGHT}(?: (?:be )?(?:due|shown?|begin|start|come|on|lit|appear|expected|given|made))?$`),
  /^(?:when|what time|at what time)(?: will| do| should| are) (?:they|the friends|our friends)(?: going to)? (?:signal|show(?: (?:it|themselves|a light|their light|the light))?|flash|light it)(?: us)?$/,
  new RegExp(`^what(?:'s| is| was| will be| sort of| kind of)? (?:the |their |our )?${LIGHT}(?: (?:are|is|do|should|will|shall|must) (?:we|i|they|it|the friends)(?: \\S+){0,4}| (?:be|look like|for))?$`),
  new RegExp(`^what does (?:the |their )?${LIGHT} (?:look like|mean)$|^what (?:are we|am i|do we) (?:looking|look|watching|waiting) (?:for|out for)$`),
  new RegExp(`^(?:where|where'll)(?: will| should| would| do we look for| shall we see)? (?:the |their )?${LIGHT}(?: (?:be|show|appear|come from))$|^where (?:do|should|shall) (?:we|i) look(?: for (?:it|(?:the |their )?${LIGHT}))?$`),
  new RegExp(`^(?:(?:is|was) there |(?:have (?:you|we) (?:had |seen )?|do (?:you|we) (?:have |see )?|can (?:you|we) see ))?(?:any |a |the |their )?(?:sign of |sight of |news of )?(?:any |a |the |their |our friends' |the friends' )?${LIGHT}(?: (?:yet|ashore|on the shore|from the shore|from (?:our|the) friends|on the beach))*$`),
  new RegExp(`^(?!.*\\b(?:see|seen|saw|made out|make out) us\\b)(?:did|have|do|can|could|will) (?:they|the friends|our friends|the shore|those ashore) (?:see|seen|saw|answer|answered|get|got|made out|make out) (?:our |my |the |us|it)?(?: ?(?:${LIGHT}|answer|reply|it|us))?(?: yet)?$`),
  new RegExp(`^(?:keep|have|set|post|tell the lookouts? to keep)(?: (?:a|your|an))?(?: (?:good|sharp|bright))?(?: (?:lookout|look out|eye out|eyes? open|watch|eyes? peeled))(?: out)?(?: (?:for|on|toward|towards))? (?:the |their |any )?(?:${LIGHT}|shore|beach)(?: (?:ashore|on the shore|from the shore|on the beach))?$`),
  new RegExp(`^(?:watch|look|look out|watch out|keep watching) for (?:the |their |any |a )?${LIGHT}(?: (?:ashore|on the shore|from the shore|on the beach))?$`),
  new RegExp(`^has (?:the |their )?${LIGHT} (?:been )?(?:shown|showed|appeared|come|seen)(?: yet)?$|^(?:how many|which) flashes(?: .*)?$`),
];

/** Our people for the shore: where they are, who they are, who takes them, how long, and their gold. */
const PARTY_ASKED = [
  // The men brought off by loads (ferry.ts): "how many soldiers are left?", "how many have we aboard?"
  /^how many (?:more )?(?:of )?(?:the )?(?:soldiers|royalists|men|troops|of them)?(?: ?(?:are|have|remain))?(?: (?:we|there|they))?(?: (?:left|still|yet|to come|aboard|on board|ashore|on (?:the )?beach|brought off|got off|got aboard|come aboard|come off))+$/,
  new RegExp(`^(?:where|how|who|what)(?:'s| is| are| about|'re| of)? (?:the |our |their )?${PEOPLE}(?: (?:now|doing|getting on|at))?$`),
  /^who(?:'s| is| are) (?:going|to go|to be landed|being landed|landing|we landing|they)(?: (?:ashore|in|in the boat|on shore|over the side))?$|^who(?:'s| is)? (?:aboard|on board) (?:to land|for the shore)$|^how (?:did|have) (?:they|the passengers|our friends) (?:fare|fared|got? on|get on|done|do)(?: (?:ashore|on shore|in france))?$|^how many (?:are (?:they|there|going)(?: ashore)?|passengers(?: (?:are there|have we))?)$/,
  /^who(?:'s| is| will| shall)? (?:commands?|commanding|in command of|in charge of|takes?|taking|to take|has|be in|goes in|going in|steers?|leads?) (?:the |them |our )?(?:boat|cutter|launch|landing|landing party|in|ashore|passengers)(?: (?:in|ashore))?$/,
  new RegExp(`^(?:are|have|is|did|has) (?:the |our )?(?:${PEOPLE}|they|them|everyone) (?:gone |got |get |been |go |all )*(?:land|landed|ashore|on shore|safe|safely|away|down safe|there|aboard|on board|ready|in the boat|off)(?: (?:ashore|safely|safe|yet|all right|now))*$`),
  /^(?:how long|what time|when|how soon) (?:will|would|does|do|should|to|for)(?: it| the boat| the cutter| they| them| the passengers| the party)? ?(?:take|be)?(?: (?:it|them|the boat|the cutter|the passengers|us|mr \S+))? ?(?:to )?(?:get|reach|pull|row|land|go|be|come)(?: (?:them|in|ashore|there|back|to|the|shore|beach|cove|landed|on shore|to the boat))*$/,
  new RegExp(`^(?:get|tell|have|order|call|ask|warn|bid|rouse|muster|prepare|ready|see)(?: up)? (?:the |our )?(?:${PEOPLE}|them) (?:up |to )?(?:(?:be |get |make |stand |themselves |come |go )*(?:ready|by|prepared?|on deck|up|prepare)(?: (?:themselves|to go(?: ashore)?|to land|for (?:the )?(?:boat|shore|landing)))?)$`),
  new RegExp(`^(?:prepare|ready|muster|warn|rouse|call|call up) (?:the |our )?${PEOPLE}$|^prepare (?:to land|for (?:the )?landing)(?: (?:the |our )?${PEOPLE})?$`),
];

/** The royalist soldiers aboard for a raid (the-royalists.md, R4): how many, or where they are. */
const ROYALISTS_ASKED = /^(?:how many|have we(?: got)?(?: any)?|are there(?: any)?|where are|what of|what about)(?: of)? (?:the |these |our )?(?:royalists?(?: soldiers| men)?|soldiers|bretons)(?: (?:are|have|do|there|we|got|left|aboard|on board|with us|now))*$/;

/** The light looked for or reported by the captain himself: a hand sent up to look for it has his orders already. */
const LIGHT_LOOK = [
  new RegExp(`^(?:send|get|put|have) (?:someone|somebody|a man|a hand|a lookout|a look out|mr \\S+)(?: (?:up|to|go|aloft|the|mast|masthead|mast ?head|top))* (?:to )?(?:look|watch) (?:out )?for (?:the |their |any )?${LIGHT}$`),
  new RegExp(`^(?:we|i) (?:can )?(?:see|have seen|saw|have) (?:the |their |a )?${LIGHT}(?: (?:now|sir))?$|^there(?:'s| is) (?:the |their |a )${LIGHT}$`),
];

/** The water under her, in the words of a captain who fears the ground: the cast of the lead answers him. */
const DEEP_ENOUGH = /^(?:are we|is she|is the ship) (?:safe|in danger)(?: (?:here|now|where (?:we are|she is|she lies)))*$|^(?:is it|is the water|is there) (?:deep enough|enough water|too shallow|shallow)(?: (?:here|for (?:us|her|the ship)|under (?:us|her)|in there))*$|^(?:are we|will we|is she|will she|shall we|are we going to|is she going to)(?: (?:going to|about to|likely to))? (?:run aground|hit (?:the )?(?:rocks?|bottom|ground)|strike|ground|go aground)(?: (?:here|soon))?$/;

/** Where to go for more water: "which way is the deep water?" (a playtest, 2026-12-26, with five fathoms under her). */
const DEEP_WHERE = /^(?:which way|where|which way out|what way)(?: (?:is|lies|to|do we find|for))+ (?:the )?(?:deep|deeper|safe|open|clear) water$/;

/** Whether the boat is back with us. */
const BOAT_BACK = /^where(?:'s| is) mr lisle(?: now)?$|^(?:is|has) (?:the |our )?(?:boat|cutter) (?:away|gone|off|left|ready|in the water|out)(?: yet)?$|^(?:has|is|did|when will|when is|where is) (?:the |our )?(?:boat|cutter)(?: (?:got|come|be|get|coming))?(?: (?:back|returned|return|home|alongside))?(?: (?:yet|now))?$|^why (?:is|has|isn't|hasn't) (?:the |our )?(?:boat|cutter)(?: (?:not|come|got))*(?: (?:back|returned))?(?: yet)?$/;

/** Whether we are seen from the shore. */
const HIDDEN_ASKED = [
  /^how far (?:off|away|out)? ?(?:can|could|will|would) (?:they|the french|anyone|the battery|the (?:look ?outs?|soldiers)) (?:see|make out|spot) (?:us|the ship|her|a ship)(?: from .*)?$/,
  /^(?:are|is) (?:any )?(?:our |the )?(?:lights?|lanterns?) (?:on|out|lit|showing|still on|still lit|still showing)$|^are we (?:lit up|lit)$|^(?:when will it|will it) be dark(?: (?:soon|yet))?$/,
  new RegExp(`^(?:can|could|will|would|do|did|have) (?:they|anyone|anybody|someone|the lugger|the french|the enemy|the shore|the battery|those ashore|people|the (?:look ?outs?|coast ?guard|soldiers|garrison)) (?:be able to )?(?:see|seen|make out|made out|spot|spotted|notice|noticed|sight|sighted) (?:us|the ship|our lights?|we)(?: (?:from|on|here|now|yet)(?: .*)?)?$`),
  new RegExp(`^(?:are|have|can|could|might|will) ${WE} (?:been |be )?(?:well )?(?:hidden|unseen|seen|visible|spotted|noticed|dark|darkened|invisible|sighted|watched|discovered)(?: (?:enough|yet|from .*|here|now|by .*))*$`),
  /^is (?:anyone|anybody|someone|the enemy) (?:watching|looking)(?: (?:us|at us|out|for us))?(?: .*)?$|^(?:are|is) (?:the ship|she|we) (?:dark|darkened|hidden|showing (?:any |a )?lights?)$/,
  /^(?:is it|is it now) (?:dark|dark enough)(?: (?:yet|enough|now|to go in|to land))*$|^when (?:will it (?:be|get) dark|does it get dark|is (?:it dark|sunset|nightfall))$|^how long (?:until|till|before) (?:it'?s |it is )?(?:dark|nightfall|sunset)$/,
  /^how (?:long|much time|much (?:day)?light)(?: (?:have we(?: got)?|is there|is left|left|do we have))*(?: (?:until|till|before) (?:the )?(?:light|daylight|sun) (?:goes|fails|is gone|sets))?$|^how long (?:will|does|do we have) (?:the )?(?:light|daylight)(?: last| hold| serve(?: us)?)?$/,
];

/** How long until she is there. */
const ARRIVAL = [
  /^how long(?: is it| will it be| will it take(?: us)?)?(?: (?:until|till|before|to|for us to))? (?:we|us|she|get|reach|make|be|arrive|are|we'?re|are we)(?: (?:get|reach|arrive|are|be|make|will be|there|to|in|at|off|close|the|cove|beach|shore|land|landing|place|nearer|it))*$/,
  /^when (?:will|shall|do|should|are) (?:we|she) (?:get|be|arrive|reach|make|come)(?: (?:there|to|at|off|in|up|the|cove|beach|shore|land|landing|place|it))*$/,
  /^(?:are|is) (?:we|she) (?:nearly |almost )?there(?: yet)?$|^how much (?:further|farther|longer)(?: (?:is it|to go|have we(?: to go)?))?(?: to (?:the )?(?:cove|beach|shore|land))?$/,
];

const NEAR = "(?:close|closer|near|nearer|further in|farther in)";
const LAND_AT = "(?:to|toward|towards|in to|on|of)? ?(?:the |that )?(?:land|shore|beach|coast|cove|landing place|landing|place)";
const HOW_CLOSE = [
  /^(?:should|shall|must|do) (?:we|i) (?:get|go|need to (?:get|go|be)|stand|be|have to get) (?:any |much |a (?:little|bit) )?(?:closer|nearer)(?: in)?$/,
  new RegExp(`^how ${NEAR.replace("closer|", "").replace("|nearer|further in|farther in", "|far in")}(?: in)? (?:can|may|could|should|shall|dare|will|do|must) (?:we|you|she|i)(?: (?:get|go|stand|lie|take her|bring her|come|be|need to be|safely|dare))*(?: in)?(?: ${LAND_AT})?(?: safely)?$`),
  new RegExp(`^(?:is it|are we|is this|is that|is she) (?:close|near) enough(?: in)?(?: (?:to (?:send|land).*|${LAND_AT}))?$|^(?:are we|is she) too (?:close|far|near)(?: (?:in|out|off))?(?: ${LAND_AT})?$`),
];
/** The same asked in a raid (a newcomer's play, 2026-12-28): of the battery as well as the beach, and of an attack; and the short ways of asking. */
const RAID_AT = / (?:to|of|from|for) (?:(?:the |their )?(?:battery|batteries|guns?|fort|cape|town|village|strand|enemy|french|men|marines|party|boats?|cutter)(?: (?:on|above|under|below) the (?:cape|town|point))?|(?:attack|storm|strike|take|raid|begin|start)(?: .*)?)$/;
const RAID_CLOSE = /^(?:close|near) enough(?: yet| now)?$|^can (?:we|she|i|you) (?:get|go|lie|come|stand|take her) any (?:closer|nearer)(?: in)?$/;
const HOW_FAR_OUT = /^how far (?:out|off|away|off shore|offshore|off the shore|from shore)(?: (?:are|is) (?:we|she))?(?: (?:now|here))?$/;
const SAFE = /^(?:is it|would it be|will it be) (?:too )?(?:safe|dangerous|risky|fit|possible)(?: enough)?(?: (?:to|for the boat to|for them to) (?:land|go in|go ashore|send (?:them|her|the (?:boat|cutter|passengers)) in|get ashore))?(?: (?:tonight|now|them|here|yet))*$|^can we land(?: (?:them|the passengers))?(?: (?:tonight|now|here|yet))*$/;

/** The officers' advice asked for in a captain's own civil words (T262): "I'd welcome your advice on our situation". What it is on may be left out. */
const OUR_CASE = "(?: (?:on|about|as to|regarding|concerning|in|of) (?:(?:our|the|this|my) (?:present |current )?(?:situation|position|case|predicament|state|matter|affairs)|this|it|matters|things|(?:what|how) (?:to do|to proceed|to go on|we (?:should|might|ought to|can|could) do|(?:we|i) do)(?: (?:now|next|here|first))?|how to (?:proceed|go on|begin|start)|how we stand))?(?: (?:now|here|at present))?";
const ADVICE = "(?:advice|counsel|opinion|opinions|view|views|thoughts|judgement|suggestions)";
const WELCOME_ADVICE = [
  new RegExp(`^(?:i'd|i would|i should|we'd|we would|i'll|i) (?:(?:very )?much )?(?:welcome|value|like|appreciate|want|need|be (?:very )?(?:glad|grateful|pleased) (?:of|for|to have|to hear)|have|hear|take)(?: to (?:have|hear))? (?:your |some |any |the master's |the lieutenant's |the officers' )?${ADVICE}${OUR_CASE}$`),
  new RegExp(`^(?:(?:what(?:'s| is| are)|give me|let me have|let me hear|may i have|can i have) )?your ${ADVICE}${OUR_CASE}$`),
  new RegExp(`^advise (?:me|us)${OUR_CASE}$`),
];

/** To be got off the ground: what the master would do about it, or would have done. */
const GET_OFF = /^(?:how (?:do|can|shall|will|might|are) (?:we|i)(?: to)? )?(?:get|press|work|bring) (?:(?:her|us|the ship|ship|the sloop) )?off(?: (?:again|now|with (?:more )?(?:sail|sails|canvas)|under sail|(?:of )?(?:the |this )?(?:sand|bank|ground|mud|shoal|bottom)))*$/;

/** Whether the boat can be sent, from the ship to the beach (T225): getting her into the water, and the surf at the other end. */
const BOAT_OUT = [
  /^(?:can|could|should|shall|may|will|would) (?:we|i|the boat|the cutter|she) (?:be )?(?:able to )?(?:safely )?(?:send|launch|put|hoist|lower|get|go|use|take|lowered|launched|hoisted)(?: out)?(?: (?:the |our |a )?(?:boats?|cutter))?(?: (?:out|in|off|away|ashore|into the water|in the water|to the (?:beach|shore|cove)))*(?: in (?:this|the|these|such) (?:weather|sea|seas|wind|swell|surf|waves))?(?: (?:tonight|now|yet|here|safely))*$/,
  /^(?:is it|would it be) (?:too )?(?:safe|dangerous|risky|rough) (?:enough )?to (?:launch|lower|hoist out|send|put out|get out|use|hoist|put)(?: (?:the |our |a )?(?:boats?|cutter))(?: (?:out|in|in the water|into the water|tonight|now|here|ashore))*$/,
];

/** The sea on the beach, in the words of a captain who fears it: the master's and the first lieutenant's judgement of the surf. */
const SURF_ASKED = [
  /^how (?:rough|bad|high|big|heavy) (?:is|are) (?:the )?(?:sea|seas|waves?|swell|surf|water)(?: (?:here|now|tonight|on the beach))?$/,
  /^how (?:dangerous|safe|risky) (?:is|would|will) (?:it|that|this)(?: be)?(?: (?:for them|for the boat|tonight|to land|to go in))*$/,
  /^(?:will|is|are|would) (?:the )?(?:sea|seas|waves?|swell|surf|water|it|this)(?: be)? (?:too |very )?(?:rough|bad|high|big|heavy|dangerous|risky|calm enough)(?: (?:for (?:the |a )?(?:boat|cutter|landing|them)|to land|tonight|in there))*$/,
  /^(?:will|might|could) (?:they|the passengers|the boat|the cutter|anyone|the men) (?:drown|sink|capsize|be drowned|be swamped|overset|turn over)$/,
  /^how (?:do|will|shall|can) (?:i|we) know (?:when |if |whether )?(?:it is|it's|it) (?:is )?(?:safe|calm enough)(?: .*)?$/,
  /^(?:if we wait )?(?:will|would|might) (?:the )?(?:sea|surf|weather|swell|wind|it) (?:calm down|go down|get better|be better|be calmer|ease|improve|drop|moderate)(?: (?:later|tonight|tomorrow|night|in the night|if we wait|by morning))*$/,
  /^(?:could|can|should|shall) we (?:try|go|land|do it|wait)(?: (?:them|again))? (?:later|till later|until later)(?: (?:tonight|when .*))*$/,
];

/** A question of the service, or null. */
export function readServiceAsk(line: string, ctx: ParseContext): Intent | null {
  // "Renouf, will the surf go down?": whoever it is asked of, it is answered by the man who knows.
  const said = ctx.service ? line.replace(/^(?:renouf|pilot|master|lieutenant|mr \S+) (?=(?:will|would|is|are|what|what's|how|when|where|which|can|could|do|does) )/, "") : line;
  const channel = ctx.boatChannel ? readBoatChannel(said) : null;
  if (channel) return channel;
  const plain = readPlainAsk(said.replace(/^(?:renouf|pilot|master|lieutenant|mr \S+) /, ""));
  if (plain) return plain;
  const night = readNightAsk(said, ctx);
  if (night) return night;
  if (GET_OFF.test(said) || any(WELCOME_ADVICE, said)) return { kind: "ask", about: "advice" };
  // The master's advice (lexicon.ts), with "now" at the end of it or without.
  if (/^what should we do\b/.test(said)) return null;
  // "Are we at the entry?" is asked of where it lies (the pilot's channel): only of a place that the orders or the chart name.
  const at = /^are we (?:at|near|off|close to|up with|abreast of) (.+?)(?: yet| now)?$/.exec(said)?.[1], there = at && parseMark(at, { ...ctx, marks: ctx.marks.filter((m) => m.place) });
  if (there) return { kind: "ask", about: "bearing", of: there };
  if (HOW_FAR_OUT.test(said)) return { kind: "ask", about: "bearing", of: ctx.marks.find((m) => m.place)?.id ?? "land" };
  if (ctx.service && any(BOAT_OUT, said) && !SAFE.test(said)) return { kind: "ask", about: "surf", of: "boat" };
  if (/^will (?:the )?(?:weather|wind) /.test(said) && any(SURF_ASKED, said)) return { kind: "ask", about: "weather" };
  if (SAFE.test(said) || any(SURF_ASKED, said)) return { kind: "ask", about: "surf" };
  if (ctx.raid && !ctx.service && (RAID_CLOSE.test(said) || any(HOW_CLOSE, said.replace(RAID_AT, "")))) return { kind: "ask", about: "how-close" };
  if (ctx.service && any(HOW_CLOSE, said)) return { kind: "ask", about: "how-close" };
  if (DEEP_WHERE.test(said)) return { kind: "ask", about: "depth", of: "deep" };
  if (DEEP_ENOUGH.test(said)) return { kind: "ask", about: "depth" };
  if (ctx.service && BOAT_BACK.test(said)) return { kind: "ask", about: "boats" };
  // Off no cove these are asked of a vessel or a boat: "what's the signal?", "when will she come off?".
  if (ctx.raid && !ctx.service && ROYALISTS_ASKED.test(said)) return { kind: "ask", about: "party", of: "royalists" };
  if (!ctx.service) return any(TASK, said) ? { kind: "ask", about: "task" } : null;
  // The men in the wood and the passengers are two parties, and are asked after apart.
  const hurt = readHurtAsked(said, ctx);
  if (hurt) return hurt;
  if (ctx.soldiers && (/^how many have we(?: got)?(?: (?:now|so far|already|up to now|by now))*$/.test(said) || PARTY_ASKED[0]!.test(said) || ROYALISTS_ASKED.test(said))) return { kind: "ask", about: "party", of: "soldiers" };
  if (any(PARTY_ASKED, said)) return { kind: "ask", about: "party" };
  if (any(ARRIVAL, said)) return { kind: "ask", about: "arrival" };
  // In the pilot's channel by day it is the marks that he is looking for (session.ts).
  if (/^what (?:are we|am i) (?:looking|watching) (?:for|out for)$/.test(said) && ctx.marks.some((m) => m.place && m.id === "entry")) return { kind: "ask", about: "light", of: "looked-for" };
  if (any(LIGHT_ASKED, said) || any(LIGHT_LOOK, said)) return { kind: "ask", about: "light" };
  if (any(HIDDEN_ASKED, said)) return { kind: "ask", about: "hidden" };
  if (any(TASK, said)) return { kind: "ask", about: "task" };
  return null;
}

const HURRY = / (?:fast|quickly|quick|now|at once|as fast as (?:you|we|she) can|slowly|carefully|gently|quietly)$/;
const LET_US = "(?:(?:can|could|shall|should|may) we |(?:let's|let us|we'll|we will|please|now) )?";
const TAKE = "(?:take|bring|get|move|go|stand|come|sail|steer|head|run|work|edge|lay|ease|creep|put)(?: (?:us|her|the ship|ship|in))?";
const STAND_IN = [
  new RegExp(`^${LET_US}${TAKE} (?:a (?:little|bit) |much |some |right )?(?:in )?${NEAR}(?: in)?(?: ${LAND_AT})?(?: (?:so|so that) .*)?$`),
  new RegExp(`^${LET_US}(?:take|bring|move|stand|work|edge|ease|creep|sail|run) (?:us |her |the ship |ship )?(?:further |farther |right )?in(?: ${LAND_AT})?(?: (?:so|so that) .*)?$`),
  new RegExp(`^${LET_US}${TAKE} (?:(?:straight|directly|right) )?(?:to|toward|towards|for|in to|in towards?|in for|at) (?:the |that )?(?:land|shore|beach|coast|landing place|landing)$`),
  new RegExp(`^${LET_US}(?:close|approach|near)(?: in on| with| on)? (?:the |that )?(?:land|shore|beach|coast|landing place|landing)$`),
  new RegExp(`^${LET_US}(?:close|closer|nearer)(?: in)?(?: (?:to )?(?:the )?(?:land|shore|beach|coast))?$`),
];
/** "Take us to the cove": the place named among the level's own. */
const TAKE_TO = new RegExp(`^${LET_US}(?:take|bring|get|sail|go|lay|run|carry|steer|head)(?: (?:us|her|the ship|ship))?(?: in)? (?:to|toward|towards|up to|over to|for|off|in to) (?:the )?(.+)$`);

/** The passage he is on, told to go on with it: "keep on for the cove", "close the cove", "no, carry on to the cove", "wait until we are off the cove". */
const GO_ON_TO = new RegExp(`^(?:no )?${LET_US}(?:(?:keep|carry|go|hold|press|stand|run|sail) on|keep going|continue|proceed|close|approach|(?:wait|carry on|go on|run on) (?:until|till) (?:we are|we're|we get|we come|she is|she's|she gets))(?: (?:to|toward|towards|for|with|up to|off|at|near|close to))? (?:the )?(.+)$`);

const OFF_PLACE = new RegExp(`^${LET_US}(?:take|bring|get|sail|go|lay|run|carry|lie|lie to|heave to|stop|stand|stand in|hold|keep|put)(?: (?:us|her|the ship|ship))?(?: in)?(?: to| at)? (?=.* (?:off|from|of) )`);

export function readStandIn(line: string, ctx: ParseContext): Intent | null {
  if (any(HOW_CLOSE, line)) return null; // "should we get closer?": asked, not ordered
  const said = line.replace(HURRY, "");
  // Toward the light is toward the beach it shows from.
  const light = ctx.service && /^(?:(?:go|steer|head|sail|make|stand)(?: back)?|take us) (?:for|to|toward|towards) (?:the |their )?(?:light|lantern|signal)$/.test(said) ? ctx.marks.find((m) => m.place) : undefined;
  if (light) return { kind: "make-for", target: light.id };
  if (ctx.service && /^(?:go|sail|head|stand|come) in$/.test(said)) return { kind: "stand-in" };
  if (/^(?:stay|hold|remain|wait|hold position|hold our position|stay put|stay where we are|hold here|stop) ?(?:here|where we are|put|still)?$/.test(said) && ctx.service && said !== "wait" && said !== "hold") return { kind: "heave-to" };
  if (any(STAND_IN, said)) return { kind: "stand-in" };
  // "Take us a mile off the cove", "lie a mile north of it": the point made for, and lain at.
  if (OFF_PLACE.test(said)) { const off = findOffPlace(said.replace(OFF_PLACE, ""), ctx); if (off && ctx.marks.find((m) => m.id === off.target)?.place) return { kind: "make-for", ...off }; }
  const to = (TAKE_TO.exec(said) ?? GO_ON_TO.exec(said))?.[1];
  const place = to ? ctx.marks.find((m) => m.place && m.name.toLowerCase().replace(/^the /, "") === to) : undefined;
  return place ? { kind: "make-for", target: place.id } : null;
}

const HOLD = "(?:(?:stop|stay|lie|lie to|heave to|hold|remain|wait|hold on|keep)(?: (?:here|to|off|off here|where we are|off the cove|the ship|her|still))*(?: and)? )?";
const UNTIL = "(?:wait|watch and wait|stand by|hold on|stay|stop|lie|lie to|heave to|remain)(?: (?:here|to|off|off here|where we are|off the cove))*";
const WAIT_LIGHT = new RegExp(`^${LET_US}${HOLD}(?:${UNTIL} )?(?:for|until|till) (?:(?:we|you) (?:can )?(?:see|have|get|sight|make out) |they (?:show|make|give|flash) |there(?:'s| is) )?(?:us )?(?:the |their |a |that )?(?:friends' )?${LIGHT}(?: (?:shows?|comes?|appears?|is shown|from (?:the )?shore|ashore|to show|to appear))?(?: (?:on|from|at) (?:the )?(?:beach|shore|cove|land)| ashore)?$`);
/** "Keep the offing until dark": the master's own words of it. */
const OFFING = "keep (?:(?:the|our|an|a good) )?offing|keep off(?: (?:the )?(?:land|coast|shore))?|keep out of sight";
const WAIT_DARK = new RegExp(`^${LET_US}(?:${UNTIL}|${OFFING}) (?:for|until|till) (?:it'?s |it is |it gets |after )?(?:full |quite |fully )?(?:the )?(?:dark|darkness|dusk|nightfall|night|sunset|the dark)$`);
const WAIT_DAY = new RegExp(`^${LET_US}(?:${UNTIL}) (?:for|until|till) (?:it'?s |it is |it gets )?(?:first )?(?:the )?(?:light|daylight|dawn|daybreak|day|morning|sunrise)$`);
const WAIT_BOAT = new RegExp(`^${LET_US}(?:${UNTIL}) (?:for|until|till) (?:the |our )?(?:boat|cutter|launch|jolly boat|her|them|they|mr \\S+)(?: (?:to )?(?:come|comes|get|gets|is|are|be|return|returns)(?: (?:back|alongside|in))?)?$`);
const WAIT_HOUR = new RegExp(`^${LET_US}(?:${UNTIL.replace("(?:wait|", "(?:")}|wait (?:here|to|off|where we are|off the cove)(?: (?:here|off the cove))*) (?:until|till) (.+)$`);

/** "Wait here", "stop and wait", "lie to till": where she is, though she were on her way to the place itself. */
const hereToo = (said: string): { here?: true } => (/\b(?:here|stop|stay|sit|lie|lying|heave|hold|remain|anchor|still|where we are)\b/.test(said) ? { here: true } : {});

/** "Wait for the light", "wait until dark", "wait here until half past five": the ship lies to, and time runs on to it. */
export function readWait(line: string): Intent | null {
  // "Call me when the light shows", "let me know when the boat's back": the wait, asked for as the officer offers it.
  const said = line.replace(/^(?:call|wake|rouse|tell|warn|send for|let) me (?:know )?(?:when|as soon as|the moment|once) (.+)$/, (_, x: string) => `wait until ${x.replace(/^(.*\b(?:boat|cutter))'s /, "$1 is ")}`);
  if (/^first light$/.test(said)) return null;
  if (WAIT_DAY.test(said) && !/\b(?:for|until|till) (?:the )?light$/.test(said)) return { kind: "wait-for", what: "daylight" };
  if (WAIT_LIGHT.test(said)) return { kind: "wait-for", what: "light", ...hereToo(said) };
  if (WAIT_DARK.test(said)) return { kind: "wait-for", what: "dark" };
  if (WAIT_BOAT.test(said)) return { kind: "wait-for", what: "boat" };
  const thing = readThing(said);
  if (thing) return { kind: "wait-for", what: thing };
  const at = WAIT_HOUR.exec(said)?.[1];
  // The normaliser drops the colon of an hour.
  const hour = at?.replace(/^(\d{1,2}) (\d{2})$/, "$1:$2").replace(/^at /, "");
  return hour && /^(?:(?:half past|a? ?quarter (?:past|to)) )?(?:\d{1,2}(?::\d{2})?|\d{4}|noon|midnight|midday)(?: o'?clock)?(?: (?:in the \w+|am|pm|tonight|this evening))?$/.test(hour) ? { kind: "wait-for", what: "hour", at: hour } : null;
}

/** "Wait 28 minutes", "wait for a quarter of an hour", "wait an hour and a half": so many minutes of the clock, or null. The game's own command, said as it is spoken. */
export function waitMinutes(words: string): number | null {
  const said = numberWords(words.toLowerCase().trim()).replace(/^for /, "").replace(/^(?:another|a further) (?=\d)/, "");
  const m = /^(\d+(?:\.\d+)?)(?: ?(minutes?|mins?|hours?))?$/.exec(said);
  if (m) return Number(m[1]) * (m[2]?.startsWith("h") ? 60 : 1);
  return ({ "a minute": 1, "half a minute": 0.5, "an hour": 60, "half an hour": 30, "a quarter of an hour": 15, "quarter of an hour": 15, "3 quarters of an hour": 45, "an hour and a half": 90 } as Record<string, number>)[said] ?? null;
}

/** What Jev's `wait_for` waits for, read from the words in any order; null when they do not say. */
export function waitValues(said: string): Extract<Intent, { kind: "wait-for" }> | null {
  const read = readWait(said);
  if (read?.kind === "wait-for") return read;
  const thing = thingIn(said);
  if (thing) return { kind: "wait-for", what: thing };
  if (/\b(?:boat|cutter|launch|lisle)\b/.test(said)) return { kind: "wait-for", what: "boat" };
  if (/\b(?:daylight|dawn|daybreak|sunrise|morning|first light)\b/.test(said)) return { kind: "wait-for", what: "daylight" };
  if (/\b(?:lights?|lantern|signal|flash(?:es)?)\b/.test(said)) return { kind: "wait-for", what: "light", ...hereToo(said) };
  if (/\b(?:dark|darkness|dusk|nightfall|sunset)\b/.test(said)) return { kind: "wait-for", what: "dark" };
  const hour = /\b(?:until|till|at|to) ((?:(?:half past|a? ?quarter (?:past|to)) )?(?:\d{1,2}|\d{4}|noon|midnight)(?: o'?clock)?)\b/.exec(said)?.[1];
  return hour ? { kind: "wait-for", what: "hour", at: hour } : null;
}

const OUT = [
  new RegExp(`^${LET_US}(?:we're |we are )?(?:all )?(?:done|finished)?(?: here)? ?(?:so )?(?:stand|head|go|put|sail|steer|get|move|take (?:us|her|the ship)|bring (?:us|her)|back)(?: (?:us|her))? (?:back )?(?:out|out to sea|off to sea|to sea|away)(?: again)?(?: (?:to sea|from (?:here|the (?:land|coast|shore|cove))))?$`),
  new RegExp(`^${LET_US}(?:get|take) (?:us|her|the ship) (?:out of|away from|clear of) (?:here|there|this place|the (?:land|coast|shore|cove))$|^${LET_US}(?:get|clear) out(?: of here)?$|^${LET_US}(?:be off|be gone|leave|leave here|leave this place|leave the coast|depart)$`),
  new RegExp(`^${LET_US}(?:sail|steer|head|stand|go|move|turn) (?:us |her )?(?:away|off|out)(?: (?:from|off))? (?:the |this )?(?:land|coast|shore|cove|here|beach)$`),
];
const HOME = new RegExp(`^${LET_US}(?:(?:head|make|steer|sail|go|set (?:a )?course|take (?:us|her)|bring (?:us|her)|return|get(?: us| her)?|back) )*(?:back )?(?:(?:for|to|towards?) )?(?:home|jersey|port|harbour|gorey|plymouth|england|saint helier|st helier)(?: again| now)?$|^${LET_US}(?:end|finish) (?:the |our |this )?(?:mission|day|level)$|^(?:let's )?call it a (?:day|night)$|^that(?:'ll| will) do for (?:today|tonight|now|the (?:day|night))$`);

/** Away from the land with the service on hand or done. "Home" is Jersey and the sea road to it. */
export function readBeGone(line: string, ctx: ParseContext): Intent | null {
  const said = line.replace(HURRY, "");
  if (!ctx.service) return null;
  return any(OUT, said) || HOME.test(said) ? { kind: "stand-out" } : null;
}
