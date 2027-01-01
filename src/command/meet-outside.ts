/**
 * The captain's plan in his own words (docs/design/the-pilots-channel.md, "The smart way"): "weigh and go out while the boats fetch one more load, and meet them outside the bar".
 * It is taken apart into the orders it is made of, that of the meeting first, since the others are answered by it: they are not kept from going by the ship's tide.
 */
import type { ParseContext } from "./context.ts";

/** The order of the meeting, as it is handed on to be read. */
export const MEET_OUTSIDE = "meet us outside";

const THE = "(?:both of |both |all |our |the |those |these |2 )*";
const ONE = `${THE}(?:boats?|cutter|jolly boat|launch)`;
const BOATS = `(?:${ONE}(?: (?:and|&) ${ONE})?|both|them|they|she|her)`;
/** The boats told, by whatever means he names: the first lieutenant says how it can be done (the user, 2026-12-29: "signal the cutter and jolly boat to meet us in open water"). */
const TELL = "(?:(?:make|show) (?:a |the )?(?:signal|light) (?:to|for|toward)|signal(?: to)?|hail|call to|ask|have|tell|order|get|let)";
const TOLD = `(?:(?:and |then )*${TELL} ${BOATS} (?:know )?(?:that )?)?`;
const PLACE = "(?:the )?(?:(?:pilot's |pilots )?(?:bar|sands?|sandbanks?|banks|channel|entry|entrance|shoals|pool)|bay)";
const WATER = "(?:the )?(?:(?:deeper|deep|open) (?:water|sea)|offing|sea)";
const OUT = `(?:out(?: there)? )?(?:outside(?: of)?(?: ${PLACE})?|(?:beyond|clear of|past|off|over) ${PLACE}|(?:in|at|into) ${WATER})`;
const US = "(?:us|me|ship|the ship)";
const WE = "(?:(?:we'll|we will|we shall|i'll|i will|i shall|we can|ship will|the ship will|and|to|then) )*";
const MAY = "(?:(?:can|will|shall|should|are to|is to|must|may|to|be able to) )*";
const JOIN = `(?:(?:meet|join|rejoin|find|follow|come (?:out )?to) ${US} (?:${OUT}|out)|come out (?:after|to) ${US}|catch us up|catch up with us)`;
const MEETINGS: readonly RegExp[] = [
  new RegExp(`\\b${TOLD}${WE}(?:meet|collect|pick up|take up|recover|wait for)(?: up)?(?: with)? ${BOATS} ${OUT}`),
  new RegExp(`\\b${TOLD}${WE}pick ${BOATS} up ${OUT}`),
  new RegExp(`\\b(?:and |then )*${TELL} ${BOATS} (?:to )?${JOIN}`),
  new RegExp(`\\b(?:and |then )*(?:${BOATS}(?:'ll|'s|'re|'s got|has|have)? ${MAY}|and ${MAY})?${JOIN}`),
];

