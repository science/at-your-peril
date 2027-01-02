/**
 * A landsman's word taken, and answered in the sea's (T108; docs/design/words-aboard.md; the user, 2026-12-18: "training
 * the captain on period terms, by accepting a modern one, but responding with the correct one (rather than just
 * refusing it)"). The research, with Falconer's and Smyth's words for each, is docs/references/words-aboard.md.
 *
 * Each row is a landsman's or a modern word, found in the normalised line (normalise.ts: lower case, no punctuation),
 * and the sea's words put in its place. A line the lexicon reads as typed is never rewritten (`interpret.ts` looks here
 * only when it cannot), so "turn right ten degrees", "stop her" and "stop firing" keep the readings they have.
 */
import { HEADS_TO_PORT } from "./home-words.ts";
import type { IntentKind } from "../orders/directive.ts";

export interface LandsmanWord {
  /** Its name in the journal and the session's memory of what has been said: "left". */
  id: string;
  /** Where it is found in the normalised line, and the sea's words for it (a replacement, `$1` and the like allowed). */
  said: RegExp;
  sea: string | ((match: string, ...groups: string[]) => string);
  /** The sea's word, which the officer's answer must name: "larboard". */
  word: string;
  /** What the officer adds the first time in a game: "We say larboard aboard ship, sir." */
  note: string;
}

/** A landsman's order with two sea meanings, or none plain enough to carry out: the officer asks. */
export interface LandsmanAsk {
  id: string;
  /** The whole normalised line (after the rows' words are put in). */
  said: RegExp;
  question: string;
  /** The sea's words he asks between, for the journal: "tack or wear". */
  word: string;
  /** The order asked about, when it is one ("How far to larboard?" is a steer). */
  verb?: IntentKind;
  options?: IntentKind[];
  /** The captain's answer made whole: "two points" after "How far to larboard, sir?" is "two points to larboard". */
  complete?: (answer: string, m: RegExpExecArray) => string;
}

/** The verbs of a turn: "turn", "steer", "go", "bear", "head", "come", "swing", "alter course", with "her" or "us". */
const TURN = "(?:turn|steer|go|bear|head|come|swing|alter course|alter)(?: her| us| the ship)?";

/** The sides. Only where "left" and "right" plainly name a side or a turn: "right ahead" and "all right" are left alone. */
function side(land: "left" | "right", sea: "larboard" | "starboard"): LandsmanWord {
  return {
    id: land,
    said: new RegExp(
      // "to the left", "on our left": "to larboard", "on our larboard" ("to the larboard" is not the sea's).
      `\\b(?:to|on) (?:(?:the|your|our|her) )?${land}\\b(?! (?:ahead|away|now))`
      // "the left guns", "her left bow".
      + `|\\b${land}(?= (?:side|broadside|battery|guns?|beam|bow|quarter|hand|tack)\\b)`
      // "turn left", "steer two points left".
      + `|(?<=\\b${TURN} (?:hard |a little |a bit |\\d+(?:\\.\\d+)? (?:points?|degrees?) )?)${land}\\b`
      // "left two points", "left ten degrees".
      + `|^${land}(?= \\d| a point| one point|$)`, "g"),
    sea: (m) => m.replace(/^(to|on) (?:the |your |her )?/, "$1 ").replace(land, sea),
    word: sea,
    note: `We say ${sea} aboard ship, sir.`,
  };
}

