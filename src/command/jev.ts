/**
 * Jev, the typed decision model (docs/references/jev.md), as the classifier of the layered
 * parse: it answers only closed questions about a clause the lexicon could not place. Which
 * order is it? Is it a question, a negated order, or not about sailing? Does it hold several orders? Which mark, which sail plan? Code
 * then reads the open values (courses, points, miles). All questions go in one request.
 */
import type { ParseContext } from "./context.ts";
import { replyRequest, type ReplyLabel } from "./replies.ts";

/** The orders Jev chooses between, with descriptions and example phrasings. */
export const VERB_OPTIONS = {
  steer_course: "Steer a compass course or heading, given in degrees or compass points, perhaps for a stated distance: 'steer 330', 'course nor'west', 'come to south-south-east', 'steer east for 5 cables'.",
  alter_course: "Turn a stated amount to starboard (right) or larboard (port, left) of the present heading: 'two points to starboard', 'alter course ten degrees to port'.",
  luff: "Turn a little closer to the wind, pointing higher, without passing through it: 'luff', 'bring her up a point', 'a point closer to the wind'.",
  bear_away: "Turn a little further away from the wind, without passing through it: 'bear away', 'keep her away two points', 'bear off'.",
  steady: "Hold the present heading exactly as she is now, without turning: 'steady', 'steady as she goes', 'keep her so'.",
  full_and_by: "Sail close-hauled, as near the wind as she will lie, perhaps on a named tack: 'full and by', 'haul your wind', 'close-hauled on the larboard tack'.",
  tack: "Tack: turn the bow (her head) through the wind, the wind crossing the bow, onto the other tack: 'tack', 'come about', 'ready about', 'go about'.",
  wear: "Wear ship: turn away from the wind until it is right astern, then on round onto the other tack, the stern passing through the wind; turning round before the wind: 'wear', 'wear ship', 'wear her round'.",
  heave_to: "Heave to: stop the ship where she lies, by backing a topsail against the wind: 'heave to', 'lie to', 'bring her to'.",
  make_sail: "Change the sail she carries to a whole sail plan, named or as a step more or less: 'make sail topsails', 'plain sail', 'reef topsails', 'bare poles', 'shorten sail'.",
  handle_sail: "Work particular sails named singly or by kind, leaving the rest as they are, rather than a whole sail plan: clew up, haul up or brail up (into their gear, not furled), furl or hand, set or sheet home, let fly the sheets, or reef one sail: 'clew up the topgallants', 'haul up the courses', 'furl the royals', 'set the courses', 'let fly the topgallant sheets', 'reef the fore topsail'.",
  carry_sail: "A standing order to carry as much sail as she safely can, the officers choosing the sail and changing it as the wind changes, rather than a named sail plan: 'make all sail she can carry', 'carry all she will bear', 'crack on'.",
  beat_to: "Work to windward to a place a stated distance away on a compass bearing: 'beat to north-east five miles'.",
  sail_course: "Sail the rest of the marked trial course, rounding all the remaining marks in order: 'sail the course', 'finish the course'.",
  round_mark: "Round a named buoy or mark, perhaps leaving it to a named side: 'round No. 1 to larboard', 'leave the wing mark to starboard'.",
  make_for: "Sail to a named buoy, mark or boat: 'make for No. 1', 'head for the mark boat', 'stand towards the weather mark'.",
  bring_to: "Sail to a named buoy, mark or boat and stop there, hove to close by it: 'bring to by the mark boat', 'heave to near No. 2'.",
  keep_station: "Keep the ship placed against another vessel under way, by her speed: match her speed or keep pace with her; keep station on her, astern, abeam, on her quarter or bow; close on her or chase her, perhaps at a rate and until a distance off; or open the distance and draw off from her; or follow her; or keep so many knots over or under her speed, to gain on her or let her gain: 'match speed with the hoy', 'keep station two cables astern of her', 'close on the hoy at a knot until a cable off', 'chase the hoy', 'separate from her until three cables off', 'follow the hoy', 'give us a knot on the hoy', 'half a knot slower than her'.",
  match_course: "Steer the same course as another vessel, parallel to her, whatever she steers and as she alters it, perhaps keeping her speed as well; no compass course is given: 'match course with the hoy', 'steer the same course as her', 'sail parallel to the hoy', 'match her course and speed'.",
  keep_speed: "Hold a stated speed of our own through the water, a number of knots, the officers making and shortening sail to keep it; no other vessel is named and no sail plan: 'make four knots', 'keep her at five knots', 'slow to three knots'.",
  lay_aboard: "Bring the ship right alongside another vessel, side against side, so that she can be grappled, perhaps on a named side of her: 'lay her aboard', 'lay alongside the hoy', 'range up alongside her', 'come alongside the hoy on her weather side'. An order to the helm, not to the boarders.",
  belay: "Cancel or take back the order just given: 'belay that', 'cancel that order', 'as you were'.",
} as const;

