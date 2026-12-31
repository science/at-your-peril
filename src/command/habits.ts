/**
 * The habits of a player who knows what he wants and has not the game's words for it: lines of the user's own play that only Jev could read (2026-12-30), put into orders
 * the lexicon reads. A player on the public site has no Jev. Read by `freeWords` (free-words.ts), after the lexicon has failed: "the" is left out of the words, "into" is
 * "in to", and a line put right here is taken only if the lexicon then reads it whole.
 */
export type Row = readonly [RegExp, string];
/** A row whose words name a ship: the number of the words' group that names her. It is taken only of a ship he can speak of ("the hull of the church" is no aim). */
export type HabitRow = readonly [RegExp, string, number?];

const SHE = "(?:she|she'll|she'd|we|we'll|her)", WILL = "(?: (?:will|can|would|could|may))?", BEAR = "(?:bear|carry|hold|take|stand|support|handle|manage)";
/** "All sails she'll bear", however it is led up to. */
const ALL_SHE_BEARS = `all(?: of)?(?: (?:our|plain))? (?:sails?|canvas)(?: (?:that|which))? ${SHE}${WILL} ${BEAR}(?: safely)?`;
const KN = "((?:about )?\\S+(?: and a half| and a quarter)?|(?:a )?(?:half|quarter)(?: of)?(?: an?)?) knots?";
/** Half a knot, however he puts it: "a half knot", "half knot", "1/2 a knot". */
const HALF = "(?:a )?half(?: of)?(?: an?)? knot";
const SET = "(?:set|make|keep|hold|give|give me|give us|get|put)", SPEED = "(?:our |her |ship's )?speed";
const FASTER = "(?:above|over|faster than|more than|quicker than|better than|up on)", SLOWER = "(?:below|under|slower than|less than)";
const ROUND = "(?:round ?shot|ball ?shot|ball|solid shot|cannon ?balls?|roundshot)";
const GUNS = "(?:(?:our |all |great )*(?:guns?|cannons?|broadside))";
const PEOPLE = "(?:her|their|his) (?:captain|master|commander)";

