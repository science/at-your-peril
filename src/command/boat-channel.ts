/**
 * What a captain asks on a night when the ship lies outside the sands and the boat goes in by the channel (docs/design/the-pilots-channel.md, "The pickup
 * in the same bay"): whether the ship herself can go in, and an order to take her in, which the master answers alike; the hours of the
 * boat's water, and how she finds her way. Each reads the whole clause, as the normaliser leaves it.
 */
import type { Intent } from "../orders/directive.ts";

const PLACE = "(?:channel|bar|pool|sands?)";
const MAY = "(?:(?:can|could|may|might|shall|should|will|would|must) )";
const SHIP = "(?:we|you|i|she|her|us|(?:the )?ship|(?:the )?sloop)";

const SHIP_IN = [
  new RegExp(`^(?:${MAY}${SHIP} )?(?:please )?(?:take|bring|get|go|sail|stand|run|enter|make|steer|head|work|cross|pass)(?: ${SHIP})?(?: (?:in|up|down|on|right|herself))*(?: (?:to|into|by|through|over|for|along|across|inside))*(?: (?:the|pilot's|pilots))* ${PLACE}$`),
  new RegExp(`^${MAY}(?:(?:the )?ship|(?:the )?sloop|she|we) (?:herself |ourselves )?(?:go|get|come|be taken) in(?: (?:too|herself|as well|with (?:the )?(?:boat|cutter)|tonight|now))*$`),
  new RegExp(`^(?:is there|will there be|have we|do we have) (?:enough |any )?(?:water|depth)(?: enough)? (?:for (?:us|her|the ship|ship|the sloop|sloop)(?: (?:on|over|in) (?:the )?${PLACE})?|(?:on|over) (?:the )?bar)$`),
  /^why (?:can't|can not|cannot|may|don't|do not)(?: (?:we|she|the ship|ship))(?: not)? go in$|^why not (?:take|bring) (?:her|the ship|ship) in$/,
];

const BOAT = "(?:(?:the |our )?(?:boat|cutter)|she|mr lisle|he)";
const BOAT_WATER = [
  /^(?:when|what time|how long)(?: \S+){0,4} (?:the )?bar(?: (?:shut|close|open|closed|dry|passable|clear))?$|^(?:when|how long) (?:can|will|must|should) (?:the |our )?(?:boat|cutter)(?! be (?:back|gone|away|here|alongside)\b)(?: \S+){0,6}$/,
  /^(?:what about|how about|tell me (?:about|of)|and) (?:the )?tides?$|^(?:will|does|do) (?:the )?tide serve(?: (?:us|the boat|the cutter))?$/,
  new RegExp(`^how (?:will|does|do|can|shall|is) ${BOAT}(?: to)? (?:find|know|see|keep(?: to| in)?|get|go|come|steer)(?: \\S+){0,6}$`),
  new RegExp(`^(?:will|does|has|is|can) (?:there )?(?:be )?(?:${BOAT} )?(?:have |find |got )?(?:enough |any )?water(?: enough)?(?: (?:for|under|in|on|over)(?: (?:the |our )?(?:boat|cutter|her|channel|bar))*)*$`),
];

const ROYALISTS = /^(?:how many|have we(?: got)?(?: any)?|are there(?: any)?|where are|what of|what about)(?: of)? (?:the |these |our )?(?:royalists?(?: soldiers| men)?|soldiers|bretons)(?: (?:are|have|do|there|we|got|left|aboard|on board|with us|now))*$/;

/** The question, or the order that is no more than one; null when it is none of these. */
export function readBoatChannel(said: string): Intent | null {
  if (ROYALISTS.test(said)) return { kind: "ask", about: "party", of: "royalists" };
  if (BOAT_WATER.some((f) => f.test(said))) return { kind: "ask", about: "tide", of: "boat" };
  if (SHIP_IN.some((f) => f.test(said))) return { kind: "ask", about: "how-close" };
  return null;
}
