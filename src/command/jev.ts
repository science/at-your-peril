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
  under_way: "Get the ship moving again when she is stalled: in irons, taken aback, going astern or lying stopped; the master takes the helm and the sails until she has way on her and answers her helm, perhaps on a named tack: 'get her under way', 'get us out of irons', 'fill away', 'get some way on her', 'pay her off'. Not the trimming of particular sails.",
  belay: "Cancel or take back the order just given: 'belay that', 'cancel that order', 'as you were'.",
  // The orders on deck (every-order-understood.md, O4): carried out alongside the helm and sail orders.
  beat_to_quarters: "Beat to quarters: send every man to his station for action and clear the ship for action: 'beat to quarters', 'clear for action', 'drum the men to quarters'.",
  beat_retreat: "Stand the ship's company down from quarters: 'beat the retreat', 'secure from quarters', 'stand the men down'.",
  cast_loose_guns: "Cast loose the great guns: take off the lashings that hold them for sea, ready to load and run out: 'cast loose your guns', 'unlash the guns'.",
  run_out_guns: "Run out the great guns: open the gunports and haul the guns out until the muzzles stand outside the side, perhaps one side only: 'run out the guns', 'run out the starboard battery', 'haul the guns out'.",
  secure_guns: "Run the great guns in, shut the ports and lash them for sea: 'secure your guns', 'house the guns', 'lash the guns down'.",
  load_guns: "Load the great guns, perhaps with a named shot (round, double, grape, canister, chain, bar) or with fresh powder, perhaps one side only: 'load with grape', 'double shot your guns', 'reload with fresh powder', 'draw the charges and reload'.",
  fire_as_they_bear: "Open fire with the great guns, each gun firing as soon as it bears on the target, perhaps naming the target: 'fire as they bear', 'open fire', 'fire on the cask as they bear', 'let them have it as the guns come to bear'.",
  fire_broadside: "Fire a broadside: every ready gun of one side fired together, once: 'fire a broadside', 'give her the starboard broadside', 'let her have a full broadside'.",
  aim_guns: "Aim the great guns at a part of the target: her hull, or her rigging, masts and sails: 'aim at her rigging', 'aim low', 'go for her spars'.",
  cease_fire: "Stop firing the great guns: 'cease firing', 'hold your fire', 'no more firing'.",
  grapple: "Throw the grapnels to hold a vessel alongside: 'grapple her', 'grapnels away', 'get the grappling irons across'.",
  cast_off_grapnels: "Let go the grapnels and lines holding a vessel alongside: 'cast off', 'let go the grapnels', 'let her go'.",
  boarders_away: "Send the boarders across onto the vessel alongside: 'boarders away', 'away boarders', 'over you go, boarders'.",
  muster_boarders: "Have the boarders made ready and mustered, not yet sent across: 'prepare boarders', 'stand by to board', 'have the boarders stand by'.",
  hoist_out_boat: "Hoist a ship's boat out over the side into the water: 'hoist out the cutter', 'lower the launch', 'put the cutter in the water'.",
  hoist_in_boat: "Hoist a ship's boat in from the water and stow her aboard: 'hoist in the cutter', 'recover the cutter', 'get the cutter aboard'.",
  send_boat_away: "Send a boat in the water away under her own officer, to sail ahead or on her errand: 'away the cutter', 'send the cutter on ahead'.",
  recall_boat: "Call a boat that is away back to the ship: 'recall the cutter', 'call the cutter back', 'signal the cutter to return'.",
  answer_signal: "Answer a signal a boat or vessel has made to us, with the answering pendant: 'answer her signal', 'acknowledge it'.",
  ask_repeat: "Ask a boat or vessel to repeat a signal not understood: 'ask her to repeat it', 'make the interrogative', 'we didn't read her signal'.",
  ask_con: "Ask the sailing master who has the helm and who has the sails at this moment, the captain or the master: who is conning our own ship: 'who has the helm?', 'who has the con?', 'is the helm mine or yours?', 'who is steering her?'.",
  ask_intentions: "Ask the sailing master what he himself means to do next with our own ship, his plan or intentions: 'what are your intentions?', 'what do you intend?', 'what will you do next, master?'.",
  ask_advice: "Ask the sailing master what he would advise or recommend doing now, his counsel on how she lies: 'what would you advise?', 'what would serve?', 'what do you recommend, master?'.",
  ask_signal: "Ask the signal midshipman to say again the last signal a boat or vessel made to us, what her flags said: 'what was her signal?', 'what's the signal?', 'what did the cutter signal?'. Not asking her to make it again.",
  make_of: "Ask the officers what they make of another vessel: how she bears, how far off, her course and speed: 'what do you make of the hoy?', 'how is the hoy getting on?', 'where away is she?'.",
  shiver_sails: "Shiver a topsail or the topsails: brace the yards so the wind spills from them and they lift, to check her way: 'shiver the main topsail', 'let the main topsail lift'.",
  fill_sails: "Fill sails that were shivered, spilled or aback, so they draw again: 'fill the sails', 'fill the main topsail', 'let her sails draw again'.",
  back_sails: "Back a topsail, several topsails, or lay all aback: brace the yards round so the wind presses on the fore side of the sails, to check her way or stop her quickly; she is not hove to: 'back the main topsail', 'lay the main topsail to the mast', 'back the main and mizzen topsails', 'lay all aback', 'throw everything aback'.",
  spill_sails: "Spill the wind from every sail at once, letting go the sheets and bracing the yards round: 'spill the sails', 'spill everything', 'let go the sheets and spill the wind'.",
} as const;

export type Verb = keyof typeof VERB_OPTIONS;
export const VERBS = Object.keys(VERB_OPTIONS) as Verb[];

/**
 * Three atomic questions for words that are not a sailing order (Jev answers atomic questions
 * better than one that mixes several conditions; docs/references/jev.md).
 */
const QUESTION = "The captain is asking a question rather than giving an order.";
const NEGATED = "The captain tells the officers not to do something, or not to do it yet.";
// Since every-order-understood.md O4 the guns, quarters, boarders, boats and signals are orders the game carries out, and not here.
const OFF_TOPIC = "The captain's words are not an order about steering the ship, sailing her, handling her sails, working her great guns, quarters, the grapnels and boarders, her boats or her signals. They are a greeting or remark, or concern something else: the crew's meals, drink or rest, or attacking or engaging an enemy as a whole.";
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
