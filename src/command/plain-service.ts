/**
 * A newcomer's words on mission 2's coast (docs/review/misread-orders.md, 2026-12-28): what a player who knows little of the sea types while he
 * stands in by night, sends and recalls his boats, anchors, goes in by the pilot's marks, lies aground or raids a battery, put into words the
 * lexicon reads already. No order is made here: each row gives a line of the lexicon's own.
 *
 * `plainFirst` looks before the lexicon, at the few lines that it reads as something else than they say here ("steer to port" as standing out to
 * sea, for port). `plainAfter` looks only at a clause that the lexicon cannot read. Both are given the clause as normalised, and match it whole
 * with "the" left out. What belongs to the coast alone asks for its context (a party for the shore, a raid, the pilot's channel), so that the
 * chasing and convoy levels keep their readings.
 */
import type { ParseContext } from "./context.ts";
import { NIGHT } from "./night-questions.ts";
import { royalistsIn } from "./royalist-words.ts";

/** A clause that is better not read than read as it would be. */
export const NOT_READ = Symbol("not read");

type Row = readonly [RegExp, string | ((...m: string[]) => string | null)];

const FIRST_CUTTER = "first-cutter";
const BOAT = "(cutter|first cutter|jolly boat|launch|boat)";
const LISLE = "(?:mr )?(?:lisle|ashby)";
/** The people to be landed, or brought off. */
const PEOPLE = "(?:them(?: all)?|all of them|(?:all )?(?:passengers|people|men|soldiers|royalists|friends|our friends|our people|agents|4|others|rest)|(?:rest|last|others) of (?:them|men|soldiers|people)|everyone|everybody|count)";
const TO_SHORE = "(?:in|ashore|on shore|to (?:beach|shore|cove)|on (?:beach|shore))";

const boatNamed = (w: string) => (w === "boat" || w === "first cutter" ? "cutter" : w);
const boatId = (w: string) => ({ "jolly boat": "jolly-boat", launch: "launch" } as Record<string, string>)[w] ?? FIRST_CUTTER;