/** One order with an "and" in it, read whole before it is taken for two: to go to a thing and stop there is to bring to by it. */
export const JOINED: readonly HabitRow[] = [
  [/^(?:go|sail|make|head|steer|take (?:her|us|ship))(?: (?:to|for|over|up|towards?))+ (.+?) and (?:then )?(?:stop|halt|heave to|lie to|wait)(?: (?:her|us|ship))?(?: (?:next to|beside|by|near|alongside|at|close to)(?: (?:it|her|him))?| there| here)?$/, "bring to by $1"],
];
/** A sail told of and not yet in sight. Not on a night's service, where the one to be looked for is our own boat. */
export const LOOKING: readonly HabitRow[] = [
  [/^(?:look|search|keep a look ?out|keep watch|keep an eye|keep a sharp look ?out|watch)(?: out)? for (?:her|(?:a |any |strange |1 )*(?:sail|sails|ship|ships|vessel|lugger|stranger))$/, "what vessels are in sight"],
];
/** Said at any time, in any level. */
export const HABITS: readonly HabitRow[] = [
  // Sail.
  [new RegExp(`^(?:set|steer) (\\d{1,3})(?: degrees?)?,? (?:with|under|and) ${ALL_SHE_BEARS}$`), "steer $1 then crack on"],
  [new RegExp(`^(.+?),? (?:with|under|and) ${ALL_SHE_BEARS}$`), "$1 then crack on"],
  [new RegExp(`^(?:(?:set|make|carry|put|put on|put up|hoist|give|give her|get|spread|increase|increase to|go to|raise|use|with|under)(?: (?:on|up|her))? )?${ALL_SHE_BEARS}$`), "crack on"],
  [/^(?:set|make|get|put|reduce|change)(?: (?:our|her|ship))?(?: sails?)?(?: (?:to|down to|under))? ((?:.+ )?topsails|plain sail) (?:only|alone|and nothing else|and no more)$/, "set $1"],
  [/^(?:repair|fix|patch|sew|mend) (?:our |her |torn |holed |damaged )*sails$/, "mend the sails"],
  [/^top sails$/, "set topsails"],
  [/^bar(?:e)? pol(?:e)?s$/, "bare poles"],
  // Hove to, or with a topsail backed: on again. "Stand on" by itself is to go on as she goes.
  [/^(?:let (?:her|sails) fill|fill(?: (?:sails|her|them|away|yards|(?:\w+ )?topsails?))*)(?: again)?(?:,? and (?:then )?(?:stand|go|carry|sail|keep|hold|move) on(?: again)?(?: (?:as (?:before|we were|she was)))?|,? and (?:proceed|make sail|get (?:her )?(?:going|moving|under way)))$|^let her fill(?: again)?$/, "fill away"],
  [/^(?:stand|keep standing|hold) on(?: (?:as (?:she|we|you) (?:goes|go|are|is)|as before|as she lies))?$/, "steady as she goes"],
  [/^back(?: (?:all|our))* (?:sails|yards)$|^(?:set|put|lay|throw|brace)(?: (?:all|our))* (?:sails|yards) (?:all )?a?back$/, "lay all aback"],
  [/^(?:full and by|close hauled|by wind) (?:with|under) (?:all )?(.+)$/, "full and by then set $1"],
  // Speed.
  [new RegExp(`^(?:${SET} )?(?:${SPEED} )?(?:(?:to|at|of) )?${HALF} ${FASTER} (.+)$`), "half a knot faster than $1"],
  [new RegExp(`^(?:${SET} )?(?:${SPEED} )?(?:(?:to|at|of) )?${HALF} ${SLOWER} (.+)$`), "half a knot slower than $1"],
  [new RegExp(`^(?:${SET} )(?:${SPEED} )?(?:(?:to|at|of) )?${KN} ${FASTER} (.+)$`), "$1 knot faster than $2"],
  [new RegExp(`^(?:${SET} )(?:${SPEED} )?(?:(?:to|at|of) )?${KN} ${SLOWER} (.+)$`), "$1 knot slower than $2"],
  [new RegExp(`^${SET} ${SPEED} (?:(?:to|at|of) )?${KN}$`), "make $1 knots"],
  [new RegExp(`^(?:give|get|let's have|we want|i want)(?: (?:me|us|her))? ${KN}(?: (?:out of|from|with|under|on) (?:her|sails?|canvas))?$`), "make $1 knots"],
  // The course.
  [/^(?:sail|steer|go|run|keep|stay|haul|lie|bring her|keep her)(?: (?:as|up))? close (?:by|to|on)(?: to)? (?:wind|it)(?: (?:as (?:she|we) (?:can|will)|as possible))?( on (?:larboard|starboard) tack)?$/, "full and by$1"],
  [/^full?y and by( on (?:larboard|starboard)(?: tack)?)?$/, "full and by$1"],
  [/^full and by (?:on|to) (larboard|starboard)(?: side)?$/, "full and by on $1 tack"],
  [/^(?:make |put |plot )?(?:set|make)(?: (?:our|a|her|ship's))? (?:heading|course|bearing)(?: (?:to|of|at|for))? (\S+)(?: degrees?)?$/, "steer $1"],
  [/^set (\d{1,3})(?: degrees?)?$/, "steer $1"],
  [/^make ((?:north|south|east|west|nor|sou)\S*(?: \S+){0,3})$/, "steer $1"],
  [/^(?:tack|go about)(?: (?:on)?to| on)? (?:port|larboard|starboard)(?: tack| side)?$/, "tack"],
  [/^veer (?:away|off)$/, "bear away"],
  [/^(?:hove|heave|bring) (?:us|her|ship) to$|^(?:we'll |we will |go |now )?hove to$/, "heave to"],
  // One who sails a yacht, has read the novels, or has had the bridge of a ship in some other game (learning-the-ropes.md, "Who comes").
  [/^(?:lay|bring|put|get|take|sail|haul|keep)(?: (?:her|us|ship))?(?: up)? close hauled( on (?:larboard|starboard|port) tack)?$|^come up to close hauled$/, "full and by$1"],
  [/^haul (?:our|her|your|ship's|to)(?: (?:to|up))* wind( on (?:larboard|starboard|port) tack)?$|^haul to wind$/, "full and by$1"],
  [/^(?:point|head|sail|go)(?: (?:her|us|up))* as (?:high|close)(?: up)?(?: to wind)? as (?:you|she|we)(?: (?:can|will)|'ll)(?: (?:go|lie|point|bear))?$/, "full and by"],
  [/^(?:prepare|get ready|stand by|make ready|stations) (?:to|for) (?:tack|tacking|go about|going about|come about)$|^(?:helm|helms|helm's|lee ho|lee oh|hard) a ?lee$|^lee ho$/, "tack"],
  [/^(?:tack|beat|work)(?: (?:her|us|up))* (?:towards?|up to|to) (.+)$/, "make for $1"],
  [/^(?:put )?(?:reef|reef in|a reef in) (?:main|main ?sail|mainsails?|sails?)$|^(?:reef|reef down|put a reef in|tuck in a reef)$/, "take in a reef"],
  [/^(?:douse|dowse|strike|drop|lower|get down) ((?:fore |main |mizzen |fore and main )?(?:topsails?|topgallants?|t'gallants?|royals?|courses?|jibs?|staysails?|spanker|studding sails?))$/, "take in the $1"],
  [/^back (?:topsail|top sail|main ?sail)$/, "back the main topsail"],
  [/^(?:stop|halt|park|pull up|bring (?:her|us|ship) up|come up|lie|wait)(?: (?:her|us|ship))? (?:alongside(?: of)?|next to|near|beside|by|at|close to) (.+)$/, "bring to by $1"],
  [/^(?:plot|lay in|lay|work out|set) (?:a |our |ship's )?course (?:to|for|towards) (.+)$/, "make for $1"],
  [/^(?:come|turn|go|swing)(?: (?:her|us|ship|round|around|left|right|larboard|starboard|port|about))* to (?:a )?(?:course |heading )?(?:of )?(\d{1,3})(?: degrees?)?$|^(?:make|change|alter)(?: (?:your|our|her|to|new))* (?:heading|course)(?: (?:to|of))? (\d{1,3})(?: degrees?)?$/, "steer $1$2"],
  [/^(?:hard|hard over) (left|right|larboard|starboard|port)$|^(left|right|larboard|starboard|port) (?:full|standard|hard)(?: rudder)?$|^(?:full|hard) (left|right|larboard|starboard|port) rudder$/, "turn to $1$2$3"],
  [/^(?:all )?ahead (?:full|flank|fast)$|^(?:full|flank) (?:ahead|speed)$/, "make more sail"],
  [/^(?:all )?ahead (?:slow|dead slow|1\/3|1 third)$|^(?:dead )?slow ahead$/, "take in sail"],
  [/^(?:pass|keep|leave)(?: (?:by|to))? (.+?)(?: (?:to|on))? (?:our |your |her )?(larboard|starboard|port|left|right)(?: (?:side|hand|beam))?$/, "leave $1 to $2"],
  [/^(?:battle|action|combat|fighting) stations$|^general quarters$|^(?:man|crew|get to|go to|stand to) (?:our |your )?(?:guns|battle stations|action stations)$|^(?:prepare|get ready|make ready|ready ship) for (?:battle|action|combat|a fight)$/, "beat to quarters"],
  [/^(?:roll|run|push) out (?:our |all )?(?:guns|gun|cannons?)$|^open (?:our |all )?(?:gun ?ports|ports)$/, "run out the guns"],
  [/^(larboard|starboard|port|left|right) broadside$/, "fire the $1 broadside"],
  [/^(?:where's|where is|what's|what is|how's|how is) (?:true |our )?(?:wind|wind speed|wind direction|wind strength)(?: (?:from|now|doing|like))*$|^(?:wind|wind speed|wind direction|wind report)$/, "how is the wind"],
  [/^(?:what(?: is|'s)?|which is)(?: (?:our|the))? (?:course|way|bearing|heading) (?:to|for) (.+)$/, "how far is $1"],
  [/^how (?:long|soon)(?: (?:will|would|does|should))?(?: (?:it|we|she))?(?: (?:take|be))?(?: (?:us|her))?(?: (?:to|till|until|before))?(?: (?:we|she))? (?:get to|reach|make|come to|are at|be at|sail to|get there to) (.+)$/, "how far is $1"],
  [/^when (?:shall|will|do|should|might) (?:we|she) (?:be at|get to|reach|make|come to|arrive at) (.+)$/, "how far is $1"],
  [/^(?:how far|how long|distance|range)(?: is it)? (?:to|till|until|before)(?: (?:we|she)(?: (?:reach|get to|are at|make|come to))?)? (.+)$/, "how far is $1"],
  [/^(?:log|speed|knots|our speed|report speed|speed report)$/, "what is our speed"],
  [/^(?:go|sail|steer|turn|come|pass) (?:around|round|about) (.+)$/, "round $1"],
  [/^wait (?:here|there|for (?:a )?(?:bit|while|moment))$|^stay (?:here|there|put)$/, "heave to"],
  [/^(?:make|get) (?:it|her|ship|this(?: thing)?|us) (?:to )?(?:go |move |sail )?(?:faster|quicker)$|^set more sails?$/, "make more sail"],
  [/^(?:make|get) (?:it|her|ship|this(?: thing)?|us) (?:to )?(?:go |move |sail )?slower$/, "take in sail"],
  [/^(?:undo|undo that|cancel|cancel that|cancel (?:that|last) order)$/, "belay"],
  [/^(?:how(?:'s| is| does)) she (?:lie|lying|head|heading|pointing)$/, "what is our heading"],
  [/^(?:lay|put|bring|take|get) (?:her|us|ship) (?:on to|on|over on|over to|on to) (?:other|opposite) tack$|^change tacks?$|^other tack$/, "tack"],
  // A sail that has just been called, by a man who has heard it done.
  [/^(?:where ?away|whereaway|any sails?(?: in sight)?|what(?:'s| is) out there|who(?:'s| is) out there|do you see (?:anything|any ships?|any sails?)|report contacts?|contacts)$/, "what's in sight"],
  [/^(?:can|could) (?:you|we|they|anyone) (?:make her out|identify her|see what she is|see who she is|tell what she is|read her name)$|^(?:is|could|might) (?:she|that|it)(?: be)? (?:a |an |1 )?(?:french|frenchman|british|english|friend|friendly|enemy|hostile|foe|1 of ours|privateer|merchantman|warship|man of war)$|^friend or (?:foe|enemy)$|^(?:identify|identify her|identify contact|study her|look at her)(?: (?:through|with|in|by) (?:glass|telescope|spyglass))?$|^(?:what|which) (?:flag|colours?|colors?|ensign|nation)(?: (?:is|does|has))? she(?: (?:flying|fly|showing|show|wearing|wear|got|up|have))*$|^(?:what|which) (?:nation|country|nationality) is she$|^how many guns (?:has she|does she have|does she carry|is she|has she got)$|^(?:what(?:'s| is)) her (?:heading|flag|colours|colors|nationality|name|strength|force)$/, "what do you make of her"],
  // The guns.
  [/^(?:fire|open fire|open up|shoot)(?: (?:our|all|guns?|with guns?))* (?:at|on|upon) (.+?)(?: with (?:our |all )?guns?)?(?: (?:as (?:they|guns|our guns) bear|when they bear))$/, "fire on $1 as they bear"],
  [/^(?:fire|shoot|give (?:her|them))(?: (?:our|all|guns))*(?: (?:in|as|by))? (?:a |1 |full )*broadside$/, "fire a broadside"],
  [/^(?:fire|shoot|aim)(?: guns)? (?:at|for|on|in to) (hull|rigging|masts|sails|decks?) of (.+)$/, "aim at $1", 2],
  [new RegExp(`^(?:switch|change|go|shift)(?: (?:over|guns|back|shot))* to ${ROUND}$|^(?:use|give (?:her|them)|fire)(?: ${ROUND})$|^load(?: ${GUNS})?(?: with)? ${ROUND}(?: (?:in to|in) ${GUNS})?$`), "load with round shot"],
  [new RegExp(`^(?:(?:switch|change|go|shift)(?: (?:over|guns|back|shot))* to|use|load|load ${GUNS}(?: with)?|load with) (grape|grape ?shot|chain|chain ?shot|canister|case ?shot|bar ?shot)(?: (?:in to|in) ${GUNS})?$`), "load with $1"],
  [new RegExp("^(?:run|push|haul|get) (?:our |great )?guns out$"), "run out the guns"],
  [/^(?:move|put|shift|take|bring|run)(?: (?:our|2|some))* (?:chasers|chase guns|bow chasers|bow guns)(?: (?:to|up to|in to))? ?(?:forward|bow|bows|bow ports|ahead)$/, "shift guns to the bow ports"],
  [/^(?:have|let|get|tell|order) (?:men|people|crew|hands|them)(?: to)? (?:give (?:her |them |us )?(?:a |3 |some )?)?cheers?$/, "give them a cheer"],
  [/^(?:put|fire|send|place) (?:a |1 )?shot (?:over|across|ahead of|past|in front of)(?: bows? of)? (.+?)(?:'s?)?(?: bows?)?$|^give (.+?) (?:a |1 )?(?:warning shot|shot across (?:her|its) bows?)$/, "fire a warning shot at $1$2"],
  [/^(?:fire|open fire|shoot)(?: (?:our|all|guns?))* (?:at|on|upon) (?:any|all|every)(?: of)? (?:enemy|enemies|targets?|warships?|ships?|frenchm[ae]n)(?: with (?:our |all )?guns?)?(?: (?:as (?:they|guns|our guns) bear|when they bear))$|^(?:fire|open fire|shoot)(?: (?:our|all|guns?))* as (?:they|guns) bear (?:at|on|upon) (?:any|all|every)(?: of)? (?:enemy|enemies|targets?|warships?|ships?|frenchm[ae]n)$/, "fire on any enemy as they bear"],
  [/^(?:give boatswain|send|put|set|use)(?: (?:up|our))* idlers(?: up)? (?:to|on) (?:mend|repair|fix|mending|repairing) (sails|rigging)$/, "mend $1 with idlers"],
  // The lessons by a stranger who had never sailed (docs/review/lessons-stranger.md).
  [/^(?:take|get|bring|haul)(?: in| down)? (?:(?:some|even|a bit|a little|still) )?more sails?(?: in| down)?$|^(?:take|haul|pull|bring) in (?:some|a few|a bit of|a little)(?: (?:of(?: the| our| her)?|more))? sails?$/, "take in sail"],
  [/^(?:turn|swing|bring|take|put|go|come)(?: (?:her|us|ship))?(?: (?:bows?|head))?(?: (?:round|right))? (?:through|across) wind(?: and (?:set off|go|sail|head)(?: (?:on|the))* other way)?$/, "tack"],
  [/^(?:go|head|sail|steer|move)(?: (?:up|over|across))? (?:towards?|to) (.+)$/, "make for $1"],
  [/^(?:chase|catch|catch up with|catch up|go after|get|go alongside(?: of)?|come alongside(?: of)?|get alongside(?: of)?|pull alongside) (.+?) and (?:then )?(?:board|take|capture|seize)(?: (?:her|it|him))?$/, "lay aboard $1", 1],
  [/^catch (?:that |this )?(.+) up$/, "chase $1", 1],
  [/^catch(?: up)?(?: (?:with|to))? (.+)$/, "chase $1", 1],
  [/^(?:stay|keep|remain|stick)(?: (?:right|close))? (?:next to|beside|near|by|with|close to|alongside(?: of)?) (.+)$/, "keep station on $1", 1],
  [/^(?:turn|come|steer|swing|go)(?: (?:her|us|round|around|left|right|larboard|starboard|port|to))* (?:until|till|so|so that) (?:our |all )*(?:guns|broadside) (?:bear|bears|can bear|will bear|point|points)(?: (?:on|at|to))? (.+)$/, "yaw to bring the guns to bear on $1"],
  [/^(?:turn|come|steer|swing|go)(?: (?:her|us|round|around|left|right|larboard|starboard|port|to))* (?:until|till|so|so that) (?:our |all )*(?:guns|broadside) (?:bear|bears|can bear|will bear)$/, "yaw to bring the guns to bear"],
  [/^(?:take|bring|send|sail)(?: (?:her|us|ship))? there$|^go there$/, "make for the waypoint"],
  [/^(?:fight|do battle with|give battle to) (.+)$/, "engage $1", 1],
  [new RegExp("^(?:run|push|roll|get|put)(?: out)?(?: (?:our|all|great))* (?:guns|cannons?)(?: out)? (?:on|to|at) (left|right|larboard|starboard|port)(?: (?:side|hand|hand side))?$"), "run out $1 guns"],
  [/^(?:fire|shoot|open fire)(?: (?:our|all|guns))* (?:at|on|upon) (.+?) (?:as|when|while|whilst) (?:we|you|she|it|they)(?: (?:go|goes|pass|passes|sail|sails|come|comes|are|is))+(?: (?:by|past|passing))?(?: (?:it|her|him|us))?$/, "fire on $1 as they bear"],
  [/^(?:round|go round|sail round|turn round|pass|go around|sail around) (.+?) (?:and )?(?:keeping|keep|leaving|leave|with) (?:it|her|him) (?:on|to) (left|right|larboard|starboard|port)(?: (?:hand|side|hand side))?$/, "round $1 to $2"],
  [/^(?:go|sail|steer|head|pass|make|get|run|cross)(?: (?:to|for|over|across|through|towards?))* (?:start|starting|finish|finishing) line$|^(?:sail|go|pass|steer|run|cross)(?: in)? between (?:mark boat and pin(?: buoy)?|pin(?: buoy)? and mark boat)$/, "sail course"],
  // Another ship.
  [/^(?:bring|lay|put|get|take)(?: (?:us|her|ship))? (?:alongside|aboard)(?: of)? (.+?)(?: (?:for boarding|to board(?: her)?|ready to board|so we can board(?: her)?))?$/, "lay aboard $1"],
  [/^make (?:us |her )?fast (?:to|alongside) (.+)$/, "lay aboard $1"],
  [/^(?:plot|set|steer|lay|make|work out)(?: (?:a|our))? course to (?:intercept|cut off|catch) (.+)$/, "intercept $1"],
  [new RegExp(`^(?:order|tell|signal|hail|have|ask|call) (.+?)(?: to)? (?:send|bring) ${PEOPLE}(?: (?:over|across|aboard|on board|to us|to me|here|to ship))*$`), "hail $1 to send her captain across"],
  [/^(?:order|tell|signal|hail|have|ask|call) (.+?)'s (?:captain|master|commander)(?: to)? (?:come|report|row|be|over|across|aboard|on board|to us|to me| )+$/, "hail $1 to send her captain across"],
  [/^(?:what about|how about|what of|how is|how's) (.+)$|^(?:what|how) (?:distance|far|range|bearing)(?: (?:off|away))? (?:is|to|of) (.+)$/, "what do you make of $1$2"],
  [/^(?:grapple|throw grapnels (?:at|on|to|in to)|grapnels on) (.+)$/, "grapple", 1],
  [/^(?:board|send boarders (?:to|on to|on|aboard|over to)|boarders (?:on to|to|aboard)) (.+)$/, "board $1", 1],
  [/^(?:set|send|call|send in|send over|let go|release) boarders(?: (?:away|over|across))?$/, "away boarders"],
  [/^signal prizes to close (?:to|with|on|up on|up to) (?:us|me|ship)$/, "signal the prizes to close"],
  [/^signal (.+?) to (?:take|make|set|hold|keep|follow)(?: up)?(?: a)? (?:course|heading)(?: (?:of|to))? (\S+)$/, "signal $1 to steer $2"],
  [/^follow (.+?),? (?:in )?line astern$/, "follow $1"],
  // Our boats.
  [/^(?:send|dispatch|order|signal|tell)(?: (?:our|away))? (.+?)(?: (?:away|off|out|over))? to (?:take|seize|capture|secure)(?: (?:possession|posession|charge|hold) of)? (?:ship |brig |prize )?(.+)$/, "send the $1 to take possession of the $2", 2],
  [/^(?:put|get|drop|lower|set|let) (?:our |a )?(.+?)(?: (?:free|down|loose))? in(?: to)? water(?: (?:on|to) .* side)?$/, "hoist out the $1"],
  [/^(?:put|get|drop|lower|set)(?: down)? (?:our |a )?(.+?) in(?: to)? water and (?:tow|drag|pull) (?:her|it)(?: (?:astern|behind|behind us))?$/, "hoist out the $1 and tow her"],
  // What he asks.
  [/^(?:should|shall|do) we (?:just )?(?:carry on|go on|keep on|stay|continue)(?: (?:like|as) (?:this|we are|is|it is|she is|she goes))?$|^are we (?:going|heading|on|steering)(?: (?:in|on))? (?:the )?right (?:way|course|direction)$|^what sails? (?:should|shall|ought|do) (?:we|she|i) (?:to )?(?:set|carry|have|need|want|be under)$/, "what would you advise"],
  [/^(?:what(?:'s| is)|give me|tell me|show me|i want) (?:our |a |full )?(?:damage (?:report|status)|state of ship|status of ship)$/, "what's the damage"],
  [/^(?:what(?:'s| is) )?(?:our )?guns?(?:'| )?(?:s )?status$|^(?:what(?:'s| is)|how(?:'s| is| are)) (?:status|state) of (?:our )?guns$|^how are (?:our )?guns$/, "how are the guns loaded"],
  [/^what(?:'s| is) (?:our )?depth(?: (?:of water|here|now|under us|under her|under keel))*$/, "what water have we"],
  [/^(?:what(?:'s| is)|how(?:'s| is)) (?:(?:status|state) of )?(?:our )?anchor(?: (?:doing|holding|status))?$/, "how does she ride"],
  [/^(?:what(?:'s| is)|how(?:'s| is)) (?:our )?tide(?: (?:and (?:current|stream|set)|setting|now|at|like|here))*$/, "what's the tide doing"],
  [/^(?:are we|is she|is ship) grounded$/, "are we aground"],
  [/^(?:do|will|can) (?:our )?guns bear on (.+?)(?: (?:yet|now))?$/, "do the guns bear on the $1"],
  [/^(?:what(?:'s| is)) (?:our )?quarters status$|^(?:what(?:'s| is)|how(?:'s| is)) (?:status|state) of quarters$/, "are we at quarters"],
  [/^what(?:'s| is) (?:our )?(?:draught|draft)(?: (?:on|of|in|aboard) .+)?$/, "what's our draught"],
  [/^what(?:'s| is) (?:our )?(?:bearing|distance|range|course|speed|bearing and distance|bearing and range|distance and bearing|range and bearing|course and speed|speed and course)(?: (?:from|to|of)) (.+)$|^what(?:'s| is) (.+?)'s? (?:bearing|distance|range|course|speed|course and speed|speed and course|bearing and distance)$/, "what do you make of $1$2"],
  // The first mission by a stranger (docs/review/mission-1-newcomer.md): what he asks of the enemy, of his own fire, and of those he has lost.
  [/^(?:what|which)(?: (?:should|shall|must|do) (?:we|i))? do (?:next|first|now)$|^(?:what should|what shall|what must) (?:we|i) do (?:next|first|now)$|^what (?:next|now)$|^how (?:do|can|could|shall|should|will) (?:we|i) (?:beat|win|fight|sink|take|capture|defeat)(?: (?:her|them|him|this|it|enemy|fight))?$/, "what do i do now"],
  [/^(?:search|look|go looking|hunt|go) (?:for|after) (?:convoy|them|(?:french )?merchantmen|merchants|merchant ships|others|rest(?: of them)?|enemy|french)(?: again)?$|^find (?:convoy|them|merchantmen|merchants|enemy|french)(?: again)?$/, "what do i do now"],
  [/^(?:are|is) (?:we|she|it|they)(?: (?:now|yet))? (?:in|within|inside) (?:gun |firing |cannon )?(?:range|reach|shot|gunshot)(?: now| yet)?$|^(?:can|could|will) (?:we|our guns|guns) (?:hit|reach|shoot|fire at) (?:her|them)(?: from here| now| yet)?$/, "do the guns bear"],
  [/^(?:are|is) we (?:in|within|inside) (?:gun |firing |cannon )?(?:range|reach|shot|gunshot) (?:of|to|with) (.+?)(?: now| yet)?$|^is (.+?) (?:in|within|inside) (?:gun |firing |cannon )?(?:range|reach|shot|gunshot)(?: now| yet)?$/, "do the guns bear on the $1$2"],
  [/^(?:which way|where away|whereabouts|in which direction|what direction)(?: (?:is|are|'s))? (.+?)(?: now)?$/, "what do you make of $1", 1],
  [/^(?:did|have|are|do) we (?:hit|hitting|hurt|hurting|damage|damaged|harm|harmed|struck)(?: (.+?))?(?: (?:yet|at all|much|badly))?$/, "what do you make of $1", 1],
  [/^how (?:badly|much|bad|hard|well)(?: (?:is|are|has|have))? (.+?)(?: been)? (?:hurt|damaged|hit|holed|battered|knocked about|harmed|doing|standing it)(?: now)?$/, "what do you make of $1", 1],
  [/^what (?:damage|harm|hurt)(?: (?:have|has|did|do|is))?(?: (?:we|our guns))?(?: (?:done|do|did|doing))? (?:to|on) (.+)$|^what (?:damage|harm) have we done (.+)$/, "what do you make of $1$2"],
  [/^what(?:'s| is| will| would| does)? (.+?) (?:do|doing|going to do|up to|about|intend|intend to do|want|mean to do)(?: (?:next|now))?$/, "what do you make of $1", 1],
  [/^(?:is|are) (.+?) still (?:ours|our prize|ours to keep|with us)$/, "is $1 ours", 1],
  [/^why (?:have|has|are|did|do|is) (?:we|you|she|ship|master)(?: (?:just|now))? (?:turned|turning|turn|changed|changing|bearing|bore|wearing|tacking|heading|going|hauled|hauling|altered|steered)\b.*$|^why (?:north|south|east|west)(?:[- ]?(?:by[- ])?(?:north|south|east|west))*$|^why (?:that|this|such a)? ?(?:way|course|heading|direction)$|^why (?:[nsew]{1,3}|[nsew]{1,2} by [nsew])$/, "what are your intentions"],
  [/^(?:where|which way|where away|whereabouts)(?: (?:did|have|has|are|would|will|could|might|do))? (?:they|convoy|(?:french )?merchantmen|merchants|merchant ships|others|rest(?: of them)?|enemy ships|french|all of them|everybody)(?: (?:all|now))?(?: (?:go|gone|went|run|run to|have run to|have gone|have gone to|get to|got to|be|lie|gone to|disappear|disappear to))?(?: now)?$/, "what vessels are in sight"],
  [/^(?:can|could|will|shall|are|do) (?:we|she)(?: (?:hope to|ever))? (?:catch|gaining on|gain on|overtake|overhaul|overhauling|outrun|outrunning|catching|come up with|faster than)(?: up (?:with|to))? (.+?)(?: (?:now|yet))?$/, "what do you make of $1", 1],
  [/^(?:break off|give up|leave off|abandon|call off|stop|end|drop|quit)(?: (?:the )?chase| chasing(?: (?:her|them|it))?| pursuit| hunt)$/, "steady as she goes"],
  // Nobody made out for an enemy yet: what there is in sight.
  [/^(?:which way|where|where away|whereabouts) (?:is|are) (?:nearest )?(?:enemy|frenchmen|frenchman)(?: now)?$/, "what vessels are in sight"],
  // His guns, in the words of one who has seen it done.
  [/^(?:run|push|roll) (?:them|those|both sides|both) out$|^(?:get|make)(?: (?:our|all))? (?:guns|cannons?|gun crews|crews) ready(?: (?:to fire|for action|to shoot))?$|^(?:get )?ready (?:our )?guns$|^(?:prepare|ready|get ready) to fire$|^prepare (?:our )?guns$/, "run out the guns"],
  [/^(?:clear|get)(?: (?:our))? decks?(?: (?:clear|ready))?(?: for (?:action|battle|fighting|a fight))$|^(?:all hands to|everyone to) (?:the )?guns$/, "beat to quarters"],
  [/^(?:hold|wait|don't fire|do not fire|hold off)(?: (?:your|our|with))?(?: (?:fire|firing))? (?:until|till) (?:we|she|they|she is|we are)(?:'re|'s)?(?: (?:are|is|come|get|have got))? (?:close|closer|near|nearer|in range|within range|close enough|near enough|up with her|alongside)(?: (?:enough|to her|in))?$/, "fire only within effective range"],
  [/^(?:fire|shoot|fire away|open fire)(?: as (?:they|guns) bear)? (?:at|on) (?:both|both of them|2 of them|all|all of them|them all|everything|anything|everybody|anyone|every 1 of them|whoever bears|whatever bears)(?: as (?:they|guns) bear)?$|^shoot (?:both|all)(?: of)?(?: them)?$/, "fire on any enemy as they bear"],
  [/^(?:keep|go on|carry on|continue|keep on)(?: (?:on|up))? (?:attacking|firing|fighting|shooting|attack|fight|with attack|with fight|engaging|hitting her|at (?:her|it))$|^fight on$|^(?:give|let) (?:her|them) (?:have )?(?:everything|all|it|it hot|what for)(?: (?:we've got|we have|we have got|you've got|you have|in both barrels))?$|^(?:press|continue) attack$/, "engage her"],
  // To lay her for it, and to be out of it.
  [/^(?:turn|bring|swing|come round|put|get|lay|steer)(?: (?:her|us|ship|round|around|about))*(?: so)?(?: that)?(?: (?:our|the))? ?(?:guns|broadside|cannons?)(?: (?:can|will|may|do|to))? (?:hit|bear on|reach|point at|fire at|face|shoot at) (.+)$/, "yaw to bring the guns to bear on $1"],
  [/^(?:get|go|come|move|sail|draw|take us|bring us|bring her)(?: (?:us|her|in|much|a bit|a little|even))* (?:closer|nearer) (?:to|with) (.+)$/, "close $1", 1],
  [/^(?:retreat|withdraw|flee|disengage|run|run away|run for it|run for our lives|sail away|escape|get away|get clear|get out|get out of (?:here|it|this|range|their range|her range)|get (?:us|her) (?:out|away|clear)(?: of (?:here|this|it|range|their range|her range))?|get away from (?:her|them|here)|break (?:off|away)|break off(?: (?:the )?(?:action|fight|attack|engagement|battle))?|leave off (?:the )?(?:action|fight|attack)|call off (?:the )?(?:attack|fight)|pull back|back off|fall back|draw back|stand away from (?:her|them))$/, "haul off"],
  [/^(?:retreat|withdraw|flee|run|run away|escape|get away|sail away|make off)(?: (?:to|towards?|for|due))+ (north|south|east|west|north-?east|north-?west|south-?east|south-?west)$/, "steer $1"],
  [/^(?:we|i)(?: (?:want to|wish to|must|will|shall|would like to|have to|do|should))? (?:surrender|strike|give up|yield)(?: (?:ship|to (?:her|them)|now|colou?rs|our colou?rs))*$|^surrender(?: (?:ship|to (?:her|them)|now))*$|^(?:show|put up|hoist|raise) (?:a |our )?white flag$/, "strike our colours"],
  [/^(?:can|may|shall|could|should) we (?:go|sail|head|turn for|make for|put in|return)(?: (?:back|to|in to))* ?(?:home|port|harbour)(?: now)?$/, "make for port"],
];
/** The nearest of them and the enemy, by the names the parser reads ("the nearest vessel", "the nearest enemy": context.ts, `picksOf`). */
export const NAMED: readonly Row[] = [
  [/\b(?:nearest|closest|nearer|closer) (?:enemy|warship|enemy ship|enemy vessel|escort|frenchm[ae]n|french ship)\b/, "the nearest enemy"],
  [/\b(?:nearest|closest)(?: (?:1|one|ship|vessel|boat|of them|to us))?$/, "the nearest vessel"],
  [/\b(?:nearest|closest)(?: (?:1|one|ship|of them))\b/, "the nearest vessel"],
  [/\bclosest (?=\w)/, "the nearest "],
  [/(?<!nearest )\benemy(?: (?:ship|vessel))?$/, "the nearest enemy"],
];
