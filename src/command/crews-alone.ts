/**
 * The boats sent with their crews alone, taken from the whole line (docs/design/the-pilots-channel.md, "The boats before the light"): "send both boats in, but keep our guests here",
 * "leave the French aboard and send the cutter", "both boats to the beach, crews only". Who is left in the ship may be said before the boats, after them or between, and two boats may be
 * named in one breath, so it is not read order by order. What is left when those words are taken out must be a boat sent in and nothing else: a word that is not of that is somebody else's order.
 *
 * To go in to meet our friends, or to see if they are there, is to go without the four, who go to be met. And a boat sent in and told in the same line to wait there is sent to wait.
 */
import type { ParseContext } from "./context.ts";

const FOUR = "(?:(?:our |these |those )?(?:french (?:(?:shore |landing )?party|passengers|guests|people|gentlemen)|(?:shore |landing )?party|4|french|passengers|guests|visitors|gentlemen|count(?: and (?:his |our )?(?:others|rest|company|friends|people|party))?)|them)";
const CREWS = "(?:(?:their|her|our|own|a|an|2|full) )*(?:crews?|sailors|seamen|oarsmen|rowers|hands)(?: and (?:(?:an|her|their) )?officers?)?";
const NOBODY = "(?:nobody|no one|noone|none|no passengers|without (?:anyone|anybody|any one|passengers))";
const LEFT_OUT: readonly RegExp[] = [
  new RegExp(`(?: |^)(?:(?:and|but|with) )*${NOBODY}(?: else)?(?: (?:in|aboard) (?:them|her|either))?(?: (?:but|except|besides|than|other than)(?: for)? ${CREWS})?(?= |$)`),
  new RegExp(`(?: |^)(?:(?:and|but) )*(?:without|minus|not with|but not|leaving|leave|keeping|keep|holding|hold)(?: (?:loading|taking|embarking))? ${FOUR}(?: (?:stay|staying|aboard|behind|here|on board|in ship|with us|for now|for present))*(?= |$)`),
  new RegExp(`(?: |^)(?:(?:and|but|while) )*${FOUR} (?:(?:to|will|can|are to|must|should|may) )*(?:stay|stays|remain|remains|wait|waits|staying)(?: (?:aboard|here|on board|behind|with us|in ship|for now|for present))+(?= |$)`),
  new RegExp(`(?: |^)(?:(?:and|but|with) )*(?:(?:only|just|nothing but) ${CREWS}(?: (?:only|alone))?|${CREWS} (?:only|alone|and (?:nobody|no one|nothing) else))(?= |$)`),
  /(?: |^)(?:empty|alone|by (?:herself|themselves|itself)|on (?:her|their|its) own)(?= |$)/,
];
const FRIENDS = "(?:(?:our|their|his|those|any) )*(?:friends|royalists|soldiers|frenchmen|chouans|(?:people|men) (?:ashore|on (?:beach|shore)))";
const MEETS = new RegExp(`(?: |^)(?:(?:to|and|go|then) )*(?:(?:meet|find|look for|search for|make contact with|get in touch with|speak to|speak with|hail|contact)(?: with)? ${FRIENDS}|see (?:if|whether) ${FRIENDS} (?:are|have|is))(?: (?:there|come|down|on beach|at (?:beach|cove)|on shore|waiting|ashore|yet))*(?= |$)`);

/** What a boat sent in may be told besides, and nothing else. */
const OF_IT = new Set(("send take launch pull row go goes going get have let order tell to in into ashore both of all our boat boats cutter jolly launch now at once beach cove shore and then for soldiers royalists men frenchmen "
  + "is are away off shove over down early ahead lie lies wait waits there till until they come fetch bring will can shall should must her be with mr lisle straight again on").split(" "));
const BOTH = /\bboth\b|\bboats\b|\bcutter\b.*\bjolly\b|\bjolly\b.*\bcutter\b/, NAMED = /\b(?:boats?|cutter|jolly|lisle|both)\b|(?<=\S )launch\b/, PULLS = /\b(?:shove|pull|row)\b/;
/** All of them, or the launch by name: as a word for putting a boat in the water it begins the order. */
const EVERY = /\ball (?:of )?(?:our )?boats\b/, LAUNCHES = /(?<=\S )launch\b/;
/** The launch first if she is in the water, for she leaves the boat rope to the cutter; or else last, for she takes longest to get out. */
function boatsIn(said: string, ctx: ParseContext): string[] {
  const two = BOTH.test(said) ? ["cutter", "jolly boat"] : /\bjolly\b/.test(said) ? ["jolly boat"] : [/\bcutter\b/.test(said) ? "cutter" : "boat"], every = EVERY.test(said) && (ctx.carries ?? ["launch"]).includes("launch");
  // "The boats", with no number said: the launch with them when she lies ready for it.
  if (!every && ctx.launchReady && /\bboats\b/.test(said) && !/\b(?:both|2)\b/.test(said)) return ["launch", ...two];
  if (!every && !LAUNCHES.test(said)) return two;
  const rest = every ? ["cutter", "jolly boat"] : [...(/\bcutter\b/.test(said) ? ["cutter"] : []), ...(/\bjolly\b/.test(said) ? ["jolly boat"] : [])];
  return ctx.ours?.boats.includes("launch") ? ["launch", ...rest] : [...rest, "launch"];
}

