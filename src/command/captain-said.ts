/**
 * What a captain says back to an officer, taken apart (docs/review/mission-2-rehearsal.md): a yes with an order after it, "do that then" to what he has
 * just been advised, and the walk up on deck or below in his own words. The session carries out what is found; nothing is guessed here.
 */
import type { Speaker } from "../present/speaker.ts";
import { isRemark } from "./free-words.ts";
import { readPlainAsk } from "./plain-questions.ts";

const plain = (text: string) => text.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\b(?:sir|please|if you please|mr \w+)\b/g, " ").replace(/\s+/g, " ").trim();

const YES = "(?:yes|aye aye|aye|yes please|very well|by all means|certainly|of course|all right|alright|good|very good|do so|make it so)";
const DOES = new RegExp(`^(?:${YES} |right |ok |okay |well |then |and |let's |let us |we'll |i'll |you )*(?:do|follow|take)(?: just| exactly)? (that|it|so|this|(?:what|as|whatever) (he|you|they|renouf|(?:the )?pilot|(?:the )?master|(?:the )?first lieutenant)(?:'s|'d)? (?:says?|said|advises?|advised|suggests?|suggested|recommends?|recommended|tells? (?:you|us|me)|thinks? best|would|asks?|wants?)|(?:his|your|the|their) (?:advice|word)|(the pilot's|the master's|renouf's) (?:advice|word))(?: then| now| for me| at once)*$`);
/** "Do that then", "do as the pilot says": whose advice it is, or "any" when he names nobody; null for other words. */
export function doesThat(line: string): Speaker | "any" | null {
  const m = DOES.exec(plain(line));
  if (!m || /^(?:take|follow) (?:it|that|this|so)$/.test(m[0])) return null;
  const who = m[2] ?? m[3] ?? "";
  return /pilot|renouf/.test(who) ? "pilot" : /master/.test(who) ? "master" : /lieutenant/.test(who) ? "first-lieutenant" : "any";
}

const LEAD = new RegExp(`^\\s*(?:yes please|yes|aye aye|aye|very well|by all means|certainly|make it so)(?:\\s*,?\\s+(?:sir|mr\\.? \\w+|please|indeed))?(\\s*[,.;:!]+\\s*(?:and\\s+|then\\s+|but\\s+)*|\\s+and\\s+(?:then\\s+)?)(?=\\S)`, "i");
/**
 * What is said after a yes to an officer's question: "" when it only enlarges on the yes (a remark, or his question's own words over again), the rest when it
 * is an order or a question of its own; null when the line is no yes with more after it, or is not known to be more (left for Jev to read whole).
 */
export function afterYes(line: string, asked: string, placed: (l: string) => boolean): string | null {
  const m = LEAD.exec(line);
  if (!m) return null;
  const joined = /and|then|[.;:!]/i.test(m[1]!), inAsked = new Set(plain(asked).split(" "));
  const enlarges = (p: string): boolean => (p.includes(",") && p.split(",").every((x) => !x.trim() || enlarges(x))) || isRemark(p) || doesThat(p) !== null || plain(p).split(" ").every((w) => inAsked.has(w) || (w.length > 3 && [...inAsked].some((x) => x.slice(0, 3) === w.slice(0, 3))) || /^(?:do|them|it|her|that|so|then|now|at|once|one|a|the|and|yes|to|for|you|may|can)$/.test(w));
  const said = line.slice(m[0].length).split(NEXT_SAID).filter(Boolean), pieces = [...said];
  while (pieces.length && enlarges(pieces[0]!)) pieces.shift();
  const rest = pieces.join(" ").trim().replace(/^(?:and|then|but)\s+/i, "");
  if (!rest) return "";
  return joined || pieces.length < said.length || rest.endsWith("?") || placed(rest) ? rest : null;
}

/** "Yes, not a glimmer. And let the men rest on their oars.": the yes as he put it, for Jev to read, and what he said after it, which was dropped. */
export function yesThen(line: string): string[] | null {
  const said = line.split(/(?<=[.?!;])\s+/), rest = said.slice(1).filter((p) => p.trim().endsWith("?") || !isRemark(p));
  return LEAD.test(line) && rest.length ? [said[0]!, rest.join(" ")] : null;
}

/**
 * A plain yes to what the first lieutenant has just proposed, and more after it that nobody can make out: the yes is done, and the rest is told as not understood.
 * Read whole it was taken for another order, and the four lay aboard till the bar had shut (played on the page, 2026-12-29). Null where the rest may take it back.
 */
export function yesAndMore(line: string): string[] | null {
  const m = LEAD.exec(line), rest = m ? line.slice(m[0].length) : "";
  return m && /^\s*yes\b/i.test(line) && !NOT_APART.test(rest) && !/\b(?:later|yet|soon|after|before|first|when|till|until|but|think|suppose)\b/i.test(rest) ? ["yes", rest] : null;
}

