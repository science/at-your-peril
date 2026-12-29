/**
 * What is said to the sweeps, and of them (docs/design/sweeps.md; T271). The orders of 2026-12-18 (out, half, in, relieve) and, from the user's play in the pilot's
 * pool (2026-12-28): made ready beforehand, a distance or a course made under them, her head turned end for end, her way taken off, and how they stand.
 *
 * "The" is already gone from `said`. Words that name the sweeps are always theirs; "turn her around", "stop her" and "hold water" with no such word are theirs only
 * while she is moved by them alone (`rowed`, context.ts): under sail they are the sea's words for something else.
 */
import { findRun, parseRun } from "../core/distance.ts";
import type { Course, DeckIntent, Intent } from "../orders/directive.ts";
import { parseCourse } from "./compass.ts";
import { parseRelative } from "./slots.ts";

type Sweeps = Extract<DeckIntent, { kind: "sweeps" }>;
const OUR = "(?:our |her |all |all our )?";
const S = `${OUR}(?:sweeps|oars)`;
const all = (...res: string[]) => new RegExp(`^(?:${res.join("|")})$`);

const HALF = all(`(?:man|out|get out|ship) half (?:of )?${OUR}sweeps`, "half sweeps", "(?:man|out) sweeps on one side in two");
const OUT = all("(?:out|ship) (?:all )?sweeps", `(?:get|run|put) ${OUR}sweeps out`, `(?:get|run|put) out ${OUR}sweeps`, `man ${OUR}sweeps`, "sweep her(?: along| ahead| on| up)?",
  "(?:take|go|hands|all hands|men) to sweeps", "sweeps out", `use ${OUR}sweeps`);
const ALONE = all(`(?:(?:by|on|under|use) )?${OUR}sweeps (?:only|alone)`, `only ${OUR}sweeps`, `under ${OUR}sweeps`, `row her(?: in| out| along)?(?: with| by| under)? ${OUR}sweeps (?:only|alone)`);
const IN = all("in sweeps", `lay (?:in )?${OUR}sweeps(?: in)?`, `(?:unship|secure|stow|stand down) ${OUR}sweeps`, `(?:take|bring|get) ${OUR}sweeps in`, `(?:take|bring|get) in ${OUR}sweeps`,
  "rest (?:men|hands|people) at sweeps", "(?:avast|belay|stop|cease) sweeping", "sweeps in");
const RELIEVE = all("relieve (?:men |hands |people |crews? )?(?:at |on )?sweeps", "(?:fresh|new) (?:hands|men) (?:to|at|on) sweeps", "change (?:men|hands) at sweeps", "relieve sweepers");
const READY = all(`(?:ready|clear away|prepare|make ready|get ready|cast loose|stand by|rig) ${S}`, `clear ${S} away`, `(?:make|get|have) ${S} (?:made )?ready(?: to go(?: out| in water)?| for use)?`,
  `(?:stand by|prepare|get ready|make ready) to (?:out|use|man|get out|run out|put out) ${S}`, `(?:stand by|prepare|get ready) to get ${S} out`, "stand by to (?:sweep|row)(?: her)?", "(?:hands|men) stand by (?:at |to )?sweeps");
/** The men told to stop her: the first of these name what only men at oars do. */
const STOP = all("(?:hold|back)(?: your)? water(?: all)?(?: (?:with|at|on) sweeps)?", "(?:lie|rest|lay) on (?:your|their|our) oars", "(?:avast|stop|cease|belay) (?:pulling|rowing)", "back sweeps", `(?:hold|stop|back) (?:water )?(?:with|on) ${S}`,
  `(?:stop|hold) (?:her|ship|us) (?:with|by|under|using) ${S}`, `(?:stop|hold|check) ${S}`, `(?:have|use|get) ${S} (?:to )?(?:stop|hold|check) (?:her|ship|us)`, `take (?:her )?way off (?:her |ship |us )?(?:with|by|under|using) ${S}`);
const STOP_ROWED = all("stop(?: her| ship| us| there| here| now)?", "(?:take|get) (?:her )?way off(?: her| ship| us)?", "hold her(?: there| here| where she is)?", "check her(?: way)?", "way enough", "lie still");

const TURN = "(?:turn|swing|spin|bring|pull|slew|wind)", HER = "(?:her|us|ship|our ship)";
const ROUND = `${TURN}(?: ${HER})?(?: right| all way)? (?:round|around|about|end for end)|${TURN} ${HER} end for end|turn back|about turn|about face|u turn|reverse (?:our |her )?course|go other way|turn (?:other|opposite) way|${TURN} (?:her|our) head (?:right )?(?:round|around|about)`;
const TURN_ROUND = all(ROUND);

