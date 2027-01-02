/**
 * Turns of phrase (2026-01-01): an order or a question put another way by its grammar and not by its words. "Get the royals furled", "I want the guns loaded" and "the topgallants to be
 * clewed up" are each an order with its verb at the end; "have the sailmaker mend the sails" is an order to the man whose work it is; "tell me how fast we're going" is a question inside an order.
 * And the plain wordings of a stranger that are one order said with another verb ("put her on 330", "give me two points to starboard", "get her down to four knots").
 *
 * Read by `freeWords` (free-words.ts) last of all, when the lexicon and the habits (habits.ts) have failed. As there, "the" is left out of the words, "into" is "in to", and what is
 * put is taken only if the lexicon then reads it whole: so a wrong word in the rest of the line leaves the line unread. Nothing with a "not", an "if" or an "or" in it is looked at.
 */

/** How a man asks for a thing to be done, its verb at the end: "get X furled", "I want X loaded". */
const WANT = "(?:have|get|see|see that|let's have|let us have|let me have|let me see|i want|i want to see|i'd like|i would like|i should like|i'd like to see|i'll have|we want|we'll have|make sure|see to it that)";
/** The verb at the end, and the order it is. "Struck" is left out: colours are struck too. */
const DONE: Readonly<Record<string, string>> = {
  "clewed up": "clew up", "hauled up": "haul up", furled: "furl", stowed: "stow", "taken in": "take in", "brought in": "take in", set: "set", reefed: "reef", backed: "back", filled: "fill", spilled: "spill", "shaken out": "shake out",
  loaded: "load", reloaded: "reload", "run out": "run out", "run in": "run in", secured: "secure", housed: "house", "cast loose": "cast loose", unlashed: "cast loose", "double shotted": "double shot", manned: "man",
  "hoisted out": "hoist out", "hoisted in": "hoist in", lowered: "lower", "cleared away": "clear away", bent: "bend", buoyed: "buoy", slipped: "slip", weighed: "weigh", "let go": "let go", "sent down": "send down", "sent back down": "send down", "sent up": "send up", "sent aloft": "send up",
  mended: "mend", repaired: "repair", patched: "patch", "patched up": "patch", spliced: "splice", fished: "fish", plugged: "plug", fothered: "fother", "cut away": "cut away", wetted: "wet", darkened: "darken", doused: "douse", "put out": "put out",
};
const ENDS = Object.keys(DONE).sort((a, b) => b.length - a.length).join("|");
/** Said after it, and nothing more in it. */
const AFTER = "((?: (?:at once|now|again|quietly|on (?:larboard|starboard)(?: side)?|with (?:grape|round|chain|bar|canister|case|double)(?: shot)?))*)";
/** What is not to be taken by the grammar alone: whom "her" and "them" are is not said, and colours brought in are a surrender. */
const WHAT = "(?!(?:her|them|it|him|us|men|people|(?:our |her |their )?(?:colou?rs|flag|ensign)|land|shore|coast)\\b)";
const WANTED = new RegExp(`^${WANT} ${WHAT}(\\S+(?: \\S+){0,5}?)(?: (?:to be|be|are|is))? (${ENDS})${AFTER}$`);
const TO_BE = new RegExp(`^${WHAT}(\\S+(?: \\S+){0,5}?) (?:are to be|is to be|must be|to be|should be) (${ENDS})${AFTER}$`);