/** "For as many soldiers as she'll hold": for the soldiers, for she takes in no fewer. */
const AS_MANY = / (?:for|and (?:get|fetch|bring(?: off)?)|to (?:get|fetch|bring off)) as many(?: (?:of the |of them |of )?(?:men|soldiers|royalists))? as (?:she|it|they|the (?:boat|cutter))(?:'ll| will| can)?(?: (?:hold|carry|take|bring))?$/;
/** A course by the compass, as the normaliser leaves it. */
const COURSE_WORDS = "(?:(?:north|south|east|west)[a-z]*(?: by (?:north|south|east|west))?|\\d+(?: degrees)?)";

/** The clause as the rows are written: "the" left out, "into" as "in to". */
const plainWords = (text: string) => text.replace(AS_MANY, " for the soldiers").replace(/ once more$/, " again").split(" ").filter((w) => w && w !== "the").join(" ").replace(/\binto\b/g, "in to").replace(/\bonto\b/g, "on to");

/** The first row that takes the whole of the words, its line; null when none does. */
function rowOf(rows: readonly Row[], said: string): string | null {
  for (const [re, to] of rows) {
    const m = re.exec(said);
    if (!m) continue;
    const line = typeof to === "string" ? to : to(...m.map((x) => x ?? ""));
    if (line) return line;
  }
  return null;
}

// ---- Before the lexicon: the lines it would read as something else ----

const TO_SEA = "(?:open |deep )?(?:sea|water)";

const FIRST_SERVICE: readonly Row[] = [
  // Our own boat home to us, and no prize into port.
  [new RegExp(`^(?:send|bring) ${BOAT} home$|^(?:tell|signal|order) ${BOAT} to (?:go|come) home$`), (_, a, b) => `recall the ${boatNamed(a || b!)}`],
  [/^(?:recall|call back|call in) (?:landing |shore )?party$|^call (?:landing |shore )?party back$/, "recall the cutter"],
  [/^return to (?:ship|us)$/, "recall the cutter"],
  // The guns are not what runs in here.
  [/^run in$/, "stand in"],
  [/^run out$/, "stand out"],
  // One light to the friends, and not every light in the ship.
  [/^light (?:a |1 |our )?(?:lantern|lamp)$/, "show a light"],
  [new RegExp(`^(?:head|steer|make|run|stand|sail|set course|set a course) for ${TO_SEA}$`), "stand out"],
  [/^leave (?:pool|bay|coast|cove|anchorage|channel|beach|shore)$/, "stand out"],
  [/^leave without (?:them|her|him|it|boat|cutter|passengers|mr \S+|rest|men|soldiers)$/, "stand out"],
  [/^(?:stand|go|close) in to meet (?:boat|cutter|them|her)$/, "stand in"],
  [/^stand off(?: for now| for a while| a (?:bit|little))?$/, "stand out"],
  [/^stand off (?:for|until|till) (.+)$/, (_, when) => `keep off until ${when}`],
  [/^(?:can|could|shall|will) we (?:still )?get out(?: (?:now|tonight|yet|again|in time))*$/, "is there enough water on the bar"],
];
/** Left where they are: no order that the ship has, and no mark either ("I see no them hereabouts, sir. Which mark?"). */
const LEFT_BE = /^leave (?:them|her|him|it|men|soldiers|royalists|boats?|cutter|jolly boat|(?:raiding )?party|people|passengers|anchor|cable|rest|others|marines)(?: (?:be|here|there|behind|ashore|alone|where (?:she|it) is|where they are|to it))*$/;

/** The parties of a raid, as they are spoken of. */
const RAIDERS = "(?:(?:a|an|our|all|some|more|in|\\d+)(?: of)? )*(?:marines|men|troops|soldiers|seamen|sailors|hands|raiders|(?:raiding |landing |storming )?party|people|boats?|cutter|launch|them|everyone|mr ashby|lieutenant|1st lieutenant|first lieutenant)";
const GUNS = "(?:battery|fort|guns?|works|it)";
const TAKEN = "(?:take|attack|storm|capture|seize|assault|rush|raid|surprise|carry|silence|spike)";
const BROKEN = "(?:destroy|blow up|burn|wreck|burst|knock out|disable|put out of action)";
const HOW = "(?: (?:now|at once|tonight|at night|by surprise|from (?:behind|land|land side|landward|rear)))*";
const forWork = (verb: string) => (new RegExp(`^${BROKEN}$`).test(verb) ? "destroy" : "take");

const RAID_AHEAD: readonly Row[] = [
  [new RegExp(`^(?:land|send|put|get|take|load)(?: in)? ${RAIDERS}(?: (?:in|ashore|on shore|away|off|out|now|to (?:beach|shore)|on (?:beach|shore)|in to boats?|in boats?))*$`), "storm the battery"],
  [new RegExp(`^(?:land|send|put|take)(?: in)? ${RAIDERS}(?: in| ashore)? (?:at|to|on|in to|behind|below) ((?:(?! to | and ).)+)$`),
    (_, place) => (new RegExp(`^(?:${TAKEN}|${BROKEN})\\b`).test(place!) || /\b(?:guns?|boats?|pumps|ship|sails?|quarters|sailmaker|boatswain|sweeps|capstan)\b/.test(place!) ? null : /^(?:battery|fort)$/.test(place!) ? "storm the battery" : `land the party at the ${place} to take the battery`)],
  [new RegExp(`^(?:land|send|put|take)(?: in)? ${RAIDERS}(?: in| ashore)* (?:to|and) (${TAKEN}|${BROKEN}) (?:their |its )?${GUNS}${HOW}$`), (_, verb) => `land the party to ${forWork(verb!)} the battery`],
  [new RegExp(`^${TAKEN} (?:battery|fort|it)${HOW}$`), "storm the battery"],
  // "Send the boats in", as the normaliser gives it.
  [/^send cutter and send jolly boat$/, "storm the battery"],
];
/** "Is the battery firing?": asked of the enemy's, and not of our own guns. */
const HIS_GUNS = /^(?:is|are) (?:battery|fort)(?:'s guns)? (?:manned|firing|loaded|ready|awake|asleep|silenced)(?: (?:at|on) us| yet| now)*$/;

const PARTY = "(?:(?:all |of |our )*(?:them|men|marines|raiders|(?:raiding |landing )?party|people|everyone|mr ashby|ashby|him|lads))";
const BACK = "(?:off|back|out|in|down|home|aboard|on board|away|now|at once|of there|of it|to (?:boats?|ship|us|beach)|from (?:beach|battery|there))";
const RAID_ASHORE: readonly Row[] = [
  [/^(?:fall back|retreat|withdraw|pull (?:back|out)|come back|come off|get (?:out|back to boats?))(?: now| to (?:boats?|ship|beach))*$/, "recall the party"],
  [new RegExp(`^(?:bring|get|take|fetch|pull|call|order|pick|send)(?: up| off| back| in| out| down)? ${PARTY}(?: ${BACK})*$`), (all) => (/^(?:get|take|send|order|pick) \S+(?: \S+)?$/.test(all!) && !/\b(?:off|back|out|up)\b/.test(all!) ? null : "recall the party")],
  [new RegExp(`^(?:recall|withdraw|fetch|pick up|collect)(?: all(?: of)?)? ${PARTY}(?: ${BACK})*$`), "recall the party"],
  [new RegExp(`^(?:send|go)(?: in)?(?: (?:and|${BOAT}|boats))?(?: in| ashore| back| again)* (?:to |for |and )+(?:(?:get|fetch|collect|pick up|bring off|bring back|take off|bring|pick) )?${PARTY}(?: (?:up|${BACK}))*$`), "recall the party"],
  [/^(?:is|was) (?:battery|fort|it) (?:taken|ours|carried|destroyed|silenced|won)(?: yet)?$/, "how is the party"],
];

/** What the captain says that the lexicon would take for something else, in its own words; NOT_READ where it had better not be read; null to go on. */
export function plainFirst(text: string, ctx: ParseContext): string | typeof NOT_READ | null {
  const said = plainWords(text);
  // The side of the ship, and no harbour: "steer to port" (it was standing out to sea, for home).
  if (/^(?:go|steer|head|come|bring her|bring us|sail|bear|turn|hard|more|round) to port$/.test(said) || /^(?:to )?port$/.test(said)) return "turn to larboard";
  // Fresh water is started to lighten her; the water pumped out of a ship is the water in the well.
  if (/^pump (?:out water|water out|out (?:hold|well|bilges?))$/.test(said)) return "man the pumps";
  if (/^(?:will|shall|can|could|might) (?:we|she) (?:ever )?(?:get|come) off(?: (?:again|now|tonight|yet|on this tide|sand|ground))*$/.test(said)) return "when will she float";
  if (ctx.raid === "ashore") {
    if (new RegExp(`^send (?:in )?${BOAT}(?: in)?$`).test(said) || LEFT_BE.test(said)) return NOT_READ;
    const line = rowOf(RAID_ASHORE, said);
    if (line) return line;
  }
  if (ctx.raid && HIS_GUNS.test(said)) return NOT_READ;
  if (ctx.raid === "ahead") {
    // The royalists named (the-royalists.md, R4): read as any other party, and how many of them put back.
    const men = royalistsIn(said), line = rowOf(RAID_AHEAD, men?.rest ?? said);
    if (line) return men ? `${line} ${men.of === 0 ? "without" : `with ${men.of}`} royalists` : line;
    if (/^attack(?: (?:now|them|guns|battery|fort))?$/.test(said) && !ctx.vessels?.length) return "storm the battery";
  }
  if (!ctx.service) return null;
  if (LEFT_BE.test(said)) return NOT_READ;
  // Both boats, in the pilot's channel, and no landing place called "again".
  if (ctx.marks.some((m) => m.place && m.id === "entry") && /^send (?:them|(?:both |our )*boats|both(?: of them)?) (?:back )?(?:in|ashore|back)(?: again| once again| 1 more time| for more| for another load)+$/.test(said)) return "send both boats for the soldiers";
  if (AND_BACK.test(said) && /^(?:land|send|take|put|row|fetch|get|bring|pick)\b/.test(said)) return said.replace(AND_BACK, "");
  const afloat = ctx.ours?.boats ?? [], out = afloat.length > 0, channel = ctx.marks.some((m) => m.place && m.id === "entry");
  // The boat still aboard is taken in to the shore; in the water, she is taken in to the ship.
  const taken = new RegExp(`^take ${BOAT} in$`).exec(said);
  if (taken && !afloat.includes(boatId(taken[1]!))) return `send the ${taken[1]} in`;
  if (out && /^bring her (?:alongside|home)$/.test(said)) return "recall the cutter";
  if (out && /^what are they doing(?: now)?$/.test(said)) return "where are the passengers";
  // One light calls her off only on a night when her officer has been given the lights for it.
  if (!ctx.boatLights && /^call (?:her|boat|cutter|mr lisle|them) off$|^call off (?:boat|cutter)$|^(?:tell|signal) (?:boat|cutter|mr lisle) to (?:come off|come away|shove off|get off)$/.test(said)) return "recall the cutter";
  // With no boat away to have made one, the signal is the friends' light.
  if (!out && /^(?:answer|repeat) (?:that |their )?signal$/.test(said)) return "show a light";
  if (channel && /^(?:where(?: is|'s) pilot)$/.test(said) && !afloat.includes("jolly-boat")) return "ask the pilot";
  if (channel && ctx.outward && afloat.includes("jolly-boat") && /^(?:steer|head|make|go|sail|stand) (?:for|to|toward|towards) (?:light|lantern|jolly boat's light)$/.test(said)) return "stand out";
  if (ctx.lieOff && LIE_OFF.test(said)) return `full and by on the ${ctx.lieOff} tack`;
  if (ctx.service === "land") {
    // The people for the shore by any name are the passengers.
    const named = /^((?:land|send|send in|put|take|row|get|pull)) (?:our )?(?:agents|spies|guests|friends|people|gentlemen)\b(.*)$/.exec(said);
    if (named) return `${named[1]} passengers${named[2]}`;
    const now = /^((?:land|put|send|take|row) .+) now$/.exec(said);
    if (now) return now[1]!;
  }
  // They are ashore, and there is nobody to be sent in but the boat.
  if (ctx.service === "take-off" && new RegExp(`^(?:send|load|bring|put|get|take)(?: in)? ${PEOPLE} (?:in|in to boat|in boat|in to cutter|in cutter)$|^send in (?:for )?${PEOPLE}(?: with (?:the )?(?:boat|cutter))?$`).test(said)) return "fetch them";
  return rowOf(FIRST_SERVICE, said);
}

// ---- After the lexicon: the lines it cannot read ----

const PUT_DOWN = "(?:put|let|lower|throw|drop|get)";
const SOUND = "(?:check|measure|test|try|sound|take|get|find|give me|tell me|show me|call|call out|sing out)";

/** In any level: the anchor, the lead, the tide, the sails, the lights, the ship on the ground. */
const LAND_MARK = "((?:[a-z]+ )*(?:spire|tree|rock|tower|mill))";
/** A third newcomer's words for orders that there are (docs/review/mission-2-newcomer-2.md, T284). */
const ANYWHERE: readonly Row[] = [
  // Sail and a course for when she is free: they are kept till then by whoever has the weighing (moor.ts).
  [/^(?:when|as soon as|once) (?:(?:the |our )?anchor|she)(?:'s| is)? (?:up|aweigh|a-weigh|a weigh|clear of ground|off ground) (.+)$/, (_, rest) => rest!],
  [/^(.+) (?:when|as soon as|once) (?:(?:the |our )?anchor|she)(?:'s| is)? (?:up|aweigh|a-weigh|a weigh|clear of ground|off ground)$/, (_, rest) => rest!],
  [/^(?:(?:hoist|get|put|lower|swing) out )?(?:(?:only|just) (?:the )?cutter|(?:the )?cutter (?:only|alone))(?: leave (?:the )?jolly boat (?:where she is|at (?:the )?davits|aboard|be|here))?$/, "hoist out the cutter"],
  [/^(?:keep|sail|hold|steer|lay|put|bring|take)(?: (?:her|ship|us))? as (?:close|near)(?: to| up to)? (?:wind )?as (?:she'll|she will|she can|she|you|we|you can|we can|possible)(?: (?:go|lie|lay|can|sail|point|dare))?$|^(?:keep|sail|hold|steer|lay|put|bring|take)(?: (?:her|ship|us))? as (?:close|near) to wind as (?:she'll|she will|she can|you can|we can|possible|you dare)(?: (?:go|lie|lay|sail|point))?$/, "full and by"],
  [/^sail full and by$/, "full and by"],
  [/^tack (?:ship|sloop)$/, "tack"],
  [/^(?:should|ought) we (?:to )?(?:tack|go about|come about)(?: (?:now|here|yet))?$/, "shall we tack"],
  [/^(?:which way|where|what way) (?:does|is|do) (?:tide|stream|current|ebb|flood) (?:run|runs|running|set|setting|go|going|flow|flowing|carry us|carrying us|taking us|take us)(?: (?:now|here))?$/, "how does the tide set"],
  [/^(?:which|what) (?:side|way) (?:is|has|lies) (?:the )?(?:deeper|deepest|deep|more|better) water$|^(?:which|what) side is (?:it )?(?:deeper|deepest|deep)$/, "where is the deep water"],
  [/^how many(?: (?:men|hands|people|of our men|of our people))? did we lose$/, "how many men have we lost"],
  [/^(?:how much|what) (?:day)?light (?:have we|do we have|is there|is|we have)(?: got)?(?: left| yet)?$/, "how much light is left"],
  [/^heave (?:up )?short on (?:anchor|cable)$|^shorten in(?: (?:cable|anchor))?$/, "heave short"],
  [/^(?:slip|cut) (?:our )?(kedge|stream|stream anchor|kedge anchor|best bower|small bower)$/, (all, a) => `${all!.startsWith("cut") ? "cut" : "slip"} the ${a} cable`],
  [/^(?:row|back|pull|move|sweep)(?: (?:her|us|ship))? (?:astern|backwards?) with sweeps$|^back (?:her|us|ship) with sweeps$|^(?:row|sweep|pull) (?:her )?astern(?: under sweeps)?$/, "back water"],
  [new RegExp(`^turn (?:her|ship)(?: head)?(?: round| about)? with sweeps(?: (?:till|until|so that|so) (?:she|her head)(?: is|'s)? (?:heads?|heading|points?|pointing|is)| to| to face)? (${COURSE_WORDS})$`), (_, to) => `turn her head to ${to}`],
  [new RegExp(`^turn (?:her|ship)(?: head)? (?:round|about)?(?: ?(?:till|until) (?:she|her head) (?:heads|points|is)) (${COURSE_WORDS})$`), (_, to) => `turn her head to ${to}`],
  // A signal returned (the user's plays, 2026-12-26 to 28): their light's, if it waits for its answer, or else a ship's or a boat's, or there is none to answer (deck.ts says which).
  [/^return (?:(?:her|that|this|cutter's|boat's) )?signal$/, "answer her signal"],
  [/^return (?:their |friends' |our friends' |that )?(?:light|lantern|flash|flashes)$|^return (?:their|friends'|our friends'|shore|shore's|shore party's) signal$|^return signal (?:from|to|of) (?:shore|friends|our friends|beach|cove)$/, "answer the light"],
  // Weighing.
  [/^(?:pull|haul|hoist|get|bring|take|raise|lift|draw|heave|winch)(?: (?:up|in))? (?:our )?anchor(?: (?:up|in|back|aboard))?(?: and (?:go|leave|get out|make sail|get under way|be off))$|^(?:weigh|up)(?: anchor)? and (?:go|leave|make sail|be off)$/, "get under way"],
  [/^(?:pull|haul|hoist|get|bring|take|draw|heave|winch) (?:up|in) (?:our )?(?:anchor|hook)$|^(?:pull|haul|hoist|get|bring|take|draw|heave|winch) (?:our )?(?:anchor|hook) (?:up|in|back|aboard)$|^(?:raise|lift|hoist) (?:our )?(?:anchor|hook)$|^anchors? (?:up|aweigh)$/, "weigh anchor"],
  [/^set sail$/, "get under way"],
  // Anchoring.
  [new RegExp(`^${PUT_DOWN}(?: (?:down|out|over))? (?:an |our )?(?:anchor|hook)(?: (?:down|go|over|overboard|over side|here|now))*$`), (all) => (/^(?:get|take) /.test(all!) ? null : "let go the anchor")],
  [/^anchor (?:her|ship|us|now|here now|right here)$|^let her anchor$|^moor (?:her|ship|us)(?: here)?$/, "anchor here"],
  [/^(?:get ready|prepare|make ready|stand by|get her ready) to anchor$|^(?:get|have|make) anchor ready$|^(?:ready|prepare|stand by) anchor$/, "prepare the anchors"],
  [/^should we anchor(?: here)?$/, "can we anchor here"],
  [/^(?:drop|let go|put down|put out|let down|lower) (?:another|a 2nd|a second|other|2nd|second) anchor$|^put (?:another|a second|second|other) anchor (?:down|out)$/, "let go the small bower"],
  [/^cut (?:anchor|anchor (?:rope|cable|line|chain)|anchor (?:free|loose|away)|rope)$/, "cut the cable"],
  [/^slip(?: (?:anchor|it|and run))?$/, "slip the cable"],
  [/^(?:let out|pay out|give (?:her|it)|veer|run out)(?: (?:some|a bit|a little))? more(?: (?:cable|rope|chain|line|anchor cable))?$|^more (?:cable|rope)$/, "give her more cable"],
  [/^(?:take in|pull in|haul in|get in|shorten)(?: (?:some|a bit of|a little))? (?:cable|rope)$/, "heave short"],
  [/^(?:is it|are we|is anchor) holding$|^are we dragging(?: (?:anchor|our anchor))?$/, "is the anchor holding"],
  // An anchor laid out by boat, to be hove upon.
  [/^(?:take|row|send|get|put|carry|run) (?:out )?(?:an |a |kedge |another )?anchor(?: out)?(?: in boat)?(?: (?:behind|astern|over stern|out behind|behind us))$/, "lay out an anchor astern"],
  [/^(?:take|row|send|carry) (?:an |another )?anchor out(?: in (?:a )?boat)?$|^(?:take|row|send|carry|get) out (?:an )?anchor(?: in (?:a )?boat)?$|^get an(?:other)? anchor out$|^(?:carry|lay) out anchor$/, "lay out an anchor"],
  [/^lay out anchor (?:behind us|behind|astern)$/, "lay out an anchor astern"],
  [/^use kedge(?: anchor)?$|^get kedge(?: anchor)?(?: out)?$/, "kedge her off"],
  [/^(?:haul|heave|pull)(?: (?:hard|harder|in))? on (?:it|cable|anchor|anchor cable|rope|kedge)$|^(?:haul|pull) harder$/, "heave in"],
  [/^(?:heave|haul|bring|take) in (?:on )?(?:anchor )?cable$/, "heave in to a short stay"],
  [/^haul (?:her|us|ship) off$|^pull ship off$/, "heave her off"],
  [/^(?:haul|pull|tow) (?:her|us|ship) off with (?:boats?|anchor|cutter|launch)$|^tow (?:her|us|ship) off$|^(?:have|get) boats (?:to |out to )?(?:tow|pull) (?:her|us|ship) off$/, "get her off"],
  [/^(?:get|make) ready to (?:weigh|leave|go|sail)$|^prepare to (?:weigh|leave|go|sail)$/, "heave short"],
  // The lead.
  [/^(?:what )?depth$|^how deep$|^tell me how deep (?:it|water) is$|^how deep is it (?:around us|astern|ahead|round us)$|^how much water is there$|^what(?:'s| is) our depth$/, "how deep is it"],
  [/^(?:call|call out|sing out) depths?$|^keep (?:taking|calling|calling out|giving me|up) (?:soundings|depths?)$/, "keep sounding"],
  [new RegExp(`^${SOUND} (?:depths?|bottom|soundings)$|^sound(?: (?:around us|round ship|round us|astern|ahead))?$|^(?:drop|throw|use|swing|try) (?:a |lead|line|lead line)+$`), "take a sounding"],
  [/^stop (?:taking|calling|calling out) (?:soundings|depths?)$/, "stop sounding"],
  // The tide.
  [/^is tide (?:still )?(?:coming|going) (?:in|out|up|down)$|^is (?:tide|water) (?:in|out|still (?:rising|falling|coming in|going out)|rising|falling|going down|coming up|high|low)$|^how high is tide$|^how long (?:till|until|to|before) (?:high|low) water$|^when is next (?:high|low) water$|^is it (?:still )?(?:rising|falling)$|^which way is (?:tide|current|stream) (?:going|flowing|setting|running)$/, "when is high water"],
  // Lights.
  [/^(?:kill|cover|hide|douse|dowse|dim|shade|take in|take down|extinguish|put away)(?: (?:all|our|all our|that|those))? (?:lights?|lanterns?|lamps?)$|^(?:put|take) (?:that|all) (?:light|lantern|lights|lanterns) (?:out|away)$|^go dark$|^darken(?: (?:her|us|down))?$|^make her dark$|^no lights? (?:on deck|anywhere)$|^keep (?:all )?lights out$|^put out that (?:light|lantern)$/, "darken ship"],
  [/^light (?:up|ship|her up|ship up|(?:all )?(?:lamps|lanterns|lights))$|^(?:turn|put) (?:our )?(?:lights|lamps|lanterns)(?: back)? on(?: again)?$/, "show lights"],
  // On the ground.
  [/^will (?:tide|flood|water) (?:lift|float) (?:us|her|ship)(?: off)?$|^when will (?:tide|flood|water) (?:lift|float) (?:us|her|ship)(?: off)?$|^how long (?:are we|will we be|shall we be) stuck(?: here| for)?$|^are we stuck (?:here|for (?:night|long|good))$|^when will we float(?: off)?$|^when will we (?:be|get) (?:off|afloat|free)$|^will she float (?:free|again)$/, "when will she float"],
  [/^(?:we're|we are|she's|she is) (?:stuck|aground|on (?:sand|ground|bottom))(?: (?:fast|hard))?$|^(?:have we|did we) (?:hit|touch|touched|struck|strike)(?: (?:bottom|sand|ground|something))?$|^how (?:hard|badly|far) (?:are we )?(?:on|aground)(?: are we)?$|^(?:why (?:have|did) we stop(?:ped)?|why aren't we moving|why are we not moving|what have we (?:hit|done))$|^(?:is she|has she|are we) (?:moving|moved)(?: yet)?$|^(?:is she|are we) (?:still )?(?:off|free|floating|lifting|stuck|afloat|fast|aground)(?: (?:yet|now))?$/, "are we aground"],
  [/^(?:float|push|sail|drive|force|back|shove) (?:her|us|ship) off(?: (?:sand|ground|bank))?$|^push off$|^back off sand$|^get (?:her|us|ship) (?:afloat|floating|free|loose|moving again)$|^(?:how )?can we get (?:her|ship) off$/, "get her off"],
  [/^back her$|^lay her aback$|^(?:throw|put|lay) (?:everything|sails|all sails) (?:back|aback)$/, "lay all aback"],
  [/^(?:dump|drop|throw|push|shove|chuck|get rid of|heave|pitch|get)(?: (?:over|out))? (?:(\d+|some|all) )?(?:of )?(?:our )?(?:guns|cannons?|gun)(?: (?:over|overboard|out|away|off|side|over side|in to sea|in sea))*$/, (all, n) => (/^(?:throw|heave|push|shove|chuck|pitch|get)(?: over)? (?:(?:\d+|some|all|our|of) )*(?:guns?|cannons?)$|^get (?!rid of)(?!.* over)/.test(all!) ? null : `heave ${/^\d+$/.test(n!) ? `${n} ` : "the "}guns overboard`)],
  [/^(?:dump|throw|get rid of|heave|pour|let|drain|empty)(?: (?:out|over|away))? (?:our |fresh |drinking )?water(?: (?:over|overboard|away|over side|out|go))*$|^get water over side$|^(?:empty|dump|stave) (?:water )?(?:casks|barrels)$/, "start the water"],
  [/^make her (?:lighter|float higher)$|^(?:throw off|drop|lose|shed) (?:some )?weight$|^(?:throw|heave) everything (?:over|overboard)$/, "lighten her"],
  [/^pump(?: (?:her|ship))?(?: (?:dry|out))?$|^get water out(?: of (?:her|ship|hold))?$/, "man the pumps"],
  [/^(?:are we|is she|is ship) (?:leaking|taking (?:in |on )?water|holed)$|^is there (?:a )?(?:hole|leak|water in (?:hold|well|bilges?))$/, "is she making water"],
  [/^(?:is|are) (?:she|we|ship|hull|bottom) (?:hurt|damaged|sound|all right)$|^is there (?:any|much) damage$|^any damage$|^have we (?:any|much) damage$/, "what damage have we"],
  // Colours.
  [/^(?:put up|hoist|raise|fly|show|run up) (?:a )?french (?:flag|ensign|colou?rs)$|^pretend (?:to be|we are|we're) french$/, "hoist the french colours"],
  [/^take (?:our )?(?:flag|colou?rs) down$/, "haul down the colours"],
  // What is in sight, and a man sent up to look.
  [/^is (?:there )?(?:that (?:a )?(?:ship|sail)|anything (?:in sight|there|about))$|^can (?:you|we) see (?:anything|a ship|a sail)$|^what (?:does|can) lookout see$|^ask lookout(?: what he (?:sees|can see))?$/, "what can you see"],
  [/^(?:what|who) (?:is|'s) (?:that|she|it)(?: (?:ship|sail|vessel))?$|^what (?:ship|sail) is that$/, "what can you see"],
  [/^send (?:a man|someone|somebody|him|an officer|a hand)(?: up)?(?: (?:aloft|mast|masthead|to masthead|to look|up mast|to top of mast))*$|^send up a man$|^get a man up (?:there|mast|aloft)$/, (all) => (/\b(?:up|aloft|mast|masthead)\b/.test(all!) ? "send the glass aloft" : null)],
  [/^where are we on chart$/, "where are we"],
  // The course and the sail.
  [/^(?:hold|keep|keep on|stay on|keep to) (?:that|this|our|her|your|present)? ?course$|^keep (?:her )?straight$|^keep her steady$|^straighten (?:up|her)$|^steady there$|^hold (?:it|that) there$/, "steady as she goes"],
  [/^(?:(?:turn|steer|come|go|bear|edge|move) (?:her )?)?(?:(?:back )?a (?:little|bit|touch)(?: more)? )to (larboard|starboard|port|left|right)$|^(?:turn|steer|come|go|bear|edge) (?:her )?to (larboard|starboard|port|left|right) a (?:little|bit|touch)$|^(?:(?:turn|steer|come|go|bear) )?(larboard|starboard|port|left|right) a (?:little|bit|touch)$|^(?:more|further|back) (?:to )?(larboard|starboard|port|left|right)$/, (_, a, b, c, d) => `5 degrees to ${/^(?:left|port|larboard)$/.test(a || b || c || d!) ? "larboard" : "starboard"}`],
  [/^(?:we're |we are )?(?:going )?too fast$|^slow down a (?:bit|little)$|^dead slow$/, "take in sail"],
  [/^(?:we're |we are )?(?:going )?too slow(?:ly)?$/, "make more sail"],
  [/^(?:less sail|sails? down|take (?:her )?sails in|take off (?:some )?sails?|take (?:some )?sails? off her)$/, "take in sail"],
  [/^(?:sails up|put (?:some )?more sail on(?: her)?)$/, "make more sail"],
  [/^sails off$|^take all (?:the )?sails? (?:in|off|down)$/, "take in all sail"],
  [/^(?:keep|hold) (?:her|us|ship)(?: (?:here|still|there))?$|^(?:stop|hold|keep) ship here$|^bring her to a (?:stop|halt|standstill)$|^(?:keep|stay|lie) (?:still|here|put|where (?:we|you) are)$|^lie to here$/, (all) => (/^(?:keep|hold) (?:her|us|ship)$/.test(all!) ? null : "heave to")],
];

const RETURNS = "(?:back|home|aboard|on board|alongside|to (?:ship|us|side)|here|away from there|out of (?:there|water)|off beach)";
const NOW = "(?: (?:now|at once|again|quickly|quietly))*";

/** Off the coast by night, the people for the shore aboard or ashore; the boat's going and coming. */
const COAST: readonly Row[] = [
  [/^(?:give|show|make|send)(?: (?:them|shore|our friends|friends))? (?:a|1|(?:a )?single)(?: (?:shaded|small))? (?:light|lantern) in (?:answer|reply)$/, "answer with one light"],
  // Nearer, and out.
  [/^(?:take|bring|get|move) (?:us|her|ship) (?:back )?in(?: again| a (?:bit|little)(?: (?:further|farther|more|closer))?| further)*$|^(?:go|head|come|stand|sail) (?:back )?in(?: again| a (?:bit|little)(?: (?:further|farther|more|closer))?)*$|^in we go$|^stand in a (?:little|bit) more$|^a (?:little|bit) (?:further in|closer|nearer)$|^further in$/, "stand in"],
  [/^go (?:in )?(?:and |to |back )*(?:get|fetch|meet|for|pick up|closer to|to)+ (?:boat|cutter)$|^(?:stand|go) in and (?:pick up|get|fetch|meet) (?:boat|cutter)$|^(?:close shore|stand in) to meet (?:boat|cutter)$|^meet (?:boat|cutter)$/, "stand in"],
  [/^out (?:to sea|again)$|^(?:back|pull|move|haul|hold|draw) (?:back|off|out|away)(?: a (?:little|bit))?$|^turn (?:round|around|back) and (?:go|head|stand|get) out$|^(?:run|make) for it$|^(?:it's )?time to (?:go|leave)$|^we (?:must|should|have to) (?:go|leave|get out)$|^(?:we're|we are) (?:leaving|off|going)$|^(?:off|away|out) we go$|^let's go home$|^get (?:us|her) out(?: of (?:bay|here|pool))?$/, "stand out"],
  [/^(?:go|get|head|stand|sail|run|take (?:her|us)|bring (?:her|us)|steer|drop|drift)(?: down| back)?(?: out)? (?:way we came|over bar|by (?:channel|marks|lights|bar)|through channel|down channel|channel|on (?:ebb|tide)|with (?:ebb|tide)|of (?:bay|pool|here|channel))$|^out (?:by|over|through) (?:marks|bar|channel|lights)$/, (all) => (/\bout\b|\bdown\b|\b(?:of|way we came|ebb|tide|lights)\b/.test(all!) ? "stand out" : null)],
  [/^(?:lie|stand|wait|stay|keep|anchor) (?:off )?(?:about )?(a|an|1|\d+(?:\.\d+)?|half a|a quarter of a) (miles?|cables?)(?: (?:off|out|away|off shore|from shore|out to sea))?$/, (_, n, unit) => `lie ${n} ${unit} off @place`],
  [/^how (?:close|near|far(?: off)?) are we(?: (?:in|now|to shore|to beach|from shore|off))*$/, "how far is @place"],
  [/^where (?:do|should|can|will|shall) (?:we|they) land(?: (?:them|passengers))?$/, "where is @place"],
  // The light.
  [/^(?:show|put up|hang|hang out|hoist|light|hold up|send|send up|flash|give|give them|put|make) (?:a|1|our)? ?(?:small )?(?:light|lantern|flash)(?: (?:up|out|on deck|over (?:the )?side|again|to shore|to beach|ashore))*$|^hang (?:a|1) (?:light|lantern) (?:out|over side)$/, "show a light"],
  [/^(?:flash|show|signal|blink) (?:them |it )?(twice|3 times|2 times|thrice|once|1 time)$|^give (?:them )?(1|2|3) flash(?:es)?$/, (_, a, b) => { const n = b ? Number(b) : ({ once: 1, "1 time": 1, twice: 2, "2 times": 2 } as Record<string, number>)[a!] ?? 3; return `show ${n} light${n === 1 ? "" : "s"}`; }],
  [/^signal (?:to )?(?:shore|beach|friends|our friends)(?: again| back)?$|^signal(?: them)? again$|^(?:give|make|send|show)(?: them)? (?:a |our )?signal(?: (?:to (?:shore|them|friends)|ashore|again))*$|^(?:show|flash|repeat) it(?: again)?$|^let them know we (?:are|have come)(?: here)?$|^show them we are here$|^give them light$/, "show a light"],
  [/^(?:was that|is that)(?: it)?(?: a| their| friends')? (?:light|signal|lantern)$|^what was that light$|^have they (?:answered|signalled)(?: yet)?$|^did they answer$|^what is (?:their |the )?signal$/, "any light yet"],
  [/^wait (?:until|till|for) (?:they (?:signal|flash|answer|show(?: us)?(?: (?:a|their) light)?)|them to (?:signal|answer|show(?: a light)?))$/, "wait for the light"],
  // Who is about.
  [/^(?:is|are) there (?:any ?(?:one|body|soldiers|guards|men|lanterns?|lights)|soldiers|guards|(?:a |any )?(?:patrol|sentry|sentries)|lanterns)(?: (?:about|there|(?:on|along|at) (?:beach|cliff|shore|coast|cove|path)))*$|^(?:can|do) you see (?:any |the )?(?:lanterns?|patrol|soldiers|anyone|anybody|anything)(?: (?:on|along) (?:beach|cliff|shore))?$|^lanterns on cliff$|^who(?:'s| is) (?:that )?(?:on|at) (?:cliff|beach)$|^what are those lights(?: on (?:cliff|beach|shore))?$|^what can you see (?:on|along) (?:shore|beach|cliff)$|^where is patrol$|^is that (?:the |a )?patrol$|^is (?:coast|beach|cliff|shore|it) clear$/, "what can you see"],
];

/** The boat, when she is not at the ship or is wanted back. */
const BOAT_AWAY: readonly Row[] = [
  // Hauled up to the ship's side is not hoisted in (the user's play, 2026-12-29: "hauling the jolly boat up was not in order to haul it in, but to load it, and then send it ashore").
  [new RegExp(`^(?:haul|pull|bring|draw|heave|warp|get) (?:up|in) ${BOAT}(?: (?:up|in|alongside))*$|^(?:haul|pull|bring|draw|heave|warp|get) ${BOAT} (?:(?:up|in) alongside|up|in)$`), (all, a, b) => (/^get .* in$/.test(all!) ? null : `haul up the ${boatNamed(a || b!)}`)],
  [new RegExp(`^(?:hoist|get|bring|take|raise)(?: (?:up|in))? ${BOAT}(?: (?:up|in|aboard|out of water|back in|on board))*$|^stow ${BOAT}$|^put ${BOAT} (?:away|back)$`), (all, a, b, c) => (/^(?:get|bring|take) (?:first |jolly )?\S+$/.test(all!) ? null : `hoist in the ${boatNamed(a || b || c!)}`)],
  [/^(?:haul|pull|get|bring) (?:her|it)(?: back)? (?:up|(?:up )?alongside)$/, "haul up the cutter"],
  [/^(?:hoist|get|bring|take) (?:her|it|them)(?: back)? (?:up|in|aboard|on board)$/, (all) => (/^(?:bring|take|get) (?:her|them) in$|^(?:get|bring|take) them /.test(all!) ? null : "hoist in the cutter")],
];
const RECALLED: readonly Row[] = [
  [new RegExp(`^(?:call|bring|get|order|fetch|signal|recall|hail|pull|whistle)(?: back| in)? ${BOAT}(?: (?:round|closer|in|${RETURNS}))*${NOW}$`), (all, b) => (/^(?:signal|hail|get|bring|fetch|pull) \S+(?: boat| cutter)?$/.test(all!) ? null : `recall the ${boatNamed(b!)}`)],
  [new RegExp(`^(?:tell|signal|have|order|ask|let|hail|get) ${BOAT} (?:to )?(?:come|go|row|pull|turn|get|return|head)(?: (?:round|in|${RETURNS}))*${NOW}$`), (all, b) => (/\b(?:go|get|row|pull|head|turn)(?: (?:back )?in)?(?: (?:now|again|at once|quickly|quietly))*$/.test(all!) ? null : `recall the ${boatNamed(b!)}`)],
  [new RegExp(`^(?:tell|signal|have|order|ask|let) (?:them|her|him|${LISLE}) (?:to )?(?:come|return|row|pull|turn)(?: (?:in|${RETURNS}))*${NOW}$`), (all) => (/\b(?:row|pull|turn|come|come in)(?: (?:now|again|at once|quickly|quietly))*$/.test(all!) ? null : "recall the cutter")],
  [new RegExp(`^(?:call|bring|order|signal|recall|fetch|get)(?: back)? (?:them|it|her|him|${LISLE})(?: ${RETURNS})*${NOW}$`), (all) => (/^(?:recall|\S+ back)\b|\b(?:back|home|aboard|on board|alongside|away|there|beach|ship|us)\b/.test(all!) ? "recall the cutter" : null)],
  [new RegExp(`^(?:come back|return|get back|row back|turn back)(?: ${RETURNS})*${NOW}$|^recall$|^(?:signal|make|show|hoist|give|sound)(?: them)? (?:a |our )?recall$`), "recall the cutter"],
  [new RegExp(`^${BOAT} back$|^turn ${BOAT} (?:round|around|back)$`), (_, a, b) => `recall the ${boatNamed(a || b!)}`],
];
/** The boat asked after. */
const HER = "(?:it|her|our cutter|our boat|cutter|boat|our jolly boat|jolly boat)", BOATS_ALL = "(?:(?:both|all|our|2|both of) )*boats", STILL = "(?:(?: (?:both|all|still|just|only|not|yet))*)";
/** Who is in a boat, why she lies there, and what the two of them are about, as it may be asked in a breath (the boats played by a newcomer, 2026-12-30). */
const BOATS_NEWS: readonly Row[] = [
  [new RegExp(`^(?:where is ${HER} and )?(?:who(?: is|'s)|how many(?: people| men)?(?: are)?|who have we)(?: now)? (?:in|aboard|sitting in) (${HER})(?: (?:now|yet|at moment))*$`), (_, b) => `who is in the ${/jolly/.test(b!) ? "jolly boat" : "cutter"}`],
  [new RegExp(`^(?:where is|what is) (${HER})(?: doing)? and (?:who(?: is|'s)|what is) (?:in|aboard|doing|she doing|it doing)(?: (?:her|it))?$`), (_, b) => `who is in the ${/jolly/.test(b!) ? "jolly boat" : "cutter"}`],
  [new RegExp(`^(?:is|are)(?: there)? (?:any|anyone|anybody|someone|somebody|people|men)(?: (?:one|body|people|men|passengers))? (?:in|aboard|sitting in) (${HER})(?: (?:now|yet))*$|^is (she|it|${HER}) (?:empty|full|loaded)(?: (?:now|yet))*$`), (_, a, b) => `who is in the ${/jolly/.test(a || b!) ? "jolly boat" : "cutter"}`],
  [new RegExp(`^(?:who(?: is|'s)|how many(?: people| men)?(?: are)?) in (?:${BOATS_ALL}|them|each(?: boat)?|each of them)(?: now)?$|^(?:what|where|how|who)(?: is| are|'re|'s)(?: in)? ${BOATS_ALL}(?: (?:doing|about|up to|at|waiting for|getting on|now|to do))*(?: and (?:what are they (?:doing|about|up to|waiting for)|who is in (?:them|each)|how are they(?: getting on)?))?$`), "where are the boats"],
  [new RegExp(`^why (?:are|aren't|have|haven't|don't|do|has|hasn't) (?:${BOATS_ALL}|they both|both of them)${STILL} (?:gone|here|there|waiting|sitting|lying|alongside|left|moving|going|away|go|shoved off|idle|off|back|returned|come back)(?: .*)?$|^(?:are|have) ${BOATS_ALL}${STILL} (?:ready|manned|away|back|loaded|alongside|gone|empty|here|left|out|afloat|in water|on beach|there|shoved off)(?: (?:yet|now|to go|both))*$`), "where are the boats"],
  [/^why (?:are|aren't|have|haven't) they(?: (?:not|still|just|only|both))* (?:gone|here|there|waiting|sitting|lying|left|moving|coming|away|off)(?: .*)?$|^have they (?:found|met|seen|made contact with|spoken to|got hold of)(?: (?:anyone|anybody|our friends|friends|soldiers|royalists|them))?(?: (?:yet|there|ashore|on beach))*$/, "where are the boats"],
  [/^has (?:she|he|it|cutter|boat|mr lisle|lisle) (?:found|met|seen|made contact with|spoken to)(?: (?:anyone|anybody|our friends|friends|soldiers|royalists|them))?(?: (?:yet|there|ashore|on beach))*$/, "who is in the cutter"],
  [/^why (?:is|isn't|has|hasn't|does|doesn't)(?: (?:she|he|it))(?: (?:not|still|just|only))* (?:gone|here|there|waiting|sitting|lying|alongside|left|moving|going|away|go|shoved off|idle|off|back|returned|come back)(?: .*)?$|^(?:should|shouldn't|ought) (?:she|he|it) (?:not )?(?:to )?(?:be|have been|have come) back(?: .*)?$|^what is (?:she|he|it) (?:waiting for|doing(?: (?:there|alongside))?)$/, "why is the cutter still here"],
];
const HER_NEWS: readonly Row[] = [
  [/^where(?: is|'s| has| did) (?:our )?(?:boat|cutter|she|it|he|mr lisle|lisle)(?: (?:gone|got to|go|now))*$|^(?:is|are) (?:she|it|he|boat|cutter|lisle|mr lisle) (?:back|safe|coming|coming back|all right|in sight|on beach)(?: (?:yet|now|aboard))*$|^(?:how|what) is (?:boat|cutter|she|it|he) doing$|^how is (?:boat|cutter)$|^(?:any|is there any) sign of (?:boat|cutter|her|it)$|^(?:can|do) (?:you|we) see (?:boat|cutter|her|it)$|^how far(?: off)? is (?:boat|cutter|she)$|^how long (?:until|till|before) (?:boat|cutter|she) (?:is|gets|comes) back$|^when will (?:she|he|it|cutter) be back$|^have we lost (?:boat|cutter|her)$|^what (?:has )?happened to (?:boat|cutter|her)$/, "where is the boat now"],
  [/^where are (?:they|people|our people|4|friends|our friends|agents)(?: now)?$|^what (?:has )?happened(?: on beach| ashore| to them)?$|^what is (?:happening|going on)(?: (?:on beach|ashore))?$|^(?:where did|what did) they (?:go|do)$|^how (?:is|goes) it(?: going)?$|^are (?:they|passengers) (?:back|safe|alive|hidden|still there|on beach|at cove|down|coming|all right|landed)(?: (?:yet|now))?$|^(?:have|did) they (?:make it|made it|get(?: there)?|got there|landed(?: passengers)?|reached shore)(?: yet)?$|^has (?:boat|cutter|she|he|mr lisle|lisle) (?:landed|got there|got in|reached (?:beach|shore|cove))(?: (?:them|passengers))?(?: yet)?$|^(?:any|is there any) (?:sign|news|word) of (?:them|passengers)$|^(?:can|do) (?:you|we) see them$|^why are they so long$|^what(?:'s| is) taking (?:them )?so long$|^have we lost them$|^have they been (?:caught|taken|seen)$/, "where are the passengers"],
];

const LANDED: readonly Row[] = [
  [new RegExp(`^(?:put|get|have|load|sit|seat) ${PEOPLE}(?: (?:back|down))* (?:in|in to|aboard) (?:our )?${BOAT}(?: (?:again|(?:when|as soon as|once) (?:she|it) (?:is|comes|gets|has come)(?: (?:back|alongside|here|in))+|(?:when|as soon as|once) she's (?:back|alongside)))*$`), (_, b) => `put the passengers into the ${boatNamed(b!)}`],
  [new RegExp(`^(?:take|row|bring|get|drop|let|put|set|send|pull|see) ${PEOPLE}(?: (?:go|land|down|off|away|over|out|all|${TO_SHORE}|(?:at|on|to|in) (?:beach|cove|shore)))+${NOW}$`), "land the passengers"],
  [/^send (?:them all|all of them|others|everybody)$|^(?:drop|land|let) off (?:them|passengers)$|^(?:land|drop) (?:them|passengers) (?:here|there|quietly)$|^land all of them$/, "land the passengers"],
  [/^(?:load|board|embark) (?:them|passengers|people|everyone)(?: up)?$/, "load the passengers"],
  [new RegExp(`^(?:land|send|put) ${PEOPLE} in (?:a |our )?${BOAT}$`), (_, b) => `land the passengers in the ${boatNamed(b!)}`],
  [/^land(?: (?:now|here|boat|cutter|a boat|at (?:beach|cove)|on beach))?$|^(?:start|begin|proceed with|carry on with|go on with|do|get on with|make) (?:a )?landing$|^start landing(?: (?:them|passengers))?$|^(?:row|go|pull) (?:in to|to|for|ashore|in|on)+ ?(?:beach|shore|cove)?$|^(?:passengers|everyone|everybody) (?:away|ashore|in boat|in to boat)$|^(?:get )?(?:in|in to) boat$|^board boat$/, (all) => (/^go (?:to|for|in|on)\b/.test(all!) ? null : "land the passengers")],
];
const PUT_OFF: readonly Row[] = [
  [/^(?:call|put) (?:it |landing )?off(?: landing)?(?: (?:tonight|for tonight))?$|^(?:cancel|abort|stop|abandon) landing$|^abort(?: it)?$|^forget landing$|^give (?:it )?up(?: (?:for )?tonight| landing| on landing)?$/, "leave it for tonight"],
];

const MORE = "(?:rest|others|more(?: of them| men| soldiers)?|last(?: of (?:them|men|soldiers))?|them|men|soldiers|royalists|4|people|our people|passengers|friends|our friends|everyone|as many(?: men)? as (?:you|we) can|another (?:load|trip|lot))";
const FETCHED: readonly Row[] = [
  [new RegExp(`^send (?:a )?${BOAT}(?: (?:in|ashore|back|again|out|over))* (?:to |for |and )+(?:(?:get|fetch|collect|pick up|bring off|bring back|take off|bring|pick) )?(?:them|${MORE})(?: (?:up|off|aboard|on board|back|now|again))*$`), (_, b) => `send the ${boatNamed(b!)} for them`],
  [new RegExp(`^(?:have|let|get|tell|order) ${BOAT} (?:to )?(?:go (?:and |in and )?)?(?:get|fetch|collect|pick up|bring off|bring|pick) ${MORE}(?: (?:up|off|aboard|back|in))*$`), (_, b) => `send the ${boatNamed(b!)} for them`],
  [new RegExp(`^send (?:her|them|someone|somebody|${LISLE})(?: (?:in|ashore|back|again))* (?:to |for |and )+(?:(?:get|fetch|collect|pick up|bring off|bring) )?${MORE}(?: (?:off|aboard|back|now))*$`), "fetch them"],
  [new RegExp(`^(?:go (?:back |in |ashore )*(?:and |for )*)?(?:get|fetch|bring|collect|pick up|pick|take off|take|rescue|save|load|embark|send for|bring off)? ?(?:all )?(?:of )?${MORE}(?: (?:up|off|out|back|home|aboard|on board|all|now|to (?:us|ship)|of there|from there|off beach|in to boats?|from beach))*$`), (all) => (/^(?:go |get |fetch |bring |collect |pick |take |rescue |save |load |embark |send )/.test(all!) && !/^take (?:them|\S+)$/.test(all!) ? "fetch them" : null)],
  [/^(?:1|one) more (?:trip|load)$|^(?:make )?another (?:trip|load)$|^go again$|^(?:start|begin) (?:loading|ferry|ferrying|bringing (?:them|off|men|soldiers)(?: \S+){0,2})$|^land(?: at cove| (?:boat )?and get them)?$|^(?:row in|go ashore)(?: and (?:get|fetch) them)?$/, "fetch them"],
  [/^how many (?:more|to go|(?:have we )?(?:got |so far)+|men are there|are there|have we(?: got)?|more trips|trips)$|^how (?:is|goes) (?:it|loading|ferry|work)(?: (?:going|doing))?$|^how long (?:will it take|to get them all)$|^(?:have we got|is that|are they|is it) (?:them all|everyone|everybody|all(?: of them)?|all here)$|^where are (?:men|royalists)$/, "how many are left"],
];

/** The cutter or another boat sent in, whoever is to go in her. */
const SENT: readonly Row[] = [
  [new RegExp(`^(?:send|get|take|put|row|run)(?: out| off| in| away)? (?:a |our )?${BOAT}(?: (?:out|off|away|over|back|in|ashore|close|1st|first|again|on beach|on shore|to beach|to shore|to cove))+$|^send(?: out| off| in| away) (?:a |our )?${BOAT}$|^send a ${BOAT}$|^(?:beach|land) ${BOAT}$`), (all, a, b, c, d) => (/^(?:get|put|take) .*(?:out|over|back|in)$|^take\b.* (?:off|away)$/.test(all!) && !/^take .* to /.test(all!) ? null : `send the ${boatNamed(a || b || c || d!)} in`)],
  [/^send (?:it|her)(?: (?:in|out|ashore|now|off|away|back|again))*$/, "send the cutter in"],
  [new RegExp(`^send (?:in )?${LISLE}(?: (?:in|ashore|off|away|with (?:them|passengers)|in (?:cutter|boat)))*$|^(?:let|have) (?:${LISLE}|${BOAT}) (?:to )?(?:take (?:them|passengers|cutter|boat) in|go in|go ashore)$|^(?:tell|signal|order) ${BOAT} to (?:go in|go ashore|land|land them|try again)(?: again)?$`), (all) => `send the ${boatNamed(new RegExp(BOAT).exec(all!)?.[1] ?? "cutter")} in`],
  [new RegExp(`^send (?:small|little) boat(?: in| ashore)?$`), "send the jolly boat in"],
  [new RegExp(`^send (?:big|large|bigger) boat(?: in| ashore)?$`), "send the cutter in"],
];
const HOISTED_OUT: readonly Row[] = [
  [new RegExp(`^get ${BOAT} (?:away|off)$|^${BOAT} away$`), (_, a, b) => `away the ${boatNamed(a || b!)}`],
  [new RegExp(`^(?:put|get|lower|swing) ${BOAT} (?:out|over|down|overboard|in to water|in water)$|^(?:out|lower|launch) (?:a )?${BOAT}$`), (_, a, b) => `hoist out the ${boatNamed(a || b!)}`],
  [/^(?:put|get|drop) (?:her|it) (?:in|in to) water$|^lower away$|^launch$/, "hoist out the cutter"],
  [new RegExp(`^hoist ${BOAT}$`), (_, a) => `hoist out the ${boatNamed(a!)}`],
  [new RegExp(`^boats? away$`), "away the cutter"],
];

/** In the pilot's channel: the marks, the bar, the pool, and the way out. */
const CHANNEL: readonly Row[] = [
  // Two newcomers' nights (docs/review/mission-2-newcomer-3.md, 2026-12-30): what they asked and ordered in whole sentences, and nobody understood.
  [/^(?:are|will) we (?:going to )?(?:get|be) (?:out|away|clear|over bar)(?: (?:of here|of channel|of pool))? in time$|^what (?:happens|will happen|would happen)(?: to us)? if we (?:stay|wait|lie here|stop)(?: (?:here|longer|on|for (?:rest|others|all|last)(?: of (?:them|men|soldiers))?))*$/, "when should we weigh"],
  [/^(?:can|could|will) (?:our |both )?boats (?:go on|carry on|keep on|keep going|keep at it|work on)(?: (?:working|with it))? (?:after|when|once) (?:we|we've|she|ship|she's|we're|we are)(?: (?:leave|leaves|go|goes|gone|left|have left|have gone|out|away|has left|is out|is gone))+$/, "could the boats meet us outside"],
  [/^(?:are we|will we|is she)(?: going to)? (?:stop|stopping|anchor|anchoring|bring up|fall)(?: too)? short(?: of pool)?$/, "how far is the pool"],
  [/^(?:won't|will|shall|aren't|are) we (?:not )?(?:be )?(?:there )?too (?:early|soon)$/, "what if we are too early for the bar"],
  [/^how (?:do|can|will|shall) we (?:get|have|pick|bring) (?:up )?jolly boat (?:back|up|in|aboard|again)$/, "where is the jolly boat"],
  [/^how (?:are|is|do) (?:our |those )?(?:wounded|hurt|sick|hurt men|wounded men)(?: (?:doing|now|below|do))*$/, "how many of them are hurt"],
  [/^are (?:they (?:ready|down|there|waiting)(?: (?:on beach|at beach|for us|yet|now))+|(?:soldiers|men|royalists) (?:all )?(?:ready|down|there|waiting)(?: (?:on beach|at beach|for us|yet|now))*)$/, "where are the soldiers"],
  [/^(?:bring|get|take|fetch) (?:off |in )?(?:our )?(?:hurt|wounded|sick)(?: men| ones)?(?: off)? (?:first|before (?:others|rest|sound men|sound ones))$/, "bring off the soldiers"],
  // Fired into by the field-piece, with the bar shut (T284): what may be done is what he is told of when he asks what is to be done.
  [/^(?:what|is there anything|anything|how) (?:can|should|shall|do|could|that) ?(?:we|i)?(?: can)?(?: do)? (?:about|against|with) (?:that |their |field |french )*(?:gun|piece|cannon|field-piece|fieldpiece)$|^(?:can|how do|how can|could) we get (?:out|clear|away) (?:of|from) (?:(?:range|reach)(?: of)? ?)?(?:(?:that |their |field |french )*(?:gun|piece|cannon|field-piece|fieldpiece))?$|^(?:get|take|bring|move) (?:her|us|ship) out of (?:range|reach)(?: of .*(?:gun|piece|cannon))?$/, "what now"],
  [new RegExp(`^what (?:bearing|compass bearing)(?: (?:is|has|on|does))? ${LAND_MARK}(?: (?:on|at|have|bear|now|from (?:here|us)))*$`), (_, a) => `take a bearing of the ${a}`],
  [/^how long (?:(?:till|until|before|for) (?:we|she|us)(?: (?:are|is|get|reach|make|come|arrive|to reach|to get))?(?: (?:at|to))?|(?:will|would) it (?:take|be)(?: us| her)? (?:to|till|until|before)(?: (?:we|she))?(?: (?:reach|get|make|are|is|come|sail))?(?: (?:to|at))?|to (?:reach|get to|make)|is it to) entry$|^(?:when|how soon) (?:will|shall|do|can) (?:we|she) (?:be at|reach|get to|make|arrive at) entry$/, "how do we get to the entry"],
  [/^bring (?:her|us|ship) to(?: an)? anchor (?:in|in to) pool$|^(?:come|bring up) to anchor in pool$|^(?:anchor|moor) (?:her|us|ship) in pool$/, "anchor in the pool"],
  [new RegExp(`^send ${BOAT}(?: (?:back|in|again|over|ashore|out|once more|1 more time))+ for (?:more |rest of |rest |some more )?soldiers$`), (_, b) => `send the ${boatNamed(b!)} for the soldiers`],
  [new RegExp(`^send ${BOAT}(?: (?:back|in|again|over|ashore|out))* for (?:soldiers and (?:wounded|hurt)|(?:wounded|hurt)(?: men)? and (?:soldiers|rest|others))$`), (_, b) => `send the ${boatNamed(b!)} for the soldiers`],
  [/^when (?:does|will) (?:water|tide) (?:leave|be off|go off|go from|run off|drop below|fail (?:on|at)) bar$|^when (?:does|will|is) (?:there )?(?:be )?no (?:more )?water (?:on|over) bar$|^how long (?:have|do) we (?:have |got |left )*(?:till|until|before) bar (?:shuts|closes|is shut|dries)$/, "when does the bar shut"],
  [/^(?:stand|steer|go|sail|come|head|run)(?: (?:her|on))? in(?: now)?,? (?:keeping|with|and keep|holding) .*(?:rock|mill|marks).*(?:rock|mill|in line|in 1|together|marks).*$/, "take her in"],
  [/^(?:are|is) (?:we|i|she|am i) (?:on marks|lined up|in line|left of line|right of line|off line|on line|east of line|west of line)$|^am i on line$|^how far off line are we$|^which side of (?:line|marks) are we$|^(?:what|where) are marks$|^which marks$|^(?:can|do) (?:you|we) see marks$|^(?:show|tell|call)(?: me)? marks$|^what marks (?:do|should) (?:i|we) (?:steer by|follow|use)$|^have you got marks$|^point out marks$|^are (?:2 )?lights in line$|^do you have marks$|^(?:find|look for) marks$/, "are we on the line"],
  [/^(?:can|when can|could|may) we (?:get over|cross|go over|pass) bar(?: (?:now|yet))?$|^when can we go in$|^how long (?:before|until|till) we can (?:go in|cross)$|^is it time to (?:go in|leave|go)$|^is there (?:still )?(?:enough )?water (?:to (?:go in|get in|get out|go out|cross)|on bar)$|^(?:what's|what is) depth (?:on|over|at) bar$|^when (?:will|does|is) bar (?:dry|be dry|dries)$|^(?:how long will there|will there) be (?:enough )?water (?:on bar|to get out)$|^how long can we stay$|^(?:until|till) when can we stay$|^when (?:must|do|should) we (?:have to )?(?:go|leave|get out)$|^is it too late(?: to (?:get out|leave|go|go out))?$|^when is it too late$|^(?:is there still|have we|do we (?:still )?have|have we still) time(?: for (?:another|1 more) (?:trip|load))?$|^how (?:long|much time) (?:have we(?: got)?|do we have|is left)(?: before tide goes out)?$|^are we (?:too )?late$|^when is last of water$/, "is there enough water on the bar"],
  // A newcomer's questions on the whole mission's play (docs/review/mission-2-night-of-the-28th.md).
  [/^how long (?:before|until|till) (?:there(?: is|'s| will be) (?:enough )?water (?:on|over) bar|tide serves|we have (?:enough )?water(?: (?:on|over) bar)?)$|^when (?:does|will) tide serve$/, "is there enough water on the bar"],
  [/^(?:which|how) are marks$/, "are we on the line"],
  [/^why are we (?:aground|stuck|on sand)$|^what(?: is|'s) holding (?:her|us)$|^what are we (?:stuck|aground) on$/, "are we aground"],
  [/^how do (?:we|i) (?:get in|go in|(?:take|bring|get) her in)$/, "what would you advise"],
  [/^where(?: is|'s) (?:entrance|channel|way in)$|^(?:look for|find) (?:entry|entrance)$/, "where is the entry"],
  [/^(?:when|where) (?:do|should|must) (?:we|i) (?:tack|go about)$|^(?:can|will) we (?:make|reach|fetch) entry(?: on this tack)?$/, "how do we get to the entry"],
  [/^which way is pool$|^are we in pool$|^is this pool$/, "where is the pool"],
  [/^are we (?:in channel|over bar|past bar)$|^have we (?:crossed|passed) bar$|^is this entry$/, "are we at the entry"],
  [/^(?:go|steer|head|make|sail|run|turn|work up|beat up) (?:to|for|in to) (?:entrance|channel|way in)$|^(?:turn|work up|tack|go about) (?:for|to) entry$/, "make for the entry"],
  [/^(?:which way|what course|how)(?: is it)? (?:to|for) (?:entry|entrance)$|^give me a course (?:for|to) entry$/, "how do we get to the entry"],
  [/^(?:go|run|turn|sail|head) (?:to|for|up to) pool$|^(?:run|stand) (?:in|up) to pool$/, "take her into the pool"],
  [/^(?:where(?: is|'s)|is that|(?:can|do) (?:you|we|i) see) (.*(?:spire|tree|rock|tower|mill))$|^(?:show me|point out|point (?:me |us )?(?:to|towards?|at)|how bears|(?:in )?(?:what|which) direction(?: is|'s)|find|look for|look at|which is|which 1 is) (.*(?:spire|tree|rock|tower|mill))$/, (_, a, b) => `take a bearing of the ${a || b}`],
  [/^tell me where (.*(?:spire|tree|rock|tower|mill)) (?:is|lies|bears)$|^(?:in )?(?:what|which) direction does (.*(?:spire|tree|rock|tower|mill)) (?:lie|bear)$/, (_, a, b) => `take a bearing of the ${a || b}`],
  [/^(?:let |have )pilot steer$|^(?:take|bring|get) (?:her|us) (?:in |up |through )?(?:in )?(?:by|over|through|up|down|on to|in to|on) (?:marks|bar|channel|line|bay|sands?)$|^take her through$|^(?:follow|steer (?:on|by)) (?:marks|line)(?: in)?$|^(?:go|run|sail|stand|turn|head|come) (?:in |up |straight in )?(?:in )?(?:by|over|through|up|in to) (?:marks|bar|channel|bay)$|^(?:enter|cross) (?:channel|bay|bar)$|^turn (?:her )?in$|^straight in$/, "take her in"],
  [/^(?:let |have |tell |ask )?(?:pilot|renouf) (?:to )?(?:take|bring|steer|guide|con) (?:her|us|ship|in)?(?: ?in)?$|^(?:do (?:what|as) pilot (?:says|tells you)|listen to pilot|trust pilot)$|^let pilot (?:steer|do it|have her)$|^give (?:pilot ship|ship to pilot)$|^pilot you have (?:her|ship)$/, (all) => (/\bship$/.test(all!) && /^(?:pilot|renouf)? ?take ship$/.test(all!) ? "take her in" : "take her in")],
  [/^(?:let |have |tell |ask )?(?:pilot|renouf) (?:to )?(?:take|bring|lead) (?:her|us|ship) out$|^follow (?:jolly boat|lights?|jolly boat's light|boat) out$|^(?:lead|show|light) (?:us|way) out$/, "stand out"],
  [/^ask pilot(?: (?:way|what to do|which way|what he thinks))?$|^(?:does pilot agree|is pilot sure|what does he (?:say|think))$|^pilot (?:which way|what (?:do you think|now|next))$|^(?:which way|what course|how)(?: (?:is|to|do we|do i|should i|should we|can we))* (?:out|go out|get out|leave|steer|go|now|get out of here|steer to get out|leave pool)$|^show me way out$|^what(?:'s| is) course out$|^what (?:do|should) (?:i|we) steer$|^what course (?:do|should|shall) (?:i|we) steer$|^give me (?:a |the )?course$/, "ask the pilot"],
  [/^is jolly boat (?:back|in place|ready|there)(?: yet)?$|^(?:can|do) (?:you|we) see jolly boat(?:'s light)?$|^is (?:her light|light on bar) (?:showing)?$|^is light on bar$|^can (?:you|we) see light on bar$/, "where is the jolly boat"],
  [/^(?:put|show|set) (?:a |1 )?(?:light|boat|lantern) on bar(?: with (?:a )?(?:light|lantern))?$|^(?:mark|light) bar(?: with (?:a )?(?:light|lantern))?$|^(?:send|put) pilot (?:to bar|ahead|in jolly boat|to bar in jolly boat)$/, "send the jolly boat to the bar with a lantern"],
  [/^(?:turn|swing|point|get|bring) (?:her|ship|us)(?: head)?(?: (?:round|around|turned round))?(?: to)?(?: (?:face|point))? ?(?:out|to sea|out to sea|to entrance|at entrance|at bar)$|^get her head round$|^turn her head$|^row her (?:round|out)$|^row ship out$/, "turn her head out"],
  [/^(?:use|out|get out|put out|man) oars$|^get oars out$/, "out sweeps"],
  [/^(?:wait|stay)(?: here)? (?:for|until|till) (?:last boat|they are all aboard|(?:they're|they are) all (?:off|aboard))$/, "wait for the boat"],
  [/^(?:anchor|come to an anchor|bring to|bring up|let go(?: anchor)?|drop anchor) (?:when|once|as soon as) (?:we are|we're|she is|she's|we get|we come) (?:in|into|in to|to) pool$/, "anchor in the pool"],
  [/^(?:stand|go|sail|run) (?:in|on|in to|into)(?: (?:to|for|towards?))? cove$/, "make for the cove"],
  [/^(?:1|another|1 last|a last|last)(?: more)? (?:boat|boatload|load|trip)(?: more)?(?: (?:and|then|and then) (?:we|we'll|we will) (?:go|leave|weigh|be off|be gone))?$/, "send the cutter for soldiers"],
  [/^(?:how many|where are) soldiers$/, "how many are left"],
  [/^are boats (?:back|in|aboard|alongside)(?: yet)?$/, "where are the boats"],
];

/** The line and the jolly boat followed: in with the passengers aboard, and out when they are landed. */
const LINE_KEPT = "(?:keep|stay|hold|get|turn|come|steer)(?: her| us)?(?: back)? (?:on|to|on to) (?:line|marks)|(?:keep|get) (?:marks|2 marks|lights|2 lights) in line|line up marks|follow (?:jolly boat|lights?|jolly boat's light|boat)";
/** The rock and the mill in one: they lead out of the channel as they lead into it, and which is meant goes by the way she is bound. */
const IN_ONE = /^(?:keep|hold|have|bring|get|steer|go|run|sail|stay)(?: (?:her|with|on|by|along))* (?:white )?(?:rock and (?:its |her )?mill|mill and (?:white )?rock|marks|two marks|2 marks)(?: (?:together|in line|in 1|lined up|in transit))$/;
const INWARD: readonly Row[] = [[new RegExp(`^(?:${LINE_KEPT}|follow (?:jolly boat|lights?|boat) in)$`), "take her in"], [IN_ONE, "take her in"]];
const OUTWARD: readonly Row[] = [[new RegExp(`^(?:${LINE_KEPT})$`), "stand out"], [IN_ONE, "stand out"]];

const ADVICE = "(?:is going|goes|is doing|doing)";
/** "Retrieve the shore party" (the user's play, 2026-12-26: asked whether to recall them or to take them off, with only one to be meant). */
const RETRIEVED = /^(?:retrieve|recover|(?:bring|get|fetch)(?= .*(?:back|off|aboard|board|home)$)|(?:bring|get|fetch) back|collect)(?: our)? (?:shore |landing |raiding )?party(?: (?:back|off|aboard|on board|home|again|from (?:shore|beach|cove)))*$/;
const RAID_ASHORE_ASKED: readonly Row[] = [
  [/^(?:call|break) (?:it |attack |raid )?off(?: (?:attack|raid|men))?$|^(?:give up|abandon|stop)(?: (?:it|attack|raid))$|^recall(?: (?:raid|everyone|everybody))?$|^(?:signal|sound|order|make|give|show)(?: a)? (?:retreat|recall|withdrawal)(?: light)?$|^fire (?:a|the|recall) gun to (?:recall|call back) them$|^call (?:party|men)$/, "recall the party"],
  [new RegExp(`^(?:tell|signal|order|have) ${PARTY} (?:to )?(?:come|withdraw|fall back|retreat|return|stop|get)(?: ${BACK})*$`), "recall the party"],
  [new RegExp(`^how (?:${ADVICE} )?(?:is|are|goes) ?(?:it|raid|attack|${PARTY})(?: (?:going|doing|getting on|ashore|now))*$|^how goes (?:raid|attack|it)(?: ashore)?$`), "how is the party"],
  [/^where(?: is|'s| has| did) (?:our )?(?:boat|cutter)(?: (?:gone|got to|go|now))*$|^is (?:boat|cutter) (?:back|safe|coming|coming back|in sight|on beach)(?: (?:yet|now))*$/, "how is the party"],
  [new RegExp(`^(?:have|did|has|do) (?:they|we|party|men) (?:taken?|got|get|won?|win|spiked?|destroyed|reached?|landed|carried|blown up)(?: (?:it|there|battery|fort|guns|yet|up))*$|^any (?:news|word|sign)(?: (?:of|from) ${PARTY})?$|^what(?:'s| is) news$|^did it work$|^what (?:has )?happened(?: ashore)?$|^what was that(?: (?:noise|firing|explosion|light|musketry))?$|^who is firing$|^is that (?:firing|musketry)$|^have (?:they|${PARTY}) been (?:seen|heard|caught)$|^where (?:is|are) (?:they|${PARTY})(?: now)?$|^(?:is|are) (?:they|${PARTY}) (?:there|ashore|back|safe|fighting|coming back|coming|at battery|in boats?|all right)(?: yet)?$|^what (?:is|are) (?:they|${PARTY}) doing$|^what is (?:happening|going on)(?: (?:ashore|at battery))?$|^(?:how far have they got|are guns spiked|when will they (?:attack|be back)|how long (?:will they be|until they are back))$`), "how is the party"],
  [new RegExp(`^wait (?:for|until|till) (?:they are back|they come back|${PARTY}(?: to come back)?|boats)$`), "wait for the boat"],
];
const RAID_BEGUN: readonly Row[] = [
  // How she is to get there, and what he is advised (the raid played on the page, 2026-12-30): the first lieutenant's next step.
  [/^how (?:do|can|should|shall|will|are) (?:i|we|she|you) (?:going to |to )?(?:get|go|sail|come|stand|approach|begin|start)(?: (?:her|us))?(?: (?:to|there|in|into|near|closer|ashore|this|raid|it|cape|cove|strand|battery|under|below|town))*$/, "what now"],
  [/^what (?:do|would|did) you (?:propose|suggest|think|recommend|say)(?: (?:we do|i do|to do|now|next|first|of it))*$|^what(?:'s| is) (?:plan|your plan|1st step|first step|proposal|your proposal)$|^what (?:should|shall|must|do) (?:i|we) (?:do )?(?:1st|first)(?: do)?$/, "what now"],
  [/^(?:take|bring|get|carry|put|sail)(?: (?:me|us|her|ship))? (?:in )?(?:to|into|near|towards?|toward|for|off) (cove|strand)(?: (?:under|below) (?:cape|town))?$/, (_, where) => `make for the ${where}`],
  [new RegExp(`^(${TAKEN}|${BROKEN}) (?:gun|battery) (?:on|at) (.+)$`), (_, verb, where) => (forWork(verb!) === "destroy" ? `land the party to destroy the battery on ${where}` : `storm the battery on ${where}`)],
  [new RegExp(`^${TAKEN} (?:them|point|those guns)${HOW}$|^(?:attack|storm|raid) at (?:night|dawn|once)$|^send (?:in )?${RAIDERS} to attack$|^get ${RAIDERS} ready(?: to land)?$|^(?:load|embark|arm) ${RAIDERS}(?: in to boats?)?$|^where (?:can|do|should|could) we land(?: (?:men|marines|party|them))?$|^how (?:can|do|should) we (?:land|attack)$`), "storm the battery"],
  [/^land (?:at|on|behind|below|near|by) (.+)$/, (_, where) => `land the party at the ${where} to take the battery`],
  [new RegExp(`^${TAKEN} (?:their |its |our )?${GUNS}${HOW}$|^(?:start|begin|prepare|plan|lead|make) (?:a )?(?:raid|attack|assault)$|^raid$|^attack from (?:land|behind)$|^(?:how do we|we should|let us|let's|i want to|we must) (?:${TAKEN}|get to) (?:${GUNS})$`), "storm the battery"],
  [new RegExp(`^${BROKEN} (?:their |its )?(?:${GUNS}|magazine)${HOW}$|^blow (?:battery|fort|guns|it|magazine)(?: up)?$|^put (?:battery|guns) out of action$`), "land the party to destroy the battery"],
];

/** Told by the pilot to lie off, or to stand off till there is water: said back to the master in either's words. */
const LIE_OFF = /^(?:fill and )?(?:stand|lie|keep) (?:(?:her|us) )?off(?: and on)?(?: again| for now| for a (?:while|bit))?(?: (?:from )?(?:entry|bar|sands?|bank|shoals?))?(?: (?:until|till)(?: .+)?| for (?:the )?(?:water|tide))?$/;
/** What is said after an order of why it is given, and is no part of it. */
const FOR_WHAT = /,? (?:and )?(?:be )?ready (?:to|for) (?:go(?:ing)? out|leave|leaving|weigh|sail|sailing|be off|get under way)$/;
const LEAD_IN = /^(?:let's|let us|i want to|i want you to|i'd like to|you may|you can|go ahead and|we'll|we will|now) /;
/** The coming back is in the errand: with "land them and come back" read as two orders, she was called back before she had landed them. */
const AND_BACK = / and (?:then )?(?:(?:come|get|row) (?:back|home)|return|(?:bring|fetch|get) (?:it|her|them|boat|cutter) (?:back|home))(?: again| to (?:ship|us))?$/;
const TAIL = / (?:now|at once|right now|right away|straight away|immediately|this minute|if you can|then|too|also|as well|instead|anyway|all the same)$/;

/** The lines a clause may be meant for that the lexicon has not read, the likeliest first: each is read in its turn, till one is an order. */
export function plainAfter(text: string, ctx: ParseContext): string[] {
  const said = plainWords(text);
  const out: string[] = [];
  const place = ctx.marks.find((m) => m.place && /^(?:the )?cove$/i.test(m.name)) ?? ctx.marks.find((m) => m.place);
  const look = (words: string) => {
    const tables: (readonly Row[])[] = [];
    if (ctx.raid === "ashore") tables.push(RAID_ASHORE_ASKED);
    if (ctx.raid === "ahead") tables.push(RAID_BEGUN);
    if (ctx.service) {
      const afloat = !!ctx.ours?.boats.length;
      if (ctx.marks.some((m) => m.place && m.id === "entry")) tables.push(ctx.outward ? OUTWARD : INWARD, CHANNEL, NIGHT);
      if (afloat) tables.push(BOAT_AWAY);
      else tables.push(HOISTED_OUT);
      if (ctx.service === "take-off") tables.push(FETCHED);
      // A boat away is called back by it; one that lies in the water at our side is not (2026-12-30: "call off the landing", as he had told the captain to say it, was answered that the cutter was alongside).
      const away = afloat && !(ctx.service === "land" && ctx.boatsIn);
      if (away) tables.push(PUT_OFF.map(([re]) => [re, "recall the cutter"] as const));
      else if (ctx.service === "land") tables.push(PUT_OFF);
      // With no boat away "bring them back" is no recall; the words that can mean nothing else are.
      tables.push(afloat ? RECALLED : RECALLED.slice(0, -2));
      if (ctx.service === "land") tables.push(LANDED);
      tables.push(SENT);
      if (afloat || ctx.jollyOut) tables.push(BOATS_NEWS);
      tables.push(HER_NEWS, COAST);
    }
    // Men at a raid are recalled, and people waiting on a beach are fetched; put ashore from a boat that is still away, they come back with her.
    tables.push([[RETRIEVED, ctx.raid || !ctx.service || (ctx.service === "land" && ctx.ours?.boats.length) ? "recall the party" : "take off the shore party"]]);
    tables.push(ANYWHERE);
    for (const t of tables) {
      const line = rowOf(t, words);
      // A light shown when the boat's lights have meanings is a signal to her, and is said by its number.
      if (!line || out.includes(line)) continue;
      if (line.includes("@place")) { if (place) out.push(line.replace("@place", place.name)); continue; }
      out.push(line);
    }
  };
  look(said);
  let bare = said.replace(FOR_WHAT, "").replace(/^(?:pilot|renouf) /, "").replace(LEAD_IN, "").replace(TAIL, "");
  if (ctx.service) bare = bare.replace(/ again$/, "");
  if (bare !== said && bare) { out.push(bare); look(bare); }
  return out;
}

/** "Every boat", "all three of our boats": all boats, which the rows below are written with. */
const EVERY_BOAT = /\b(?:every|each)(?: (?:1|one))?(?: of)?(?: (?:our|her))?(?: (?:3|three))? boats?\b|\ball(?: (?:of|our|her|3|three))+ boats\b|\b(?:our |her )?(?:3|three) boats\b/g;
/** The boats together: the orders given to "the boats", "both boats" or "all the boats", to be given each. */
const TOGETHER: readonly (readonly [RegExp, string])[] = [
  [/^(?:recall|call back|call in|bring back) (?:both |all |our )*boats$|^(?:call|bring|get|order|signal) (?:both |all |our )*boats (?:back|home|off|in|aboard|alongside)$/, "recall"],
  // Those in the boats, and nobody on the beach (the lead, 2026-12-30).
  [/^(?:get|bring|call|order|have|want) (?:everybody|everyone|all hands|all our people)(?: (?:in|on board|aboard|to ship))* (?:back|home)(?: (?:in|on board|aboard|to ship|here|now|at once))*$/, "recall"],
  [/^(?:haul|bring|pull|get) up (?:both |all |our )*boats(?: alongside)?$|^(?:haul|bring|pull|get) (?:both |all |our )*boats (?:up|up alongside)$|^haul (?:both |all |our )*boats in$/, "haul up"],
  [/^(?:have|keep|tell|let|order) (?:both |all |our )*boats (?:to )?(?:(?:wait|lie|stay|stand by|come and lie) )?(?:here|alongside)$/, "recall"],
  [/^(?:hoist|get|take) in (?:both |all |our )*boats$|^hoist (?:both |all |our )*boats (?:in|up|aboard)$|^(?:stow|secure) (?:both |all |our )*boats$/, "hoist in"],
  [/^(?:hoist|get|put|swing) out (?:both |all |our )*boats$|^(?:hoist|get|put|swing) (?:both |all |our )*boats (?:out|over|in to water|in water)$|^(?:lower|launch) (?:both |all |our )*boats$/, "hoist out"],
  // "Ready the cutter and jolly boat" in one word for the two (the user's UAT, 2026-12-29), in any level.
  [/^(?:ready|prepare|clear away|make ready|get ready) (?:both |all |our )*boats$|^(?:clear|get|make|have) (?:both |all |our )*boats (?:made |got )?(?:ready|away|cleared away|cleared)(?: (?:for|to be|to) (?:hoisting|hoisted|hoist|lowering|lowered|lower|swinging|going|launching)(?: out)?)?$/, "clear away"],
  // Out of the ship and astern on their painters, or astern from where they lie (T289).
  [/^(?:tow|veer) (?:both |all |our )*boats(?: astern| behind| behind us| astern of us)?$|^(?:take|put|get|have) (?:both |all |our )*boats (?:in tow|towed|astern|towing)(?: astern| behind us)?$|^(?:hoist|get|put|swing|lower|launch|have) (?:out )?(?:both |all |our )*boats(?: (?:out|over|over side|down|in water|in to water))*(?: and| to)? (?:tow|veer|towed|be towed|veered)(?: (?:them|all))*(?: (?:astern|behind|behind us|astern of us))?$/, "tow"],
];
const BOATS_FOR = new RegExp(`^send (?:both |all |our |in )*boats (?:(?:in|ashore|back|again|out) )*(?:for|to (?:get|fetch|bring off|bring back|take off|collect|pick up)) (?:all (?:of )?)?${MORE}(?: (?:off|back|aboard|up))*$`);
/** Every boat for the soldiers, before they are down as after; and the launch with another, by name. */
const MEN_THERE = "(?:our )?(?:soldiers|royalists|frenchmen|men)(?: (?:off|back|aboard|on beach))*";
const FOR_SOLDIERS = new RegExp(`^(?:(?:send|put|get|use) )?all boats (?:(?:in|ashore|back|again|out|on|go|to) )*(?:for|to (?:get|fetch|bring off|bring back|take off|collect|pick up)|after) ${MEN_THERE}$|^(?:bring off|fetch|get|take off) ${MEN_THERE} (?:with|in|using) all boats$`);
const ONE = "(?:launch|cutter|jolly boat)", NAMED_FOR = new RegExp(`^(?:(?:send|put|get|use) )?((?:${ONE} (?:and )?)*launch(?: (?:and )?${ONE})*) (?:(?:in|ashore|back|again|out|to work) )*(?:for|to (?:get|fetch|bring off|bring back|take off|collect|pick up)) ${MEN_THERE}$`);
/** "Send all the boats", bare, or "in". */
const ALL_IN = /^(?:send (?:in )?all boats|(?:send|have|get|order|let) all boats(?: (?:go|in|ashore|to|at|beach|cove|shore|now|again|back))+)$/;
/** "Send the boats", with no number said: bare, or in; for the soldiers; and in again, which is for more of them. */
const THE_BOATS_IN = /^send (?:in )?(?:our )?boats(?: (?:in|ashore|in again|again|to beach|in to beach))?$/, THE_BOATS_FOR = /^send (?:in )?(?:our )?boats(?: in| ashore)? (?:for|to (?:fetch|bring off|take off)) (soldiers|royalists)$/;
const THE_BOATS_AGAIN = /^send (?:our )?boats (?:back )?(?:in|ashore|back)(?: again| once again| 1 more time| for more| for another load)+$/;
const PULLING = ["first-cutter", "jolly-boat"];
/** All that she has, the launch last: she takes longest to get out. */
const EVERY = [...PULLING, "launch"];

/** "Recall both boats", "hoist the boats out", "send the boats for the rest": the order once for each boat it can mean (those afloat, for a boat called back or hoisted in); null for any other line. */
export function boatsEach(clause: string, ctx: ParseContext): string[] | null {
  const said = plainWords(clause).replace(EVERY_BOAT, "all boats"), all = /\ball boats\b/.test(said), has = ctx.carries ?? EVERY, hers = EVERY.some((id) => has.includes(id)) ? EVERY.filter((id) => has.includes(id)) : PULLING;
  const name = (id: string) => (id === "jolly-boat" ? "jolly boat" : id === "launch" ? "launch" : "cutter");
  const sendIn = (id: string) => (id === "launch" ? "send the launch in" : `send the ${name(id)}`); // "launch" alone is a word for putting a boat in the water
  // "The boats", with no number said: the launch with them when she lies ready for it. On the booms she is left there, and he offers her once (launch-offer.ts).
  const some = ctx.launchReady ? (ctx.berths ? EVERY : ["launch", ...PULLING]) : PULLING, channel = ctx.marks.some((m) => m.place && m.id === "entry"), men = THE_BOATS_FOR.exec(said);
  if (men || (ctx.service && channel && THE_BOATS_AGAIN.test(said) && !THE_BOATS_IN.test(said))) return some.map((id) => `send the ${name(id)} for the ${men?.[1] ?? "soldiers"}`);
  if (THE_BOATS_IN.test(said) && ctx.service && !ctx.raid) return some.map(sendIn); // off a battery they carry the party: the raid's own words
  // The launch first if she is in the water: under way she leaves the one place at the side to the cutter, if she lies there.
  const sends = !all || !hers.includes("launch") ? PULLING : ctx.ours?.boats.includes("launch") && !ctx.berths ? ["launch", ...PULLING] : hers;
  if (all && ctx.soldiers && FOR_SOLDIERS.test(said)) return sends.map((id) => `send the ${name(id)} for the soldiers`);
  const named = ctx.soldiers ? NAMED_FOR.exec(said) : null;
  if (named) return (ctx.ours?.boats.includes("launch") && !ctx.berths ? ["launch", ...PULLING] : EVERY).filter((id) => named[1]!.includes(name(id))).map((id) => `send the ${name(id)} for the soldiers`);
  if (ctx.service === "take-off" && BOATS_FOR.test(said)) return (all || /\b(?:both|2)\b/.test(said) ? sends : some).map((id) => `send the ${name(id)} for them`);
  // Bare, with the four out of the ship, it is for the soldiers; before that, or with none to fetch, it is in to the beach.
  if (ALL_IN.test(said) && ctx.service && !ctx.raid) return sends.map(ctx.soldiers && ctx.service === "take-off" && /boats$/.test(said) ? (id) => `send the ${name(id)} for the soldiers` : sendIn);
  const verb = TOGETHER.find(([re]) => re.test(said))?.[1];
  if (!verb) return null;
  // Recalled together, the jolly boat with them: the cutter was called back alone, and the other went on for the soldiers (T284).
  const afloat = EVERY.filter((id) => ctx.ours?.boats.includes(id) || (id === "jolly-boat" && ctx.jollyOut));
  // Readied, and with none of them in the water stood down again: the two of them.
  if (verb === "clear away") return (all ? hers : PULLING).map((id) => `clear away the ${name(id)}`);
  if (!afloat.length && /^(?:stow|secure) /.test(said)) return PULLING.map((id) => `secure the ${name(id)}`);
  if (verb === "tow") return (/\bboth\b/.test(said) ? PULLING : hers).map((id) => `tow the ${name(id)}`);
  // Every one of them out, and she not at anchor: the cutter to lie alongside, and the others astern of her on their painters, for there is one place at the side.
  if (verb === "hoist out" && all && hers.length > 1 && ctx.berths) return hers.map((id) => `hoist out the ${name(id)}`);
  if (verb === "hoist out" && all && hers.length > 1) return hers.map((id, i) => (i ? `hoist out the ${name(id)} and tow her astern` : `hoist out the ${name(id)}`));
  if (!ctx.service && afloat.length < 2) return null;
  // The jolly boat is wanted besides the cutter only where there is work for both (the men on the pilot's beach).
  // Or where he says both (a newcomer's play, 2026-12-28: the cutter's order was answered, and nothing said of the other).
  const which = verb === "hoist out" ? (ctx.service === "take-off" || /\bboth\b/.test(said) ? PULLING : PULLING.slice(0, 1)) : afloat.length ? afloat : PULLING.slice(0, 1);
  // In the pilot's channel under way there is one place at the side: what a yes to the first lieutenant's own offer does (boats-ready.ts; T280, the user, 2026-12-29).
  if (verb === "hoist out" && which.length > 1 && !ctx.berths && ctx.marks.some((m) => m.place && m.id === "spire")) return ["hoist out the jolly boat and tow her astern", "hoist out the cutter"];
  return which.map((id) => `${verb} the ${name(id)}`);
}