/** The rest of the line, order by order: the anchor, the ship going out, and the boats sent in again. */
const WEIGH = new RegExp(`^${WE}weigh(?: (?:the )?anchor)?(?: now| at once)?$`);
const GOES = new RegExp(`^${WE}(?:(?:take|get|bring|sail) (?:her|us|ship|the ship) (?:out|under way)|(?:go|head|stand|get|sail|move|run|make our way) out|get under way|leave)(?: (?:of|by|through|down|over|past))?(?: ${PLACE})?(?: now| at once)?$`);
const LOAD = "(?:1|another|a last|the last|last|a final|the final|1 last|1 final)(?: more)? (?:load|boatload|trip|run|lot|round)(?: (?:of|for) (?:the )?(?:them|men|soldiers|royalists))?";
const MEN = `(?:${LOAD}|(?:the |more |the rest of the )*(?:soldiers|royalists|men|them)|the rest|more)`;
const AGAIN = "(?: (?:back|in|again|out|off|ashore))*";
const SENDS = new RegExp(`^(?:(?:we'll |and )*(?:send|sending|have|get|let|tell|order) )?(${BOATS})(?: to)?(?: (?:go|goes|going|are|is))?${AGAIN}(?: (?:and|for|to))*(?: (?:fetch|fetches|get|bring off|bring|bringing|fetching|collect|make|do|pick up))?(?: ${MEN})?${AGAIN}$`);
/** "One more trip for both of them", and what is only the meeting said again: "tell them not to come back here", "not here". */
const EACH = new RegExp(`^${LOAD}(?: (?:for|from|by))? (?:each|both|both boats|both of them|the boats|them|each boat)$`);
const NOT_HERE = /^(?:(?:and|but|tell (?:them|both|both boats|the boats)|they're|they are) )*(?:not|don't|never)(?: to)?(?: (?:come|be|meet us|look for us))?(?: back)?(?: (?:here|in here|to the pool|in the pool))$/;
/** Which boats, as the order for them is read: named one by one, or both. */
const whom = (said: string): string => (/jolly.* cutter|cutter.* jolly/.test(said) ? "send both boats for soldiers" : /jolly/.test(said) ? "send the jolly boat for soldiers" : /cutter/.test(said) ? "send the cutter for soldiers" : /\bboat\b|\bher\b|\bshe\b/.test(said) ? "send the boat for soldiers" : /\b(?:both|2)\b/.test(said) ? "send both boats for soldiers" : "send the boats for soldiers");

/**
 * Asked and not ordered: "can the boats meet us outside?", "shall we have the launch meet us outside?". "Can you have them meet us?" asks it of an officer, and is the order. The guide gives
 * the first as a question by which nothing is done, and with the four ashore it was carried out (a night's play, 2027-01-01).
 */
const ASKED = /^(?:(?:and|but|so|then) )*(?:can|could|will|would|might|may|shall|should|is it possible|would it be possible|is there any way)\b(?! you\b)/;
const MAY_THEY = "can the boats meet us outside";

/** The orders in the line, with the meeting first; null where no meeting is spoken of. */
export function meetApart(text: string, ctx: ParseContext): string[] | null {
  const m = MEETINGS.map((re) => re.exec(text)).find((x) => x);
  const here = ctx.outward || ctx.marks.some((x) => x.place && x.id === "entry");
  if (m && here && ASKED.test(text)) return [MAY_THEY];
  if (!ctx.outward) {
    // In the pilot's channel, the passengers landed: nowhere else have the boats two places to come back to. Before that it is understood by itself, and answered as things stand.
    return m && m[0].trim() === text.trim() && here ? [MEET_OUTSIDE] : null;
  }
  const rest = m ? `${text.slice(0, m.index)} | ${text.slice(m.index + m[0].length)}` : text;
  const parts = rest.split(/\s*(?:\||\b(?:and then|then|and|while|whilst|so|but)\b|(?=\b(?:we'll|we will|i'll)\b))\s*/).map((p) => p.trim()).filter((p) => p && !/^(?:can|could|will|now)$/.test(p));
  const read = parts.filter((p) => !NOT_HERE.test(p)).map((p) => (EACH.test(p) ? whom("both") : WEIGH.test(p) ? "weigh anchor" : GOES.test(p) ? "go out" : SENDS.test(p) ? whom(p) : null)), goes = read.includes("go out") || read.includes("weigh anchor"), sends = read.some((r) => r?.startsWith("send"));
  // With no word of a meeting, the ship going out while the boats fetch a load is the same plan.
  if (!m && !(/\bwhile\b|\bwhilst\b/.test(text) && goes && sends && !read.includes(null))) return null;
  if (!read.includes(null)) return [MEET_OUTSIDE, ...read.filter((r): r is string => r!.startsWith("send")), ...(goes ? ["weigh anchor"] : [])];
  return [MEET_OUTSIDE, ...rest.split(/\s*(?:\||\b(?:and then|then)\b)\s*/).map((p) => p.trim().replace(/^(?:and|but|so) | (?:and|but|so)$/g, "")).filter((p) => p && p !== "and")];
}