const GO = "(?:move|pull|take|bring|get|send|sweep|row|carry|shift|push|work|ease|nudge|proceed|go|run|walk)";
const ON = "(?:ahead|forward|on|along|onward|onwards|further|further on|further in|in|straight ahead)";
const MOVE = new RegExp(`^(?:${GO}(?: ${HER})? ?)?(?:${ON} )?(?:for |by )?(?:(?:another|a further) (?=\\d|half|a ))?((?:\\d|half |a )\\S*(?: \\S+){0,4}?)(?: (?:more|further))?(?: ${ON})?$`);
/** A course at the front or the end of the distance: "north for 100 yards", "100 yards to the north". */
const STEER = new RegExp(`^(?:(?:steer|head|make|go|pull|row|sweep|take|turn|bring|move|get|send|point)(?: (?:${HER}|her head|our head))? )?(?:round )?(?:to )?(.+)$`);

/** The words of the order with those that name the sweeps taken off, or null where they are not named. */
function byThem(said: string): string | null {
  const m = new RegExp(`^(?:use|man|out|take) ${S} (?:to|and) (.+)$`).exec(said) ?? new RegExp(`^(?:with|under|by|using|on) ${S} (.+)$`).exec(said)
    ?? new RegExp(`^(.+?) (?:with|under|by|using|on|by means of) ${S}$`).exec(said) ?? new RegExp(`^(?:have|get|let|make|tell|order) ${S} (?:to )?(.+)$`).exec(said);
  if (m) return m[1]!;
  return /^(?:sweep|row) (?:her|us|ship)\b(?! decks)/.test(said) ? said : null;
}

const courseSaid = (w: string): Course | null => {
  const m = STEER.exec(w), deg = m ? parseCourse(m[1]!) : null, rel = m && deg === null ? parseRelative(m[1]!) : null;
  return deg !== null ? { kind: "absolute", deg } : rel !== null ? { kind: "relative", deg: rel } : null;
};

/** A distance, a course, or both, to be made under the sweeps: every word used, or null. */
function readMove(w: string): Pick<Sweeps, "run" | "course"> | null {
  const m = MOVE.exec(w), nm = m ? parseRun(m[1]!) : null;
  if (nm) return { run: nm };
  const d = findRun(w);
  if (!d) { const course = courseSaid(w); return course && { course }; }
  const rest = `${w.slice(0, d.index)} ${w.slice(d.index + d.text.length)}`.replace(/\bfor\b/g, " ").replace(/\s+/g, " ").trim();
  const course = courseSaid(rest.replace(new RegExp(`^${GO} (?:${HER} )?`), "").replace(/^(?:to|on) /, "")) ?? courseSaid(rest);
  return course && { run: d.nm, course };
}

/** An order to the sweeps that accounts for every word, or null. `rowed`: she is moved by them alone just now. */
export function readSweeps(said: string, rowed = false): Sweeps | null {
  if (READY.test(said)) return { kind: "sweeps", work: "ready" };
  if (HALF.test(said)) return { kind: "sweeps", work: "half" };
  if (RELIEVE.test(said)) return { kind: "sweeps", work: "relieve" };
  if (IN.test(said)) return { kind: "sweeps", work: "in" };
  if (ALONE.test(said)) return { kind: "sweeps", work: "out", alone: true };
  if (OUT.test(said)) return { kind: "sweeps", work: "out" };
  if (STOP.test(said) || (rowed && STOP_ROWED.test(said))) return { kind: "sweeps", work: "stop" };
  const theirs = byThem(said);
  if (theirs !== null ? TURN_ROUND.test(theirs) : rowed && TURN_ROUND.test(said)) return { kind: "sweeps", work: "out", turn: "about" };
  if (theirs === null) return null;
  const move = readMove(theirs);
  return move && { kind: "sweeps", work: "out", ...move };
}

/** A move of so far with no mention of the sweeps, in the words `keep-on-words.ts` has not: "move us forward 100 yards", "take her ahead a cable". As she goes, for so far. */
const MOVE_ON = new RegExp(`^(?:move|pull|take|bring|get|carry|shift|push|ease|nudge)(?: ${HER})? (?:${ON} )?(?:for |by )?(.+?)(?: ${ON})?$`);
export function readMoveOn(text: string): Extract<Intent, { kind: "keep-on" }> | null {
  const said = text.replace(/\bthe /g, ""), m = MOVE_ON.exec(said), nm = m && new RegExp(`\\b${ON}\\b|^move`).test(said) ? parseRun(m[1]!) : null;
  return nm ? { kind: "keep-on", distanceNm: nm } : null;
}

/** The same on a course named: "move her north 100 yards", "proceed 100 yards to the north", "steer north for 100 yards" (T273). */
const TO_MOVE = new RegExp(`^(?:steer|head|${GO.slice(3, -1)})\\b`);
export function readMoveTo(text: string): Extract<Intent, { kind: "steer" }> | null {
  const said = text.replace(/\bthe /g, ""), move = TO_MOVE.test(said) && /\byards?\b|\bcables?\b/.test(said) ? readMove(said) : null;
  return move?.run !== undefined && move.course ? { kind: "steer", course: move.course, distanceNm: move.run } : null;
}