const NO_AGAIN = /^(?:(?:just |we'll |i'd rather |let's )?(?:keep|leave|hold|let) (?:her|him|it|them|that|the \w+(?: \w+)?) (?:be|here|aboard|back|alone|for now|alongside|where (?:she|he|it|they)(?: is| are|'s|'re)?(?: for now)?)|(?:not )?(?:yet|now|later|tonight)|not (?:yet|now|just yet|for now|tonight)|leave (?:it|that|her|them))[\s.!]*$/i;

/** "No, a little further yet", "no, keep them below": the no is done, and the rest is read by itself. Null for any other line. */
export function noAndMore(line: string): string[] | null {
  const m = /^\s*no(?:\s*,?\s+(?:sir|mr\.? \w+|thank you|thanks))?\s*[,.;:!]+\s*(?:and\s+|but\s+)?(?=\S)/i.exec(line), rest = m ? line.slice(m[0].length) : "";
  // "No, keep her here", of a boat he won't send: that is the no over again, and the master was asked to heave the ship to (T284).
  if (NO_AGAIN.test(rest)) return ["no"];
  return rest && !/^(?:no|yes|aye|wait|sorry)\b/i.test(rest) ? ["no", rest] : null;
}

const WALK = /^(?:right |well |now |then |i think )*(?:i'm |i am |i'll |i will |i shall |we'll |let's |let us |let me |i want to |i'd like to |take me )?(?:go(?:ing)?|come|coming|get|head(?:ing)?|step(?:ping)?|be|run|walk|up we go)? ?(?:back |straight )*(up on deck|on deck|up to the deck|to the deck|up top|down below|below|down to (?:my|the) cabin|to my cabin)(?: (?:now|again|then|myself|with me|with you|together|we go|for a (?:look|while|moment)))*(?: (?:i want|i'd like|and|to|so|where)\b.*)?$/;
/** "Let's go up on deck, I want to see it for myself": where he is going; null when it is no walk of his. */
export function walkSaid(words: string): "deck" | "below" | null {
  const m = WALK.exec(plain(words));
  return !m || /\b(?:and|then) (?!see|look|have a look)\w+/.test(m[0].slice(m[0].indexOf(m[1]!) + m[1]!.length)) ? null : /below|cabin/.test(m[1]!) ? "below" : "deck";
}

/** Where one thing said ends and a question begins: after a stop, or a question joined on to another by "and". */
const NEXT_SAID = /(?<=[.?!;:])\s+|\s*,?\s+and\s+(?=(?:how|what|where|when|which|who|why|are|is|can|will|do|does|have|has|could|should)\b)(?!(?:what (?:are they|is she) (?:doing|about|up to)|who(?: is|'s) in (?:her|it|them|each)|how are they)\b)|\s*,\s+(?=(?:have|are|did|can|will) (?:we|they|you)\b)/i;
/**
 * A line with a question in it and another thing beside, each to be read by itself: "What now, pilot? Have we missed the tide?" had "One thing at a time, sir",
 * or one of the two and no word of the other. Null where a piece is not to be made out, or there is only one that is no remark.
 */
export function askedApart(line: string, placed: (l: string) => boolean): string[] | null {
  const pieces = line.split(NEXT_SAID).map((p) => p?.trim()).filter((p): p is string => !!p && !isRemark(p));
  return pieces.length > 1 && line.includes("?") && pieces.every(placed) ? pieces : null;
}

/** "Is there still daylight enough? If so, in we go": the question, and the order that hangs on the answer. Of the light alone: whether there is enough of it is plain. */
export function ifLight(line: string): { ask: string; order: string } | null {
  const m = /^([^?]*\?)\s*(?:and\s+)?if (?:so|there is|there's enough|we have|it is|yes)[,;:]?\s+(?:then\s+)?(.+)$/i.exec(line.trim());
  if (!m) return null;
  const ask = readPlainAsk(plain(m[1]!));
  return ask?.kind === "ask" && ask.about === "hour" && ask.of === "light" ? { ask: m[1]!, order: m[2]! } : null;
}

/** "Do that, and let's not dawdle", "do as he says. And set the topgallants": the advice taken, and what is to be done besides ("" for nothing). */
export function doesThatAnd(line: string): { who: Speaker | "any"; rest: string } | null {
  const whole = doesThat(line);
  if (whole) return { who: whole, rest: "" };
  const m = /^(.*?)\s*[,.;!]+\s*(?:and\s+|then\s+|but\s+)?(.+)$/i.exec(line), who = m && doesThat(m[1]!);
  return who ? { who, rest: isRemark(m[2]!) ? "" : m[2]! } : null;
}

/** The words a course is given in: nothing else in what is taken for one. Word by word, for a pattern of these repeated runs for ever on a long line. */
const COURSE_WORD = /^(?:right|so|well|now|then|very|aye|yes|ok|okay|and|steer|make|it|is|come|go|turn|round|bring|put|her|to|due|by|a|half|quarter|points?|on|(?:north|south|east|west)+)$/;
const isCourse = (text: string): boolean => { const w = plain(text).split(" "); return w.every((x) => COURSE_WORD.test(x)) && w.some((x) => /^(?:north|south|east|west)/.test(x)); };
const NOT_APART = /\b(?:no|not|don't|belay|instead|or|unless|if|wait|sorry|rather|mean|(?:north|south|east|west)\w*)\b/i;
/**
 * A course, and then something nobody can make out: "South southeast, good God, that was close. Was that the bar?" In the pilot's channel the course not taken was
 * the sand two minutes after (played on the page, 2026-12-29). The course, and what is left to be read by itself. Null where the rest may take the course back.
 */
export function courseThen(line: string, placed: (l: string) => boolean): string[] | null {
  for (const m of line.matchAll(/\s*[,.;!?]+\s*(?:and\s+|but\s+|then\s+)?|\s+(?:and|but)\s+/gi)) {
    const course = line.slice(0, m.index).trim(), rest = line.slice(m.index + m[0].length).trim();
    if (!course || !rest || !isCourse(course) || !placed(course)) continue;
    if (NOT_APART.test(rest)) return null;
    const left = rest.split(/(?<=[.?!;])\s+/).filter((p) => p.trim().endsWith("?") || !isRemark(p)).join(" ");
    return left ? [course, left] : [course];
  }
  return null;
}
