/**
 * Whole sentences in a captain's own words (docs/review/mission-2-rehearsal.md, 2026-12-29): a line that nothing offline could read, put into orders the
 * lexicon reads already, before Jev is asked. A model asked for one verb cannot answer "South, and keep them lined up", nor a line of two sentences.
 *
 * Four things are done, in turn: a course with talk round it is the course; the words of the pilot's channel are put as the lexicon has them (`CHANNEL`,
 * only where the orders name its entry); a boat called the other one, or the little one, is the jolly boat; and a line of several sentences or orders is
 * read piece by piece, a remark ("I don't like the look of that sand") let go by. A piece that is neither read nor a remark leaves the whole line unread:
 * no order is ever dropped here without a word.
 */
import type { ParseContext } from "./context.ts";
import { HABITS, JOINED, LOOKING, NAMED, type Row } from "./habits.ts";
import { normalise } from "./normalise.ts";
import { phrased, turned } from "./phrases.ts";

/** Words said before or after an order that add nothing to it. */
const LEAD = /^(?:(?:yes|well|now|so|then|right|good|all right|alright|very well|and|but|or rather|i mean|i think|pilot|renouf|mr \w+|i want to|i want you to|i'd like to|i'd like you to|let us|let's|we'll|we will|can you|could you|will you|would you|you can|you may|just) )+/;
const TAIL = /(?: (?:then|now|again|will you|would you|for me|if you would|if you can|if you will|i think|i mean|at once|right away|straight away|quickly|sir|pilot|renouf|mr \w+|can't (?:she|he|they|we)|won't you|(?:do you|d'you) (?:think|reckon|suppose)|as (?:quick|quickly|fast|soon) as (?:you|she|we|they|ever|can|could|like|will|may|go|'ll|possible| )+))+$/;

