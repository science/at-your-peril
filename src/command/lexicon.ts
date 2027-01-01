/**
 * The lexicon: the offline tier of the layered parse (steps 3 and 4 without a classifier).
 *
 * Each frame is an order: the verb phrases that name it, and a strict reader for the rest of the
 * clause. A clause is understood exactly only when one reading accounts for every word in it.
 * Leftover words ("don't", "attack", "quarters") mean the clause is not exact, and it goes to the
 * tiers above rather than being guessed at. This is what keeps the lexicon from being wrong.
 */
import type { Intent, IntentKind, StationPosition } from "../orders/directive.ts";
import { CABLE } from "../core/units.ts";
import { parseCourse } from "./compass.ts";
import { findDistance, parseDistance } from "../core/distance.ts";
import { herVessel, whichVessel, type ParseContext } from "./context.ts";
import { FOLLOW_ASTERN, findOffPlace, findStationDistance, parseAmount, parseMark, parsePreset, parseRelative, parseSide, readGain, readOwnSpeed, readStationWords } from "./slots.ts";
import type { StationMode } from "../crew/station.ts";
import { POINT } from "../core/angles.ts";
import { PLACES } from "../coast/places.ts";
import type { Hand } from "../core/marks.ts";
import type { SailChange } from "../ship/plans.ts";
import { canonicalSails, isSailGroup, type SailWork } from "../ship/groups.ts";
import { readDeckFight, readLayingOn } from "./boarding-orders.ts";
import { cutterNamed, deckLexiconWords, readDeck, readFirstQuestion, readGunsBearQuestion, readGunsQuestion, readGunsReadyQuestion, readQuartersQuestion, readStruckQuestion, readWorkQuestion } from "./deck-lexicon.ts";
import { HOW_FAR, readHowFar, endsWithRun, readKeepOn } from "./keep-on-words.ts";
import { readMoveOn, readMoveTo, readSweepsQuestion } from "./sweeps-words.ts";
import { normalise } from "./normalise.ts";
import { readRoundUp } from "./coming-to-words.ts";
import { NOT_READ, plainAfter, plainFirst } from "./plain-service.ts";
import { readBeGone, readServiceAsk, readStandIn, readWait } from "./service-words.ts";

export type ClauseParse =
  | { status: "exact"; intent: Intent }
  /** `confirm`: what a yes to it is; `blank`: the answer goes at the end of the clause, as a distance does. */
  | { status: "clarify"; verb: IntentKind; question: string; confirm?: Intent; blank?: true }
  | { status: "partial"; verbs: IntentKind[] }
  | { status: "none" };

/** A slot reader's verdict on the rest of the clause: an intent, a missing value, or no fit. */
type SlotResult = Intent | { missing: string } | null;

interface Frame {
  verb: IntentKind;
  /** Verb phrases; "" means the clause may be the slot alone ("nnw", "topsails"). */
  phrases: string[];
  read: (rest: string, ctx: ParseContext) => SlotResult;
  /** "Her" is kept in the words the reader gets: there it tells a vessel's course from our own ("steer her course"). */
  keepsHer?: true;
  /**
   * Its phrases are other orders' words too ("steer", "match", "follow"): the clause is counted as naming
   * this verb only when the reader takes the words, so a line it cannot read is asked about as before.
   */
  shared?: true;
  /** With the phrase "": the reader takes the clause whole, verb and all, so what it finds missing is asked about, as after a verb at the start. */
  whole?: true;
  /** With `whole`: the clause as it stands, "us", "now" and the other fillers kept. */
  raw?: true;
}

/** "Why are we steering north-north-west?", "why this course?" (T82): asked of the master's intentions. */
/** "Where is the cove?", "how does the land bear?", "how far off the shore are we?" (T89): the place asked after. */
/** A name as the normaliser leaves it: lower case, the accents and hyphens gone ("saint quay", "cap frehel"). */
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " ").replace(/^the /, "");
/**
 * What may be asked where it lies (T89, T91): the cove, the land, the light, a battery ("the battery on the cape", "the
 * town battery", "the gun on the point"), the cape or the point, and the bay's named places (src/coast/places.ts).
 */
const WHERE_WHAT = ["cove", "land", "shore", "coast", "beach", "landing place", "light", "lantern", "cape", "headland", "point", "batteries",
  "battery(?: (?:on|above|at|by|in|of) (?:the )?[a-z']+)?", "[a-z']+ battery", "guns?(?: (?:on|above|at|by|in) (?:the )?[a-z']+)?", "fort",
  ...PLACES.map((p) => plain(p.name))].join("|");
const BEAT_UP = /^how (?:do|should|can|would|shall|must|might|are|will) (?:we|i|you|she)(?: to)?(?: best)? (?:beat|work|tack|get|come|beat her|work her|bring her)(?: up| to windward)* (?:to|towards|for) (.+)$/;
/** Whether she fetches it on this board, and when to go about for it: the same boards answer both (the second newcomer in the pilot's channel). */
const CAN_LAY = /^(?:(?:can|will|do|does|could) (?:we|she|i) (?:lay|fetch|lie)(?: (?:up )?(?:to|for))?|when (?:should|do|shall|must|can|will) (?:we|i|she) (?:tack|go about|put (?:her|the ship) about)(?: (?:for|to (?:lay|fetch|make)|to get to))) (.+?)(?: (?:on this (?:tack|board)|as she (?:lies|goes)|now|from here|yet))*$/;
const WHERE_IS = new RegExp(`^(?:where(?: is| are| lies| does)?|where's|where away is|which way is|which way does|how does|how far (?:off |away )?is|how far are we from|how far off are we from|what is (?:the )?bearing of|what's (?:the )?bearing of|bearing of|what is (?:the )?distance to|what's (?:the )?distance to|how far to) (?:the )?(${WHERE_WHAT})(?: bear| lie| lies| from us| from here| away| off)?$|^how far (?:off|from) (?:the )?(${WHERE_WHAT}) are we$`);

/**
 * The place a question asks after, found in its words once Jev or the model has named the question (rerecord 2026-12-19):
 * a place the level's orders name, by its id, else the words for it ("cove", "land", "battery on the point").
 */
export function findPlaceAsked(clause: string, ctx: ParseContext): string | undefined {
  for (const p of ctx.marks.filter((k) => k.place)) {
    if (new RegExp(`\\b${normalise(p.name).text.replace(/^the /, "")}\\b`).test(clause)) return p.id;
  }
  // "Point me toward the cove" is no point of land; "the battery" is the battery (the live run of 2026-12-19).
  const said = clause.replace(/\bpoint (?:me|us)\b/g, "");
  return new RegExp(`\\b(?:${WHERE_WHAT})\\b`).exec(said)?.[0].replace(/^the /, "");
}