/** An order to those whose work it is, and the work: nothing is said by naming them. Of the gun crews, the marines, the idlers and the trimmers it is not so: who goes to the work is then the order. */
const WHO = "(?:our )?(?:carpenter|carpenter's (?:crew|mates?)|sailmaker|sail maker|boatswain's mates?|bosun's mates?|topmen|hands|men|people|crew|everyone|somebody|someone)";
const WORK = "(?:set|furl|clew|haul up|take in|reef|shake out|loose|let fall|sheet home|bend|mend|repair|patch|splice|knot|plug|stop (?:shot )?holes|fother|fish|pump|man|load|reload|run out|run in|cast loose|secure|clear for|beat to|hoist|weigh|heave|veer|cheer|repel|rig|cut away|wet|darken|douse|sound well|cast lead|give us a new)";
/** What an officer is told before the order itself, which adds nothing to it. */
const BEFORE = /^(?:see (?:if|whether) you can|see what you can do to|try (?:to|and)|be (?:so )?(?:good|kind)(?: enough)?(?: as)? to|kindly|go ahead and|i need you to|i would have you|(?:it's |it is )?time (?:to|we)|i say|man capstan and|carry on and|get on and) (.+)$/;
const TOLD_TO = new RegExp(`^(?:have|get|tell|order|send|let|ask|put|set) ${WHO}(?: (?:up|aloft|below|down|forward|aft|over))?(?: (?:to|and))? (${WORK}\\b.*)$`);

/** A question inside an order. "Tell me when" is not one: he is to be told at the time. */
const TELL = /^(?:(?:can|could|will|would) you )?(?:tell me|let me know|remind me|i want to know|i'd like to know|i would like to know|i should like to know|i must know|i need to know|find out|report)(?: (?:again|now|honestly|plainly|exactly))* (?!when\b|as soon|once\b|moment\b|if (?:you|he|she|they) see)(.+)$/;
const WH = "(what(?: \\w+)?|where|who|how(?: (?:fast|far|deep|long|many \\w+|much \\w+|badly|soon|close))?|which \\w+)";

/** The question as it is asked: "how fast we're going" is "how fast are we going"; "whether she has struck", "has she struck". */
function asked(said: string): string[] {
  const out = [said], m = new RegExp(`^${WH} (we|she|they|it|you|i)(?:'(re|s|ve)| (are|is|have|has|can|will|do|does)) (.+)$`).exec(said);
  const AUX: Record<string, string> = { re: "are", s: "is", ve: "have" };
  if (m) out.push(`${m[1]} ${m[3] ? AUX[m[3]] : m[4]} ${m[2]} ${m[5]}`);
  for (const wh of ["(what|where|who)", WH]) {
    const n = new RegExp(`^${wh} (.+) (is|are)$`).exec(said);
    if (n) out.push(`${n[1]} ${n[3]} ${n[2]}`);
  }
  const w = /^(?:if|whether) (.+?)(?:'(re|s|ve)| (are|is|have|has|can|will)) (.+)$/.exec(said);
  if (w) out.push(`${w[2] ? AUX[w[2]] : w[3]} ${w[1]} ${w[4]}`);
  return out;
}

/** "Is the helm mine or yours?": the one question with an "or" in it that is read. */
const WHOSE = /^(?:is (?:helm|con|ship) (?:mine|yours) or (?:mine|yours)|am i (?:steering|conning|sailing)(?: (?:her|ship))? or are you|who(?:'s| is) (?:steering|conning|sailing)(?: (?:her|ship))? (?:you or i|you or me|me or you))$/;

/** The order for quarters with no drum, whose "without" and "no" are in every way of saying it. */
const QUIETLY = /^(?:send (?:men|hands|people|crew) to (?:their )?quarters|pass word for quarters|beat to quarters|go to quarters|quarters)(?: (?:but|and|with))* (?:no drum(?:ming|s)?|no noise|quietly|silently|softly|without (?:beating |a |any |sounding )?(?:drum|noise|a sound))$/;
/** What an order is for, said after it: nothing is done about it. */
const PURPOSE = /^(.+?) (?:so (?:that )?(?:we|she|they|he)(?:'ll| can| may| might| will| look| looks)\b.*|in case (?:we|she|it|he|they)\b.*)$/;

const HER = "(?:her|us|ship|her head|her bows?|our head)", TO_A = "(?: (?:round|around|over|up|back|off|out|away|heading|pointing|to|on|on to|at|due))*";
/** A course by the compass: three figures, figures and "degrees", or the points. */
const COURSE = "(\\d{3}(?: degrees?)?|\\d{1,3} degrees|(?:north|south|east|west|nor|sou|[nsew]{1,3}(?= |$))(?: (?:north|south|east|west|nor|sou|by|[nsew]{1,2}|half|quarter|¼|½|¾|a))*)";
const FAR = "((?:an?|another|\\S+|a couple of|half an?) (?:cables?|miles?))";
const SIDE = "(?:to )?(larboard|starboard|port|left|right)";
const TURNED = "((?:an?|\\d+|a couple of) points?|\\d+ degrees?)";
const PLAN = "((?:(?:close|double|single|treble|2|3) )?(?:reefed )?topsails(?: and (?:topgallants|courses|jib))?|(?:all )?plain sail|topgallants|storm staysails|bare poles)";
const SHORE = "(?:coast|shore|land|beach|cliffs?)";
const SHIP = "(.+?)", KN = "((?:about )?\\S+(?: and a half)?) knots?";

/** What another vessel is told to do, as the signal has it. */
const DO: Readonly<Record<string, string>> = { "hove to": "heave to", stop: "heave to", "come behind us": "follow us", "come along behind us": "follow us", "come after us": "follow us", "come astern of us": "follow us", "tag along behind us": "follow us", "follow behind us": "follow us", "follow in our wake": "follow us" };
type Turn = readonly [RegExp, string | ((m: string, ...groups: string[]) => string)];

/** Said at any time, in any level: each an order with another verb. */
export const PHRASES: readonly Turn[] = [
  // A course.
  [new RegExp(`^(?:(?:i want|i'd like|i would like|i'll have|let me have|put|take|point|settle|bring|get|lay|set|swing|turn|hold|keep|let) ${HER}|new (?:heading|course)|course now)(?: (?:go|come|fall|head|lie))?${TO_A} ${COURSE}$`), "steer $1"],
  [new RegExp(`^(?:run|go|sail|stand|make|give me|give us)(?: on)? ${FAR}(?: (?:to|on|due|towards?|heading|course|a course of))* ${COURSE}$`), "steer $2 for $1"],
  [new RegExp(`^(?:hold|keep|run|put|take) ${HER}(?: (?:to|on|due))* ${COURSE} for ${FAR}$`), "steer $1 for $2"],
  [new RegExp(`^(?:ease|give me|give us|give her|swing|nudge|shift|bring|push|haul|move|turn|alter|come|take|put|let her come|bear)(?: ${HER})?(?: (?:round|around|over|about|away|off))* ${TURNED} ${SIDE}$`), "$1 to $2"],
  [new RegExp(`^(?:edge|ease|bring|nudge|pinch|come|steer|sail|point|take)(?: ${HER})? up ${TURNED}(?: (?:higher|closer))?$|^(?:(?:edge|ease|bring|nudge|come|steer|sail|point|go)(?: ${HER})? )?${TURNED} (?:higher|closer to wind|nearer wind)$`), "luff $1$2"],
  [new RegExp(`^(?:edge|ease|let|bring|nudge|come|fall|drop)(?: ${HER})?(?: (?:fall|go|come))?(?: (?:off|away|down))+ ${TURNED}$`), "bear away $1"],
  [/^(?:let (?:her|ship) (?:fall|go|come|pay)|ease her|fall|pay) off(?: (?:a (?:little|bit|touch|shade)|a little more|some))?$|^bear away (?:a (?:little|bit|touch|shade)|a little more|some)$/, "bear away"],
  [/^luff(?: (?:up|her|her up))? (?:a (?:little|bit|touch|shade)|a little more|some)$/, "luff"],
  [/^(?:hold|keep)(?: (?:her|us|ship))? (?:right there|right where (?:she is|we are)|just (?:as she is|so|there|like (?:that|this))|there|like (?:that|this)|as she is)$|^as (?:we are|she is)$/, "steady as she goes"],
  // About, and hove to, and on again.
  [/^(?:take|put|bring|throw|lay)(?: (?:her|us|ship)) about(?: (?:on|to|on to)* ?(?:other|opposite) tack)?$/, "tack"],
  [/^(?:bring|take|turn|swing|put)(?: (?:her|us|ship)) (?:round|around|about) before wind$|^veer (?:ship|her)$|^(?:bring|turn|swing|put)(?: her)? stern (?:through|across) (?:the )?wind$/, "wear"],
  [/^(?:bring|take|get)(?: (?:her|us|ship)) to a (?:stand|stop|halt|standstill)(?: (?:here|right here|just here|now))*$|^stop (?:her|us|ship) (?:where (?:she is|we are))$/, "heave to"],
  [/^(?:get|set|start)(?: (?:her|us|ship)) (?:going|moving|sailing)(?: again)?( on (?:larboard|starboard|port) tack)?$/, "get her under way$1"],
  [/^(?:get|put|give)(?: (?:some|a bit of|a little))? way on(?: (?:her|ship))?(?: again)?$|^get way on her(?: again)?$/, "get her under way"],
  [/^(?:steer|sail|go on|carry on|set (?:a )?course|set her course|head) (?:straight |right |dead )?ahead$/, "steady as she goes"],
  [new RegExp(`^(?:just )?(?:no change|as we are|as she is|(?:keep|let|leave|hold|have) (?:her|us|ship)(?: (?:going|go|run|running|on|like this|like that|as she is|as she's going|as she goes|as we are|so|steady))*)(?: for)?(?: (?:this|next|another))*(?: for)? ?((?:an?|another|half an?|a couple of|\\d\\S*) (?:miles?|cables?|minutes|hours?)|half hour)$`), "carry on for $1"],
  [/^(?:proceed|continue|go on|run on) (?:for )?(.+ (?:cables?|miles?)) distance$/, "proceed $1"],
  [/^(?:(?:get|put|bring|lay) (?:her|us) )?on wind,? (?:on )?(larboard|starboard|port) tack(?: as close as (?:she'll|she will|she can) (?:lie|go))?$/, "full and by on the $1 tack"],
  // Sail.
  [new RegExp(`^(?:(?:give her|let her have|put on|put on her|set|make|carry|spread|i want) )?(?:all|every stitch of|every scrap of|as much) (?:sail|sails|canvas)(?: (?:as|that|which))? (?:she|she'll|we|we'll)(?: (?:will|can|could|may))?(?: safely)? (?:bear|carry|stand|take|hold)(?: safely)?(?: and keep it so)?$`), "crack on"],
  [/^(?:put|set|get|hoist|spread) every sail(?: (?:up|on her|on|set|we have|we've got|she has))*$/, "set all sail"],
  [/^(?:get|take|strip) all(?: (?:our|her))? (?:sails?|canvas) (?:off|off her|in|down)$/, "take in all sail"],
  [/^reef topsails (?:right down|down|close)$/, "close reef the topsails"],
  [/^(?:get|put|have) (?:her|ship|us)(?: (?:in|in to|under|down to))+ (?:her |our )?fighting (?:rig|sail|canvas|trim)$|^strip (?:her|ship)(?: down)? (?:to|for) (?:her )?fighting (?:sail|canvas|rig)$/, "make fighting sail"],
  [new RegExp(`^(?!(?:topgallants|royals|studding sails)$|with |in )(?:(?:i want|i'd like|i'll have|get|put|bring|strip|have|give|let's have|shorten|reduce|take|down) )?(?:(?:her|us|ship|sail) )?(?:(?:just|only|down|under|to|in|in to|with|nothing but) )*${PLAN}(?: (?:on her|on|only|alone|and no more|and nothing else|and nothing more))*$`), "set $1"],
  [/^(?:(?:tuck|put|take|have|let's have) )?(?:a|1|another) reef in (.+)$/, "reef $1"],
  [/^(?:(?:get|put|let's have|have|give her|give me|give us|set|make|we want|i want|crowd) )?(?:(?:some|a bit|a little|a lot|any) )?more (?:sail|canvas)(?: (?:on|on her|up|set))*$/, "make more sail"],
  [/^(?:get|take|have)(?: (?:some|a bit of|a little|some of))? (?:sail|canvas)(?: (?:off|off her|in|down))+$|^less (?:sail|canvas)$/, "take in sail"],
  [/^(?:set|bend|put up|hoist|make|under)(?: her)? storm ?sails?$/, "set storm staysails"],
  [/^(?:lay|throw|brace|put|bring|get) (?:all|everything|all sails|all yards|every sail) aback(?: to stop her)?( at once| now)?$|^everything aback( at once| now)?$/, "lay all aback$1$2"],
  [/^(?:lay|throw|brace|put|bring|get) (.+?) (?:aback|to mast)(?: to stop her)?( at once| now)?$/, "back the $1$2"],
  // Speed.
  [new RegExp(`^(?:(?:get|bring|let|have|keep|hold|slow|ease|take|i want)(?: (?:her|us|ship))?|slow|speed up|reduce (?:our |her )?speed|increase (?:our |her )?speed|drop(?: our| her)? speed|i want|i'd like|let's (?:do|make|have))?(?: ?(?:down|up|run|running|go|going|do|doing|make|making|at|to|by|her))* ?${KN}(?: (?:and no more|only|no more|exactly))?$`), "make $1 knots"],
  // To a thing, and with another ship.
  [new RegExp(`^(?:make|get|head|stand|bear|go|sail|take|bring(?! to\\b))(?: (?:us|her|ship|our way|in|up|over|down|across|on))* (?:towards?|to) ${SHIP}$|^(?:head|stand|bear|sail)(?: (?:us|her|ship|in|up|over|down|across|on))* for ${SHIP}$`), "make for $1$2"],
  [new RegExp(`^(?:shape|steer|make|take) a course (?:for|to|towards?) ${SHIP}$|^bear down (?:on|upon|towards?) ${SHIP}$`), "make for $1$2"],
  [new RegExp(`^(?:trail|tag along behind|tag along after|fall in (?:astern of|behind)|drop in behind|get in behind|tuck in behind|sail behind|go along behind) ${SHIP}$`), "follow $1"],
  [new RegExp(`^(?:fall in|drop in|sit|lie|stay|keep|sail) (\\S+ (?:cables?|miles?|yards?)) (astern of|behind|ahead of|off) ${SHIP}$`), "keep station $1 $2 $3"],
  [new RegExp(`^pace ${SHIP}$|^(?:hold|keep|trim|set|match|bring) (?:our |her )?speed (?:level with|to|equal to|same as|with) (.+?)(?:'s)?$|^(?:go|sail|keep|run) (?:at )?(?:same speed|as fast) as ${SHIP}$`), "match speed with $1$2$3"],
  [new RegExp(`^(?:get|steer|sail|go|be)(?: (?:on|at|in))? same (?:heading|course|way|direction) as ${SHIP}$|^(?:steer|sail) whatever course ${SHIP} steers$`), "match course with $1$2"],
  [new RegExp(`^copy (.+?)'s course and speed$|^do as ${SHIP} does for course and speed$`), "match course and speed with $1$2"],
  [new RegExp(`^(?:stay|keep|go|sail|run|have her going)(?: at)? ((?:an?|half a|\\S+) knots?) (?:quicker|faster|better) than ${SHIP}$|^(?:i want|keep|have) ((?:a|half a|\\S+) knots?) in hand (?:over|of|on) ${SHIP}$`), "$1$3 faster than $2$4"],
  [new RegExp(`^(?:stay|keep|go|sail|run)(?: at)? ((?:an?|half a|\\S+) knots?) slower than ${SHIP}$`), "$1 slower than $2"],
  [new RegExp(`^(?:widen|open)(?: up)? (?:gap|distance) (?:to|from|between us and) ${SHIP}$|^(?:get|put|i want|keep) (?:some |more |a bit of )?(?:sea room|room|distance|space|water) between us and (?!(?:that |this )?${SHORE}$)${SHIP}$|^(?:get|take|keep|move|steer|sail)(?: (?:us|her))? (?:well )?(?:away|clear) (?:from|of) ${SHIP}$`), "open the distance from $1$2$3"],
  [new RegExp(`^(?:work|get|put|take|bring|go|sail|beat)(?: (?:us|her))?(?: up)? to (?:windward|weather) of (.+?)(?: and (?:stay|keep|hold)(?: (?:us|her))? there)?$|^(?:i want|get|take|gain) (?:the )?wind of ${SHIP}$`), "take the weather gauge of $1$2"],
  [new RegExp(`^(?:get|cut|go|run|pass|sail|steer|come)(?: (?:across|under|round|past|close))+ (.+?)'s stern(?: and (?:rake (?:her|it)|fire in to (?:her|it)))?(?: as we (?:pass|cross|go by))?$`), "cross $1's stern"],
  [new RegExp(`^(?:bring ${SHIP} to (?:action|close action|battle)|(?:go in|close|lay us in|go) (?:and|to) (?:fight|attack|engage|have at) ${SHIP}|fall upon ${SHIP}|have at ${SHIP})$`), "engage $1$2$3$4"],
  [new RegExp(`^(?:gain|come up|creep up|close|move up|close in)(?: (?:on|upon|with))? (.+?) at (\\S+(?: a)? knots?) (?:till|until|to)(?: (?:we're|we are))? (.+?)(?: (?:off|away|from her|of her|distant))?$`), "close on $1 at $2 until $3 distant"],
  [new RegExp(`^(?:back off|pull away|draw away|drop back|move away|fall back) from (.+?) at (\\S+(?: a)? knots?) (?:till|until|to)(?: (?:we're|we are))? (.+?)(?: (?:off|away|from her|distant))?$`), "separate from $1 at $2 until $3 off"],
  [new RegExp(`^(?:get|come|go|close|bring (?:us|her)|take (?:us|her))(?: up)?(?: to)? within (.+?) of ${SHIP}$`), "close $2 to $1"],
  [new RegExp(`^(?:cut across and )?head ${SHIP} off$|^(?:lay|set|steer|shape|plot) a course to meet ${SHIP}$`), "intercept $1$2"],
  [new RegExp(`^(?:work|put|get|take|bring)(?: (?:us|her))?(?: up)? (\\S+ (?:cables?|miles?))(?: up)? to (?:windward|weather) of (.+?)(?: and (?:keep|hold) (?:us|her) there)?$`), "take the weather gauge of $2 at $1"],
  [new RegExp(`^get (?:the )?wind of (.+?) (?:keeping|at|and keep) (\\S+ (?:cables?|miles?))(?: off)?$`), "take the weather gauge of $1 at $2"],
  [new RegExp(`^(?:keep|hold|i want) (.+?)(?: kept)?(?: (?:broad|square|fair|well))? (?:on|upon|off) our beam$`), "keep $1 on our beam"],
  [new RegExp(`^(?:take|leave|keep|pass) (.+?) on our (larboard|starboard|port|left|right) (?:hand|side)$|^(?:pass|go|come|sail|take us|take her)(?: (?:round|around|about)) (.+?) (?:keeping it (?:to|on)|with it on|leaving it to)(?: our)? (larboard|starboard|port|left|right)(?: (?:hand|side))?$`), "round $1$3 to $2$4"],
  [new RegExp(`^(?:take|bring|get|steer) (?:us|her|ship) (?:round|around) (.+)$`), "round $1"],
  [new RegExp(`^(?:bring|take|get) (?:us|her|ship) to a (?:stop|stand|halt)(?: (?:close|right|just))? (?:beside|by|near|next to|alongside|off|close to) ${SHIP}$|^(?:come|go|run|sail|stand) up to (.+?) and (?:heave to|stop|lie to|bring to)(?: (?:there|by (?:it|her)|beside (?:it|her)))?$`), "bring to by $1$2"],
  [/^(?:go|sail|carry on)(?: (?:round|around))? (?:rest of|remaining|other) (?:marks|buoys|course)$|^(?:complete|finish|run|do)(?: rest of)? course$/, "sail the course"],
  [new RegExp(`^(?:sit|lie|stay|keep|hold|get)(?: (?:us|her))? on (.+?)'s (lee|weather) beam(?: at| and keep)? (.+?)(?: off)?$`), "keep station on $1's $2 beam $3 off"],
  [/^(?:get|come|go|bring us|bring her|take us) up on (.+?)'s beam$/, "range up on $1's beam"],
  [/^(?:put|lay|run|bring|take) (?:us|her|ship) (?:in )?(?:against|on|on to) (.+?)'s (lee|weather) side$/, "lay $1 aboard on her $2 side"],
  [new RegExp(`^(?:have a word|speak)(?: across water)?(?: (?:to|with))? (?!(?:that |a )?(?:stranger|ship|vessel|sail)\\b)${SHIP}(?: for me)?$`), "hail $1"],
  // Quarters and the guns.
  [/^(?:drum|send|call|pipe|get|put|order|bring) (?:our |all )?(?:men|hands|people|crew|ship's company|everyone|everybody|all hands|them) to (?:their |our )?(?:quarters|stations|action stations|battle stations)$|^(?:get|have|make)(?: (?:her|ship|us))? (?:cleared|ready|clear) for (?:action|battle)$/, "beat to quarters"],
  [/^(?:stand|pipe|send|bring|call) (?:our )?(?:men|hands|people|crew|everyone|them) down from (?:their )?quarters$|^stand (?:our )?(?:men|hands|people|crew|everyone|them) down$/, "secure from quarters"],
  [/^(?:unlash|untie|cast off lashings on)((?: larboard| starboard| port)?) guns$/, "cast loose the$1 guns"],
  [/^lash((?: larboard| starboard| port)?) guns(?: (?:down|fast|up|again))*$|^tie((?: larboard| starboard| port)?) guns down$/, "secure the$1$2 guns"],
  [/^(?:haul|get|bring|push|roll)((?: larboard| starboard| port)?) guns out$|^(?:haul|get|bring|push|roll) out((?: larboard| starboard| port)) guns$/, "run out the$1$2 guns"],
  [/^(?:haul|get|bring|pull|roll|draw)((?: larboard| starboard| port)?) guns (?:in|back in|inboard)(?: from ports)?$/, "run in the$1 guns"],
  [/^(?:haul|run|get|put) out (?:our )?guns (?:on|to)(?: our)? (larboard|starboard|port)(?: side)?$/, "run out the $1 guns"],
  [/^charge((?: larboard| starboard| port)?) guns$/, "load the$1 guns"],
  [/^(?:(?:put|get|have|i want|let's have) )?(grape|canister|case|chain|bar|round|double)(?: ?shot)? (?:in|in to|for)((?: larboard| starboard| port)?) (?:guns|battery)$/, "load the$2 guns with $1 shot"],
  [/^(larboard|starboard|port) (?:battery|guns|side),? (?:(?:to )?(?:take|load|load with|have|use)|with) (grape|canister|case|chain|bar|round|double)(?: ?shot)?$/, "load the $1 guns with $2 shot"],
  [/^(?:2|double) (?:round )?shot (?:to|in|for) (?:every|each) gun$/, "double shot the guns"],
  [/^(?:let|give)(?: (?:her|them))? (?:have )?(?:a )?full broadside$/, "fire a broadside"],
  [new RegExp(`^(?:a )?full broadside (?:in to|at|for|on) ${SHIP}$|^(?:let|give) ${SHIP} (?:have )?(?:a|our) (?:full )?broadside(?: (?:as|when) we (?:pass|go by|cross))?$`), "give $1$2 a broadside"],
  [/^(?:let|give) (?:her|them) (?:have )?(?:our )?(larboard|starboard|port) (?:broadside|battery|guns)(?: (?:all together|together|at once|all at once))?$/, "fire the $1 broadside"],
  [/^(?:let (?:her|them) have it|give it (?:her|them)|let fly|let go at her|open up|engage (?:her|them))(?: (?:with (?:all|every) guns?|with (?:our )?guns))? (?:as|when) (?:our |each |every )?(?:guns?|they|it) (?:come to |comes to )?bears?$|^(?:each|every) gun (?:to|may|can|is to) fire (?:as|when) (?:it|she) bears$/, "fire as they bear"],
  [/^(?:let her have it from|give her a (?:taste|shot|shot or 2) (?:of|from)|let (?:her|them) (?:taste|have)|try) (?:our )?(bow|stern) chasers?$|^(?:our )?(bow|stern) chasers? (?:may|can|to) (?:open|fire|open fire)(?: on her)?$/, "fire the $1$2 chasers"],
  [/^(?:no more|stop all|stop our|end) (?:firing|shooting)$|^(?:hold|stop|check) (?:your |our )?(?:fire|firing),? (?:all of you|everyone|everybody|all)$/, "cease firing"],
  [/^(?:nobody|no one|no man|no gun)(?: (?:is to|to|must|may))? fires?(?: a (?:gun|shot))? (?:until|till|before) i (?:give word|say|say so|tell (?:you|them)|order it)$|^wait for my (?:word|order) (?:to fire|before (?:you fire|firing))$/, "hold your fire till I give the word"],
  [/^hull her$|^(?:aim|fire|shoot|go) (?:at|for|in to) her hull$/, "aim at her hull"],
  [/^(?:aim|fire|shoot|go) (?:at|for|in to) her (?:spars|masts|sails|rigging|rig|yards)$|^(?:take|bring|knock) down her (?:masts|rigging)$/, "aim at her rigging"],
  [/^(?:aim|fire|shoot|go) (?:at|for|in to) her (?:decks?|men|crew|people)$|^clear her decks?(?: of men)?$/, "aim at her decks"],
  [/^(?:get|have|make) (?:our )?boarders (?:ready|to stand by|stand by|standing by|mustered|armed)(?: (?:to go over|to go|to board))?$/, "prepare boarders"],
  [/^(?:get|throw|heave|put) (?:our )?(?:grappling irons|grapnels|grappling hooks|hooks)(?: (?:across|over|on her|in to her|aboard her))*$/, "grapple her"],
  [/^(?:unhook|cast off|let go|free) (?:our )?(?:grapnels|grappling irons|hooks)$/, "let go the grapnels"],
  [/^(?:put|get|have|send) (?:all|every)(?: of)?(?: our)? gun (?:hands|crews?|crew)(?: (?:on|to|at|over to))+ (larboard|starboard|port)(?: (?:side|guns|battery))?$/, "man the $1 guns with every crew"],
  [/^man guns fully$/, "man both sides"],
  [/^(?:get|put|send|have|order|call) (?:repair gangs?|repair parties|work crews|working parties|work parties|repair crews)(?: back)? (?:on|on to|to) guns$/, "send men back to the guns"],
  [/^(?:haul|get|bring|pull) (?:our )?(bow|stern) chasers (?:in|back in|inboard)$/, "run in the $1 chasers"],
  [/^(larboard|starboard|port) guns,? (?:2|double) (?:round )?shot (?:apiece|each|to each gun|to a gun|to every gun)$/, "double shot the $1 guns"],
  [/^(?:change|replace|renew) (?:our )?(?:charges|powder)(?: (?:in guns|for fresh ones|for fresh|with fresh ones|with fresh powder))?$/, "reload with fresh powder"],
  [/^(?:let fly|fire|shoot|blaze away) at (?:anything|whatever|any ship|any vessel|anybody|any)(?: (?:french|enemy|hostile))? (?:that |which )?(?:bears|comes to bear)$/, "fire at any enemy as they bear"],
  [new RegExp(`^(?:let|give) ${SHIP} (?:have )?(?:a )?(?:warning shot|gun across (?:her|its) bows?|(?:1|shot) across (?:her|its) bows?)(?: from (?:our )?bow chasers?)?$|^fire a warning shot (?:from|with) (?:our )?(?:bow )?chasers? at ${SHIP}$`), "fire a warning shot at $1$2"],
  [/^(?:let her have|give her|send|put|fire) (?:1|a shot|a gun|a ball) (?:skipping )?(?:across|ahead of|in front of|over) her (?:bows?|forefoot|stem)(?: as a warning)?$/, "fire a warning shot"],
  [new RegExp(`^engage ${SHIP} with (?:(?:all|every|our) )*guns?(?: (?:as|when|that))?(?: (?:they|it))? bears?$`), "fire on $1 as they bear"],
  [new RegExp(`^give ${SHIP} (?:a shot|a shot or 2|a taste|a few shots?|a few) (?:from|of) (?:our )?(bow|stern) chasers$|^(?:have|let|get) (?:our )?(bow|stern) chasers (?:play|fire|open|to fire|to play|open fire) (?:on|at) (.+)$`), "fire the $2$3 chasers at $1$4"],
  [/^(?:from now on )?(?:we )?fire (?:in|by) (?:full )?broadsides(?: from now on)?$/, "fire by broadsides"],
  [/^have all guns (?:got )?(?:their )?crews$|^is every gun manned$|^are all guns manned$/, "how are the guns manned"],
  [/^(?:get|run|shift|move|put|take) (?:2|a couple of|some|a few) (?:of them |long )*(?:guns|nines|chasers|long guns) (?:forward|ahead|to bows?|to bow ports)(?: (?:to bow ports|to fire ahead|for chasing|as chasers))?$/, "shift guns to the bow ports"],
  [/^(?:get|run|shift|move|put|take) (?:2|a couple of|some|a few) (?:of them |long )*(?:guns|nines|chasers|long guns) (?:aft|astern|to stern|to stern ports)(?: (?:to stern ports|to fire astern|as chasers))?$/, "shift guns to the stern ports"],
  [/^(?:put|shift|get|move|bring|take) (?:our )?(?:chasers|chase guns|bow chasers|stern chasers) back(?: (?:in|in to|to) (?:their )?(?:broadside|broadside ports|own ports|places)| where they (?:belong|were|came from))?$/, "return the chasers to their broadside ports"],
  [/^(?:have|let|get)(?: (?:all|our|whole|deck|men|hands|people|crew|lads))* (?:to )?(?:raise|give) a cheer$/, "give them a cheer"],
  // Signals and colours.
  [new RegExp(`^(?:have|tell|hail|call (?:across |over )?to|sing out to|order|make signal for|ask|signal) (.+?)(?: (?:to|and have her|and tell her to|and order her to))? ((?:heave|lie|hove) to|stop|(?:come|follow)(?: along)? (?:behind|astern of|after) us|follow (?:us|in our wake|me)(?:,? (?:in )?line astern)?|come within hail|close (?:us|with us)|keep company with us|tag along behind us)$`), (_m: string, who: string, what: string) => `signal ${who} to ${DO[what.replace(/,? (?:in )?line astern$/, "")] ?? what.replace(/,? (?:in )?line astern$/, "")}`],
  [new RegExp(`^(.+?) (?:is|are) to (stand away|steer|follow|make for|close|keep|give|disregard|heave to|lie to|take(?! in\b)|stay|hold|come|run)\\b(.*)$|^(all prizes) to (follow|keep|close|make|heave to|steer)\\b(.*)$`), "signal $1$4 to $2$5$3$6"],
  [/^what did (?:cutter|boat|she|he|they) signal$|^(?:what|which) signal (?:did (?:she|he|cutter|boat|they) make|was (?:that|it))$|^what (?:cutter|boat|she|he|they) signalled$/, "what was her signal"],
  [/^(?:up with|run up|raise|put up|fly|show)(?: (?:our|our own|british|english|red|king's))+ (?:flag|ensign|colours|colors)$/, "hoist our colours"],
  [/^(?:up with|run up|raise|put up|fly|show(?: them| her)?)(?: a)? (french|spanish|dutch|american) (?:flag|ensign|colours|colors)$/, "hoist $1 colours"],
  [/^(?:get|take|bring|haul|pull)(?: that)? (french|spanish|dutch|american) (?:flag|ensign|colours|colors) (?:down|in)(?: from aloft)?$/, "haul down the $1 colours"],
  [/^fly no (?:flag|colours|colors|ensign)(?: at all)?$/, "show no colours"],
  [/^(?:acknowledge|reply to|respond to|return) (?:her|their|that|his) signal$/, "answer her signal"],
  [/^(?:light|relight|burn)(?: (?:our|all))* (?:lights|lanterns|lamps)(?: again)?$/, "show lights"],
  [/^(?:get|call|bring) (?:everyone|everybody|all hands|them|them all|men|people) back(?: (?:up|on|up on|to|up to))* (?:top|deck)$/, "up the people"],
  [/^stop pretending$|^enough (?:pretending|play acting|of this pretence)$/, "belay the disguise"],
  [/^cancel (?:my |our |that )?(?:last )?signal to (.+)$/, "signal $1 to annul that signal"],
  // Another vessel told what to do: a signal to her, where the signal's words hold what she is to do.
  [new RegExp(`^(?:tell|have|ask|make signal for|make signal to|signal) ${SHIP}(?: to)? ((?:stay|keep|steer|stand|bear away|take course|shape a course|make for|tow|come|row|pull|wait|lie|close|take (?!in\\b|sail))\\b.*)$`), "signal $1 to $2"],
  // The boats.
  [/^(?:put|lower|hoist out|get|send|drop) (.+?)(?: (?:in(?: to)? water|over side|out|away|over|across))?(?: (?:to|and)) take (?:possession of|charge of) (.+)$/, "send the $1 to take possession of the $2"],
  [/^(?:bring|get|fetch|call|have|i want)(?: our)? (cutter|jolly boat|launch|boat) back(?: (?:to us|to ship|here|aboard|alongside))*$|^signal (?:our )?(cutter|jolly boat|launch|boat) to (?:return|come back|come home|return to ship|come back to (?:us|ship)|return to us)$/, "recall the $1$2"],
  [/^what(?:'s| is| on earth is)(?: (?:keeping|holding|delaying))(?: (?:up|our))* (cutter|jolly boat|launch|boat)(?: up)?$/, "what's the status of the $1"],
  // The cable and the anchor.
  [/^(?:let (?:her|ship) have|give (?:her|ship)|pay out|let out|ease out)(?: (?:some|a bit|a little))* (?:more )?cable$/, "give her more cable"],
  [/^(?:pay out|let out|veer|ease out)(?: (?:our|more))* cable (?:until there's|until there are|till there's|to|until we have|till we have) (\S+) fathoms(?: out)?$/, "veer to $1 fathoms"],
  [/^(?:take|heave|haul|get) in(?: our)? cable (?:until there's|until there are|till there's|to|until we have) (\S+) fathoms(?: out)?$/, "heave in to $1 fathoms"],
  [/^(?:man capstan and )?(?:(?:get|bring|haul|heave|pull) up (?:our )?(?:anchor|hook)|(?:get|bring|haul|heave|pull) (?:our )?(?:anchor|hook) up|(?:raise|lift) (?:our )?(?:anchor|hook))$|^man capstan and weigh(?: anchor)?$/, "weigh anchor"],
  [/^(?:take|put) an? (?:axe|ax) to (?:our )?cable$/, "cut the cable"],
  [/^(?:we'll |we will |let's |let us )?(?:anchor|bring up) where (?:we are|she is|we lie|she lies)$/, "anchor here"],
  [/^let (best bower|small bower|sheet anchor|stream anchor|kedge|anchor) go$/, "let go the $1"],
  [/^(?:ease|veer|pay out|slack)(?: out)?(?: on)? (best bower|small bower|sheet cable)(?: some)? more$/, "give her more cable on the $1"],
  [/^that's enough cable(?:,? hold it(?: there)?)?$|^(?:tie off|hold|stop)(?: our)?(?: anchor)? cable(?: there)?$/, "make the cable fast"],
  [/^(?:go and )?(?:pick up|fetch|get|recover) anchor (?:that )?we (?:slipped|left|buoyed)(?: behind)?$/, "recover the anchor"],
  [/^run a hawser from quarter to cable$/, "put a spring on the cable"],
  [/^(?:get|put) a buoy on(?: that| our)? cable(?: in case .*)?$/, "buoy the cable"],
  [/^bend cables? (?:on|on to|to) (?:our )?anchors?$/, "bend the cables"],
  [new RegExp(`^(?:get|pass|send|run|throw)(?: a)? (?:line|hawser|tow|tow rope|towline|rope) (?:across |over )?to (.+?)(?:,? (?:and|we will|we'll) tow (?:her|it))?$`), "pass a hawser to $1"],
  [/^(?:let off|fire|give)(?: her| them)? a gun (?:on|to|from) (lee|weather)(?: side)?$/, "fire a gun to $1ward"],
  [/^(?:get|put|pass|haul) a sail (?:under|over|on) (?:her|it|leak|hole)(?: and)? (?:fother|stop) (?:that )?leak$/, "fother the leak"],
  [/^slip cable and (?:leave|put) a buoy on it$/, "slip and buoy the cable"],
  // Repairs, the pumps and the sweeps.
  [/^(?:(?:put|set|send|let (?:our )?sailmaker have|give (?:our )?sailmaker) )?(\d+) (?:men|hands)(?: (?:to|to help|to help with|for|on|mend|mending|patch|patching|repair|repairing))+ (?:our )?(?:sails|canvas)$/, "repair the sails with $1 men"],
  [/^(fother|fish|mend|repair|plug|splice)(?: that)? (.+?) using (?:our )?(gun crews|idlers|sail trimmers|marines)$/, (_m: string, work: string, what: string, who: string) => `${work} the ${what} with ${who === "gun crews" ? "men from the guns" : `the ${who}`}`],
  [/^(?:(?:use|take|have) (?:our )?gun crews (?:to|and)) (fish|fother|mend|repair|plug) (.+)$/, "$1 the $2 with men from the guns"],
  [/^(foremast|mainmast|mizzen ?mast) is (?:badly )?(?:wounded|sprung|hurt|damaged|going),? (?:so )?(?:fish|secure|mend) it$/, "fish the $1"],
  [/^(?:cut|chop|hack)(?: (?:that|all))? wreck(?:age)?(?: (?:clear|free|loose|away))(?: of(?: our)? side)?$|^take axes to wreck(?:age)?$/, "cut away the wreck"],
  [/^(?:get|bring|haul) wreckage (?:in|aboard|on board)(?: over side)?$|^(?:salvage|save) (?:our )?spars(?: from wreck(?:age)?)?$/, "save the wreck"],
  [/^(?:get|put|have|give us|give her|i want)(?: us)? a (?:fresh|new) (\S+(?: (?:topsail|topgallant|staysail|course|royal))?)(?: (?:on her|on|up|bent))?$/, "bend a new $1"],
  [/^bend new (?:sails|canvas) (?:on|for|in place of|where)(?: our| old)* (?:holed|torn|split|old|damaged|ruined)(?: (?:sails|ones|canvas|is torn))?$|^replace (?:every|all|our) (?:split|torn|holed|damaged) sails?$/, "bend new sails"],
  [/^(?:(?:get|take|set|put|let|have|send) )?(?:our )?(sail trimmers|waisters|idlers|spare hands|gun crews|after guns'? crews|marines)(?: (?:and|are|set|put|them|to|work|working|pumping|take|a spell|at|on|turn))* pump(?:s|ing)$/, "send the $1 to the pumps"],
  [/^(?:put|get|send|set)(?: some)? (?:new|fresh) (?:hands|men)(?: (?:on|to|at))+ (?:sweeps|oars)$|^(?:swap|change|relieve|rest) (?:rowers|men (?:on|at) (?:sweeps|oars))$/, "relieve the men at the sweeps"],
  [/^row (?:her|us|ship)(?: (?:up|ahead|forward|on))*(?: about)? (.+ (?:cables?|yards?))$/, "sweep her ahead $1"],
  // The land, and waiting.
  [new RegExp(`^(?:edge|ease|take|bring|get|stand)(?: (?:her|us|ship))?(?: (?:in|closer|nearer))+ ?(?:to|towards?|in to)? (?:that |this )?${SHORE}(?: a (?:bit|little))?$|^i want to be (?:nearer|closer)(?: (?:to|in to))? (?:that )?${SHORE}(?: than this)?$`), "take us closer to the land"],
  [new RegExp(`^(?:get|put|i want|keep) (?:some |more |a bit of )?(?:sea room|room|distance|space|water) between us and (?:that |this )?${SHORE}$|^(?:get|take) (?:us|her|ship) out of(?: this| the)? bay$|^(?:sail|steer|head|stand|turn|bear)(?: (?:us|her|ship))? away from (?:that |this )?${SHORE}$`), "stand out to sea"],
  [/^(?:we'll |we will |we )?(?:bide|sit tight|sit|hang about|hold on|hold her|hold|stay)(?: (?:out|here|where we are))* (?:till|until) (.+)$/, "wait until $1"],
  [/^(?:give me a (?:shout|call)|call me|sing out|shout|call out|hail me) (?:when|once|as soon as|as|moment) (.+)$/, "tell me when $1"],
  [/^(?:patch|patch up|sew up|mend|repair)(?: (?:our|torn|split|holed|damaged))* (?:canvas|sails?)$/, "mend the sails"],
  [/^(?:set|put) rigging to rights$|^(?:splice|knot and splice|mend|repair|fix)(?: (?:our|cut|damaged|shot away))* rigging$/, "repair the rigging"],
  [/^(?:get|put) a fish on (?:our )?(foremast|mainmast|mizzen ?mast|main mast|fore mast)$/, "fish the $1"],
  [/^set about (?:making good|repairing|mending) (?:our )?(?:hurts|damage)$|^(?:make good|put right|fix|mend) (?:our )?(?:damage|hurts)$/, "repair the damage"],
  [/^(?:set|put|turn|get)(?: our)? (?:hands|men|people)(?: to)?(?: (?:pumping|at pumps|to pumping|working pumps|on pumps))$|^(?:start|begin|get) pumping$/, "man the pumps"],
  [/^(\d+) (?:men|hands) (?:at|to|on|for) pumps$|^send (\d+) (?:men|hands) (?:down )?to pump$/, "put $1$2 men on the pumps"],
  [/^take (?:some )?(?:hands|men) (?:from|off) guns (?:and put them|and set them|for)(?: (?:to|on))? (?:pumps|pumping)$/, "put the gun crews on the pumps"],
  [/^take (\d+) (?:hands|men) (?:from|off) (larboard|starboard|port) guns (?:and put them|and set them|for)(?: (?:to|on))? (?:pumps|pumping)$/, "put $1 men on the pumps from the $2 guns"],
  [/^(?:have carpenter )?sound well$/, "sound the well"],
  [/^enough pumping$|^(?:knock off|leave off|stop|cease)(?: (?:at|work at|pumping at))? pumps$/, "stop pumping"],
  [/^(?:bring|get|put|run)(?: our)? (?:sweeps|oars) out$|^(?:bring|get|put|run) out(?: our)? (?:sweeps|oars)$|^(?:put|set)(?: our)? (?:men|hands|people|crew) to (?:sweeps|oars)$/, "out sweeps"],
  [/^(?:bring|get|take|put|haul)(?: our)? (?:sweeps|oars) (?:in|inboard|back in|away)$|^(?:bring|get|take|haul) in(?: our)? (?:sweeps|oars)$|^(?:stow|ship)(?: our)? (?:sweeps|oars)$/, "in sweeps"],
  [/^(?:dim|black out) (?:ship|lights|our lights)$/, "darken ship"],
  // Taken back.
  [/^(?:forget|scratch|scrap|disregard) (?:that|(?:that |my )?(?:last )?order)$/, "belay that order"],
  // What he asks.
  [/^(?:are|have|were) we (?:been )?(?:hit|holed|hurt|damaged)(?: (?:badly|much|anywhere|at all|yet))?$|^did (?:that|they|she) hit us$/, "what damage have we"],
  [/^how are (?:our )?(?:wounded|hurt)(?: men)?(?: (?:doing|getting on|now))?$/, "how many men have we lost"],
  [new RegExp(`^how (?:far|close)(?: (?:off|from|to|out from|away from))* ${SHORE} are we(?: now)?$|^how (?:far|close) are we (?:off|from|to) ${SHORE}$`), "where is the land"],
  [/^what (?:do )?you (?:mean|intend|plan|propose|want) to do(?: (?:with her|next|now|about it))?$/, "what are your intentions"],
  [new RegExp(`^(?:give|get) me (?:range|bearing|distance|course|speed)(?: and (?:range|bearing|distance|course|speed))? (?:of|to|from) ${SHIP}$|^is ${SHIP} (?:firing|shooting)(?: (?:at us|on us|back))?$|^how is ${SHIP} getting on$|^how badly (?:knocked about|hurt|hit|damaged|cut up) is ${SHIP}$`), "what do you make of $1$2$3$4"],
  [new RegExp(`^(?:whose|what|which) (?:colours|colors|flag|ensign) (?:is|has|does) ${SHIP} (?:flying|wearing|showing|fly|wear|show|up)$`), "what flag is $1 flying"],
  [/^(?:is there|have we|are there) any boats?(?: of ours)?(?: (?:still|left))*(?: (?:aboard|on board|free|left))?$|^which(?: of)?(?: our)? boats (?:are|is) (?:free|aboard|out|away)(?: (?:just )?now)?$/, "what boats have we"],
  [/^(?:are|is) (?:our )?(?:men|people|crew|hands|lower deck) (?:happy|content|contented|steady|in good heart|all right|cheerful)$/, "how are the people"],
  [/^(?:who(?:'s| is) (?:steering|conning|sailing)(?: (?:her|ship))?(?: now)?|i have (?:helm|con|ship))$/, "who has the helm"],
  [/^i have sails$/, "who has the sails"],
  [/^(?:is|are|have we)(?: (?:there|we))?(?: got)? (?:anything|any guns?)(?: (?:still|left))*(?: (?:to fire|charged|loaded))(?: (?:to|on) (larboard|starboard|port)(?: side)?)?$/, "are the $1 guns loaded"],
  [/^has (larboard|starboard|port) (?:battery|side) (?:fired its last|anything left)$/, "are the $1 guns loaded"],
  [/^who are you (?:talking about|speaking of)$|^(?:which|who) do you mean$/, "which ship"],
  [/^are we (?:in a position|placed|able|well placed) to (?:give|fire) (?:a|our) broadside$/, "do our guns bear"],
  [new RegExp(`^are we (?:in a position|placed|able|well placed) to give ${SHIP} (?:a|our) broadside$`), "do the guns bear on $1"],
  [/^is (?:our )?anchor (?:doing its job|all right|dragging|biting|safe|firm)$/, "is the anchor holding"],
  [/^(?:can you )?(?:point me|which way) (?:to|towards?|is) (.+?)(?: from here)?$/, "where is $1"],
  [/^how long (?:before|until|till) (?:tide|water|flood) (?:lifts|floats) (?:her|us)(?: off)?$/, "when will she float"],
  [/^(?:will|do|have|is)(?: (?:we|there|have))*(?: (?:any|a|much))? (?:moonlight|moon)(?: (?:tonight|be|now))*$|^will there be (?:a|any) (?:moon|moonlight)(?: tonight)?$/, "what is the moon"],
  [/^(?:what|when|at what)(?: time)?(?: (?:is|does|will|shall))? (?:it |sun )?(?:sunset|sun ?down|nightfall|dusk|be dark|get dark|set|go down)(?: (?:tonight|today|here))?$|^how long (?:till|until|before|to) (?:sunset|dark|nightfall|dusk|it's dark|it is dark|it gets dark)$/, "when does it get light"],
  [/^(?:have you|do you have) (?:time|hour)(?: (?:about|on) you)?$|^what hour is it$/, "what time is it"],
  [/^what do you (?:say to|make of|think of) (?:this |our )?weather$/, "how is the weather"],
  [/^what are breakers doing$|^how (?:big|bad|high) (?:is|are) (?:surf|breakers|waves)$/, "how is the surf"],
  [/^(?:have we got |are )?(?:2 )?marks lined up(?: (?:yet|now))?$|^have we got (?:2 )?marks (?:in line|lined up|in 1)(?: yet)?$|^is 1 mark (?:right )?behind other$/, "how do the marks stand"],
  [/^(?:get|give|take)(?: me)?(?: a)? (?:compass|bearing|compass bearing) (?:on|of)(?: that)? (.+)$/, "take a bearing of the $1"],
  [/^(?:put|use|take)(?: a| your)? (?:sextant|quadrant) (?:on|to) (.+?) and (.+)$/, "what is the angle between the $1 and the $2"],
  [/^(?:put|make|mark|note|draw)(?: down)?(?: a)? (?:cross|mark|note|this spot|this place)(?: (?:on|in) (?:my |our )?chart)(?: (?:where we are|here))?$/, "mark a waypoint here"],
  [/^(?:what(?:'s| is) )?state of (?:ship|things aboard)$|^how badly are we (?:hit|hurt|damaged)$|^are we (?:much|badly) (?:cut up|hurt|hit|damaged|knocked about)$|^how much (?:damage|harm) (?:have we|has she done us|has she taken|did we take)(?: (?:taken|got|suffered))?$/, "what's our damage"],
  [/^how many(?: of)?(?: our)? (?:people|men|hands|crew)(?: (?:are|have been|were|have we))* (?:hurt|wounded|killed|lost|dead|killed or wounded|killed and wounded|down)$|^what has it cost us(?: in men)?$/, "how many men have we lost"],
  [/^is she (?:leaking|taking (?:on |in )?water|taking on water)(?: (?:badly|much))?$|^are we (?:leaking|taking (?:on |in )?water|sinking)(?: (?:badly|much))?$/, "is she making water"],
  [/^what(?:'s| is) (?:around|about|near) us$|^(?:what|which) (?:ships|sails|vessels) (?:are (?:there|about|near us|around)|can (?:you|we) see)$|^sing out every sail you (?:can )?see$/, "what vessels are in sight"],
  [/^how many (?:vessels|ships|of them|prizes) have (?:struck|we taken|surrendered)(?: to us)?$/, "how many prizes have we"],
  [/^whereabouts are we(?: now)?$|^(?:get|give) me a fix(?: of where we are)?$|^where (?:exactly )?(?:are|is) (?:we|she|ship) (?:now|exactly|just now)$/, "where are we"],
  [/^has (?:she|he|they) surrendered(?: to us)?$|^are (?:her|their) (?:colours|colors|flag) down$|^has (?:she|he) (?:given up|given in|yielded)$/, "has she struck"],
  [new RegExp(`^has ${SHIP} (?:surrendered|given up|given in|yielded|given up fight)$`), "has $1 struck"],
  [/^how (?:soon|long)(?: (?:can|until|till|before|will))+ ?(?:our )?((?:larboard |starboard |port )?)(?:guns|battery)(?: (?:can|be ready to|are ready to|will))* fire$/, "when will the $1guns be ready"],
  [/^(?:what(?:'s| is) reach of|how far (?:can|will|do)) (?:our )?(guns|cannons?|carronades|long guns|chase guns|chasers|bow chasers)(?: (?:shoot|fire|throw|reach|throw a (?:ball|shot)))?$/, (m: string, guns: string) => `what's the range of the ${/^cannon/.test(guns) ? "guns" : guns}`],
  [/^are we (?:ready for action|ready to fight|cleared for action)$|^is every(?:body|one) at (?:their|his) (?:station|quarters|stations)(?: for (?:the )?fight)?$/, "are we at quarters"],
  [/^what have we (?:got )?loaded(?: and ready)?$|^have we anything (?:loaded|left to fire)$/, "which guns are loaded"],
  [/^what(?:'s| does| is) (?:the )?compass (?:say|reading|read)$/, "what's our heading"],
  [/^how much (?:canvas|sail) (?:are we|have we|is she|has she)(?: (?:showing|set|carrying|got|up|on|now))*$/, "what sail is set"],
  [/^how (?:deep does she sit|much water does (?:she|ship) need)(?: (?:in water|under her))?$/, "what does she draw"],
  [/^what (?:will|do|would) you (?:do next|propose(?: to do)?|mean to do(?: with her)?|plan to do)$/, "what are your intentions"],
  [/^how would you handle her(?: now)?$|^what(?:'s| is) your (?:advice|opinion|counsel|view|recommendation)$|^what do you (?:think|recommend|suggest|counsel)(?: (?:we|i) (?:do|should do))?$|^what would you (?:do|suggest|recommend)$/, "what would you advise"],
  [/^who (?:has charge of|is in charge of|is steering|has|is handling) (her|ship|helm|wheel|sails)(?: (?:just )?now)?$/, "who has the helm"],
  [/^what (?:sort|kind) of (?:ground|bottom) (?:are we over|is it|is there|is it here|is here)$/, "what is the bottom here"],
];

const put = (said: string, [re, order]: Turn): string => (typeof order === "string" ? said.replace(re, order) : said.replace(re, order)).replace(/\bmake about /, "make ").replace(/\bfor half hour$/, "for half an hour");
/** The order by each row that the whole of the words fit. */
export const turned = (said: string): string[] => PHRASES.filter(([re]) => re.test(said)).map((row) => put(said, row));

/** What the words may be, put the lexicon's way, the likeliest first. `question`: he put a question mark to it, so that "have the guns loaded?" is no order. */
export function phrased(said: string, question: boolean): string[] {
  const quiet = QUIETLY.exec(said);
  if (quiet) return ["beat to quarters quietly"];
  const out: string[] = [], tell = TELL.exec(said), before = BEFORE.exec(said);
  if (before) return [before[1]!, ...phrased(before[1]!, question)];
  if (WHOSE.test(said)) return ["who has the helm"];
  if (tell) return asked(tell[1]!).flatMap((q) => [q, ...turned(q)]);
  if (/\b(?:don't|do not|never|not|or|if|unless|instead|without)\b/.test(said)) return [];
  if (!question) {
    const want = WANTED.exec(said) ?? TO_BE.exec(said);
    if (want) out.push(`${DONE[want[2]!]} ${want[1]}${want[3] ?? ""}`);
    const told = TOLD_TO.exec(said);
    if (told) out.push(told[1]!, ...turned(told[1]!));
  }
  out.push(...turned(said));
  // "Fother that leak", "get that foremast fished": the thing he points at.
  const bare = said.replace(/(?<=^(?!with\b).*\w )(?:that|those|these|this) (?!(?:in|out|off|up|down|on|away|over|back|to|at|is|and|then|for|from|with|one|1)\b)(?=[a-z])/g, "").replace(/ off beach and (?:aboard|on board)$/, " off beach");
  if (bare !== said && !/^(?:speak|hail)\b/.test(said)) out.push(bare, ...turned(bare));
  const why = PURPOSE.exec(said);
  if (why) out.push(why[1]!, ...turned(why[1]!));
  const once = said.replace(/\b([a-z]{3,}) \1\b/g, "$1");
  if (once !== said) out.push(once);
  return out;
}