export type Verb = keyof typeof VERB_OPTIONS;
export const VERBS = Object.keys(VERB_OPTIONS) as Verb[];

/**
 * Three atomic questions for words that are not a sailing order (Jev answers atomic questions
 * better than one that mixes several conditions; docs/references/jev.md).
 */
const QUESTION = "The captain is asking a question rather than giving an order.";
const NEGATED = "The captain tells the officers not to do something, or not to do it yet.";
const OFF_TOPIC = "The captain's words are not about steering the ship, sailing her or handling her sails. They are a greeting or remark, or concern something else: the guns and firing, battle stations (beating to quarters, clearing for action), the boarders (preparing, mustering or sending them), the crew, meals, drink or signals.";
const SEVERAL = "The captain gives two or more separate orders to be carried out one after the other.";

/** Plain descriptions of the sail plans, where the name alone may not say enough. */
const PRESET_NOTES: Record<string, string> = {
  "bare poles": "No sail set at all: everything taken in, furled or handed.",
  "storm staysails": "Only the storm staysails: storm canvas for a gale.",
  "close-reefed topsails": "The topsails reefed as far as they will go, every reef taken in, and little else.",
  "courses and close-reefed topsails": "The courses with close-reefed topsails.",
  "double-reefed topsails": "Topsails with two reefs, courses, jibs and spanker.",
  "double-reefed topsails and topgallants": "Double-reefed topsails with the topgallants set too.",
  "reefed topsails": "Topsails with one reef in them, courses, jibs and spanker.",
  "reefed topsails and topgallants": "Single-reefed topsails with the topgallants set too.",
  topsails: "The topsails, jibs and spanker only.",
  "plain sail": "The ordinary working sail: courses, topsails, topgallants, jibs and spanker.",
  // Its wording is part of every recorded Jev request: change it only with a live re-record.
  "all plain sail": "Every plain sail she has, royals and staysails included, but no studding sails.",
  "all sail": "All plain sail and the studding sails besides, alow and aloft: everything she has, for running or a chase.",
};

export interface ChoiceAnswer<L extends string = string> {
  choice: L;
  probabilities: Record<L, number>;
}

export interface JevAnswers {
  verb: ChoiceAnswer<Verb>;
  /** Probabilities that the words are a question, a negated order, or about something other than sailing. */
  question: number;
  negated: number;
  offTopic: number;
  /** Probability that the words hold more than one order. */
  multi: number;
  /** Which mark is named ("none" if no mark); asked only when marks are in sight. */
  mark?: ChoiceAnswer;
  /** Which sail plan is meant ("none" if no sail plan). */
  preset?: ChoiceAnswer;
}

/** The classifier step of the layered parse; and, optionally, the reader of the captain's replies to his officers (replies.ts). */
export interface Classifier {
  classify(clause: string, ctx: ParseContext): Promise<JevAnswers>;
  classifyReply?(asked: string, said: string): Promise<ChoiceAnswer<ReplyLabel>>;
}

type Criteria = Record<string, string>;
export interface JevQuestions {
  verb: { type: "choice"; instructions: string; criteria: Criteria };
  question: { type: "noul"; instructions: string };
  negated: { type: "noul"; instructions: string };
  offTopic: { type: "noul"; instructions: string };
  multi: { type: "noul"; instructions: string };
  mark?: { type: "choice"; instructions: string; criteria: Criteria };
  preset?: { type: "choice"; instructions: string; criteria: Criteria };
}