const THEM = "(?:sweeps|men at sweeps|hands at sweeps|sweepers|men on sweeps)";
const QUESTIONS: readonly RegExp[] = [
  new RegExp(`^(?:what|how) (?:are|is|do|about)(?: (?:our|her|all))? ${THEM}(?: (?:doing|up to|at|about|stand|standing|getting on|coming on|coming along|going on|going|like|now|yet|just now))*$`),
  new RegExp(`^(?:what|how) (?:is|s) (?:going on|happening|doing) with ${THEM}$|^what's (?:going on|happening|doing) with ${THEM}$`),
  new RegExp(`^(?:(?:what's|what is|give me|tell me|report) )?(?:a |our )?(?:status|state|condition|progress|report) (?:of|on) ${THEM}$|^sweeps(?: (?:status|report|state))?$|^report ${THEM}$|^tell me (?:about|of) ${THEM}$|^how about ${THEM}$`),
  new RegExp(`^(?:are|is|have|aren't) ${THEM}(?: (?:all|yet|still|now|fully|been|got))* (?:out|in|ready|manned|pulling|working|tired|tiring|idle|cleared away|laid in|away|going out|coming out|in water|resting|rowing|lying on their oars)(?: (?:yet|now|sir))*$`),
  new RegExp(`^(?:how long|when) (?:till|until|before|will|are|for|to get)(?: it be (?:till|until|before))?(?: we have)? ${THEM}(?: (?:be|are|to be|get|take|going to be))*(?: (?:out|ready|in|manned|to get out|to go out))*$|^how long (?:do|will) ${THEM} take(?: to .+)?$`),
  new RegExp(`^what (?:can|could|may|should|do|might) (?:we|i|you|they|she) do with ${THEM}$|^what can ${THEM} do(?: for us)?$|^what (?:are|use are|good are) ${THEM}(?: for| good for)?$|^what (?:orders|order) (?:can i give|for|to) (?:to )?${THEM}$|^how do (?:i|we) use ${THEM}$`),
  new RegExp(`^(?:can|could|may|shall) we (?:use|get out|man|put out|run out) ${THEM}(?: (?:here|now|yet))?$|^(?:can|could) ${THEM} (?:move|pull|turn|take|help) (?:us|her|ship)(?: .*)?$|^how (?:fast|much speed) (?:can|could|will|would) (?:we|she|${THEM}) (?:go|make|move|pull|do|take)(?: (?:us|her))?(?: (?:under|with|by) ${THEM})?$`),
  new RegExp(`^(?:have|has) (?:we|she) (?:any |got |got any )?sweeps$|^how many (?:sweeps|men)(?: (?:have we|do we have|are))?(?: (?:at|on))?(?: sweeps)?(?: out)?$`),
];
/** "How are the sweeps?", "what are the sweeps doing?": how they stand and what they can be told to do (present/sweeps-words.ts). */
export function readSweepsQuestion(text: string): { kind: "ask"; about: "sweeps" } | null {
  const said = text.replace(/\bthe /g, "").replace(/^(?:mr \w+|master) /, "");
  return /sweep/.test(said) && QUESTIONS.some((q) => q.test(said)) ? { kind: "ask", about: "sweeps" } : null;
}

/** Their work and its values once Jev has placed the order among theirs: loosely, a word at a time. Null when the words hold no more than that. */
export function sweepsFound(clause: string): Sweeps | null {
  const said = clause.replace(/\bthe /g, ""), lexed = readSweeps(said, true);
  if (lexed) return lexed;
  if (/\bready\b|\bprepare\b|\bstand(?:ing)? by\b|\bclear(?:ed)? away\b|\bhandy\b|\blaid out\b/.test(said)) return { kind: "sweeps", work: "ready" };
  if (/\b(?:turn|swing|spin|slew)\b.*\b(?:round|around|about|end for end|on the spot|on spot)\b/.test(said)) return { kind: "sweeps", work: "out", turn: "about" };
  // "Dig the oars in and stop her": her way taken off by them, and not they laid in.
  if (/\b(?:stop|hold|check) (?:her|us|ship)\b/.test(said)) return { kind: "sweeps", work: "stop" };
  const run = findRun(said);
  if (!run) return null;
  const to = /\b(?:to|toward|towards)(?: the)? ([a-z ]+)$/.exec(said.replace(run.text, "").replace(/\s+/g, " ").trim()), deg = to ? parseCourse(to[1]!) : null;
  return { kind: "sweeps", work: "out", run: run.nm, ...(deg !== null ? { course: { kind: "absolute" as const, deg } } : {}) };
}