/** What is said of a course after it is given: how it is to be kept, and till when. The pilot says when it is to be changed. */
const COURSE_TALK = new RegExp(`^(?:(?:and|then|now|it is|please|again|with you|for me|pilot|quick|quickly|smartly|sharp|gently|handsomely|as quick as you (?:like|can)|quick as you (?:like|can)|be quick(?: about it)?|look sharp|steer small|steady|nothing off|don't \\w+(?: about)?|no \\w+|(?:hold|keep) (?:her|it|them|those|us|on|that|marks|rock|the marks|the rock)(?: (?:there|so|steady|on|on it|at that|like that|lined up|in line|in 1|together|as she goes|just there|where she is|where they are))*|(?:shout|sing out|call|call me|call out|tell me|say|let me know|give me a shout|give a shout|warn me|report) (?:when|if|as soon as|the moment|once) .*|(?:till|until|while) (?:the |those |that )?(?:they|there(?:'s| is| are)|marks?|rock|mill|tree|spire|\\d marks|you|i|we)\\b.*)(?: |$))*$`);
const COURSE_LEAD = /^(?:fill and |weigh and )?(?:(?:let's have her|have her|let her|round|round to|over|over to|we want|try|right|now|so|then|well|good|all right|very well|yes|and|back|come|turn|bring her|bring us|put her|go|make it|steer|head|her head|swing) )+(?:(?:round|left|right|over|to larboard|to starboard|a little|back) )*(?:(?:to|on|onto) )?/;

/** "South, and keep them lined up": the course alone, if a course is what the words begin with and nothing but talk follows it. */
function courseSaid(said: string, reads: (line: string) => boolean): string | null {
  const bare = said.replace(COURSE_LEAD, "").split(" ");
  for (let n = Math.min(6, bare.length); n >= 1; n--) {
    const course = bare.slice(0, n).join(" ");
    if (!/^(?:due |north|south|east|west|[nsew]{1,3}\b)/.test(course) || !reads(`steer ${course.replace(/^due /, "")}`)) continue;
    const talk = bare.slice(n).join(" ");
    return talk && COURSE_TALK.test(talk) ? `steer ${course.replace(/^due /, "")}` : said !== `steer ${course}` && !talk ? `steer ${course.replace(/^due /, "")}` : null;
  }
  return null;
}

const ENTRY = "(?:entry|entrance|way in)", UP_TO = "(?:(?:up|back|in|round|over|down|on) )*(?:to|for)";
const SHIP = "(?:her|us|ship|she|we)";
const BACK_AGAIN = "(?: (?:and|then|and then) (?:(?:we'll|we will|i'll|we) )?(?:come|go|be|get|run|fetch her|bring her|bring us|take her|turn)(?: \\S+)? ?back\\b.*)?";
const FOR_A_TIME = "(?: (?:again|for now|for a (?:while|time|bit)|for (?:about )?(?:half an hour|an hour|\\S+ (?:minutes|hours?)|a mile|\\S+ miles?)))*";
const BY_WHOM = "(?: (?:however|whichever way|whatever way|any way|as|by) .*)?";
const GOING = "(?:go|get|be|cross|come|stand|sail|steer|leave|sit|start)";

/** The pilot's channel: "the" is left out of the words, as in plain-service.ts. */
const CHANNEL: readonly Row[] = [
  // The water on the bar, whichever end of the tide he means: the pilot tells both.
  [new RegExp(`^(?:is|will) there (?:yet |now |be )?(?:(?:water enough|enough water|water) )(?:yet )?(?:for (?:us|her) )?(?:to|on|over|at|in) .*(?:${GOING}|bar|entry|channel)(?: .*)?$`), "is there enough water on the bar"],
  [new RegExp(`^(?:when|when's|when is|what time|at what time|how soon|how long|by when)\\b(?! .*\\b(?:boats?|cutter|lisle|moon|turn (?:round|back)|go about|tack)\\b).*\\b(?:(?:we|us|ship|pilot|i) (?:want to |have to |must |can |could |got to |to )*(?:${GOING}) (?:out|in|over|across|clear|away|gone)|cross(?: bar)?|(?:over|on|across) bar|shuts? (?:us )?(?:in|out)|out of here|pilot (?:want|wish|like|mean)s? (?:to|us to) (?:go|leave|be off|weigh|start|get out))\\b.*$`), "is there enough water on the bar"],
  [/^(?:wait|hold on|stay|stop|sit)(?: (?:here|there|now|and wait))* (?:for|till|until) (?:(?:water|tide|bar)|there is (?:the |more |enough )?water(?: enough)?)(?: (?:to (?:come|rise|make|come up|come in|get up|open)|comes?(?: up| in)?|makes|opens|on bar|for us|for her))*$/, "wait until there is water on the bar"],
  [/^how long (?:can|could|may|dare|shall) (?:we|she|i) (?:sit|stay|lie|wait|stop|hang about|stand|keep|go)\b(?!.*\b(?:pool|boats?|cutter)\b).*$|^how (?:near|close) (?:are we|is she) (?:to|on) (?:sand|sands|bank|shoal|land|ground)s?(?: .*)?$/, "what would you advise"],
  [/^(?:can|could|will) (?:you|we|she|it)(?: (?:still|yet|even))* (?:get|take|bring|go|make|be)(?: (?:us|her|it|done))?(?: (?:in|there|over|to bar|to entry|over bar))*(?: (?:in time|tonight|now|still|renouf|pilot|mr \w+))*(?: or (?:is it|have we|are we|did we|has it)\b.*\btoo late\b.*)?$/, "is there enough water on the bar"],
  [/^(?:is|will) there (?:be )?(?:water enough|enough water|water)(?: (?:for (?:us|her)|now|there|in there))* yet$/, "is there enough water on the bar"],
  [/^(?:are|will|shall|do) (?:we|she)(?: (?:going to|be going to))? (?:have|find|get) (?:enough |plenty of |any )?water(?: enough)?\b.*$/, "is there enough water on the bar"],
  [/^(?:you )?(?:tell|give|call)(?: (?:me|us|out))* (?:what|which way|course|courses|where)(?: (?:to|i|we|should|must|ought|have|are))* ?(?:steer|go|head|hold)?(?: .*)?$/, "what course should I steer"],
  [/^(?:take|bring|get|stand|go|sail|run|carry)(?: (?:her|us|ship))?(?: (?:on|in|back|closer|nearer))+ (?:till|until|to where|as far as|to)(?: (?:there is|there's|we (?:find|have|get)|she (?:finds|has)|a|some|any|where|place|bottom|ground|water|depth|that|which|we|she|you))+ can (?:anchor|lie|bring up|let go)(?: (?:in|on|there))*$/, "anchor outside the sands"],
  [/^(?:carry|go|stand|keep|run) (?:on )?(?:in )?(?:on )?(?:to|for) where (?:we|she|you)(?:'ll|'re)? (?:(?:will|are|is|can|should|to|going|mean|means|want|wants) )*(?:anchor|be anchored|lie|bring up)$/, "anchor outside the sands"],
  [/^find (?:us |me |her )?(?:a |an |some )?(?:safe |good |quiet )?(?:somewhere|place|berth|spot|anchorage)(?: (?:safe|good|quiet))?(?: (?:out|outside|clear|off|of|sands?|bar))*(?: (?:to|for her to|where (?:we|she) can) (?:anchor|lie|wait|bring up))?$/, "anchor outside the sands"],
  [/^(?:have we|did we|we have) miss(?:ed)? (?:it|tide|water|our (?:tide|chance))$/, "is there enough water on the bar"],
  [/^what now$|^now what$|^what (?:do|should) (?:we|i) do now$|^what(?:'s| is)? next$/, "what do I do now"],
  [/^(?:is it|isn't it|must it be) (?:about |nearly |yet )?time (?:we|i|she) (?:were|was|are|should be) (?:going|leaving|off|away|out|gone)\b.*$|^what (?:happens|if|becomes of us|would happen)\b.*\bmiss (?:our |this )?(?:tide|water|bar)\b.*$|^(?:can|may|could) we (?:go|get|stand) in (?:now |yet )?or is it (?:still )?too (?:early|soon|late)$|^(?:are we|we are|we're) too (?:early|soon|late)(?: (?:for (?:tide|bar|water)|aren't we))?$/, "is there enough water on the bar"],
  [/^(?:are|is) (?:we|she) (?:still )?(?:(?:too|much too) far|off|out|too much)(?: (?:over|off|out|across|gone))*(?: to (?:left|right|east|west|larboard|starboard|1 side))?$|^what do (?:2 )?marks (?:say|tell us|look like)(?: .*)?$|^how are we doing (?:for|on|with) (?:line|marks)$/, "are we on the line"],
  [/^(?:are|is|have|do|does|will) (?:they|2|marks|2 marks|those marks|those 2|rock|mill|it|rock and mill|rock and windmill)(?: (?:come|coming|closing|getting|still|nearly|yet|now|all|look|looking|be))* (?:together|in line|in 1|lined up|line up|right|true|open|opening|apart|shut|closed|near|close|on)(?: (?:yet|now|enough|to you|with (?:each other|mill|windmill|rock)))*$/, "are we on the line"],
  [/^which (?:way|direction) (?:do|should|must) (?:we|i|she) (?:need|want|have|ought)? ?(?:to )?(?:go|turn|steer|come|head)\b.*$/, "what course should I steer"],
  // How far.
  [/^(?:is|was) (?:this|that|it) (?:really |only |all )?(?:bar|bar then)$/, "is there enough water on the bar"],
  [/^(?:is|was) (?:this|that|it|here)(?: (?:place|pool|it|spot|anchorage|where|we|let go|anchor|drop|to|should|stop|our))+$/, "where is the pool"],
  [new RegExp(`^(?:how far|how much further|how much farther|how long|where)(?: is it| have we| do we have|'s)?(?: (?:got|left|still|to go|now))* (?:to|is|from|for)? ?(?:this |that |our |your )?(?:pool|anchorage)(?: .*)?$`), "where is the pool"],
  [/^how(?:'s| is| are| does| do) (?:that |those |our |seaweed |2 )*(?:rock|marks|mill|windmill)(?: (?:and|under|over) (?:that |seaweed )?(?:rock|mill|windmill))?(?: (?:look|looking|doing|bearing|standing|lie|lying|now|from here))*$/, "are we on the line"],
  [/^(?:what|which) (?:course|way|heading) (?:should|must|do|ought|shall|would) (?:i|we|she|you)(?: (?:to|be|have|want|like))* (?:steer|steering|hold|holding|make|making|go|going|head|heading|on)\b.*$/, "what course should I steer"],
  [/^when (?:should|must|do|shall|ought) (?:we|i|she) (?:to )?(?:turn(?: her)?(?: round| around| back)?|go about|tack|come about|go round)\b.*$/, "when should we go about"],
  [/^how many\b.*\b(?:we|they|boats) (?:will |can |shall |could )?(?:get|bring|fetch|take|carry|have) (?:away|off|out|back|aboard)\b.*$|^how many\b.*\bwe'll (?:get|bring|fetch|take|have) (?:away|off|out|back|aboard)\b.*$/, "how many trips can we make"],
  // To the entry, off it, and in.
  [new RegExp(`^(?:beat|work|tack|turn|fetch|sail|take|get|bring|carry|steer|head|make|run|stand|go)(?: ${SHIP})? ${UP_TO} (?:this |that |our |your )?${ENTRY}(?: (?:on chart|there|i (?:have )?(?:drew|marked|drawn)|we (?:have )?(?:drew|marked|drawn)))?${BY_WHOM}$`), "make for the entry"],
  [new RegExp(`^turn(?: ${SHIP})?(?: (?:round|around|back|about))+(?: now)? and (?:head|steer|make|go|sail|stand|run|take|bring|get)(?: ${SHIP})?(?: (?:back|in|straight|up))* (?:for|to) (?:that |our )?${ENTRY}$`), "make for the entry"],
];
const LYING_OFF: readonly Row[] = [
  [/^off we go(?: (?:again|then|back))*(?: (?:until|till) .*)?$/, "stand off"],
  [/^(?:straight |right )*(?:out|off)(?: to sea)?(?: for)?(?: (?:a|1|half a|2) (?:mile|cable)s?(?: or (?:so|2))?)?$/, "stand off"],
  [new RegExp(`^(?:fill and )?(?:get|take|bring|turn|steer|sail|stand|keep|haul|go|come|move|put)(?: ${SHIP})?(?: (?:off|away|clear|out|well|right))+ ?(?:from|of)? (?:this |that |those |these )?(?:sands?|sandbanks?|banks?|shoals?|shore|land)(?: (?:now|at once|again|quickly|before we hit it|straight|out|to sea|into deep(?:er)? water|for a bit))*(?: (?:for )?(?:a|1|half a|2|\\S+) (?:miles?|cables?|while)(?: or so)?)?$`), "stand off"],
  [new RegExp(`^(?:stand|lie|keep|haul|beat|take|bring|sail|go|get|head)(?: ${SHIP})?(?: (?:off|out|away|back))(?: (?:to (?:windward|sea|seaward)|from (?:here|sands?|bar|entry)|again))*${FOR_A_TIME}(?: (?:and wait|(?:until|till) .*))?${BACK_AGAIN}$`), "stand off"],
];
const INWARD: readonly Row[] = [
  [new RegExp(`^(?:you )?(?:take|steer|bring|con|carry|run) ${SHIP}(?: (?:right|straight))? in(?: (?:then|now|for me|pilot|yourself|by marks|on marks))*(?: (?:and )?i'll (?:watch|look on|leave it to you))?$`), "take her in"],
];
const OUTWARD: readonly Row[] = [
  [/^(?:take|bring|get|go|come|stand|move)(?: (?:us|her|ship|back|in|closer|nearer|up))* (?:to|towards?|by|near|off) (?:bar|sands) and (?:anchor|bring up|let go anchor|drop anchor)(?: (?:there|here|again))*$/, "anchor outside the sands"],
  [/^(?:keep|hold|get) (?:her |us )?(?:in |on )?(?:2 )?lights in (?:line|1)\b.*$/, "stand out"],
  [/^(?:head|steer|make|pull|row|go|stand|run|follow)(?: (?:her|us|out|on|straight))* (?:for|to|by|after|towards?) (?:that |jolly boat's |pilot's |his |little )?light(?: (?:at|on|over|by) bar)?$/, "stand out"],
  [/^(?:we are|we're|we'll be) (?:off|leaving|going|away|on our way)(?: now)?$/, "stand out"],
  [/^(?:(?:go|head|steer|sail|get|take|bring|carry|be|back|straight|off|us|her|all|everybody|everyone|them) )*(?:home|back to jersey|to jersey|to gorey)(?: to (?:jersey|gorey))?$/, "go home"],
];

/** Anywhere: the depth under her, the great sails, the sweeps. */
const ANYWHERE: readonly Row[] = [
  [/^(?:anchor(?: (?:her|us|ship))?|(?:drop|let go) anchor|bring (?:her|us|ship) to anchor) (?:here|right here|just here|where (?:we|she) (?:are|is|lies|lie))(?: (?:then|now))*$/, "anchor here"],
  [/^(?:(?:put|get|douse|dowse|turn|blow|snuff)(?: (?:all|every|our|those))* lights?(?: out)?|lights out|no lights?)(?: (?:now|please|all of them))*$/, "darken ship"],
  [/^(?:are|is|have|has) (?:we|she|ship)(?: (?:still|not|been))* (?:drift|drifting|drifted|being (?:carried|set)|setting)(?: (?:away|off|down|out|far|much|inshore|to leeward))*(?: (?:from|to|on|towards?) .*)?$/, "where are we"],
  [/^how (?:far|much further|much farther)(?: (?:is it|off|are we|have we|do we have|got|left|still|to go|now))* (?:to|from|off|till) (?:this |that |our |your )?(.+?)(?: (?:from here|now|still|yet))*$/, "how far off is the $1"],
  [/^how (?:do|can|shall|will|might) (?:we|i|you) (?:get|bring|haul|heave|pull|work|float)(?: (?:her|ship|us|back|out|clear))* (?:off|free|afloat|loose|unstuck)\b.*$|^(?:are we|is she) (?:stuck|fast|lost|aground)(?: (?:here|fast|for good|now|on (?:sand|bank|mud)))*$/, "what would you advise"],
  [/^(?:slow|ease|hold)(?: (?:her|us|ship))? (?:down|up|back)(?: (?:a (?:bit|little|touch)|a (?:bit|little) more|some|more))*$|^(?:go|sail) (?:a (?:bit|little) )?slower$/, "slow down"],
  [/^stop(?: (?:her|us|ship))? (?:here|there|just here|right here)$/, "heave to"],
  [/^(?:swing|turn|bring|point|put|come|get|round)(?: (?:her|us|ship|her head|her bows))?(?: (?:round|around|up|so|so that|she is|she's|pointing|to point|points|pointed|facing|to face|right|straight|and))+ (?:in to|to|at|up to|towards?|head to) wind(?: (?:to stop her|and stop her|and let her stop))?$/, "round her up into the wind"],
  [/^how (?:much water|many (?:feet|fathoms)(?: of water)?|deep)(?: (?:is it|is there|has she|have we|does she have|do we have|got|have|left|is|under|beneath|below|her|us|keel|ship|now|here|just now|at moment))+$/, "how much water is under us"],
  [/^(?:put|get|set|let) (?:(?:big|more|all|great|other|rest of|courses|lower) )*(?:sails?|canvas|courses)(?: (?:back|out|up|on|again|her|now))+$/, "make more sail"],
  [/^(?:sweeps|oars) out$|^(?:give way|start|set to|get going|begin|pull|row|heave|lay in to it)(?: (?:with|on|at|to))? (?:sweeps|oars)$/, "out sweeps"],
];

/** Men on the beach to be brought off: what is said of the boats that are to fetch them. */
const MEN = "(?:men|soldiers|royalists|them|those|people|friends|more|rest|load|trip|lot|run)", LOAD = "(?:1|another|a last|last|a final|1 last)(?: more)? (?:load|trip|run|lot|boatload)";
const FETCHED: readonly Row[] = [
  [/^(?:keep|carry on|go on|keep on) (?:fetching|bringing|getting|taking)(?: off)? (?:them|men|soldiers|royalists)(?: (?:off|aboard|all))*$/, "send both boats for the soldiers"],
  [/^(?:send|have|get|let|tell|order) (?:both|2|both of) (?:(?:the |our )?boats |of them )?(?:(?:in|ashore|ahead|off|to|and|go|beach|shore|cove) )*(?:wait|lie|ahead)(?: .*)?$/, "send both boats for the soldiers"],
  [/^how many (?:of them |men |soldiers )?(?:have|are) (?:we|there|you|they)(?: (?:got|have|brought|off|aboard|on board|so far|now|by now|up to now))+$/, "how many have we got"],
  [/^(?:fetch|get|bring|collect|go for) (?:rest|others|remainder|more|last of them|rest of them|them all)(?: (?:off|aboard|back|away))*$/, "send the boat for soldiers"],
  [/^(?:leave|let) (?:both |2 )?boats (?:to )?(?:follow|come after|catch up with|join) (?:us|ship)(?: (?:out|outside|later|after))*$/, "meet us outside"],
  [new RegExp(`^(?:send|get|have|take|let|tell|put|order) (?:both|both of them|2|both our|our 2)(?: boats?)?\\b.* (?:and|to|for) .*\\b${MEN}\\b.*$|^${LOAD}(?: (?:for|from|by))?(?: (?:each|both|both boats|both of them|(?:the )?2 of them|each of them|each boat|every boat))$|^both boats (?:to )?(?:go|can go)(?: (?:back|in|again|out))* for .*\\b${MEN}\\b.*$`), "send both boats for the soldiers"],
  [new RegExp(`^(?:(?:can|could|may|will|let|have|send|get|tell|then) )?(?:our )?jolly boat (?:(?:can|could|may|will|to) )?(?:(?:go|come|pull|row) )?(?:(?:back|in|again|off|ashore) )*(?:(?:and|to|for|too|fetch|bring|get|take|carry|collect|pick up|a few|off|some|more|as many|of) )*${MEN}(?: (?:of them|off|aboard|back|in|too|now|meanwhile|as (?:she'll|she|he|he'll|it|will|can)(?: (?:will|can|could|hold|holds|take|takes|carry|carries))*|while (?:she's|he's|they're|cutter's|cutter is|they are|she is) (?:gone|away|in|at it)))*$`), "send the jolly boat for soldiers"],
  [new RegExp(`^(?:(?:can|could|may|will|let|have|send|get|tell) )(?:our )?cutter (?:(?:can|could|may|will|to) )?(?:(?:go|come|pull|row) )?(?:(?:back|in|again|off|ashore) )*(?:(?:and|to|for|too|fetch|bring|get|take|carry|collect|pick up|a few|off|some|more|of) )*${MEN}(?: (?:of them|off|aboard|back|in))*$`), "send the cutter for soldiers"],
  [/^send jolly boat(?: (?:in|ashore|back|again|off))*$/, "send the jolly boat for soldiers"],
];
const BOATS: readonly Row[] = [
  [/^(?:turn|swing|bring|point|put|get)(?: (?:her|ship|us|her head|her bows))?(?: (?:round|around|about))?(?: (?:so (?:that )?(?:she is|she's|it is)|to|and))*(?: (?:face|facing|pointing|point|pointed|head|heading|lie|lying))*(?: (?:to|out|at|towards?|for|back))* (?:sea|way out|bar|out|way we came(?: in)?|open sea)(?: (?:after that|afterwards|after|again|now|ready|ready to go))*$/, "turn her head out"],
  [/^(?:put|get|land|set|take|send|see) (?:our |4 (?:of )?)*(?:guests|visitors|friends|passengers|people|them|agents)(?: (?:all|safely|quietly))* (?:ashore|in|in now|on beach|on shore|on to beach|off(?: ship)?)$|^get (?:our |4 (?:of )?)*(?:guests|visitors|friends|passengers|people|them|agents) in(?: to)? (?:cutter|boat)(?: and (?:send|get) (?:her|it|them) (?:in|off|away|ashore))?$/, "land the passengers"],
  [/^(?:put|get|have|lower|hoist|swing|sway) (cutter) (?:out|over(?: side)?|ready(?: in water)?|in(?: to)? water|down)(?: (?:now|ready|to go|to go in))*$/, "hoist out the cutter"],
  [/^(?:over (?:side )?with (?:her|cutter|boat)|out with (?:cutter|boat))$/, "hoist out the cutter"],
  [/^show them (?:ours|our light|1|1 light)$/, "answer the light"],
  [/^(?:send |now )?(?:both|2|both of) (?:(?:the |our )?boats |of them )?(?:(?:in|off|back|away|out) )*(?:for|after|to fetch|to get) (?:soldiers|men|royalists|them|rest)(?:(?: (?:and|as|with))? (?:as many (?:trips|times|loads|of them) as .*|as often as .*|to and fro .*|back and forth .*))?$/, "send both boats for the soldiers"],
  [/^(?:1|a|our|one) light(?: (?:back|in answer|to them|for them|from us|only))*$/, "answer the light"],
  [/^(?:put|get|have|lower|hoist|swing|sway) (?:both |2 |our )*boats? (?:out|over|in|in to|down)(?: (?:side|water))?(?: (?:both(?: of them)?|2 of them))$/, "hoist out both boats"],
];

/** The boat to be sent in from a ship lying off, and what is asked of her: the pickup, and the landing at a cove. */
const LYING_TO: readonly Row[] = [
  [/^(?:when|what time|how soon)\b.* (?:boat|cutter|they|she) .*\b(?:over|across|past|on) bar\b.*$/, "when does the bar shut"],
  [/^(?:when|what time|how soon)(?: will| is| does)? bar (?:be |to be )?(?:shut|closed|close|dry|shuts)$/, "when does the bar shut"],
  [/^(?:where|whereabouts|which way)(?: is|'s)? (?:this |that |our )?(cove|beach)(?: (?:of theirs|then|from here|now|lie|lies))*$/, "where is the cove"],
  [/^(?:is|will) (?:it|that|sea|boat|cutter|she|they)(?: be)? (?:really )?(?:safe|all right|too rough|too dangerous)(?: enough)?(?: (?:for|in|on|to|with))*(?: (?:boat|cutter|men|them|go|in|send|there|now|tonight|that|surf|beach|honestly))*$/, "how is the surf"],
  [/^(?:take|bring|get|sail|steer|turn|go|come|stand|head|run|put)(?: (?:us|her|ship))?(?: (?:back|in|round|closer))+ (?:to|towards?|for|near) (?:cove|beach)(?: again)?$/, "make for the cove"],
  [/^how (?:far|much) (?:have|has|did) (?:we|she|ship) (?:drift|drifted|gone|moved|been set)\b.*$/, "how far off is the cove"],
  [/^(?:go|stand|sail|head|turn)(?: (?:in|back|on|and|to))* (?:look for|find|search for|meet|get|fetch) (?:her|them|boat|cutter|(?:that|our) (?:boat|cutter))$/, "make for the cove"],
  [/^show them (?:ours|our light|a light|1|1 light)$|^1 light$/, "answer the light"],
  [/^(?:get|have|make) (cutter|boat) (?:ready|out|manned)(?: (?:to go|to go in|to send|in))*$/, "hoist out the cutter"],
  [/^(?:off (?:she|they) goes?|off with (?:her|them)|away (?:she|they) goes?|away with (?:her|them|boat|cutter)|in (?:she|they) goes?)$/, "send the boat"],
  [/^(?:lie|lay|stay|wait|stop|hold|stand)(?: (?:off|to|on))+(?: here)?(?: in (?:about )?\S+ fathoms)?(?: and)? (?:keep|have|watch|look|wait)\b.*\blight\b.*$/, "wait here for the light"],
  [/^(?:has|have|is|are|did|do you think)(?: (?:boat|cutter|they|she))+ (?:got|get|gone|reached|reach|at|on|there|in)\b.*(?:beach|shore|cove|in|there)(?: yet)?$|^how (?:long|soon) will (?:boat|cutter|she|they|he|mr lisle) be (?:gone|away|back)$|^when will (?:boat|cutter|they|he) be back$/, "where is the boat"],
];
/** The boat to go in with the passengers, and nobody landed yet. */
const LANDS: readonly Row[] = [[/^(?:off|away|in)(?: (?:you|he|she|they) (?:go|goes))? with (?:(?:boat|cutter|her|them) (?:and|with) )?(?:boat|cutter|her|them|(?:our |your )?(?:4 )?(?:4|passengers|guests|people|friends)(?: of them)?)$/, "land the passengers"]];
const HOME: readonly Row[] = [[/^(?:(?:go|head|steer|sail|get|take|bring|be|back|straight|off|us|her|all|everybody|them) )*(?:home|back to jersey|to jersey|to gorey)(?: to (?:jersey|gorey))?$/, "take us home"]];

/** A remark, which asks nothing and orders nothing. It is let go only when nothing reads it. */
const REMARK = /^(?:he|she|it|they) (?:doesn't|don't|does not|do not) (?:look|seem|feel)\b|^there(?:'ll be| (?:will|must|should) be| is|'s) (?:now )?(?:(?:plenty of|enough|lots of) )?(?:water|light|time)(?: enough)?(?: (?:now|by now|for us|for her|on bar|over bar|yet|left|in it))*$|^(?!.*\benough\b)(?:(?:a|half a|\S+) (?:miles?|cables?|fathoms?|feet|minutes?|hours?)$|i(?:'m|'ve|'ll|'d)? (?!want|need|say|order)|i said (?:both|so|it)|that(?:'s| is| was)\b|it(?:'s| is| was)\b|we(?:'re|'ve| are| have)\b|we (?:may|might)(?: just)? as well be\b|(?:he|she|they)(?:'s|'re| is| are) (?!to\b)|there(?:'s| is| are)\b|off (?:she|he|they|you) go(?:es)?$|good\b|(?:damn|dammit|damnation|hell|blast|bless|christ|lord|oh)\b|god (?:speed|bless|be with|help|willing)\b|well done|well$|splendid|thank|mind\b|not here$|never mind|you know\b|you(?:'re| are)\b|(?:lovely|beautiful|marvellous|wonderful|excellent|capital|perfect|bravo|nicely done|handsomely done|there she goes|here we go|steady now|easy now|careful now)\b|what(?:'s| is) (?:the |your |all this |all the )?(?:hurry|rush|fuss)$|no (?:hurry|rush|harm done)\b)/;
/** A cry, or a word of what an order is for, which is no order: "hurrah!", "oops, wrong way", "and let us have a better look at her" (mission-1-newcomer.md). */
const CRY = /^(?:hurrah|hooray|huzza|huzzah|bravo|oops|whoops|damn|damn it|blast|sorry|good|good work|good shot|well done|well fought|excellent|splendid|wrong way|oh no|quick|quickly|hurry|please|at last)(?: (?:sir|men|lads|everyone|all|gentlemen|mr \w+))?$|^(?:and )?(?:let us|let's|so (?:that )?(?:we|i) can|we'll|we can|i want to)(?: (?:get|have|take))? (?:a )?(?:(?:better|closer|good|proper) )?(?:look|see) (?:at|of)?(?: ?(?:her|them|it|what she is|who she is))$/;
/** An order's tail, to the officer and not to the ship: "and tell me when we are nearly there", "and do what the pilot tells you". */
const ASIDE = /^(?:(?:no )?(?:don't|we'll not|we won't) leave (?:her|them|him|jolly boat|boats?|anyone|anybody)(?: behind)?|mr \w+|pilot|renouf|gentlemen|let (?:her|ship) (?:stop|come to a stop|lose (?:her )?way)|all right|alright|right|very well|well|now|then|yes|no|oh|ah|(?:just )?(?:as|like) (?:he|you|they|pilot|the pilot|renouf|master|the master|mr \w+) (?:says?|said|told us|told me|tells? (?:us|me)|advises?|advised|suggests?|wants?|would)|(?:she's|she is) yours|you (?:take|have) her(?: now)?|(?:just )?(?:let me|give me (?:a (?:minute|moment)|time|room) to) (?:think|see|look|have a look|have a think|catch my breath)(?: .*)?)$|^(?:and |then |but )*(?:(?:keep|have) (?:a |your )?(?:(?:sharp|good|close|weather) )*(?:eye|eyes|lookout|watch) (?:on|for|out)|tell me|let me know|call me|call out|shout|give a shout|warn me|say (?:when|if)|wake me|give me a shout|sing out)\b.*$|^(?:and |then |but )*(?:do|mind) (?:what|as|whatever) .*\b(?:says?|tells?|told|bids?)\b.*$|^(?:and |then |but )*tell (?:the |our )?(?:4|passengers|guests|friends|visitors|people|them|soldiers)(?: (?:of them|to))* (?:get|be|make|stand by|come|have)\b.*(?:ready|things|together|up|bags|coats|boots)\b.*$|^(?:and |then |but )*tell (?:the )?(?:men|hands|people|them)(?: that| they've| they)? (?:to be (?:quick|careful|smart)|to look sharp|well done|done well|thank|i'm|i am)\b.*$|^(?:and |then |but )*(?:(?:let's not|don't) (?:dawdle|hang about|waste|be long|dally)|(?:be )?(?:quick|sharp|smart)(?: about it)?$|(?:handsomely|gently|carefully|steadily|smartly|easy|softly|nice and (?:easy|slow|steady|quiet))(?: (?:now|then|does it|as you go|lads|all))*$|(?:mind (?:you |we )?)?don't let .*|be quick|look sharp|(?:mr \w+|he|you|they|men|somebody)(?:'s| is| are)?(?: to)? (?:take|have) (?:good )?care of|(?:take|have) (?:good )?care of|look after|quickly|quietly|as quick as|i'll watch|i'll leave it)\b.*$|^(?:and |then |but )*(?:i mean|for me|will you|would you|both of them)$/;
/** To be told when the marks come into line, or of a bearing or an angle: an order to the master, and no word about how another is done (2026-12-31). */
const OF_THE_MARKS = /\b(?:marks?|lights?)\b.*\b(?:(?:in|into|in to) (?:one|1|line)|lines? up|lined up|lining up)\b|\b(?:bears|\d+ degrees apart)\b/;
/** Why an order is given, said before it or after it: of the weather, the men and the work, and never of a ship, or "her" in the order would be somebody else. */
const REASON = /^(?:breeze|wind|blow|gale|squall|calm|tide|action|fight|battle|danger|work|night|men|hands|rowers|people|those men|crews|guns|sails|powder)(?: (?:in|at|on) \S+)? (?:is|are|has|have|will|'s)\b(?!.*\b(?:i want|must|shall)\b).*$|^we(?: |')(?:may|might|will|shall|ll)(?: well)? (?:want|need|be wanting|be needing) (?:it|her|them|him|that|those)\b.*$/;
const isAside = (said: string): boolean => !OF_THE_MARKS.test(said) && (ASIDE.test(said) || ASIDE.test(said.replace(LEAD, "")));
/** Not to be taken apart: a denial, a choice of two, or a condition is his own affair and needs the whole line. */
const WHOLE = /\b(?:don't|do not|never|not|or|if|unless|instead)\b/;

/** A remark, or a word to the officer about how it is to be done: nothing is lost if nobody answers it. */
export const isRemark = (text: string): boolean => { const said = normalise(text).text; return !said || REMARK.test(said) || CRY.test(said) || isAside(said); };

const bareOf = (text: string) => text.split(" ").filter((w) => w && w !== "the").join(" ").replace(/\binto\b/g, "in to").replace(/\bonto\b/g, "on to").replace(/\b(?:d'you|do you) (?:think|reckon|suppose) /g, "");
/** "The other boat as well, the little one": which boat is meant, by the words a landsman has for her. */
const jollyNamed = (said: string) => said.replace(/\b(?:other|little|small|smaller|littler|2nd|second)(?: of 2)? (?:boat|1|one)\b(?! (?:mile|cable))/g, "jolly boat");
const TOO = /(?: (?:as well|too|also|besides))(?= |$)/g;

function rowOf(said: string, ctx: ParseContext): string | null {
  const channel = ctx.marks.some((m) => m.place && m.id === "entry"), rows: Row[] = [];
  if (channel) rows.push(...CHANNEL, ...(ctx.lieOff ? LYING_OFF : []), ...(ctx.outward ? OUTWARD : INWARD));
  if (channel && ctx.service) rows.push(...FETCHED);
  if (ctx.service && !channel) rows.push(...LYING_TO, ...HOME);
  if (ctx.service === "land") rows.push(...LANDS);
  if (ctx.service) rows.push(...BOATS, ...ANYWHERE);
  const row = rows.find(([re]) => re.test(said));
  return row ? said.replace(row[0], row[1]) : null;
}

/** A habit of speech put right (habits.ts): the first that the lexicon then reads whole, and of a ship he can speak of where the row names one. */
function habitOf(said: string, reads: (line: string) => boolean, rows = HABITS): string | null {
  for (const [re, order, ship] of rows) {
    const m = re.exec(said);
    if (!m || (ship && !reads(`what do you make of ${m[ship]}`))) continue;
    const put = said.replace(re, order);
    if (reads(put)) return put;
  }
  return null;
}

/** One piece of the line, as an order the lexicon reads; null when it is none. */
function pieceRead(text: string, ctx: ParseContext, reads: (line: string) => boolean): string | null {
  const said = bareOf(normalise(text).text);
  if (!said) return null;
  if (reads(text)) return normalise(text).text;
  const jolly = ctx.service && ctx.ours ? jollyNamed(said).replace(TOO, "") : said;
  const tries = [said, jolly, jolly.replace(LEAD, ""), jolly.replace(TAIL, ""), jolly.replace(LEAD, "").replace(TAIL, "")].map((t) => t.trim()).filter(Boolean);
  // The nearest of them, or the enemy, by the name that the parser reads for her.
  tries.unshift(...tries.flatMap((t) => { const row = NAMED.find(([re]) => re.test(t)); return row ? [t.replace(row[0], row[1])] : []; }));
  for (const t of new Set(tries)) {
    const course = courseSaid(t, reads);
    if (course) return course;
    const row = rowOf(t, ctx);
    if (row && reads(row)) return row;
    const habit = habitOf(t, reads) ?? (ctx.service ? null : habitOf(t, reads, LOOKING));
    if (habit) return habit;
    if (t !== said && reads(t)) return t;
  }
  // The same order by another turn of phrase (phrases.ts), last of all.
  for (const t of new Set(tries)) for (const put of phrased(t, /\?\s*$/.test(text))) {
    const order = reads(put) ? put : habitOf(put, reads);
    if (order) return order;
  }
  return underSail(said, ctx, reads);
}

/** One order with an "and" in it ("work up to windward of her and stay there"), which would be taken for two. */
const joinedTurn = (said: string, reads: (line: string) => boolean): string | null => (/ and | (?:hold it|we will) /.test(`${said} `) ? turned(said).find((t) => reads(t)) ?? null : null);

/** "Make towards the hoy under topsails", "steer north under all the sail she'll bear": where she is to go, and the sail for it. */
function underSail(said: string, ctx: ParseContext, reads: (line: string) => boolean): string | null {
  const m = /^(.+?) (?:with|under) ((?:\S+ reefed )?topsails|(?:all )?plain sail|topgallants|storm staysails|all (?:sails?|canvas) .+)(?: only)?$/.exec(said);
  if (!m) return null;
  const sail = habitOf(m[2]!, reads) ?? (reads(`set ${m[2]}`) ? `set ${m[2]}` : null), way = sail && pieceRead(m[1]!, ctx, reads);
  return way && /^(?:steer|steady|head|stand|go|sail|make (?:for|towards?)|full and by|tack|wear|keep|follow|chase|close|intercept)\b/.test(way) ? `${way} then ${sail}` : null;
}

/** The pieces of a line, each read or let go as a remark; null when one is neither, or none is an order. */
function piecesRead(pieces: string[], ctx: ParseContext, reads: (line: string) => boolean, one: (p: string) => string | null): string | null {
  const out: string[] = [];
  for (const p of pieces) {
    const said = normalise(p).text;
    // To lie to again once she is off the sand, for the boats: the first lieutenant asks it when she is clear of it.
    if (ctx.lieOff && ctx.outward && out.length && /^(?:and |then )*(?:stop|heave to|lie to|wait)(?: (?:again|there|out there|for .*))+$/.test(said)) continue;
    // "One more boatload, and then we go": what he means to do after it, and is asked of when the boat is back.
    if (/^send .* for soldiers$|\b(?:boatload|load|trip|boat)(?: more)?$/.test(out.at(-1) ?? "") && /^(?:and |then )*(?:we|we'll|we will|we shall|we're|we are) (?:go|leave|weigh|off|be off|gone|be gone|away)$/.test(said)) continue;
    if (!said || CRY.test(said) || isAside(said)) continue;
    const got = one(p);
    if (got) { if (out.at(-1) !== got) out.push(got); }
    else if (!REMARK.test(said) && !REMARK.test(said.replace(LEAD, "")) && !REASON.test(bareOf(said))) return null;
  }
  return out.length ? out.join(" then ").replace(/\bheave to then wait (?:here )?(?=until|for)/, "wait here ") : null; // to wait here is to heave to: told both, she was to be hove to twice
}

/** The line as orders the lexicon reads, joined by "then"; null when it is not to be made out. `reads` says whether the lexicon takes a line as an order or a question. */
export function freeWords(line: string, ctx: ParseContext, reads: (line: string) => boolean): string | null {
  // "Are we at anchor or not?": no choice of two, only the question asked again.
  const whether = /^((?:are|is|am|have|has|do|does|did|can|could|will|would|shall|should)\b[^,;.?!]*?),? or not\W*$/i.exec(line.trim());
  if (whether) return reads(whether[1]!) ? normalise(whether[1]!).text : freeWords(whether[1]!, ctx, reads);
  const byAnd = (p: string): string | null => {
    if (WHOLE.test(p.toLowerCase().replace(/\bor (?:so|thereabouts)\b/g, "").replace(/\bdon't (?:dawdle|hang about|waste|be long|dally|let)\b/g, ""))) return null;
    for (const at of [/\s*,\s*(?:and\s+|but\s+|then\s+)?|\s+and then\s+/i, /\s*,\s*(?:and\s+|but\s+|then\s+)?|\s+(?:and|then)\s+/i]) {
      const parts = p.split(at).filter((x) => x.trim());
      const got = parts.length > 1 ? piecesRead(parts, ctx, reads, (x) => pieceRead(x, ctx, reads)) : null;
      if (got) return got;
    }
    return null;
  };
  // But a course with talk after it is first of all a course ("south then, and hold her there"), and two orders joined are read as two before the line is read as one, or the second would be lost in the talk after the first.
  const one = (p: string): string | null => habitOf(bareOf(normalise(p).text), reads, JOINED) ?? joinedTurn(bareOf(normalise(p).text).replace(LEAD, ""), reads) ?? courseSaid(bareOf(normalise(p).text), reads) ?? byAnd(p) ?? pieceRead(p, ctx, reads);
  const sentences = line.split(/(?<=[.?!;:])(?<!\bno\.)\s+/i).filter((x) => /[a-z]/i.test(x) && !/^[\w ]+ (?:miles?|cables?|fathoms?|feet|minutes?|hours?)!+$/i.test(x)); // "Six miles!": what he was told, said over
  return sentences.length > 1 ? piecesRead(sentences, ctx, reads, one) : one(line);
}
