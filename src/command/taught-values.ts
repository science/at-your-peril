/**
 * The values of the orders taught to Jev at the re-record of 2026-12-28 (docs/review/rerecord-queue.md), read from the words once he has named the order. The
 * lexicon's own reading of the whole line comes first, as for the rest (deck-lexicon.ts); what the words do not say is asked, and never guessed.
 */
import { GOES_AHEAD } from "./guide-words.ts";
import type { DeckIntent, Intent } from "../orders/directive.ts";
import { parseCourse } from "./compass.ts";
import type { ParseContext } from "./context.ts";
import { lexedAs, MARK_WORDS, QUIET } from "./deck-lexicon.ts";
import { findPlaceAsked } from "./lexicon.ts";

type Of<K extends Intent["kind"]> = Extract<Intent, { kind: K }>;
type Asked = { ask: string };

const inChannel = (ctx: ParseContext) => ctx.marks.some((m) => m.place && m.id === "entry");

/** The places of the orders named among the words, in the order they are said: by the last word of the name ("the tree"), or what a player may call it. */
function placesIn(clause: string, ctx: ParseContext): string[] {
  const found: { id: string; at: number }[] = [];
  for (const m of ctx.marks.filter((x) => x.place)) {
    const last = m.name.toLowerCase().split(" ").at(-1)!, words = [last, ...Object.keys(MARK_WORDS).filter((w) => MARK_WORDS[w] === last)];
    const at = clause.search(new RegExp(`\\b(?:${words.join("|")})\\b`));
    if (at >= 0) found.push({ id: m.id, at });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.id);
}

/** A latitude and a longitude among the words, as the lexicon's own frames take them after "at". */
const POSITION = /\b\d{1,2} (?:degrees )?\d{1,2}(?:\.\d+)?(?: minutes)? (?:n|north) \d{1,3} (?:degrees )?\d{1,2}(?:\.\d+)?(?: minutes)? (?:w|west|e|east)\b/;

/** The bar, the pool and the jolly boat in the pilot's channel: his to answer, whatever kind of question Jev takes it for. */
export function pilotsOwn(clause: string, ctx: ParseContext): Of<"measure"> | null {
  if (!inChannel(ctx)) return null;
  return /\bbar\b/.test(clause) ? { kind: "measure", what: /\b(?:where|which way|cross)\b/.test(clause) ? "bar-place" : "bar" } : /\bpool\b/.test(clause) ? { kind: "measure", what: "pool" } : /\bjolly boat\b/.test(clause) ? { kind: "measure", what: "jolly-boat" } : null;
}

/** To be told of a thing as it happens. */
const TELL_ME = /\b(?:tell me|let me know|sing out|call out|shout|give me a (?:shout|call)|say|warn me)\b.*\b(?:when|as|once|the moment|soon)\b/;

/** The marks on the land measured: a bearing, the angle between two, either waited for, or how the two of the line stand. */
export function measureValues(verb: "take_bearing" | "measure_angle" | "wait_for_angle" | "ask_marks", clause: string, ctx: ParseContext): Intent | Asked {
  const lexed = lexedAs("measure", clause, ctx);
  if (lexed) return lexed;
  // "Give me a shout as the two marks line up": told when they are in one, and no bearing of either (2026-12-31).
  const inOne = /\b(?:in (?:one|1|line)|(?:line|lines|lined|lining) up|1 behind the other)\b/.test(clause);
  if (verb === "ask_marks") return inOne && TELL_ME.test(clause) ? { kind: "measure", what: "wait" } : { kind: "measure", what: "line" };
  if (verb === "wait_for_angle" && inOne && !/\d+ degrees\b/.test(clause)) return { kind: "measure", what: "wait" };
  const [of, and] = placesIn(clause, ctx);
  if (verb === "take_bearing") {
    if (of) return { kind: "measure", what: "bearing", of };
    const place = findPlaceAsked(clause, ctx);
    return place ? { kind: "ask", about: "bearing", of: place } : { ask: "A bearing of what, sir?" };
  }
  if (verb === "measure_angle") return of && and ? { kind: "measure", what: "angle", of, and } : { ask: "The angle between which two marks, sir?" };
  const deg = /\b(\d+(?:\.\d+)?)(?: degrees?)?(?: apart)?$/.exec(clause)?.[1], bears = /\b(?:bears?|bearing|is at|comes? to|gets? to) (.+)$/.exec(clause), on = bears ? parseCourse(bears[1]!) : null;
  if (of && and && deg) return { kind: "measure", what: "wait", of, and, deg: Number(deg) };
  if (of && !and && on !== null) return { kind: "measure", what: "wait", of, deg: on };
  return { ask: "When which marks come to what, sir?" };
}