/** "What's our heading?", "which way is she pointing?", "has her head come round yet?" (docs/review/mission-2-rehearsal.md). */
const SHE = "(?:we|she|the ship)", HEAD = "(?:the ship's |our |her )?(?:head|bows?|heading|course)";
const HEADING_ASKED = [
  new RegExp(`^(?:what is|what's|give me|tell me|report)? ?${HEAD}(?: (?:now|at present|just now|at the moment|lie|lying))*$`),
  new RegExp(`^(?:what|which) (?:heading|course) (?:are|is|do|does|have|has) ${SHE}(?: (?:on|steering|steer|making|holding|hold|keeping|got|now|at present|at the moment))*$`),
  new RegExp(`^(?:which way|where) (?:are|is) ${SHE} (?:heading|headed|pointing|pointed|facing|steering)(?: (?:now|at present|just now|at the moment))*(?: and (?:has|is|have|are) ${SHE} .*)?$`),
  new RegExp(`^which way (?:are|is) ${SHE} (?:going|lying)(?: now)?$`),
  new RegExp(`^how (?:does|do|is|are) ${SHE} (?:head|heading|headed|pointing)(?: now)?$|^how(?:'s| is) her head(?: now)?$`),
  new RegExp(`^(?:which way|where|how) (?:is|does|do|are)? ?(?:the ship's|our|her) (?:head|bows?)(?: (?:lie|lying|point|pointing|pointed|now|at present))*$|^where's (?:our|her) head(?: now)?$`),
  new RegExp(`^(?:has|is|have) (?:our|her|the ship's) (?:head|bows?)(?: (?:come|got|been brought|gone|pointing|pointed|lying|facing))?(?: (?:round|out|right|there|where|the right way|the way))+(?: (?:i|we) (?:wanted|asked|ordered|said|told|want)(?: (?:it|you|for|her))*)?(?: yet| now)*$`),
  new RegExp(`^(?:is|are) ${SHE} (?:pointing|heading|headed|facing|pointed)(?: (?:out|right|where|the right way|the way))+(?: (?:i|we) (?:wanted|asked|ordered|said|told|want)(?: (?:it|you|for|her))*)?(?: yet| now)*$|^(?:is|are) ${SHE} on (?:(?:our|her|the|the right) )?(?:course|heading)(?: (?:yet|now))*$`),
];
/** "She" is our own ship on a night's service, and where there is no other vessel she might be. */
const OURS_ONLY = /\b(?:we|our|the ship|the ship's)\b|^(?:heading|course)\b/;
const headingAsked = (said: string, ctx: ParseContext): boolean => (!!ctx.service || OURS_ONLY.test(said) || !(ctx.quarry ?? ctx.named ?? (ctx.watch ? ctx.watch.her : ctx.vessels?.[0]))) && said !== "course" && said !== "head" && said !== "our head" && said !== "her head" && HEADING_ASKED.some((f) => f.test(said));

/** "What's the status of the cutter?", "how is the jolly boat getting on?", "why is the cutter still here?": one of our boats asked after, by its name. */
const A_BOAT = "(?:our |the |that )?(first cutter|second cutter|cutter|launch|barge|pinnace|jolly boat|jolly)(?:'s crew)?";
const BOAT_ASKED = [
  new RegExp(`^(?:what is|what's|give me|tell me|report)?(?: the)? ?(?:status|state|news|situation) (?:of|with|on|from) ${A_BOAT}$`), new RegExp(`^${A_BOAT} (?:status|report)$`),
  new RegExp(`^how (?:is|'s|are) ${A_BOAT} (?:getting on|getting along|coming on|coming along|doing|faring|progressing)(?: (?:now|there))?$|^how(?:'s| is| does) ${A_BOAT} (?:do|go|going)$`),
  new RegExp(`^what(?:'s| is| are)? ${A_BOAT} (?:doing|about|up to|waiting for|at|to do|for)(?: (?:now|there|alongside|here))*$`), new RegExp(`^what (?:has )?(?:happened to|become of|became of|keeps|is keeping|is holding(?: up)?) ${A_BOAT}(?: up)?$`),
  new RegExp(`^why (?:is|'s|has|does|hasn't|isn't|doesn't) ${A_BOAT} (?:still|not|yet|just|only|gone|go|shoved|shove|left|away|sitting|lying|here|there|alongside|waiting|been|is|off)(?: .*)?$`),
  new RegExp(`^(?:is|has|will) ${A_BOAT} (?:away|gone|left|off|shoved off|in sight|ready|manned|alongside|loaded|still here|still alongside|still there|on her way|sent|be off|go|stowed|aboard|afloat|hoisted (?:in|out|up)|coming(?: (?:back|in|off))?|back)(?: (?:yet|now|soon|already|still|to go))*$`),
  new RegExp(`^(?:when|how long|how soon)(?: .*?)? (?:will |does |till |until |before )?${A_BOAT} (?:will )?(?:be (?:off|away|ready|gone)|go(?:es)?|leaves?|shoves? off|is (?:away|off|ready|gone))$`),
  new RegExp(`^(?:are|have) (?:they|passengers|the passengers|4|the 4|the four|our guests)(?: all)?(?: got)? (?:in|in to|into|down in|aboard) ${A_BOAT}(?: (?:yet|now|already))*$`),
  new RegExp(`^who is in ${A_BOAT}$|^how many (?:are|have we)(?: (?:in|got in|aboard)) ${A_BOAT}(?: (?:now|yet))?$`),
];
const BOATS_ASKED: Record<string, string> = { "first cutter": "first-cutter", cutter: "first-cutter", "second cutter": "second-cutter", launch: "launch", barge: "barge", pinnace: "pinnace", "jolly boat": "jolly-boat", jolly: "jolly-boat" };
function boatAskedAfter(said: string): string | null {
  for (const f of BOAT_ASKED) { const m = f.exec(said), named = m?.slice(1).find((x) => x && BOATS_ASKED[x]); if (named) return BOATS_ASKED[named]!; }
  return null;
}

const WHY_THIS_COURSE = /^why (?:(?:are|is) (?:we|she|ship|you) (?:steering|heading|sailing|standing|going|running|keeping|on)\b|this course\b|that course\b|(?:are|is) (?:we|she|ship) on this course\b|(?:did|do|have) you (?:alter|change|turn|bear|haul)\b)/;

/** Words that add nothing to an order once its verb is known. */
const FILLERS = new Set(["her", "us", "now", "smartly", "we'll", "let's", "lets", "put"]);

const clean = (s: string, keepsHer = false) => s.split(" ").filter((w) => w && (!FILLERS.has(w) || (keepsHer && w === "her"))).join(" ");

const nothing = (intent: Intent) => (rest: string): SlotResult => (rest === "" ? intent : null);

const course = (missing: string) => (rest: string): SlotResult => {
  if (rest === "") return { missing };
  const deg = parseCourse(rest);
  if (deg !== null) return { kind: "steer", course: { kind: "absolute", deg } };
  // A course and the distance to run on it: "ese 9.3 cables", "330 for 2 miles".
  const run = findDistance(rest);
  if (!run || run.index + run.text.length !== rest.length) return null;
  const head = rest.slice(0, run.index).trim().replace(/ for$/, "");
  const on = parseCourse(head);
  return on === null ? null : { kind: "steer", course: { kind: "absolute", deg: on }, distanceNm: run.nm };
};

const windTurn = (sign: 1 | -1) => (rest: string): SlotResult => {
  if (rest === "") return { kind: "steer", course: { kind: "wind", deg: sign * POINT } };
  const deg = parseAmount(rest);
  return deg === null ? null : { kind: "steer", course: { kind: "wind", deg: sign * deg } };
};

const relative = (rest: string): SlotResult => {
  if (rest === "") return { missing: "What course, sir?" };
  const deg = parseRelative(rest);
  return deg === null ? null : { kind: "steer", course: { kind: "relative", deg } };
};

const FRAMES: Frame[] = [
  {
    verb: "steer",
    phrases: ["", "steer", "course", "make your course", "set a course of", "set a course", "come to", "hold on", "bring her round to",
      "bring her to", "lay her on", "lay her", "head to course", "head", "head up to", "head up to the", "head her up to", "head her up to the", "bring her up to the", "put her to head", "put the helm down and put her to head", "bring her up to", "make it", "set course", "set course to", "set a course to",
      "steer a course", "steer a course of", "steer course", "make course", "make a course of", "make her course"],
    read: course("What course, sir?"),
  },
  { verb: "steer", phrases: ["", "bring her", "alter course", "come", "bring", "steer", "turn"], read: relative },
  {
    verb: "steer",
    phrases: ["luff her", "luff", "luff up", "bring her up", "come up", "keep her up", "closer to the wind", "head up"],
    read: windTurn(1),
  },
  {
    verb: "steer",
    phrases: ["keep her away", "keep away", "bear away", "bear off", "further off the wind", "off the wind", "fall off",
      "fall off the wind", "let her fall off", "let her fall off the wind"],
    read: windTurn(-1),
  },
  {
    verb: "steer",
    phrases: ["steady as she goes", "steady as you go", "steady so", "steady her", "steady", "keep her so",
      "hold her steady", "hold your course", "hold the course", "hold this course", "keep this course", "keep her as she goes", "as she goes", "meet her and steady"],
    read: nothing({ kind: "steer", course: { kind: "relative", deg: 0 } }),
  },
  // The captain at the glass, calling the way to go (the-pilots-channel.md, PC4): a little is three degrees, plainly six, a good deal twelve.
  { verb: "steer", phrases: [""], whole: true, read: callToHelm },
  // The helm orders as they went in 1796 (T27): the tiller to port sends her head to starboard. A point, as "luff".
  { verb: "steer", phrases: ["port your helm", "port the helm", "port helm"], read: nothing({ kind: "steer", course: { kind: "relative", deg: 11.25 } }) },
  { verb: "steer", phrases: ["starboard your helm", "starboard the helm", "starboard helm"], read: nothing({ kind: "steer", course: { kind: "relative", deg: -11.25 } }) },
  {
    verb: "full-and-by",
    phrases: ["full and by", "keep her full and by", "close hauled", "bring her close hauled", "haul your wind", "on a wind",
      "by the wind", "as close to the wind as she'll lie"],
    read: (rest) => {
      const run = endsWithRun(rest), side = run ? run.before : rest, limit = run ? { ...(run.distanceNm !== undefined ? { distanceNm: run.distanceNm } : { minutes: run.minutes }) } : {};
      if (side === "") return { kind: "full-and-by", ...limit };
      const tack = parseTack(side);
      return tack ? { kind: "full-and-by", tack, ...limit } : null;
    },
  },
  {
    verb: "tack",
    phrases: ["tack", "tack ship", "tack her", "come about", "ready about", "go about", "put her about", "bring her about",
      "about ship", "stations for stays"],
    read: nothing({ kind: "tack" }),
  },
  {
    verb: "wear",
    phrases: ["wear", "wear ship", "wear her", "wear her round", "stand by to wear ship", "wear onto the other tack"],
    read: nothing({ kind: "wear" }),
  },
  {
    verb: "heave-to",
    phrases: ["heave to", "heave her to", "lie to", "lay to", "bring her to", "stop her heave to", "take the way off her", "take the way off"],
    read: nothing({ kind: "heave-to" }),
  },
  // Into the wind with the way she has (T273), read whole: "luff her up" alone is a point.
  { verb: "round-up", phrases: [""], whole: true, keepsHer: true, raw: true, read: readRoundUp },
  {
    verb: "refit",
    phrases: ["haul off and refit", "haul off to refit", "haul off and repair", "haul off to repair", "haul off and repair the rigging",
      "draw off and refit", "stand off and refit", "bear away and refit", "get out of range and refit", "haul off and knot and splice", "refit"],
    read: nothing({ kind: "refit" }),
  },
  {
    // Off the land for an offing (T187, 3): the master chooses the course. "Stand off from the brig" is a distance kept.
    verb: "stand-out",
    phrases: ["stand out to sea", "stand her out to sea", "stand out", "stand us out to sea", "put to sea", "put her to sea", "put out to sea", "head out to sea", "go out to sea",
      "take her out to sea", "take us further out", "take her further out", "stand further out", "take us farther out", "take her farther out", "take us further off the land", "take us out to sea", "take her to sea", "steer out to sea", "sail out to sea", "make for the open sea", "stand off the land", "stand off land",
      "stand off from the land", "stand off shore", "stand off the shore", "stand off from the shore", "stand off the coast", "stand off from the coast", "stand away from the land",
      "stand away from the shore", "stand clear of the land", "stand off and make an offing", "haul off the land", "haul off from the land", "haul off the shore", "draw off from the land",
      "claw off", "claw off the land", "claw off the shore", "claw her off the land", "claw her off", "make an offing", "make a good offing", "get an offing", "get a good offing",
      "gain an offing", "get clear of the land", "get her clear of the land", "get us clear of the land", "get off the land", "get away from the land", "keep clear of the land"],
    read: nothing({ kind: "stand-out" }),
  },
  // A night's service in plain words (T218), read whole.
  { verb: "ask", phrases: [""], whole: true, keepsHer: true, raw: true, read: readServiceAsk },
  { verb: "stand-in", phrases: [""], whole: true, keepsHer: true, raw: true, read: readStandIn },
  { verb: "wait-for", phrases: [""], whole: true, keepsHer: true, raw: true, read: (rest) => readWait(rest) },
  { verb: "stand-out", phrases: [""], whole: true, keepsHer: true, raw: true, read: readBeGone },
  { verb: "beat-to", phrases: ["beat to", "beat up", "beat"], read: (rest) => beat(rest) },
  {
    verb: "make-sail",
    phrases: ["", "make sail", "make", "set", "under", "shorten sail to", "shorten to", "reduce to", "take her down to",
      "strip her to", "down to"],
    read: (rest, ctx) => {
      if (rest === "") return { missing: "What sail shall I make, sir?" };
      const preset = parsePreset(rest, ctx);
      return preset ? { kind: "make-sail", preset } : null;
    },
  },
  ...fixedSail({
    "reefed topsails": ["reef topsails", "reef the topsails", "take a reef in the topsails"],
    "close-reefed topsails": ["close reef the topsails", "close reef topsails"],
    "bare poles": ["take in all sail", "hand all sail", "take in the sails", "take in all the sails", "take in our sails", "take the sail off her", "take the sails off her", "have the sail off her", "get the sail off her", "furl all sail", "furl all the sails"],
    "all sail": ["crowd sail", "crowd on sail", "crowd all sail", "crowd on all sail", "studding sails", "set studding sails", "set the studding sails", "make sail studding sails",
      "studding sails alow and aloft", "set studding sails alow and aloft", "make all sail studding sails alow and aloft"],
  }),
  {
    verb: "carry-sail",
    phrases: ["make all sail she can carry", "make all the sail she can carry", "make all sail she can handle",
      "make all the sail she can handle", "make all sail she will bear", "make all the sail she will bear",
      "make all sail she will carry", "make all sail she can bear", "make all the sail she can bear",
      "set all sail she can carry", "set all the sail she can carry", "set all sail she will bear",
      "set all the sail she will bear", "set all sail she can bear", "set all the sail she can bear",
      "set all sail she'll bear", "set all the sail she'll bear", "make all sail she'll bear",
      "make all the sail she'll bear", "carry all she'll bear", "carry all the sail she'll bear",
      "all sail she'll bear", "all the sail she'll bear", "all sail she will bear", "all the sail she will bear", "all sail she can carry", "all the sail she can carry",
      "carry all she will bear", "carry all the sail she will bear", "carry all she can",
      "carry all sail she can", "carry all the sail she can", "crack on", "crack on sail", "pile on all she will bear"],
    read: nothing({ kind: "carry-sail" }),
  },
  {
    verb: "shift-sail",
    phrases: ["shorten sail", "take in sail", "take in some sail", "reduce sail", "reduce sails", "decrease sail", "take some sail off",
      "take sail off", "take in sails", "take sails in", "take sail in", "take in some sails", "shorten sails"],
    read: step("less", /^(?:(?:again|further|a little|a bit|a touch) ?)?(?:to (?:slow|slow down|ease))?$/),
  },
  {
    verb: "shift-sail",
    phrases: ["make more sail", "set more sail", "more sail", "increase sail", "increase sails", "add sail", "add more sail"],
    read: step("more", /^(?:again|a little|a bit|a touch)?$/),
  },
  {
    verb: "shift-sail",
    phrases: ["take in a reef", "take in another reef", "take another reef", "another reef"],
    read: step("reef", /^(?:in the topsails)?$/),
  },
  {
    verb: "shift-sail",
    // "The reefs" (T97): with one reef in, as she mostly has, it is the same order; with two, the next comes out.
    phrases: ["shake out a reef", "shake a reef out", "let out a reef", "let a reef out", "shake out another reef",
      "shake out the reefs", "shake the reefs out", "shake out reefs", "shake out all reefs", "shake out all the reefs", "let out the reefs"],
    read: step("unreef", /^(?:(?:in|of|from) the topsails)?$/),
  },
  { verb: "handle-sail", phrases: ["clew up", "haul up", "brail up", "brail in", "haul down"], read: sailWork("clew-up") },
  { verb: "handle-sail", phrases: ["furl", "hand", "stow"], read: sailWork("furl") },
  // "Take in sails", with no "all", is a step shorter (shift-sail, above), not every sail furled: the user's journals.
  { verb: "handle-sail", phrases: ["take in"], read: (rest, ctx) => (/^(?:the |some )?sails?$/.test(rest) ? null : sailWork("furl")(rest, ctx)) },
  { verb: "handle-sail", phrases: ["set"], read: sailWork("set", true) },
  { verb: "handle-sail", phrases: ["sheet home", "loose and set", "sheet home and hoist"], read: sailWork("set") },
  { verb: "handle-sail", phrases: ["let fly", "let go"], read: sailWork("let-fly") },
  // The courses hauled up for action and let fall again (T125; docs/references/fighting-sail.md): "up courses", "let
  // fall the foresail", "haul aboard the tacks" (the tack hauled down brings the course's weather clew to the deck).
  { verb: "handle-sail", phrases: ["up"], read: (rest, ctx) => (COURSES_SAILS.test(rest) ? sailWork("clew-up")(rest, ctx) : null) },
  { verb: "handle-sail", phrases: ["let fall"], read: sailWork("set") },
  { verb: "handle-sail", phrases: ["haul aboard", "board"], read: (rest) => {
    const m = /^(?:the )?(?:(fore|main) )?tacks?$|^(?:the )?fore and main tacks$/.exec(rest);
    if (!m) return null;
    return { kind: "handle-sail", work: "set", sails: m[1] ? `${m[1]} course` : "courses" };
  } },
  { verb: "handle-sail", phrases: ["reef", "take a reef in", "put a reef in"], read: sailWork("reef") },
  {
    // Every taking-in begins with a spill, so "spill the sails and set topsails" is the plan alone.
    verb: "make-sail",
    phrases: ["spill the sails and set", "spill the sails and make sail", "spill everything and set", "spill everything but",
      "spill all but", "spill everything except", "spill the sails but", "spill all the sails but",
      "spill everything and leave only", "spill the sails and leave only", "spill everything and leave", "spill the sails and leave"],
    read: (rest, ctx) => {
      const preset = parsePreset(rest.replace(/ only$/, "").replace(/ (?:drawing|set|standing)$/, ""), ctx);
      return preset ? { kind: "make-sail", preset } : null;
    },
  },
  {
    verb: "sail-course",
    phrases: ["sail the course", "sail course", "carry on round the course", "take her round the course", "sail the rest of the course",
      "finish the course"],
    read: nothing({ kind: "sail-course" }),
  },
  {
    verb: "round",
    phrases: ["round", "leave"],
    read: (rest, ctx) => {
      const m = /^(.*?)(?: to (larboard|port|starboard))?$/.exec(rest)!;
      return target(m[1]!, ctx, "Which mark, sir?", (mark) => {
        const side = m[2] ? parseSide(m[2]) : null;
        return side ? { kind: "round", mark, side } : { kind: "round", mark };
      });
    },
  },
  {
    verb: "make-for",
    phrases: ["make for", "steer for", "stand for", "head for", "lay a course for", "stand towards", "make towards", "beat up to",
      "return to", "go back to", "stand in for", "stand in to", "set course for", "set course to", "set a course for", "set a course to",
      "steer towards", "head towards"],
    keepsHer: true,
    read: (rest, ctx) => {
      // A point given from a named place (J6's UAT): "stand in to a mile north of the cove".
      const off = findOffPlace(rest, ctx);
      if (off) return { kind: "make-for", ...off };
      // "Make for the beach": in nearer the land, as "head for the beach" is (2026-12-31), unless a mark goes by the name.
      if (/^(?:the |that )?(?:beach|shore|land|coast)$/.test(rest) && !parseMark(rest, ctx)) return { kind: "stand-in" };
      return target(rest, ctx, "Make for what, sir?", (t) => ({ kind: "make-for", target: t }));
    },
  },
  {
    // The same in a landsman's words (learning-the-ropes.md), of a mark that he can see and of nothing else: "go to quarters" is another matter.
    verb: "make-for",
    phrases: ["go to", "go towards", "go toward", "go over to", "sail to", "sail for", "sail towards", "sail toward", "head to", "head over to", "steer to", "take us to", "take her to", "take the ship to",
      "bring us to", "get us to", "get to", "run down to", "run for", "approach", "turn to", "turn towards", "turn toward", "steer towards", "steer toward", "aim for", "point at", "point her at", "point us at", "set sail for", "set sail to",
      "set off for", "set out for", "move to", "move towards", "go near"],
    read: (rest, ctx) => { const t = rest && parseMark(rest, ctx); return t ? { kind: "make-for", target: t } : null; },
  },
  {
    // Steer to meet a vessel under way where she will be (make-for-and-intercept.md).
    verb: "intercept",
    phrases: ["intercept", "cut off", "head off", "steer to intercept", "shape a course to intercept", "set a course to intercept"],
    keepsHer: true,
    read: (rest, ctx) => target(rest, ctx, "Intercept what, sir?", (t) => ({ kind: "intercept", target: t })),
  },
  {
    // Take the weather gauge of her: station directly to windward of her (the-masters-close-orders.md).
    verb: "gauge",
    phrases: ["take the weather gauge of", "take the weather gauge from", "take the weather gauge", "get the weather gauge of", "get the weather gauge",
      "gain the weather gauge of", "gain the weather gauge", "win the weather gauge of", "win the weather gauge", "take the weather gage of",
      "take the weather gage", "get the weather gage of", "get the weather gage", "get to windward of", "work to windward of", "gain the wind of",
      "get the wind of", "take the wind of", "keep the weather gauge of", "keep the weather gauge", "hold the weather gauge of", "hold the weather gauge"],
    read: (rest, ctx) => {
      const { words, range } = trailingDistance(rest);
      return vesselNamed(words, ctx, (t) => (range === undefined ? { kind: "gauge", target: t } : { kind: "gauge", target: t, range }));
    },
  },
  {
    // Close her and run parallel to her, so far off (the user's UAT, 2026-12-18): her beam, on the side we are on, read whole.
    verb: "keep-station",
    phrases: [""],
    whole: true,
    keepsHer: true,
    read: readParallel,
  },
  {
    // Keep her on our beam (the-masters-close-orders.md): station on her beam, on the side we are on.
    verb: "keep-station",
    phrases: ["keep", "hold"],
    read: (rest, ctx) => {
      const { words, range } = trailingDistance(rest);
      const said = ` ${words} `, beam = / (?:on our beam|abeam of us|abeam|on our broadside) /;
      // On our starboard beam (T27): keeping her course beside her, we are on her larboard beam.
      const sided = said.match(/ on our (starboard|larboard|port) (?:beam|broadside) /);
      if (sided) return onHerBeam(said.replace(sided[0], " ").trim(), range, ctx, sided[1] === "starboard" ? "larboard" : "starboard");
      if (!beam.test(said)) return null;
      return onHerBeam(said.replace(beam, " ").trim(), range, ctx);
    },
  },
  {
    // "Range up on her beam", "come up on her weather beam" (T97): her beam, a cable off
    // unless a distance is said, on the side said or the side we are on.
    verb: "keep-station",
    phrases: ["range up on", "come up on"],
    read: (rest, ctx) => {
      const { words, range } = trailingDistance(rest);
      const beam = /^(?:(.*?)(?:'s|s'|') )?(?:(weather|lee|starboard|larboard|port) )?(?:beam|broadside)$/.exec(words);
      if (!beam) return null;
      const who = (beam[1] ?? "").replace(/^(?:her|him)$/, "");
      const side = beam[2] === "port" ? "larboard" : (beam[2] as StationPosition["side"] | undefined);
      const position: StationPosition = { part: "beam", ...(side ? { side } : {}), range: range ?? RANGE_UP };
      return vesselNamed(who, ctx, (t) => ({ kind: "keep-station", target: t, mode: "station", position }));
    },
  },
  {
    verb: "keep-station",
    phrases: ["keep abeam of", "hold abeam of", "stay abeam of", "keep on the beam of", "stay on the beam of"],
    read: (rest, ctx) => {
      const { words, range } = trailingDistance(rest);
      return onHerBeam(words, range, ctx);
    },
  },
  {
    // Cross her stern and rake her (the-masters-close-orders.md): one order, read whole, never split at "and".
    verb: "rake",
    phrases: [""],
    whole: true,
    keepsHer: true,
    read: (rest, ctx) => {
      const m = /^(?:cross|cross under|pass under|pass across|run under|get under|work under) (?:(.+?)(?:'s|s')? )?stern(?: and (?:rake|fire into) (?:her|him|them|it))?$/.exec(rest)
        ?? /^(?:rake the stern of|rake) (.*?)(?:'s|s')?(?: stern)?$/.exec(rest)
        // "Bear up and rake her" (T97): bearing up to pass under her stern, the Pelican's against the Argus.
        ?? /^(?:bear up|bear away|keep (?:her )?away) (?:and|to) rake (.*?)(?:'s|s')?(?: stern)?$/.exec(rest);
      if (!m) return null;
      const who = (m[1] ?? "").replace(/^(?:her|him)$/, "");
      return vesselNamed(who, ctx, (t) => ({ kind: "rake", target: t }));
    },
  },
  {
    // "beat to no 1": only when a mark in sight is named, never asked about ("beat to quarters").
    verb: "make-for",
    phrases: ["beat to"],
    read: (rest, ctx) => {
      const id = parseMark(rest, ctx);
      return id ? { kind: "make-for", target: id } : null;
    },
  },
  {
    verb: "bring-to",
    phrases: ["bring to by", "bring to close to", "bring to near", "heave to by", "heave to near", "heave to close to",
      "heave her to by", "heave her to near"],
    read: (rest, ctx) => target(rest, ctx, "Bring to by what, sir?", (t) => ({ kind: "bring-to", target: t })),
  },
  {
    // Lay her aboard (the hoy): "her" is the quarry of the boarding in hand. "Starboard side to" is our side, so she lies on her larboard.
    verb: "lay-aboard",
    phrases: ["lay her aboard", "lay her alongside", "lay us alongside", "range up alongside", "bring her alongside", "lay aboard",
      "lay alongside", "go alongside", "run alongside", "run her alongside", "range up alongside her", "come alongside",
      "bring us alongside", "put us alongside", "put her alongside", "get alongside", "get us alongside", "take us alongside",
      "take her alongside", "come up alongside"],
    read: (rest, ctx) => {
      const s = readLaySide(rest);
      const name = s.rest.replace(/^(?:of|to) /, "");
      const her = herVessel(ctx);
      if (name === "") return her ? layAboard(her, s) : { missing: whichVessel(ctx) };
      const id = parseMark(name, ctx);
      if (id) return layAboard(id, s);
      return looksLikeName(name.split(" ")) ? { missing: whichVessel(ctx) } : null;
    },
  },
  {
    // "lay the hoy aboard": the vessel named between the verb and "aboard" or "alongside", never asked about.
    verb: "lay-aboard",
    phrases: ["lay"],
    read: (rest, ctx) => {
      const m = /^(.+?) (?:aboard|alongside)(?: (.+))?$/.exec(rest);
      if (!m) return null;
      const s = readLaySide(m[2] ?? "");
      if (s.rest !== "" && parseMark(s.rest, ctx) === null) return null; // words after it that are no side: not read here
      const id = parseMark(m[1]!, ctx);
      if (id) return layAboard(id, s);
      // A vessel named that is not in sight: which, then, of those that are.
      return looksLikeName(m[1]!.split(" ")) ? { missing: whichVessel(ctx) } : null;
    },
  },
  {
    verb: "keep-station",
    phrases: ["match speed with", "match speed to", "match our speed to", "match our speed with", "match the speed of", "match",
      "keep pace with", "keep company with", "set sails to match speed with", "set sail to match speed with", "set sails to match",
      "trim sails to match speed with", "trim to match speed with", "hold our place on", "keep our place on"],
    read: stationOrder("match"),
  },
  {
    verb: "keep-station",
    phrases: ["keep station", "take station", "take up station", "take up a station", "take a station", "hold station",
      "keep your station", "keep our station", "station ourselves", "form on"],
    read: stationOrder("station"),
  },
  {
    // A speed over or under a vessel's: the whole clause, in many shapes ("give us a knot on the hoy", "half a knot slower than her").
    verb: "keep-station",
    phrases: [""],
    keepsHer: true,
    whole: true,
    read: (rest, ctx) => {
      const g = readGain(rest, ctx);
      if (!g) return null;
      if (g.vessel && !ctx.vessels?.includes(g.vessel)) return null;
      const target = g.vessel ?? herVessel(ctx);
      return target ? { kind: "keep-station", target, mode: "match", gainKn: g.gainKn } : { missing: whichVessel(ctx) };
    },
  },
  {
    // A speed of our own: "make four knots".
    verb: "keep-speed",
    phrases: [""],
    read: (rest) => {
      const kn = readOwnSpeed(rest);
      return kn === null ? null : { kind: "keep-speed", kn };
    },
  },
  {
    // "Follow her motions": only with the word, so that "follow the hoy two cables astern" stays the master's station.
    verb: "keep-station",
    phrases: ["follow the motions of", "follow motions of"],
    read: followMotions(false),
  },
  { verb: "keep-station", phrases: ["follow"], read: followMotions(true) },
  {
    verb: "keep-station",
    phrases: ["close", "close on", "close with", "close up on", "close up with", "close up to", "close up", "close in on",
      "close the distance to", "close the distance with", "close the distance on", "close the distance", "close the range to",
      "close the range with", "close the range", "chase", "give chase to", "give chase", "run down on", "run down", "come up with",
      "overhaul", "bear down on", "bear down upon", "edge down on", "close to", "go after", "pursue", "run after", "get after", "after"],
    read: stationOrder("close"),
  },
  {
    verb: "keep-station",
    phrases: ["separate from", "separate", "open the distance from", "open the distance to", "open the distance", "open the range from",
      "open the range to", "open the range", "open from", "draw off from", "draw off", "haul off from", "haul off", "stand off from",
      "stand off", "drop back from", "drop back", "fall back from", "fall back", "sheer off from", "sheer off",
      "increase the distance from", "increase the range from"],
    read: stationOrder("separate"),
  },
  {
    // "Match course with the hoy": her course named in the phrase itself.
    verb: "match-course",
    phrases: ["match course", "match courses", "match heading", "match headings", "match our course", "match our heading", "match the course",
      "match the heading", "steer the same course", "steer the course of", "steer as", "sail parallel", "run parallel", "steer parallel", "conform"],
    read: herCourse("named"),
    shared: true,
  },
  // "Match her course": the course among the words that follow. "Steer her course", "follow the hoy's course": only with the vessel in the words.
  { verb: "match-course", phrases: ["match"], read: herCourse("word"), shared: true },
  { verb: "match-course", phrases: ["steer", "follow", "keep to", "hold to"], read: herCourse("vessel"), keepsHer: true, shared: true },
  {
    verb: "belay",
    phrases: ["belay", "belay that", "belay that order", "belay the last order", "cancel that", "cancel that order", "as you were"],
    read: nothing({ kind: "belay" }),
  },
  {
    // Who has the helm, the sails or the ship (docs/design/the-con.md, C2).
    verb: "ask",
    phrases: ["who has the helm", "who has the con", "who has the sails", "who has the ship", "who has the deck", "who has her", "who is conning", "who is conning the ship",
      "who cons the ship", "who cons her", "who has the helm and the sails", "who has the helm and sails", "have i the helm", "have i the ship", "have you the helm", "have you the ship",
      "do i have the helm", "do i have the ship", "do you have the helm", "do you have the ship", "do you have the sails", "do i have the sails"],
    read: nothing({ kind: "ask", about: "con" }),
  },
  {
    // What the guns hold, of the first lieutenant (the user's UAT, 2026-12-10): read whole.
    verb: "ask",
    phrases: [""],
    whole: true,
    read: (rest) => readGunsQuestion(rest),
  },
  {
    // Will the guns bear on her, and when will they be ready, of the first lieutenant (T96 item 4): read whole.
    verb: "ask",
    phrases: [""],
    whole: true,
    keepsHer: true,
    read: (rest, ctx) => readGunsBearQuestion(rest, ctx) ?? readGunsReadyQuestion(rest),
  },
  {
    // At quarters, and whether she has struck (T148, c): read whole.
    verb: "ask",
    phrases: [""],
    whole: true,
    keepsHer: true,
    read: (rest, ctx) => readQuartersQuestion(rest) ?? readStruckQuestion(rest, ctx) ?? readFirstQuestion(rest),
  },
  {
    // The work in hand, of the first lieutenant (T61, the user's UAT 2026-12-14): read whole, with the job named if one is.
    verb: "ask",
    phrases: [""],
    whole: true,
    read: (rest) => readWorkQuestion(rest),
  },
  {
    // The well sounded (real-damage.md, step 4): the carpenter says what water is in her.
    verb: "ask",
    phrases: ["sound the well", "sound the pump well", "sound the pumps", "how much water in the hold", "how much water is in the hold", "how much water in the well",
      "how much water is in the well", "how much water has she", "how much water", "what water is in the hold", "what water in the well", "is she making water",
      "is she taking water", "is she taking in water", "what is the water in the well", "what's the water in the well", "what is the water in the hold", "what's the water in the hold", "water in the well", "what's the carpenter's report", "what is the carpenter's report", "the carpenter's report", "carpenter's report"],
    read: nothing({ kind: "ask", about: "well" }),
  },
  {
    // The men lost (real-damage.md, step 3): in action the first lieutenant's rough word, after it the surgeon's count.
    verb: "ask",
    phrases: ["how many men have we lost", "how many have we lost", "what have we lost", "what is our loss", "what are our losses", "our losses", "our loss",
      "how many killed", "how many wounded", "how many killed and wounded", "how many dead", "how many dead and wounded", "what are the casualties", "casualties",
      "what is the butcher's bill", "the butcher's bill", "butcher's bill", "what's the butcher's bill", "how many men down", "how many men are down", "the surgeon's report",
      "what is the surgeon's report", "send to the surgeon"],
    read: nothing({ kind: "ask", about: "losses" }),
  },
  {
    // The people's mood (the-ships-company-plan.md, K1): the first lieutenant's word of the company and its belief in the captain.
    verb: "ask",
    phrases: ["how are the people", "how are the men", "how are the hands", "how is the crew", "how is the ship's company", "how are the ship's company",
      "how are the people taking it", "how are the men taking it", "what is the mood of the people", "what's the mood of the people", "what is the mood of the men",
      "what's the mood of the men", "what is the mood on the lower deck", "what's the mood on the lower deck", "the mood of the people", "the mood of the men",
      "how do the people stand", "what do the people think of me", "what do the men think of me", "what do the people think of their captain",
      "are the men in good heart", "are the people in good heart", "are the men happy", "are the people happy", "the people's spirits", "the men's spirits",
      "how are the people's spirits", "how are the men's spirits", "what kind of company have we", "what sort of company have we", "what are the people like"],
    read: nothing({ kind: "ask", about: "people" }),
  },
  {
    // Our damage, as it has been reported (playtest 2026-12-11): the first lieutenant says what has been told.
    verb: "ask",
    phrases: ["what is our damage", "what's our damage", "our damage", "damage report", "report damage", "report the damage", "what damage have we taken",
      "what damage have we", "what damage", "how badly are we hurt", "how badly are we damaged", "how is the ship", "are we damaged",
      "what is the damage", "the damage", "give me a damage report", "what is the state of the ship", "state of the ship", "the state of the ship",
      "carpenter report", "damage", "any damage", "what is the damage", "what's the damage", "how bad is the damage", "how bad is it", "report on the damage", "full damage report", "a damage report", "damage and repairs",
      "what repairs are in hand", "what repairs are under way", "what are the repairs", "how are the repairs going", "how go the repairs",
      "repairs report", "report the repairs", "the carpenter's report", "send for the carpenter's report", "what is being repaired"],
    read: nothing({ kind: "ask", about: "damage" }),
  },
  {
    // Every vessel in sight, and those lost to sight (playtest 2026-12-11): the master names each, with how she bears.
    verb: "ask",
    phrases: ["what vessels are in sight", "what ships are in sight", "what sails are in sight", "what sail is in sight", "what is in sight", "what's in sight",
      "what do you see", "what can you see", "what can we see", "what ships can you see", "what vessels can you see", "where are the merchants",
      "where is the convoy", "where are the french", "where is the enemy", "where are the enemy", "report the sails in sight", "sails in sight",
      "how many sail in sight", "how many sail are in sight", "anything in sight", "is anything in sight", "who is in sight", "what's about",
      "where are they all", "report all vessels in sight", "list the vessels in sight",
      "any french ships about", "any ships about", "are there any ships about", "any french ships", "any enemy ships about", "is there anyone about", "any ships near us",
      // Lanterns on the cliff path (the-cliff-path.md).
      "do you see any lantern on the cliff", "do you see any lanterns on the cliff", "any lanterns on the cliff", "any lanterns", "what lanterns can you see", "where are the lanterns", "where is the lantern", "what of the lanterns",
      "how long until the lantern is over the beach", "how long until the lanterns are over the beach", "how long until they are over the beach", "how far off are the lanterns", "how far off is the lantern"],
    read: nothing({ kind: "ask", about: "sight" }),
  },
  {
    // Our prizes, and what has struck and is not yet boarded (playtest 2026-12-11): the first lieutenant's count.
    verb: "ask",
    phrases: ["how many prizes have we", "how many prizes do we have", "how many prizes", "what prizes have we", "what prizes do we have", "what prizes",
      "our prizes", "prizes", "what have we taken", "how many have we taken", "what vessels have we taken", "list the prizes", "list our prizes",
      "how many prizes have we taken"],
    read: nothing({ kind: "ask", about: "prizes" }),
  },
  {
    // Where our boats are (T62, the user's UAT: "what boat is on board"): the first lieutenant names each.
    verb: "ask",
    phrases: ["where are our boats", "where are the boats", "where are boats", "what boat is on board", "what boats are on board", "what boat is aboard",
      "what boats are aboard", "what boats have we", "what boats do we have", "which boats are aboard", "which boat is aboard", "our boats", "boats", "the boats",
      "where are our boats now", "what boats are left", "what boat have we left", "have we a boat", "have we a boat to send"],
    read: nothing({ kind: "ask", about: "boats" }),
  },
  {
    // Her position by the master's reckoning (T5, the user 2026-12-11): latitude and longitude by account, and from her last known point.
    verb: "ask",
    phrases: ["what's our position", "what is our position", "what's the ship's position", "what is the ship's position", "where are we",
      "take a fix", "take a fix of our position", "prick off our position", "prick off our position on the chart", "prick our position on the chart", "prick off our place", "prick off our place on the chart", "plot our position", "plot our position on the chart", "fix our position", "get a fix", "where are we now", "where am i", "where am i now", "where is the ship", "where are we on the chart", "where are we by account", "where are we by dead reckoning", "where do you make us", "where do you reckon we are",
      "where do you make our position", "our position", "our position master", "position", "what's our latitude", "what is our latitude",
      "our latitude and longitude", "what's our latitude and longitude", "give me our position", "report our position", "the ship's position",
      "where does the reckoning put us", "what's our reckoning", "what is our reckoning", "how far have we run", "how far have we come",
      "dead reckoning", "by account"],
    read: nothing({ kind: "ask", about: "position" }),
  },
  {
    // What the master means to do with what he holds (C4).
    verb: "ask",
    phrases: ["what are your intentions", "what is your intention", "your intentions", "what do you intend", "what do you intend to do", "what do you mean to do", "what are you about",
      "what are you doing", "what are you up to", "what is your plan", "what do you plan", "what do you plan to do", "how do you mean to do it", "state your intentions"],
    read: nothing({ kind: "ask", about: "intentions" }),
  },
  {
    // "Why are we steering north-north-west?" (T82): his intentions, which say why.
    verb: "ask",
    phrases: [""],
    whole: true,
    read: (rest) => (WHY_THIS_COURSE.test(rest) ? { kind: "ask", about: "intentions" } : null),
  },
  {
    // Which way she is heading (docs/review/mission-2-rehearsal.md): the officer of the watch gives her head, and the course she is to steer.
    verb: "ask",
    phrases: [""],
    whole: true, keepsHer: true, raw: true,
    read: (rest, ctx) => (headingAsked(rest, ctx) ? { kind: "ask", about: "heading" } : null),
  },
  {
    // "Which ship?" (T82, said to a warning just given): the officer names the vessel he spoke of.
    verb: "ask",
    phrases: ["which ship", "which vessel", "which 1", /* "which one", its number made a figure */ "which is it", "which ship is that", "which vessel is that", "which ship do you mean",
      "which vessel do you mean", "which ship is it", "which of them", "which ship is she"],
    read: nothing({ kind: "ask", about: "which" }),
  },
  {
    // What water she is in (the-coast.md, CS6): the master gives the last cast of the lead, or has one got.
    verb: "ask",
    phrases: ["what water have we", "what water have we got", "what water are we in", "what water is she in", "what water do we have", "what water under us",
      "what water under her", "what water is there", "what water", "what depth have we", "what depth is there", "what depth", "what is the depth", "what's the depth",
      "how much water under us", "how much water under her", "how much water under the keel", "how much under our keel", "how much bottom", "how much bottom have we", "how much bottom under us", "how much water have we under us", "how deep is it", "how deep is the water",
      "what is the sounding", "what's the sounding", "what was the last cast", "what did the lead give", "what does the lead give", "what is the lead giving",
      "how much water have we under her", "how much is under the keel", "how much is under her", "how much have we under the keel", "how much have we under her",
      "how much water have we", "how much water have we got", "how much water are we in",
      // The user's words in the UAT of the landing (T93), and the like: "here" and "of water" said too.
      "what's the depth of water here", "what is the depth of water here", "what's the depth of water", "what is the depth of water",
      "what's the depth here", "what is the depth here", "how deep is it here", "how deep is the water here", "what's the sounding here",
      "what is the sounding here", "what's the water here", "what is the water here", "how much water is there here",
      ...["", " under us", " under her", " under the keel", " under our keel", " under the ship"].flatMap((w) => [`how much water is there${w}`, ...(w ? [`how much water is${w}`, `how much water have we${w}`] : [])])],
    read: nothing({ kind: "ask", about: "depth" }),
  },
  {
    // Her draught (T93): the master gives it fore and aft.
    verb: "ask",
    phrases: ["what's our draught", "what is our draught", "what's her draught", "what is her draught", "what's the draught", "what is the draught",
      "her draught", "our draught", "the draught", "what does she draw", "what do we draw", "how much does she draw", "how much do we draw",
      "what water does she draw", "what water do we draw", "how much water does she draw", "how much water do we draw", "how much water does she need", "how much water do we need", "what water does she need",
      "how deep is our keel", "how deep is her keel", "how deep do we draw", "how many fathoms do we draw", "how many fathoms does she draw", "how many feet does she draw",
      "what's our draft", "what is our draft", "what's her draft", "what is her draft", "her draft", "our draft"],
    read: nothing({ kind: "ask", about: "draught" }),
  },
  {
    // Our own speed (the user's UAT of the first command, 2026-12-18): the officer of the watch gives the log, as the
    // slate and the status line show it. "Heave the log" is answered the same way.
    verb: "ask",
    phrases: ["what's our speed", "what is our speed", "what's her speed", "what is her speed", "what's the speed", "what is the speed",
      "our speed", "how fast are we going", "how fast are we", "how fast is she going", "how fast is she", "how fast are we sailing",
      "what are we making", "what is she making", "what's she making", "what speed are we making", "what speed is she making",
      "what speed have we", "what speed do we make", "what does the log give", "what did the log give", "what does the log say",
      "what's the log", "what is the log", "heave the log", "get the log hove", "have the log hove", "how many knots", "how many knots are we making",
      "how many knots is she making", "what knots are we making"],
    read: nothing({ kind: "ask", about: "speed" }),
  },
  {
    // How far our guns reach (the user's UAT of the first command, 2026-12-18): the first lieutenant gives each kind of
    // gun aboard, with every shot (gunRangeAnswer in orders/gun-range.ts); a kind named, that kind only.
    verb: "ask",
    phrases: ["what is the range of our guns", "what's the range of our guns", "what is the range of the guns", "what's the range of the guns", "how far do our guns reach", "how far do the guns reach", "how far will our guns carry", "how far will the guns carry", "what range have our guns", "what range do our guns have", "range of our guns", "range of the guns", "our guns' range", "what's our range", "what is our range", "what's our range with grape", "what is our range with grape", "how far will grape carry", "how far does grape carry", "what's the range of grape", "how far will canister carry", "what's the range of round shot", "how far will round shot carry", "how far will chain carry", "what's the range of chain shot", "what's the reach of our guns", "what's our effective range", "what is our effective range", "what's point blank", "what is point blank for our guns"],
    read: nothing({ kind: "ask", about: "gun-range" }),
  },
  { verb: "ask", phrases: ["what is the range of our carronades", "what's the range of our carronades", "what's the range of the carronades", "how far do our carronades reach", "how far do the carronades reach", "how far will the carronades carry", "how far will our carronades carry", "range of the carronades", "range of our carronades", "what range have the carronades", "what's our range with the carronades"], read: nothing({ kind: "ask", about: "gun-range", of: "carronades" }) },
  { verb: "ask", phrases: ["what is the range of our long guns", "what's the range of our long guns", "what's the range of the long guns", "range of the long guns", "range of our long guns", "how far do the long guns reach", "how far will the long guns carry", "how far do our long guns reach"], read: nothing({ kind: "ask", about: "gun-range", of: "long" }) },
  { verb: "ask", phrases: ["how far will the chasers carry", "how far will our chasers carry", "what's the range of the chasers", "what is the range of the chasers", "range of the chasers", "range of our chasers", "range of our chase guns", "what's the range of the chase guns", "how far do the bow chasers reach", "how far will the bow chasers carry", "how far do the chasers reach", "what range have the chasers"], read: nothing({ kind: "ask", about: "gun-range", of: "chasers" }) },
  {
    // How she rides at anchor (anchoring.md, A10b): the master names the anchor, the depth, the ground, the cable
    // veered, and whether she holds, rides hard or drives (ridingAnswer in orders/anchor-watch.ts).
    verb: "ask",
    phrases: ["how is she riding", "how does she ride", "how is she lying", "is she holding", "is the anchor holding", "does the anchor hold",
      "does she hold", "is she driving", "is the anchor dragging", "is she dragging", "how much cable have we out", "how much cable is out",
      "how much cable have we veered", "how much cable", "what scope have we", "what scope", "what is the scope", "what's the scope",
      "how is the cable", "how are we riding", "how do we ride",
      // Whether she is brought up yet (T223, the user's words).
      "are we anchored firmly", "are we firmly anchored", "are we anchored", "are we at anchor", "is the anchor firm", "are we anchored yet",
      "has it bitten", "has the anchor bitten", "has the anchor bit", "is the anchor biting", "is the anchor down", "has the anchor taken", "are we brought up",
      "is she brought up", "is the cable taut", "is the cable slack",
      // Where it is, and how the weighing goes (the user's game, 2026-12-27).
      "where is the anchor", "where's the anchor", "where is our anchor", "where's our anchor", "is the anchor up", "is our anchor up", "is the anchor up yet", "how is the anchor", "how's the anchor", "how goes the anchor", "how goes the capstan", "is the anchor secured", "is it catted", "is the anchor catted", "is the anchor aweigh", "is the anchor a-weigh", "how long till the anchor is up", "how long until the anchor is up", "are we anchored securely", "is the anchor secure", "what about the anchor", "what of the anchor", "why has it not bitten", "why hasn't it bitten", "why has the anchor not bitten", "why hasn't the anchor bitten"],
    read: nothing({ kind: "ask", about: "anchor" }),
  },
  {
    // What eases a cable that snubs (T223): more of it.
    verb: "ask",
    phrases: ["how do i stop her jerking", "how do we stop her jerking", "how can i stop her jerking", "how do i stop the jerking", "how do we stop the cable jerking", "how do i stop the cable jerking",
      "she's snubbing", "she is snubbing", "she's jerking at her cable", "she is jerking at her cable", "she's jerking at the cable", "the cable is jerking", "why is she jerking", "how can i ease the cable", "how do i ease the cable",
      "how do we ease the cable", "how do we ease her at anchor", "how do i stop her snubbing", "how do we stop her snubbing", "what will ease the cable", "will more cable ease her"],
    read: nothing({ kind: "ask", about: "snubbing" }),
  },
  {
    // The tide's turns (the-coast.md, CS7): the master's reckoning of high and low water.
    verb: "ask",
    phrases: ["when is high water", "when's high water", "what time is high water", "when will it be high water", "when is it high water", "when is low water",
      "when's low water", "what time is low water", "when will it be low water", "when is the tide high", "when does the tide turn", "when will the tide turn",
      "when does the tide make", "how is the tide", "how's the tide", "what is the tide doing", "what's the tide doing", "is the tide rising", "is the tide falling",
      "is the tide making", "is the tide ebbing", "is it flood or ebb", "high water", "low water",
      // How it sets (T224): the same answer, for he says both.
      "how does the tide run", "how is the tide running", "how is the tide setting", "how's the tide setting", "how does the tide set", "how is the stream setting", "how does the stream set", "how is the current setting",
      "which way is the tide setting", "which way does the tide set", "which way is the tide running", "which way is the stream setting", "which way is the current running",
      "what is the set of the tide", "what's the set of the tide", "what is the current doing", "what's the current doing", "what is the stream doing", "what is the current", "what's the current",
      "is there a current", "is there a current here", "is there any current", "is there a stream", "is there a stream here", "is there a tide running", "is there a set here",
      "how strong is the current", "how strong is the stream", "how strong is the tide", "how fast is the tide running", "how fast is the current",
      "are we being set", "are we being set along the shore", "is the tide setting us", "are we being carried along the shore", "is the tide carrying us", "is the current carrying us", "are we drifting along the shore"],
    read: nothing({ kind: "ask", about: "tide" }),
  },
  {
    // The pilot, with one aboard (T219): where she is, how the tide sets and the ground about her, as he has it.
    verb: "ask",
    phrases: ["what does the pilot say", "what does the pilot think", "what does the pilot advise", "what does the pilot make of it", "ask the pilot", "ask the pilot where we are", "what would the pilot do",
      "where does the pilot put us", "where does the pilot think we are", "what does the pilot know", "what does the pilot say of the tide", "what do you say pilot", "what do you say, pilot",
      "what does renouf say", "what does renouf think", "what does renouf advise", "ask renouf", "ask renouf where we are", "where does renouf put us", "renouf where are we", "pilot where are we", "renouf what do you think", "renouf what do you say", "renouf what would you do", "what would you do renouf", "what would renouf do", "ask renouf what he would do", "ask renouf what he thinks", "ask renouf about the tide", "ask the pilot about the tide", "ask the pilot what he would do", "what do you say renouf", "what do you say, renouf", "what do you think, renouf"],
    read: nothing({ kind: "ask", about: "pilot" }),
  },
  {
    // Whether she is aground (T91, T90's fault 30): the master, from where she lies and the lead.
    verb: "ask",
    phrases: ["are we aground", "is she aground", "are we on the ground", "is she on the ground", "has she taken the ground", "have we taken the ground",
      "are we on the bottom", "is she on the bottom", "are we fast", "is she fast", "have we grounded", "has she grounded", "did we ground", "did she ground",
      "are we touching", "is she touching", "are we afloat", "is she afloat", "are we still aground", "is she still aground", "are we stuck", "is she stuck"],
    read: nothing({ kind: "ask", about: "aground" }),
  },
  {
    // When the tide will float her (T91): the master, from his tables.
    verb: "ask",
    phrases: ["when will she float", "when will we float", "when does she float", "when do we float", "when will she float off", "when will she come off",
      "when will we come off", "when will we get off", "when will she lift", "when will the tide float her", "when will the flood float her",
      "how long until she floats", "how long until we float", "how long before she floats", "how long before we float", "will she float",
      "will she float off", "will the tide float her", "will the flood float her", "when can we heave her off", "when can we get her off"],
    read: nothing({ kind: "ask", about: "float" }),
  },
  {
    // The hour, and the weather (T218): a player who does not read the status line.
    verb: "ask",
    phrases: ["what time is it", "what is the time", "what's the time", "what hour is it", "what o'clock is it", "how late is it", "tell me the time", "the time", "what time do you make it"],
    read: nothing({ kind: "ask", about: "hour" }),
  },
  {
    verb: "ask",
    phrases: ["what is the weather", "what's the weather", "what is the weather like", "what's the weather like", "how is the weather", "how's the weather", "what is the weather doing",
      "what's the weather doing", "what is the wind", "what's the wind", "what is the wind doing", "what's the wind doing", "where is the wind", "how is the wind", "how's the wind", "what wind have we", "is there a storm coming", "is a storm coming",
      "which way does the wind blow", "which way is the wind", "which way is the wind blowing", "where is the wind blowing from", "what will the weather do", "what will the weather do tonight", "what is the weather going to do tonight", "what is the weather going to do", "what's the weather going to do", "what's the weather going to do tonight", "will the weather hold"],
    read: nothing({ kind: "ask", about: "weather" }),
  },
  {
    // The moon (T91): her age and phase, and when she rises or sets, from the master's almanac.
    verb: "ask",
    phrases: ["what is the moon", "what's the moon", "what moon is there", "what moon have we", "what moon tonight", "what is the moon doing", "what's the moon doing",
      "is there a moon", "is there a moon tonight", "will there be a moon", "will there be a moon tonight", "is the moon up", "where is the moon",
      "when does the moon rise", "when will the moon rise", "when is moonrise", "what time is moonrise", "when does the moon set", "when will the moon set",
      "when is moonset", "what time is moonset", "how old is the moon", "what is the moon's age", "what phase is the moon", "the moon", "moonrise", "moonset"],
    read: nothing({ kind: "ask", about: "moon" }),
  },
  {
    // The surf on the beach the boat is for (T187, 4): the master and the first lieutenant, as they have told him of it.
    verb: "ask",
    phrases: ["how is the surf", "how's the surf", "how is the surf on the beach", "how is the surf on that beach", "how's the surf on the beach", "how's the surf on that beach",
      "what is the surf like", "what's the surf like", "what is the surf like on that beach", "what's the surf like on that beach", "what's the surf like on the beach",
      "what do you make of the surf", "is there much surf", "is there any surf", "is there surf on the beach", "how bad is the surf", "how high is the surf",
      "can the boat get through the surf", "can the cutter get through the surf", "will the boat get through the surf", "can she get through the surf",
      "can we land in this surf", "can the boat land in this surf", "can we land them in this surf", "can the boat land", "is it too rough to land", "is it too rough for the boat",
      "is the surf too heavy", "is the surf too high", "is the surf going down", "how is the beach", "how's the beach", "how does the beach look", "what is the beach like",
      "what's the beach like", "the surf", "ask renouf about the surf", "ask the pilot about the surf", "ask the master about the surf"],
    read: nothing({ kind: "ask", about: "surf" }),
  },
  {
    // The bottom under her (T91): the master, from the arming of the lead, or the chart.
    verb: "ask",
    phrases: ["what is the bottom here", "what's the bottom here", "what is the bottom", "what's the bottom", "what bottom have we", "what bottom is it",
      "what bottom is there", "what is the ground here", "what's the ground here", "what ground is it", "what ground have we", "what is the holding ground",
      "what's the holding ground", "is it good holding ground", "is this good holding ground", "can we anchor here", "could we anchor here", "is this a good place to anchor", "is it safe to anchor here", "may we anchor here", "will an anchor hold here", "what does the arming show", "what's on the arming",
      "what is on the arming", "what came up on the arming", "what is the nature of the bottom", "what kind of bottom", "what sort of bottom",
      "is the bottom sand", "is the bottom rock", "is it sand or rock"],
    read: nothing({ kind: "ask", about: "bottom" }),
  },
  {
    // How to beat up to a place (T243): the boards the Tacks tool lays, by the master.
    verb: "ask",
    phrases: [""],
    whole: true,
    read: (rest, ctx) => {
      const m = BEAT_UP.exec(rest) ?? CAN_LAY.exec(rest), to = m && parseMark(m[1]!, ctx);
      return typeof to === "string" ? { kind: "ask", about: "beat", of: to } : null;
    },
  },
  {
    // Where a place lies (night-and-boats.md, NB12; T89): the master answers from his reckoning, a bearing and a distance.
    verb: "ask",
    phrases: [""],
    whole: true,
    read: (rest, ctx) => {
      const m = WHERE_IS.exec(rest);
      if (m) return { kind: "ask", about: "bearing", of: m[1] ?? m[2]! };
      // Any place the level's orders name: "where is the west point?" (the landing at the chart).
      // By its head alone too, "where is the strand?" for the strand below the town, where no other place shares it.
      const places = ctx.marks.filter((k) => k.place);
      const headOf = (n: string) => normalise(n).text.replace(/^the /, "").split(/ (?:below|under|above|on|at|by|of|in|off|near) /)[0]!;
      for (const p of places) {
        const name = normalise(p.name).text.replace(/^the /, ""), head = headOf(p.name);
        const names = [...(head !== name && places.filter((q) => headOf(q.name) === head).length === 1 ? [name, head] : [name]), ...(p.aliases ?? []).filter((x) => /^way ?point$/.test(x))]; // "the waypoint": the one marked last
        if (names.some((n) => new RegExp(WHERE_IS.source.replaceAll(`(${WHERE_WHAT})`, `(${n})`)).test(rest))) return { kind: "ask", about: "bearing", of: p.id };
      }
      return null;
    },
  },
  {
    // What sail we carry (T82: "what sail is set?" was not understood). "Her" with a vessel in hand is hers (deck-lexicon.ts).
    verb: "ask",
    phrases: ["what sail is set", "what sails are set", "what sail have we set", "what sails have we set", "what sail have we got set", "what sail have we",
      "what sail are we carrying", "what sail are we under", "what sail do we carry", "what canvas is set", "what canvas have we set", "what canvas are we carrying",
      "what sail is she carrying", "what sail is she under", "what sail has she set", "what are we carrying", "what sail is on her", "how is she canvassed",
      "what sail are we showing", "what sail is she showing"],
    read: nothing({ kind: "ask", about: "sail" }),
  },
  {
    // What the master would advise (under-way.md, U6).
    verb: "ask",
    phrases: ["what would you advise", "what do you advise", "your advice", "what is your advice", "what would serve", "what will serve", "what do you recommend",
      "what would you recommend", "what would you do", "what should we do", "what do you suggest", "what would you suggest", "advise me", "what do you think", "what do you think we should do",
      "ask the pilot what to do", "ask the pilot for help", "what he thinks", "what he advises", "ask what he thinks", "what should i steer", "what do i steer", "what should we steer", "how do we go out", "how do we get out", "how do we get under way",
      "for help", "for advice", "what to do", "ask for help", "i need help", "ask for help from the master", "ask for the master's help", "get help from the master", "help from the master", "master help me", "help me master"],
    read: nothing({ kind: "ask", about: "advice" }),
  },
  {
    // The last signal read, said again by the signal midshipman (the user's UAT, 2026-12-08). Not "repeat the
    // signal", which asks her to make it again.
    verb: "ask",
    phrases: [...["what is", "what's", "what was"].flatMap((w) => [`${w} the signal`, `${w} her signal`, `${w} her last signal`, `${w} the last signal`,
      `${w} the cutter's signal`, `${w} the cutter signalling`, `${w} she signalling`]),
      "what does the signal say", "what did the signal say", "what signal is flying", "what signal is that", "what signal was that",
      "what did she signal", "what did the cutter signal", "read me the signal", "read me her signal"],
    read: nothing({ kind: "ask", about: "signal" }),
  },
  {
    // What is to be said back (found in play, 2026-12-30): to a friend's light, a challenge, or a signal of the cutter's. Off a cove "how do I answer?" is of the light (service-words.ts).
    verb: "ask",
    phrases: [...["what", "how"].flatMap((w) => ["can", "do", "shall", "should", "must", "could"].flatMap((v) => ["we", "i"].flatMap((p) => ["answer", "reply", "answer her", "answer it", "answer them", "reply to her", "reply to it", "reply to them"].map((r) => `${w} ${v} ${p} ${r}`)))),
      "what is our answer", "what's our answer", "what is the answer", "what's the answer", "what answer can we make", "what answer can we give", "what answer do we make", "what answer do we give", "have we an answer", "have we got an answer", "have we any answer"],
    read: nothing({ kind: "ask", about: "signal", of: "answer" }),
  },
  {
    // Get her under way (under-way.md, U1): "get under way", "get her under way", "get us under way", and so on.
    verb: "under-way",
    phrases: [...["under way", "underway", "moving", "going", "sailing", "out of irons", "under command"].flatMap((w) => [`get ${w}`, `get her ${w}`, `get us ${w}`]),
      "bring her under command",
      "get way on", "get some way on", "out of irons", "pay off", "pay her off", "fill away"],
    read: (rest) => {
      if (rest === "") return { kind: "under-way" };
      const tack = parseTack(rest);
      return tack ? { kind: "under-way", tack } : null;
    },
  },
];

/**
 * Work on the sails the rest of the clause names. "Set" and "reef" give way to the plans they
 * already named ("set topsails" is the plan; "reef the topsails" reefs all three, as before), and
 * the studding sails are set as the plan "all sail". "Let fly the topgallant sheets" names the
 * topgallants by their sheets.
 */
/** The courses, or one of them, by the words "up" takes (T125): nothing else is hauled up by "up" alone. */
const COURSES_SAILS = /^(?:the )?(?:courses|foresail|mainsail|fore course|main course)$/;

/** "More to the west", "a little more east", "a good deal more to the westward". */
const TO_WAY = /^(?:(?:go|come|bring her|steer|edge|edge her) )?(?:(a little|a touch|a trifle|a shade|slightly|a bit|just a little|a good deal|a lot|much|well|far) )?(more )?(?:to )?(?:the )?(east|west)(?:ward|erly|wards)?( a little| a touch| a bit| a trifle)?$/;
function callToHelm(rest: string): Intent | null {
  const m = TO_WAY.exec(rest);
  // "West" by itself, or "steer to the west", is a course.
  if (!m || (!m[1] && !m[2] && !m[4])) return null;
  const much = /good deal|lot|much|well|far/.test(m[1] ?? ""), little = !!m[4] || (!!m[1] && !much);
  return { kind: "steer", course: { kind: "toward", side: m[3] as "east" | "west", deg: little ? 3 : much ? 12 : 6 } };
}

function sailWork(work: SailWork, plansFirst = false) {
  return (rest: string, ctx: ParseContext): SlotResult => {
    if (rest === "") return plansFirst ? null : { missing: "Which sails, sir?" };
    const words = work === "let-fly" ? rest.replace(/ (?:sheets|halyards|sheet|halyard)$/, "") : rest;
    const sails = canonicalSails(words) ?? (work === "let-fly" ? canonicalSails(`${words}s`) : null);
    if (!sails) return null;
    if (plansFirst && (parsePreset(rest, ctx) || sails === "studding sails")) return null;
    // Every sail furled is the plan bare poles; every sail set is no one plan, so it is not guessed at.
    if (sails === "everything" && work === "furl") return ctx.presets.includes("bare poles") ? { kind: "make-sail", preset: "bare poles" } : null;
    if (sails === "everything" && work === "set") return null;
    if (work === "reef" && isSailGroup(sails)) return null;
    return { kind: "handle-sail", work, sails };
  };
}

/**
 * Words that could be a vessel's name, a type or a proper name ("ketch", "the brig", "la gloire"):
 * one or two words, none of them the sea's or the order's own words. Anything else left over in an
 * order is not taken for a name, and goes to the tiers above.
 */
const NOT_A_NAME = new Set(["up", "down", "in", "out", "off", "away", "on", "to", "wind", "hauled", "reef", "reefed", "sail", "sails",
  "topsail", "topsails", "course", "courses", "range", "distance", "gap", "beam", "quarter", "bow", "astern", "ahead", "abeam",
  "lee", "weather", "starboard", "larboard", "port", "side", "tack", "about", "her", "she", "it", "them", "us", "and", "then",
  "fire", "guns", "gunports", "ports", "hatches", "quarters", "action", "speed", "knot", "knots", "cable", "cables", "yards"]);
function looksLikeName(words: string[]): boolean {
  const named = words.filter((x) => x !== "the" && x !== "a");
  return named.length >= 1 && named.length <= 2 && named.every((x) => /^[a-z]+$/.test(x) && !NOT_A_NAME.has(x));
}

/** Ranging up on her beam with no distance said: a cable, the close action of the period (T97, decided here). */
const RANGE_UP = CABLE;

/** Words a station order may hold that carry no value: "match speed with the hoy", "keep station on her". */
const STATION_FILL = new Set(["with", "on", "upon", "from", "of", "the", "to", "after", "our", "us", "her"]);

/**
 * A station order of one kind: the vessel ("her" when none is named: the quarry, then the vessel kept
 * station on, then the only vessel in sight), and only the values the kind holds. Matching her speed
 * holds none; a station, where it lies; closing and separating, a rate and a distance.
 */
function stationOrder(mode: StationMode) {
  return (rest: string, ctx: ParseContext): SlotResult => {
    const w = readStationWords(rest, ctx);
    const unread = w.rest.filter((x) => !STATION_FILL.has(x) && !(mode === "match" && x === "speed"));
    // Words left that could only be a vessel's name ("the ketch"), none in sight answering to it: which, then.
    if (unread.length && !w.vessel && looksLikeName(unread)) return { missing: whichVessel(ctx) };
    if (unread.length) return null;
    // A buoy or mark boat is no vessel to keep station on: "run down to the mark boat" is not read here.
    if (w.vessel && !ctx.vessels?.includes(w.vessel)) return null;
    if (mode !== "station" && w.position) return null;
    if ((mode === "match" || mode === "station") && (w.rateKn !== undefined || w.until !== undefined)) return null;
    const target = w.vessel ?? herVessel(ctx);
    if (!target) return { missing: whichVessel(ctx) };
    const intent: Intent = { kind: "keep-station", target, mode };
    if (w.position) intent.position = w.position;
    if (w.rateKn !== undefined) intent.rateKn = w.rateKn;
    if (w.until !== undefined) intent.until = w.until;
    return intent;
  };
}

/**
 * "Follow her motions", "follow the motions of the cutter", with a distance astern or none: the officer
 * of the watch follows her helm. A bare "follow the hoy", with no "motions" (`needsWord`: the phrase did
 * not say it), is the master's station astern of her.
 */
function followMotions(needsWord: boolean) {
  return (rest: string, ctx: ParseContext): SlotResult => {
    const w = readStationWords(rest, ctx);
    const motions = !needsWord || w.rest.includes("motions"); // said in the phrase, or among the words
    const unread = w.rest.filter((x) => !STATION_FILL.has(x) && x !== "motions" && (motions || !WAKE_FILL.has(x)));
    if (unread.length) return null;
    if (w.vessel && !ctx.vessels?.includes(w.vessel)) return null;
    if (w.rateKn !== undefined || w.until !== undefined || (w.position && (w.position.part !== "astern" || w.position.side))) return null;
    const target = w.vessel ?? herVessel(ctx);
    if (!target) return { missing: whichVessel(ctx) };
    // "Follow the hoy", with no "motions": the master keeps station astern of her, two cables if no distance is given
    // (the user's decision, alongside-by-hand.md). With the word, the officer of the watch follows her helm.
    if (!motions) return { kind: "keep-station", target, mode: "station", position: { part: "astern", range: w.position?.range ?? FOLLOW_ASTERN } };
    const intent: Intent = { kind: "keep-station", target, mode: "station", follow: true };
    if (w.position) intent.position = w.position;
    return intent;
  };
}

/** "Follow in her wake", "follow along behind her": words that carry no value after a bare "follow". */
const WAKE_FILL = new Set(["in", "wake", "along", "behind", "astern"]);
type LaySide = { rest: string; side?: Hand; of?: "lee" | "weather" };
const WIND_SIDE: Record<string, "lee" | "weather"> = { lee: "lee", leeward: "lee", weather: "weather", windward: "weather" };
/**
 * The side named in an order to lay a vessel aboard, taken off the end of its words. "Starboard side
 * to" is OUR side, so she lies on her other one; "on her starboard side" is hers; "on her weather
 * side", "to leeward of her" name hers by the wind, to be settled when the order is compiled.
 * ("Her" is already gone from the words: a filler.)
 */
function readLaySide(text: string): LaySide {
  const ours = /(?:^| )(larboard|port|starboard) side to$/.exec(text);
  if (ours) {
    const side = parseSide(ours[1]!)!;
    return { rest: text.slice(0, ours.index), side: side === "larboard" ? "starboard" : "larboard" };
  }
  const hers = /(?:'s)?(?:^| )(?:(?:on|to|along) )?(?:the )?(lee|leeward|weather|windward|larboard|port|starboard) side$/.exec(text)
    ?? /(?:^| )to (leeward|windward)(?: of(?: (.+))?)?$/.exec(text);
  if (!hers) return { rest: text };
  const rest = (text.slice(0, hers.index) || hers[2] || "").replace(/'s$/, "");
  const wind = WIND_SIDE[hers[1]!];
  return wind ? { rest, of: wind } : { rest, side: parseSide(hers[1]!)! };
}
const layAboard = (target: string, s: LaySide): Intent => ({ kind: "lay-aboard", target, ...(s.side ? { side: s.side } : {}), ...(s.of ? { of: s.of } : {}) });

const COURSE_WORDS = new Set(["course", "courses", "heading", "headings"]);
/** Words an order to steer a vessel's course may hold that carry no value: "the same course as the hoy", "as she steers", "at her speed". */
const COURSE_FILL = new Set([...STATION_FILL, "and", "same", "as", "she", "steers", "steering", "goes", "does", "at", "too", "also"]);

/**
 * Steer a vessel's course: "match course with the hoy", "steer her course", "sail parallel to her"; with
 * "speed" among the words, her speed as well. `needs` says what the words after the phrase must hold:
 * nothing more ("named": the phrase itself names her course), the word "course" or "heading" ("word":
 * "match her course", not "match her speed"), or that word and the vessel or "her" too ("vessel":
 * "steer her course", never "steer course east"). Only a phrase about matching asks which vessel.
 */
function herCourse(needs: "named" | "word" | "vessel") {
  return (rest: string, ctx: ParseContext): SlotResult => {
    const w = readStationWords(rest, ctx);
    if (w.position || w.rateKn !== undefined || w.until !== undefined) return null;
    if (needs !== "named" && !w.rest.some((x) => COURSE_WORDS.has(x))) return null;
    if (needs === "vessel" && !w.vessel && !w.rest.includes("her") && !w.rest.includes("she")) return null;
    const unread = w.rest.filter((x) => !COURSE_FILL.has(x) && !COURSE_WORDS.has(x) && x !== "speed");
    if (unread.length && !w.vessel && needs !== "vessel" && looksLikeName(unread)) return { missing: whichVessel(ctx) };
    if (unread.length) return null;
    // A buoy or mark boat steers no course.
    if (w.vessel && !ctx.vessels?.includes(w.vessel)) return null;
    const target = w.vessel ?? herVessel(ctx);
    if (!target) return { missing: whichVessel(ctx) };
    return w.rest.includes("speed") ? { kind: "match-course", target, speed: true } : { kind: "match-course", target };
  };
}

/** A step of sail from what she carries, with only the words `rest` allows after it. */
function step(by: SailChange, rest: RegExp) {
  return (text: string): SlotResult => (rest.test(text) ? { kind: "shift-sail", by } : null);
}

/**
 * A mark named by the rest of the clause. One that is not in sight, or a name that fits none
 * ("the buoy"), is a question back when the rest is short enough to be meant as a name.
 */
function target(rest: string, ctx: ParseContext, ask: string, make: (id: string) => Intent): SlotResult {
  // "Intercept her": the vessel in hand or named last, else the sail that has just been called (learning-the-ropes.md).
  if (/^(?:her|that (?:ship|sail|vessel)|stranger)$/.test(rest)) { const her = herVessel(ctx) ?? ctx.sighted; if (her) return make(her); }
  if (rest === "") return { missing: ask };
  const id = parseMark(rest, ctx);
  if (id) return make(id);
  const named = rest.replace(/^the /, "").replace(/^(?:no|number) (\d+)$/, "No. $1");
  if (rest.split(" ").length > 3) return null;
  // Nothing about but vessels (T27): a name none answers to is not a mark, and is not said back in lower case.
  const vessels = ctx.vessels ?? [];
  if (vessels.length && ctx.marks.every((m) => vessels.includes(m.id))) return { missing: `I know of no vessel by that name, sir. ${whichVessel(ctx, false)}` };
  return { missing: `I see no ${named} hereabouts, sir. Which mark?` };
}

/** A distance at the end of the words ("at three cables", "two cables off"), and the words before it. */
function trailingDistance(rest: string): { words: string; range?: number } {
  const ws = rest.split(" ").filter(Boolean);
  for (let k = Math.min(5, ws.length); k >= 1; k--) {
    let tail = ws.slice(-k);
    if (tail[tail.length - 1] === "off") tail = tail.slice(0, -1);
    if (tail[0] === "at") tail = tail.slice(1);
    const d = tail.length ? findStationDistance(tail.join(" ")) : null;
    if (d && d.m > 0 && d.text === tail.join(" ")) return { words: ws.slice(0, -k).filter((w) => w !== "at").join(" "), range: d.m };
  }
  return { words: rest };
}

/** A distance anywhere in the words ("to 1.5 cables", "at half a cable", "2 cables off"): the words without it, and it in metres. */
function anyDistance(rest: string): { words: string; range?: number } {
  const ws = rest.split(" ").filter(Boolean);
  for (let k = Math.min(5, ws.length); k >= 1; k--) {
    for (let i = 0; i + k <= ws.length; i++) {
      const text = ws.slice(i, i + k).join(" "), d = findStationDistance(text);
      if (!d || d.m <= 0 || d.text !== text) continue;
      const before = ws.slice(0, i), after = ws.slice(i + k);
      if (before.length && (before[before.length - 1] === "to" || before[before.length - 1] === "at")) before.pop();
      if (after[0] === "off") after.shift();
      return { words: [...before, ...after].join(" "), range: d.m };
    }
  }
  return { words: rest };
}

const PARALLEL_CLOSE = /^(?:close up with|close up on|close in on|close with|close on|close|bear down on|run down on|come up with) (.+?) (?:and )?(?:running|sailing|lying|keeping|steering|run|sail|lie|keep|steer) (?:parallel|abreast)(?: (?:to|with|of)(?: (.+))?)?$/;
const PARALLEL = /^(?:run|sail|lie|keep|stay|steer|lay us|lay her|get) (?:parallel|abreast) (?:to|with|of) (.+)$/;
const ALONGSIDE = /^(?:run|range up|come up|lie|sail|keep|stay|get) (alongside|abeam|abreast)(?: of)? (.+)$/;

/**
 * Close her and run parallel to her, so far off (the user's UAT, 2026-12-18: "close with vigilante to 1.5 cables running
 * parallel to her"): a station on her beam, on the side we are on, at the distance said; with none, a cable, the close's
 * own. Without a distance "run parallel to her" stays her course, and "run alongside her" laying her aboard.
 */
function readParallel(rest: string, ctx: ParseContext): SlotResult {
  const { words, range } = anyDistance(rest);
  const beam = (who: string) => onHerBeam(who, range, ctx);
  const close = PARALLEL_CLOSE.exec(words);
  if (close) {
    const after = close[2] ?? "";
    return after === "" || /^(?:her|him|it|them)$/.test(after) || after === close[1] ? beam(close[1]!) : null;
  }
  const par = PARALLEL.exec(words);
  if (par) return range === undefined ? null : beam(par[1]!);
  const by = ALONGSIDE.exec(words);
  if (by) return by[1] === "alongside" && range === undefined ? null : beam(by[2]!);
  return null;
}

/** A vessel in sight, named or "her" (the quarry, the vessel kept on, the one in sight): the order made for her, or which. */
function vesselNamed(rest: string, ctx: ParseContext, make: (id: string) => Intent): SlotResult {
  const w = readStationWords(rest, ctx);
  const unread = w.rest.filter((x) => !STATION_FILL.has(x));
  if (unread.length && !w.vessel && looksLikeName(unread)) return { missing: whichVessel(ctx) };
  if (unread.length || w.position || w.rateKn !== undefined || w.until !== undefined) return null;
  if (w.vessel && !ctx.vessels?.includes(w.vessel)) return null;
  const t = w.vessel ?? herVessel(ctx);
  return t ? make(t) : { missing: whichVessel(ctx) };
}

/** Station on her beam, the side we are on, at the range named or the station's own. */
function onHerBeam(words: string, range: number | undefined, ctx: ParseContext, side?: "starboard" | "larboard"): SlotResult {
  const position = { part: "beam" as const, ...(side ? { side } : {}), ...(range === undefined ? {} : { range }) };
  return vesselNamed(words, ctx, (t) => ({ kind: "keep-station", target: t, mode: "station", position }));
}

/** Phrases that name a sail plan by an action: "reef topsails" means the reefed topsails plan. */
function fixedSail(plans: Record<string, string[]>): Frame[] {
  return Object.entries(plans).map(([preset, phrases]) => ({
    verb: "make-sail" as const,
    phrases,
    read: (rest: string, ctx: ParseContext) => (rest === "" && ctx.presets.includes(preset) ? { kind: "make-sail" as const, preset } : null),
  }));
}

/** "on the larboard tack", "port tack", "starboard". */
function parseTack(text: string) {
  return parseSide(text.replace(/^on (the )?/, "").replace(/ tack$/, ""));
}

/** A bearing and a distance in either order: "ne 5", "5 miles to the north east". */
function beat(rest: string): SlotResult {
  if (rest === "") return { missing: "Beat to where, sir?" };
  // "ne 5" (miles), "ne 5 cables", "to the north east 5 miles", "5 cables to the north east".
  const UNIT = "(?:cables?|miles?)";
  const m = new RegExp(`^(?:(?:to )?(?:the )?(.+?) (\\d+(?:\\.\\d+)?(?: ${UNIT})?)|(\\d+(?:\\.\\d+)? ${UNIT}) (?:to )?(?:the )?(.+))$`).exec(rest);
  if (!m) return null;
  const bearing = parseCourse(m[1] ?? m[4]!);
  const amount = m[2] ?? m[3]!;
  const distanceNm = /^[\d.]+$/.test(amount) ? Number(amount) : parseDistance(amount) ?? 0;
  return bearing === null || !(distanceNm > 0) ? null : { kind: "beat-to", bearing, distanceNm };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Parse one normalised clause with the lexicon alone. A newcomer's words on mission 2's coast are put into its own first where it would take them
 * for something else, and after it where it cannot read them (plain-service.ts).
 */
export function parseClause(text: string, ctx: ParseContext): ClauseParse {
  const p = clauseRead(text, ctx);
  return p.status === "exact" ? { ...p, intent: cutterNamed(p.intent, text) } : p; // by his own words, and not by those put for them
}

function clauseRead(text: string, ctx: ParseContext): ClauseParse {
  const fight = readDeckFight(text, ctx);
  if (fight) return { status: "exact", intent: fight };
  const laying = readLayingOn(text, ctx);
  if (laying) return { status: "exact", intent: laying };
  const first = plainFirst(text, ctx);
  if (first === NOT_READ) return { status: "none" };
  const read = parseWords(first ?? text, ctx);
  if (read.status === "exact" || read.status === "clarify") return read;
  for (const line of plainAfter(text, ctx)) {
    const r = parseWords(line, ctx);
    if (r.status === "exact" || r.status === "clarify") return r;
  }
  return read;
}

/** The clause read as it stands. */
function parseWords(text: string, ctx: ParseContext): ClauseParse {
  const asked = readSweepsQuestion(text);
  if (asked) return { status: "exact", intent: asked };
  // The orders on deck first: one that reads the clause whole is the order, as when they were read ahead of the parser.
  const deck = readDeck(text, ctx);
  if (deck) return { status: "exact", intent: deck };
  // What a boat of ours is doing (the user's play, 2026-12-29: "what's the status of the cutter?" was not understood), before "away" or "left" in it is read as an order.
  const boat = boatAskedAfter(text);
  if (boat) return { status: "exact", intent: { kind: "ask", about: "boat", of: boat, ...(/^who is in /.test(text) ? { who: true as const } : {}) } };
  const on = readKeepOn(text) ?? readMoveOn(text) ?? readMoveTo(text);
  if (on) return { status: "exact", intent: on };
  const far = readHowFar(text);
  if (far) return { status: "clarify", verb: "keep-on", question: HOW_FAR, confirm: far, blank: true };
  const successes = new Map<string, Intent>();
  const clarify: { verb: IntentKind; question: string }[] = [];
  const matched = new Set<IntentKind>();
  for (const f of FRAMES) {
    for (const phrase of f.phrases) {
      let rest: string, atStart: boolean;
      if (phrase === "") {
        rest = text;
        atStart = f.whole === true;
      } else {
        if (!text.includes(phrase)) continue; // nearly every phrase: no pattern is made for it
        const m = new RegExp(`(?:^|\\s)${escape(phrase)}(?=\\s|$)`).exec(text);
        if (!m) continue;
        if (!f.shared) matched.add(f.verb);
        atStart = m.index === 0;
        rest = (text.slice(0, m.index) + " " + text.slice(m.index + m[0].length)).trim();
      }
      const r = f.read(f.raw ? rest : clean(rest, f.keepsHer), ctx);
      if (r === null) continue;
      matched.add(f.verb);
      if ("missing" in r) {
        if (atStart) clarify.push({ verb: f.verb, question: r.missing });
        continue;
      }
      successes.set(JSON.stringify(r), r);
    }
  }
  if (successes.size === 1) return { status: "exact", intent: [...successes.values()][0]! };
  if (successes.size > 1) return { status: "partial", verbs: [...matched] };
  const verbs = new Set(clarify.map((c) => c.verb));
  if (verbs.size === 1) return { status: "clarify", ...clarify[0]! };
  return matched.size ? { status: "partial", verbs: [...matched] } : { status: "none" };
}

/** Every word the lexicon's phrases are made of (for slips of the pen, slips.ts). */
export function lexiconWords(): string[] {
  return [...FRAMES.flatMap((f) => f.phrases.flatMap((p) => p.split(" "))), ...deckLexiconWords()].filter(Boolean);
}

// Used by frames added as groups are activated.
export { parseMark, parsePreset, parseSide };