const BOATS = "(?:(?:both|all|our|2|of) )*(?:boats|cutter and(?: our)? jolly boat|jolly boat and(?: our)? cutter|cutter|jolly boat|boat)|both";
const THERE = "(?:in|ashore|over|to|beach|shore|cove|now|there)";
const TO_WAIT = new RegExp(`^(?:send|take|row|pull|have|let|get|order) (?:in )?(${BOATS})(?: (?:go|pull|row))?(?: ${THERE})+ (?:and|then|and then) (?:have|let|tell|get|order|keep)? ?(?:her|them|it|him)? ?(?:to )?(?:wait|waiting|lie|lying|stay|stand by|stop)(?: (?:in|ashore|there|off|at|by|on|beach|shore|cove|for|soldiers|royalists|men|them|till|until|they|come|are|down|ready|to|it))*$`);
const WITH_BOTH = new RegExp("^(?:fetch|get|bring|take|collect|pick up)(?: off)? (?:our )?(?:soldiers|royalists|men)(?: (?:off|aboard|back|out))*(?: (?:from|off) (?:beach|cove|shore))? (?:with|in|using|by) (?:both|2)(?: of)?(?: our)?(?: boats)?$|^use both(?: of)?(?: our)?(?: boats)? (?:to|for) (?:fetch|get|bring|take|collect|bring off|take off)? ?(?:off )?(?:our )?(?:soldiers|royalists|men)(?: off)?$");

/** "Send both of them in again", "launch both boats for the beach": the bare order to each. */
const BOTH_IN = /^(?:send|get|have|order|let|take|row|launch) (?:both(?: of them)?|both(?: of)?(?: our)? boats|2 of them)(?: (?:go|for|in|ashore|off|away|now|again|back|to|at|on|beach|cove|shore))+$/;
/** One boat for the four and the other for the men, in a breath. */
const SHARED = new RegExp(`^(?:(?:have|let|tell|order|send) )?(cutter|jolly boat)(?: (?:to|is to|can|will|shall|with|for|in))* ?(?:take|takes|carry|land|fetch|bring off)? ?(?:our )?(${FOUR.replace("|them)", ")")}|soldiers|royalists|men)(?: (?:in|ashore|off))? (?:and|while|with) (?:have |let |send )?(cutter|jolly boat)(?: (?:to|is to|can|will|shall|for|in|goes))* ?(?:take|takes|carry|land|fetch|fetches|bring off|get)? ?(?:our )?(${FOUR.replace("|them)", ")")}|soldiers|royalists|men)(?: (?:in|ashore|off))?$`);
const errand = (boat: string, who: string): string => (/^(?:soldiers|royalists|men)$/.test(who) ? `send the ${boat} for the soldiers` : `land the passengers in the ${boat}`);

/** The line as the lexicon reads it, a boat at a time; null when it is none of these. */
export function crewsAlone(text: string, ctx: ParseContext): string[] | null {
  if (!ctx.soldiers || !ctx.marks.some((m) => m.place && m.id === "entry")) return null;
  const said = text.split(" ").filter((w) => w && w !== "the").join(" ").replace(/\binto\b/g, "in to");
  if (WITH_BOTH.test(said)) return ["send the cutter for the soldiers", "send the jolly boat for the soldiers"];
  if (BOTH_IN.test(said)) return ["send the cutter", "send the jolly boat"];
  const share = SHARED.exec(said);
  if (share && share[1] !== share[3]) return [errand(share[1]!, share[2]!), errand(share[3]!, share[4]!)];
  const wait = TO_WAIT.exec(said);
  if (wait) return boatsIn(wait[1]!, ctx).map((b) => `send the ${b} in to wait for the soldiers`);
  let rest = said, out = false;
  for (const re of [MEETS, ...LEFT_OUT]) { const cut = rest.replace(re, " ").trim(); if (cut !== rest) { rest = cut; out = true; } }
  if (!out || !rest || !(NAMED.test(rest) || PULLS.test(rest)) || !rest.split(/\s+/).every((w) => OF_IT.has(w))) return null;
  return boatsIn(rest, ctx).map((b) => `send the ${b} in without the passengers`);
}