export const LANDSMAN_WORDS: readonly LandsmanWord[] = [
  side("left", "larboard"),
  side("right", "starboard"),
  {
    id: "faster",
    said: /^(?:speed (?:her |us )?up|go faster|faster|more speed|increase speed|pick up speed|get a move on|full speed(?: ahead)?|go full speed|as fast as (?:she|we) can|go as fast as (?:she|we) can|top speed|maximum speed)$/,
    sea: "make more sail",
    word: "make sail",
    note: "We make sail for more way on her, sir.",
  },
  {
    id: "slower",
    said: /^(?:slow (?:her |us )?down|go slower|slower|slow|less speed|reduce speed|ease off|take it easy|not so fast)$/,
    sea: "take in sail",
    word: "shorten sail",
    note: "We shorten sail to take the way off her, sir.",
  },
  {
    id: "stop",
    said: /^(?:stop|halt|full stop|all stop|stop (?:the ship|the boat|moving|here|where we are|dead)|come to a (?:stop|halt)|stop dead|park (?:here|her))$/,
    sea: "heave to",
    word: "heave to",
    note: "A ship under sail stops by heaving to, sir: her sails set to work one against another.",
  },
  {
    id: "reverse",
    said: /^(?:reverse|back up|go (?:backwards?|astern)|full astern|reverse (?:the ship|her))$/,
    sea: "lay all aback",
    word: "aback",
    note: "Laid aback she makes sternway, sir: we say we lay her aback.",
  },
  {
    id: "straight",
    said: /^(?:go straight(?: on| ahead)?|keep (?:going )?straight(?: on| ahead)?|straight (?:on|ahead)|hold (?:it|her) straight|don't turn)$/,
    sea: "steady as she goes",
    word: "steady",
    note: "We say steady, sir: steady as she goes.",
  },
  {
    id: "sails-up",
    said: /^(?:put up|raise|hoist|hoist up|pull up|unfurl|open|let out|put out) (?:the |more )?sails?$/,
    sea: "make more sail",
    word: "make sail",
    note: "We make sail, sir: the sails are set and the yards hoisted.",
  },
  {
    id: "all-sails-up",
    said: /^(?:put up|raise|hoist|hoist up|pull up|unfurl|open|let out|put out) (?:all (?:the |our )?|every )sails?$/,
    sea: "set all sail",
    word: "set",
    note: "We set sail, sir: the sails are set and the yards hoisted.",
  },
  {
    id: "sails-down",
    said: /^(?:take down|lower|pull down|bring down|put away|roll up|fold up|drop) (?:the |some )?sails?$/,
    sea: "take in sail",
    word: "take in sail",
    note: "We take in sail, sir.",
  },
  {
    id: "all-sails-down",
    said: /^(?:take down|lower|pull down|bring down|put away|roll up|fold up|drop) (?:all (?:the )?|every )sails?$/,
    sea: "take in all sail",
    word: "take in all sail",
    note: "We take in sail, sir.",
  },
  {
    // T125 (the user, 2026-12-19: "set fighting tops or similar"): "fighting sail" is a 1600s term, and "fighting
    // tops" and "battle sails" none (docs/references/fighting-sail.md); the period's order is the courses hauled up and
    // the topgallants taken in, leaving topsails, jib and spanker.
    id: "fighting-sail",
    said: /^(?:(?:make|set|go to|shorten (?:sail )?to|get (?:her )?(?:in|under)|put (?:her )?(?:in|under)) )?(?:(?:the |her )?fighting (?:sails?|canvas|tops)|battle sails?)$/,
    sea: "haul up the courses and take in the topgallants",
    word: "haul up the courses",
    note: "For action we haul up the courses and take in the topgallants, sir: she fights under her topsails, jib and spanker.",
  },
  {
    // Learning the ropes (docs/design/learning-the-ropes.md): the first words a newcomer has for these.
    id: "sail-a-course",
    said: /^(?:sail|go|travel|move|face|point (?:her|us|the ship)) (?:due |to the |towards? the )?(?=(?:north|south|east|west)\w*(?: |$))/,
    sea: "steer ",
    word: "steer",
    note: "We steer a course, sir. By the compass, or by its points.",
  },
  {
    id: "moving",
    said: /^(?:resume|continue(?: on)?|go back to|return to) (?:the |our |my )?course$|^(?:keep|get) (?:going|moving|sailing)(?: again)?$|^(?:start|begin) (?:moving|sailing)(?: again)?$|^go on again$|^(?:let's|let us) (?:go|move|sail)$|^start$/,
    sea: "get her under way",
    word: "under way",
    note: "We get her under way, sir.",
  },
  {
    id: "gybe",
    said: /^(?:gybe|jibe|gibe|gybe ho|jibe ho)(?: (?:her|now|ship|the ship))?$/,
    sea: "wear",
    word: "wear",
    note: "A square-rigger wears, sir. It is the same turn, and takes a deal more room.",
  },
  {
    id: "cannon",
    said: /\bcannons?\b/g,
    sea: "guns",
    word: "guns",
    note: "They are guns aboard ship, sir.",
  },
  {
    id: "shoot-at",
    said: /^(?:shoot|blast|hit|fire (?:the |our |all (?:the |our )?)?guns) (?:at |on |upon )?(?=the |her$|that |our )/,
    sea: "fire at ",
    word: "fire",
    note: "We fire at her, sir, each gun as it bears.",
  },
  {
    id: "shoot",
    said: /^(?:shoot|open fire|start (?:shooting|firing)|(?:fire|shoot) (?:the |our |all (?:the |our )?)?guns)$/,
    sea: "fire as they bear",
    word: "as they bear",
    note: "As they bear, sir: each gun goes off as it comes to point at her.",
  },
  {
    id: "launch",
    said: /^(?:launch|put out|drop|put down|get out|put in the water) (?:the |a |our )?(boat|cutter|jolly boat|launch|pinnace|barge|yawl|gig)$/,
    sea: "hoist out the $1",
    word: "hoist out",
    note: "We hoist her out, sir, from the booms by the yard and stay tackles.",
  },
  {
    // W6, agreed with 75 (T107): a turn to bring the guns to bear is a yaw. "Veer" aboard is the cable's word, or
    // wearing (Falconer 1780, VEERING; Smyth 1867, VEER); "veer to sixty fathoms" stays the anchor's order, since
    // this table is read only for a line the lexicon cannot read as typed.
    id: "veer-to-fire",
    // "As she's ready" and "each in turn" are the standing yaw, said as 75's frame reads it (`each: true`); "as they
    // bear" is the single yaw's own way of firing, and dropped.
    said: /^(?:veer|turn|swing)(?: her| us| the ship)?(?: off| away| round| about)? (?:to|and) fire(?: (?:on|at|upon|into) (.+?))?(?: (as (?:she's|she is) ready|each in turn|as they bear))?$/,
    sea: (_m, target, when) =>
      `yaw to fire${target ? ` on ${target}` : ""}${when && when !== "as they bear" ? " as each broadside is ready" : ""}`,
    word: "veer to fire",
    note: "We say yaw her, sir: veering is wearing, and we veer a cable.",
  },
];

export const LANDSMAN_ASKS: readonly LandsmanAsk[] = [
  {
    // Turning her round: through the wind or away from it (Smyth, TACK and VEER).
    id: "turn-round",
    said: /^(?:(?:turn|swing|spin) (?:her |us |the ship )?(?:round|around)|turn back|go back|u turn|about turn|about face|reverse course|(?:go|turn|sail) the other way|head back)$/,
    question: "Turn her round, sir? Tack or wear?",
    word: "tack or wear",
    options: ["tack", "wear"],
  },
  {
    // A point of sail: the course is asked for, since the officer of the watch steers by the compass (learning-the-ropes.md).
    id: "point-of-sail",
    said: /^(?:(?:steer|sail|run|go|bear away|turn|come|put|bring|get|fall off)(?: (?:her|us|the ship|onto|on to|on|to|into|off|away|down))* )?(?:a |an |the )?(?:beam reach|broad reach|close reach|reach|run|before the wind|down ?wind|(?:the )?wind (?:abeam|aft|astern|on the (?:beam|quarter)))$/,
    question: "What course would you have, sir? I'll want it by the compass. (steer south)",
    word: "course",
    verb: "steer",
    complete: (answer) => `steer ${answer.replace(/[.!?]+$/, "").replace(/^steer /i, "").trim()}`,
  },
  {
    // A turn to a side with no amount: how far.
    id: "how-far",
    // "Head to port" is for home (home-words.ts).
    said: new RegExp(`^(?!${HEADS_TO_PORT.source.slice(1)})(?:(?:${TURN}|bring (?:her|us)|hard|come round|come about) (?:to )?|to )?(larboard|port|starboard)$`),
    question: "How far to $1, sir?",
    word: "how far",
    verb: "steer",
    complete: (answer, m) => `${answer.replace(/[.!?]+$/, "").trim()} to ${m[1]}`,
  },
];

/**
 * Going below and coming on deck in a landsman's words: the game's own controls (`below`, `on deck`), not orders, so
 * the session reads these itself. "Go to my cabin" is the sea's word already, and is taken without remark.
 */
export const LANDSMAN_PLACES: readonly { id: string; said: RegExp; to: "below" | "deck" | "aloft"; word: string; note?: string }[] = [
  { id: "downstairs", said: /^(?:go )?(?:down ?stairs|down the stairs)$/, to: "below", word: "below", note: "We say below aboard ship, sir." },
  { id: "bedroom", said: /^(?:go )?to (?:my |the )?(?:bedroom|bed room|room|office|study)$|^go to bed$/, to: "below", word: "the cabin", note: "Your cabin, sir: we say below, to the cabin." },
  { id: "cabin", said: /^(?:go )?(?:to |into )?(?:my |the )?cabin$/, to: "below", word: "below" },
  { id: "chart", said: /^(?:open|open up|show|show me|look at|see|go to|get out|bring out|unroll|consult|check) (?:the |my |our |a )?charts?(?: table)?$/, to: "below", word: "below" },
  { id: "map", said: /^(?:(?:open|open up|show|show me|look at|see|go to|get out|bring out|unroll|consult|check) (?:the |my |our |a )?)?map$/, to: "below", word: "the chart", note: "The chart, sir. It is below, on the table in your cabin." },
  { id: "above", said: /^(?:(?:go|come) )?above$|^(?:go|come) up$|^(?:(?:go|come|return|get|i am going|i will come|i'll come) )?(?:back |up |back up )?(?:on|to) deck$/, to: "deck", word: "on deck" },
  { id: "upstairs", said: /^(?:go )?(?:up ?stairs|up the stairs)$/, to: "deck", word: "on deck", note: "We say on deck, sir." },
  { id: "crows-nest", said: /^(?:i'?m |i am |i'?ll |i will |i shall |let me |i want to |i'?d like to )?(?:go|going|climb|climbing|get|head) (?:back |up )*(?:to |into |in )?(?:the )?crow'?s[ -]nest(?: myself)?(?: (?:and|to) (?:have|take|see|look)\b.*)?$/, to: "aloft", word: "crosstrees", note: "We say the crosstrees, sir. There's no nest in a King's ship." },
];

/** Where a landsman's words for going below or on deck would take the captain, and the row; null if they are not such. */
export function landsmanPlace(text: string): (typeof LANDSMAN_PLACES)[number] | null {
  return LANDSMAN_PLACES.find((p) => p.said.test(text)) ?? null;
}

/** A row by its id, words or question: the sea's word and the officer's word of it (a question has no word of it). */
export function landsmanRow(id: string): { id: string; word: string; note?: string } | undefined {
  const row = LANDSMAN_WORDS.find((r) => r.id === id);
  if (row) return { id, word: row.word, note: row.note };
  const ask = LANDSMAN_ASKS.find((a) => a.id === id);
  if (ask) return { id, word: ask.word };
  const place = LANDSMAN_PLACES.find((p) => p.id === id);
  return place && { id, word: place.word, ...(place.note ? { note: place.note } : {}) };
}

/** The sea's line for a landsman's: each row's words put in, and the rows used; null if there are none. */
export function seaLine(text: string): { text: string; used: LandsmanWord[] } | null {
  let out = text;
  const used: LandsmanWord[] = [];
  for (const row of LANDSMAN_WORDS) {
    row.said.lastIndex = 0;
    if (!row.said.test(out)) continue;
    row.said.lastIndex = 0;
    out = typeof row.sea === "string" ? out.replace(row.said, row.sea) : out.replace(row.said, row.sea);
    used.push(row);
  }
  if (!used.length) return null;
  return { text: out.replace(/\s+/g, " ").trim(), used };
}

/** The question a landsman's line asks of the officer, if it has two sea meanings or no amount. */
export function landsmanAsk(text: string): { ask: LandsmanAsk; m: RegExpExecArray } | null {
  for (const ask of LANDSMAN_ASKS) {
    const m = ask.said.exec(text);
    if (m) return { ask, m };
  }
  return null;
}