/** The way in laid off on the chart: how it is done asked, a place marked where the captain puts it, or the master's to do. */
export function layOffValues(clause: string, ctx: ParseContext): Intent | Asked {
  const lexed = lexedAs("lay-off", clause, ctx);
  if (lexed) return lexed;
  const said = /\b(?:sand ?)?bar\b/.test(clause) ? "bar" as const : /\bpool\b/.test(clause) ? "pool" as const : /\bline\b/.test(clause) ? "line" as const : /\bwhole (?:way|channel)\b|\bway in\b/.test(clause) ? "way" as const : undefined;
  // Only the entry is laid off where there is no channel of the pilot's.
  const part = said && ctx.marks.some((m) => m.place && m.id === "spire") ? { part: said } : {};
  if (/\bhow\b|\bteach\b/.test(clause)) return { kind: "lay-off", what: "how", ...part };
  const at = POSITION.exec(clause)?.[0], marked = at ? lexedAs("lay-off", `mark the ${said === "pool" ? "pool" : "entry"} at ${at}`, ctx) : null;
  return marked ?? { kind: "lay-off", what: "master", ...part };
}

/** A place of the captain's own marked: at a position, so far from a place named, or where she is; never where she is when another place is spoken of. */
export function waypointValues(clause: string, ctx: ParseContext): Intent | Asked {
  const lexed = lexedAs("waypoint", clause, ctx);
  if (lexed) return lexed;
  const name = / (?:called|named|(?:and )?(?:call|name|label) it) (.+)$/.exec(clause), named = name ? { name: name[1]! } : {}, rest = name ? clause.slice(0, name.index) : clause;
  if (/\bwaypoint (?:[a-z]|\d{1,2})\b/.test(rest)) return { ask: "Which waypoint, sir, and what is it to be called?" };
  // "Where we go about on to the larboard tack": only with the tack named, or it is a mark and no more.
  const about = /\b(?:go(?:ing)? about|tack)\b.*\b(starboard|larboard|port)\b/.exec(rest)?.[1], tack = about ? { tack: about === "starboard" ? "starboard" as const : "larboard" as const } : {};
  const at = POSITION.exec(rest)?.[0] ?? /\b((?:a|an|half an?|\d+(?:\.\d+)?) (?:cables?|miles?) [a-z ]+ of .+)$/.exec(rest)?.[1];
  const marked = at ? lexedAs("waypoint", `mark a waypoint at ${at}`, ctx) : null;
  if (marked) return { ...marked, ...named, ...tack };
  return at || placesIn(rest, ctx).length ? { ask: "Where shall I mark it, sir? A latitude and longitude, or so far from a place." } : { kind: "waypoint", what: "mark", ...named, ...tack };
}

/** The jolly boat to lead the ship, or to lie as a mark. */
export function guideValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("guide", clause, ctx);
  if (lexed) return lexed;
  return { kind: "guide", want: GOES_AHEAD.test(clause) && !/\bbar\b/.test(clause) ? "lead" : "lie" };
}

/** What goes over the side. Neither can be undone: a count not said is left out, and with neither named, or both, the first lieutenant says what may go. */
export function lightenValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("lighten", clause, ctx);
  if (lexed) return lexed;
  const guns = /\b(?:guns?|carronades?)\b/.test(clause), water = /\b(?:water|casks?|butts?)\b/.test(clause), count = /\b(\d+) (?:(?:of|the|our|her|more) )*(?:guns?|carronades?)\b/.exec(clause)?.[1];
  if (guns === water) return { kind: "lighten" };
  return water ? { kind: "lighten", what: "water" } : { kind: "lighten", what: "guns", ...(count ? { count: Number(count) } : {}) };
}

/** Her head called a few degrees to the east or the west, by how much the words make of it (as `callToHelm`, lexicon.ts). */
export function towardValues(clause: string): Intent | Asked {
  const east = /\beast/.test(clause), west = /\bwest/.test(clause);
  if (east === west) return { ask: "To the east, sir, or the west?" };
  const deg = /\b(?:little|touch|trifle|shade|slightly|bit|hair|whisker|nudge)\b/.test(clause) ? 3 : /\b(?:good deal|lot|much|well|far|further over|great deal)\b/.test(clause) ? 12 : 6;
  return { kind: "steer", course: { kind: "toward", side: east ? "east" : "west", deg } };
}

/** A boat recalled with nothing to be heard, or with a gun fired (T247). */
export function recallHow(clause: string): { quietly?: true; gun?: true } {
  if (QUIET.test(clause) || /\b(?:without|no) (?:(?:a|any|the) )?(?:guns?|noise|sound)\b|\bwithout (?:any(?:one|body)|them|being) hear/.test(clause)) return { quietly: true };
  return /\bguns?\b/.test(clause) && !/\bgun ?(?:ports?|crews?|brig|boat)\b/.test(clause) ? { gun: true } : {};
}