/** The questions for one clause, in the shape the TypeSafe API takes. */
export function jevQuestions(ctx: ParseContext): JevQuestions {
  const q: JevQuestions = {
    verb: { type: "choice", instructions: "The captain of a sailing warship, about 1800, gives an order to his officers. Which order is it?", criteria: { ...VERB_OPTIONS } },
    question: { type: "noul", instructions: QUESTION },
    negated: { type: "noul", instructions: NEGATED },
    offTopic: { type: "noul", instructions: OFF_TOPIC },
    multi: { type: "noul", instructions: SEVERAL },
  };
  if (ctx.marks.length) {
    q.mark = {
      type: "choice",
      instructions: "Which buoy, mark, boat or vessel do the captain's words name?",
      criteria: Object.fromEntries([
        ["none", "No buoy, mark, boat or vessel is named."],
        ...ctx.marks.map((m) => [markLabel(m.id), [m.name, ...m.aliases].join("; also called ")]),
      ]),
    };
  }
  if (ctx.presets.length) {
    q.preset = {
      type: "choice",
      instructions: "Which sail plan do the captain's words call for?",
      criteria: Object.fromEntries([
        ["none", "The words do not call for a sail plan."],
        ...ctx.presets.map((p) => [p, PRESET_NOTES[p] ?? p]),
      ]),
    };
  }
  return q;
}

/**
 * Mark ids as Jev labels. Prefixed, because JavaScript puts integer-like keys ("1", "2") before
 * all others, which would reorder the options and Jev leans toward the first.
 */
export const markLabel = (id: string) => `mark:${id}`;
export const markOfLabel = (label: string) => (label.startsWith("mark:") ? label.slice(5) : null);

/** The request body sent for a clause: also the key its recorded answer is filed under. */
export function jevRequest(clause: string, ctx: ParseContext) {
  return { state: { captain_says: clause }, questions: jevQuestions(ctx) };
}

/** Jev through the TypeSafe SDK. Reads the key from TYPESAFE_API_KEY unless one is given. */
export class TypeSafeClassifier implements Classifier {
  #client: Promise<{ systemOne: (r: unknown) => Promise<{ answers: Record<string, unknown> }> }>;
  readonly model: string;

  constructor(opts: { apiKey?: string; model?: string } = {}) {
    this.model = opts.model ?? "jev-1.14.0";
    this.#client = import("@typesafe-ai/sdk").then(({ TypeSafeClient }) =>
      new TypeSafeClient({ apiKey: opts.apiKey, defaultModel: this.model }) as never);
  }

  async classify(clause: string, ctx: ParseContext): Promise<JevAnswers> {
    const client = await this.#client;
    const { answers } = await client.systemOne(jevRequest(clause, ctx));
    return fromApi(answers);
  }

  async classifyReply(asked: string, said: string): Promise<ChoiceAnswer<ReplyLabel>> {
    const client = await this.#client;
    const { answers } = await client.systemOne(replyRequest(asked, said));
    const a = answers.reply as ChoiceAnswer<ReplyLabel>;
    return { choice: a.choice, probabilities: { ...a.probabilities } };
  }
}

/** The API's answers in our shape. */
export function fromApi(a: Record<string, unknown>): JevAnswers {
  const ch = (x: unknown): ChoiceAnswer | undefined =>
    x ? { choice: (x as ChoiceAnswer).choice, probabilities: { ...(x as ChoiceAnswer).probabilities } } : undefined;
  const out: JevAnswers = {
    verb: ch(a.verb) as ChoiceAnswer<Verb>,
    question: (a.question as { noul: number }).noul,
    negated: (a.negated as { noul: number }).noul,
    offTopic: (a.offTopic as { noul: number }).noul,
    multi: (a.multi as { noul: number }).noul,
  };
  const mark = ch(a.mark), preset = ch(a.preset);
  if (mark) out.mark = mark;
  if (preset) out.preset = preset;
  return out;
}
