/**
 * Understanding a line the captain says: the layered parse of docs/design/command-system.md.
 *
 *   normalise → split into clauses → lexicon (exact?) → Jev (verb, closed slots) → code reads
 *   open values → the language model when the layers below cannot place the line.
 *
 * Each tier is optional. With no providers, the lexicon alone answers, and anything it cannot
 * place is reported as unresolved rather than guessed.
 */
import { crewsAlone } from "./crews-alone.ts";
import { boatsJoined, possessedVessel, wholeSignalToVessel, readFirstQuestion } from "./deck-lexicon.ts";
import { findMark, parseMark } from "./slots.ts";
import type { Directive, Intent, IntentKind } from "../orders/directive.ts";
import { markTurns } from "../orders/in-turn.ts";
import { clausesAsSaid, splitClauses } from "./clauses.ts";
import { orderOnceAfloat } from "./wait-words.ts";
import type { ParseContext } from "./context.ts";
import { decide, type JevOutcome } from "./decide.ts";
import type { Classifier, JevAnswers } from "./jev.ts";
import { parseClause, type ClauseParse } from "./lexicon.ts";
import type { ModelInterpreter } from "./model.ts";
import { freeWords } from "./free-words.ts";
import { normalise as plainWords } from "./normalise.ts";
import { boatsEach } from "./plain-service.ts";
import { guideWhole } from "./guide-words.ts";
import { slipWithBuoy } from "./slip-words.ts";
import { meetApart } from "./meet-outside.ts";
import { tagsRead } from "./tags.ts";
import { kindRead, pickRead } from "./kinds.ts";
import { isValidDirective, type Reply } from "./reply.ts";
import { guardAddressee } from "./addressee.ts";
import { landsmanAsk, seaLine } from "./landsman.ts";

export type Tier = "lexicon" | "jev" | "model";

export interface Interpretation {
  reply: Reply;
  /** No tier could place the line: the reply is only "I don't understand". */
  unresolved: boolean;
  /** The highest tier that took part in the reply. */
  tier: Tier | null;
  /** The normalised text and its clauses, for the journal. */
  text: string;
  clauses: string[];
  /** For each clause that a "then" stands before, the captain's words from there to the next one; null for the others (in-turn.ts). Absent with no "then". */
  turns?: (string | null)[];
  /** Jev's answers for each clause it was asked about, and why a line went up a tier. */
  jev?: { clause: string; answers: JevAnswers; outcome: JevOutcome }[];
  escalated?: string;
  /** Offline and unresolved: the orders the lexicon recognised in a single clause it could not finish. */
  verbs?: IntentKind[];
  /**
   * Read only with a landsman's words put into the sea's (T108, landsman.ts): the rows used, and the sea's line read
   * (absent when the officer asks instead).
   */
  landsman?: { words: string[]; sea?: string; asked?: true };
}

export interface Providers {
  jev?: Classifier;
  model?: ModelInterpreter;
}

const NOT_UNDERSTOOD = "I don't understand, sir.";

type Outcome = ClauseParse | JevOutcome;

/** The line's clauses settled into a reply, if they can be: all exact, or one question back. */
function settle(outcomes: Outcome[], to: Directive["to"] | undefined, turns?: Interpretation["turns"]): Reply | null {
  const chained = (intents: Intent[]) => (turns ? markTurns(chain(intents), turns) : chain(intents));
  if (outcomes.every((o) => o.status === "exact")) {
    const directive = chained(outcomes.map((o) => (o as { intent: Intent }).intent));
    if (to) directive.to = to;
    return { kind: "directive", directive };
  }
  const asks = outcomes.filter((o) => o.status === "clarify");
  const stuck = outcomes.some((o) => o.status === "partial" || o.status === "none" || o.status === "escalate");
  if (!stuck && asks.length === 1) {
    const a = asks[0] as Extract<JevOutcome, { status: "clarify" }>;
    const reply: Reply = { kind: "clarify", question: a.question };
    if (a.verb) reply.verb = a.verb;
    if (a.options) reply.options = a.options;
    // The order asked about, with any others of the line read whole, kept for a yes (T148).
    if (a.confirm) {
      reply.confirm = chained(outcomes.map((o) => (o.status === "exact" ? o.intent : (o as typeof a).confirm!)));
      if (to) reply.confirm.to = to;
    }
    return reply;
  }
  return null;
}

/**
 * The offline tiers alone (normalise, clauses, lexicon), synchronously: what the game can
 * understand with no keys and no network. Unresolved lines carry the orders the lexicon
 * recognised in them (`verbs`), so the officer can say which part he did not follow.
 */
export function interpretOffline(line: string, ctx: ParseContext): Interpretation {
  return guarded(interpretLexicon(line, ctx), ctx, false);
}

/**
 * An order addressed to another vessel is never one for our ship (addressee.ts): the reply kept if every
 * order in it is for her, else the answer that says it cannot be given her. A line nothing has placed is
 * left unresolved until every tier has tried it (`last`), so that slips are mended and Jev and the model
 * still read it ("signal the cutter to take posession of her").
 */
function guarded(r: Interpretation, ctx: ParseContext, last: boolean): Interpretation {
  if (r.unresolved && !last) return r;
  const reply = guardAddressee(r.text, ctx, r.reply);
  return reply ? { ...r, reply, unresolved: false } : r;
}

function interpretLexicon(line: string, ctx: ParseContext): Interpretation {
  const r = readAsTyped(line, ctx), it = r.unresolved ? courseAtSpeed(line, ctx) ?? staysailsReefed(line, ctx) ?? inFreeWords(line, ctx) ?? r : r;
  if (it.reply.kind === "directive") steadyOn(it.reply.directive);
  return it;
}

/** "South by east, steady so": to be kept on the course just given, and not a second order for the heading she has, which put her back on it (played on the page, 2026-12-29). */
function steadyOn(d: Directive): void {
  const i = d.intent, n = d.then?.intent;
  if (i.kind === "steer" && Object.keys(i).length === 2 && i.course.kind === "absolute" && n?.kind === "steer" && Object.keys(n).length === 2 && n.course.kind === "relative" && n.course.deg === 0) {
    const after = d.then!.then;
    if (after) d.then = after; else delete d.then;
  }
  if (d.then) steadyOn(d.then);
}

/** The line as typed, or with a landsman's words put into the sea's. */
function readAsTyped(line: string, ctx: ParseContext): Interpretation {
  const r = interpretLexiconAsTyped(line, ctx);
  return r.unresolved ? landsmans(line, ctx) ?? r : r;
}

/** The words that join a speed to a course: "at 1 knot", "and make one knot". */
const AT_SPEED = /^(.+?) (?:(?:and |then )?(?:making|make|keep|hold|do|doing|with|at)) ((?:about )?[\w. ]{1,20} knots?)$/;

/**
 * A course and a speed in one breath ("full and by at 1 knot", the user's play, 2026-12-26; "SSE at 3 knots"): the two orders, the course and then the speed, as "full and by,
 * 1 knot" is read. Only a course alone: with a distance to be run on it the speed would wait till that was done. Null for any other line.
 */
function courseAtSpeed(line: string, ctx: ParseContext): Interpretation | null {
  const m = AT_SPEED.exec(normaliseIn(line, ctx).text);
  if (!m) return null;
  const alone = (words: string) => { const r = readAsTyped(words, ctx); return !r.unresolved && r.reply.kind === "directive" && !r.reply.directive.then ? r.reply.directive.intent : null; };
  const course = alone(m[1]!), speed = alone(`make ${m[2]!}`);
  if (speed?.kind !== "keep-speed" || !course || (course.kind !== "steer" && course.kind !== "full-and-by") || "distanceNm" in course || "forS" in course) return null;
  const r = readAsTyped(`${m[1]!}, then make ${m[2]!}`, ctx);
  return r.unresolved ? null : r;
}

/** Reefs ordered in the staysails, which have none (docs/references/spare-sails.md: the storm staysails are sails of their own, smaller and of stouter canvas). */
const REEFED_STAYS = /^(?:(?:set|make|make sail|get|carry|put her under|take in|under) )?(?:(?:a|1|single|2|double|3|treble|triple|close|\w+) )?reef(?:ed|s)?(?: down)?(?: (?:in|the|our|all|of))* (?:(?:fore|main|mizzen|topmast|topgallant|middle|lower|storm) )*staysails?$/;

/** The master's answer to it, and what he can do in place of it, done at a yes. */
function staysailsReefed(line: string, ctx: ParseContext): Interpretation | null {
  const { text } = normaliseIn(line, ctx);
  if (!REEFED_STAYS.test(text)) return null;
  const base = { text, clauses: [text], unresolved: false, tier: "lexicon" as const }, none = "Our staysails have no reefs in them, sir: they're set or they're in.";
  const plan = ctx.presets.find((p) => p === (/\b(?:close|3|treble|triple)\b/.test(text) ? "close-reefed topsails" : "double-reefed topsails"));
  return plan ? { ...base, reply: { kind: "clarify", by: "master", question: `${none} It's the topsails I'd reef. Shall I put her under ${plan}?`, verb: "make-sail", confirm: { intent: { kind: "make-sail", preset: plan } } } }
    : { ...base, reply: { kind: "no-order", message: none } };
}

/** A line nothing could read as it stands, put as the orders it is made of (free-words.ts); null if it is not to be made out. */
function inFreeWords(line: string, ctx: ParseContext): Interpretation | null {
  const order = (words: string) => { const r = readAsTyped(words, ctx); return !r.unresolved && r.reply.kind === "directive"; };
  // An order that wants only its vessel is asked of ("run away": from which?), when nothing in the line is an order whole.
  const asks = (words: string) => { const r = readAsTyped(words, ctx); return !r.unresolved && r.reply.kind === "clarify" && !/^I (?:see|know of) no/.test(r.reply.question); };
  const words = freeWords(line, ctx, order) ?? freeWords(line, ctx, asks);
  let r = words ? readAsTyped(words, ctx) : null;
  // A landsman's word for one of them ("drop the jolly boat") is read only by itself: the sea's in its place.
  if (words && r?.unresolved) r = readAsTyped(words.split(" then ").map((w) => readAsTyped(w, ctx).landsman?.sea ?? w).join(" then "), ctx);
  if (!r || r.unresolved) return null;
  if (r.reply.kind === "clarify") return r;
  if (r.reply.kind !== "directive") return null;
  const to = normaliseIn(line, ctx).to;
  if (to) r.reply.directive.to = to;
  // Made out as orders one after another, and no "then" of his between them: they are not made to wait.
  const parts = splitClauses(line.toLowerCase()), said = clausesAsSaid(line, parts), waits: Directive[] = [];
  for (let d: Directive | undefined = r.reply.directive; d; d = d.then) if (d.turn !== undefined) waits.push(d);
  if (parts.length < 2) for (const d of waits) delete d.turn;
  else if (parts.length === waits.length + 1) waits.forEach((d, k) => { d.turn = said[k + 1]!; });
  return r;
}

/**
 * A line the lexicon cannot read as typed, read with a landsman's words put into the sea's (T108): the sea's reading,
 * or the officer's question where the words have two sea meanings or no amount; null if neither.
 */
function landsmans(line: string, ctx: ParseContext): Interpretation | null {
  const { text, to } = normaliseIn(line, ctx);
  const sea = seaLine(text);
  const asked = landsmanAsk(sea?.text ?? text);
  const words = [...(sea?.used.map((u) => u.id) ?? []), ...(asked && !sea ? [asked.ask.id] : [])];
  if (asked) {
    const question = asked.ask.question.replace(/\$(\d)/g, (_, k: string) => asked.m[Number(k)] ?? "");
    const reply: Reply = { kind: "clarify", question, ...(asked.ask.verb ? { verb: asked.ask.verb } : {}), ...(asked.ask.options ? { options: [...asked.ask.options] } : {}) };
    return { text, clauses: [text], reply, unresolved: false, tier: "lexicon", landsman: { words, asked: true } };
  }
  if (!sea) return null;
  const r = interpretLexiconAsTyped(sea.text, ctx);
  if (r.unresolved) return null;
  // The officer it was said to, from the line as typed (normalise takes "Master," off before the words are put in).
  if (to && r.reply.kind === "directive") r.reply.directive.to = to;
  return { ...r, landsman: { words, sea: sea.text } };
}

/** The line in plain words, with a stranger's letter put as her name (T150). */
function normaliseIn(line: string, ctx: ParseContext): ReturnType<typeof plainWords> {
  const n = plainWords(line);
  return { ...n, text: tagsRead(n.text, ctx) };
}

/** "Anchor off the cove (in ten fathoms)": make for it, then anchor. Null where the words after it are no place to make for, or a distance off is named, which he has no order for. */
function anchorOff(clause: string, ctx: ParseContext): string[] | null {
  const m = /^(?:(?:come to|bring her to|let go|drop)(?: an| the)? )?anchor( in \S+ fathoms?)? (?:off|near|close to|at) (.+?)( in \S+ fathoms?)?$/.exec(clause);
  if (!m) return null;
  const go = `make for ${m[2]}`, read = parseClause(go, ctx);
  return read.status === "exact" && read.intent.kind === "make-for" ? [go, `anchor${m[1] ?? m[3] ?? ""}`] : null;
}

/** "Set the topsails when she's off": the wait, and then the order. Null where it is read whole already, or where what is to wait is no order of his. */
function onceAfloat(text: string, ctx: ParseContext): string[] | null {
  const order = orderOnceAfloat(text);
  return order && parseClause(text, ctx).status !== "exact" && parseClause(order, ctx).status === "exact" ? ["wait until she floats", order] : null;
}

function interpretLexiconAsTyped(line: string, ctx: ParseContext): Interpretation {
  const n = normaliseIn(line, ctx), to = n.to;
  // A vessel named by her kind (T150 item 5): the one in sight, or the question which.
  // "The lugger or the brig first?" asks of the two escorts, and not which lugger is meant (T171).
  const kind = readFirstQuestion(n.text) ? { text: n.text } : kindRead(pickRead(n.text, ctx), ctx);
  if ("ask" in kind) return { text: n.text, clauses: [n.text], reply: { kind: "clarify", question: kind.ask, complete: kind.complete, ways: kind.ways }, unresolved: false, tier: "lexicon" };
  const text = slipWithBuoy(kind.text);
  // A signal to a vessel is one order, whatever joins its steps ("steer west for three miles, then heave to").
  const whole = wholeSignalToVessel(text, ctx) ? [text] : guideWhole(text, ctx) ?? meetApart(text, ctx) ?? onceAfloat(text, ctx) ?? aloneIn(text, ctx), parts = whole ?? splitClauses(text);
  const each = parts.map((c) => anchorOff(c, ctx) ?? boatsEach(c, ctx) ?? ourBoatsJoined(c, ctx) ?? ordersJoinedByAnd(c, ctx) ?? sailForCourse(c, ctx) ?? [c]), clauses = each.flat();
  const said = whole || parts.length < 2 ? null : clausesAsSaid(line, parts);
  const base = { text, clauses, ...(said ? { turns: each.flatMap((cs, k) => cs.map((_, j) => (k && !j ? said[k]! : null))) } : {}) };
  if (clauses.length === 0) return { ...base, reply: { kind: "no-order", message: "Sir?" }, unresolved: false, tier: "lexicon" };
  const lexical = clauses.map((c) => parseClause(c, ctx));
  const reply = settle(lexical, to, base.turns);
  if (reply?.kind === "clarify" && lexical.some((o) => o.status === "clarify" && o.blank)) reply.blank = clauses.map((c, k) => (lexical[k]!.status === "clarify" ? `${c} ___` : c)).join(" then ");
  if (reply) return { ...base, reply, unresolved: false, tier: "lexicon" };
  const verbs = lexical.length === 1 && lexical[0]!.status === "partial" ? lexical[0]!.verbs : undefined;
  return { ...base, ...(verbs ? { verbs } : {}), reply: { kind: "no-order", message: NOT_UNDERSTOOD }, unresolved: true, tier: null };
}

/** The boats sent with their crews alone (crews-alone.ts), where the line is not an order that the lexicon reads whole as it stands. */
function aloneIn(text: string, ctx: ParseContext): string[] | null {
  const lines = crewsAlone(text, ctx);
  return lines && parseClause(text, ctx).status !== "exact" ? lines : null;
}

/**
 * A clause the lexicon cannot read whole, split at "and" where every part is an order it reads whole
 * ("wear and steer SE"); else null. "And" inside one order ("three hundred and thirty") is left alone,
 * for that clause reads whole already.
 */
function ordersJoinedByAnd(clause: string, ctx: ParseContext): string[] | null {
  // "Fire by broadsides at her, yawing as each broadside is ready" (the agent's UAT, 2026-12-19): the yaw a second order.
  const joined = / \w.* yawing\b/.test(clause) ? clause.replace(/ yawing\b/, " and yaw") : clause;
  if (!/\band\b/.test(joined) || parseClause(clause, ctx).status === "exact") return null;
  const parts = joined.split(/\s+\band\b\s+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  // "Hoist our colours, beat to quarters and close the Vigilante": the commas are gone, so a part that does not
  // read whole is split again where every piece does (playtest 2026-12-11).
  const pieces = parts.map((p) => ordersInRow(p.split(" "), ctx));
  return pieces.every((x) => x !== null) ? pieces.flat() as string[] : null;
}

/** The words that join a course to an order for sail: "for course N", "on a course of NNE", "steering north", "to the north". */
const FOR_COURSE = /^(.+?) (?:(?:and|for|on|to|at|upon) )?(?:(?:a|the|our) )?(?:course(?: of| for| to)?|heading|steering|steer|for|to(?: the)?) (.+)$/;

/**
 * Sail ordered and a course with it, nothing between them but "for" or "on" (T232, the user: "make all sail she will bear for course N", when the
 * sail was made and the course was dropped without a word): the two orders, if each part reads whole; else null.
 */
function sailForCourse(clause: string, ctx: ParseContext): string[] | null {
  if (parseClause(clause, ctx).status === "exact") return null;
  const m = FOR_COURSE.exec(clause);
  if (!m) return null;
  const sail = parseClause(m[1]!, ctx), steer = `steer ${m[2]!}`, on = parseClause(steer, ctx);
  const ordersSail = sail.status === "exact" && (sail.intent.kind === "make-sail" || sail.intent.kind === "carry-sail");
  return ordersSail && on.status === "exact" && on.intent.kind === "steer" ? [m[1]!, steer] : null;
}

/**
 * An order to two of our boats joined by "and" ("tow the cutter and jolly boat behind us", T58): the order once for each
 * boat, carried out one after the other, if each reads whole as an order to a boat; else null.
 */
function ourBoatsJoined(clause: string, ctx: ParseContext): string[] | null {
  if (parseClause(clause, ctx).status === "exact") return null;
  const parts = boatsJoined(clause);
  if (!parts) return null;
  const read = parts.map((p) => parseClause(p, ctx));
  return read.every((r) => r.status === "exact" && (r.intent.kind === "hoist" || r.intent.kind === "boat")) ? parts : null;
}

/** Words that are one order read whole, or several in a row each read whole (the first found); else null. */
function ordersInRow(words: string[], ctx: ParseContext, depth = 0): string[] | null {
  const all = words.join(" ");
  if (parseClause(all, ctx).status === "exact") return [all];
  if (depth >= 3 || words.length > 16) return null;
  for (let i = 1; i < words.length; i++) {
    const head = words.slice(0, i).join(" ");
    // "Run two miles north": the course of the run, and no second order after it.
    if (/(?:miles?|cables?)$/.test(head) && /^(?:due )?(?:north|south|east|west|[nsew]{1,3}$)/.test(words[i]!)) continue;
    // "Stop the repairs": what is to be stopped, and no order to stop her.
    if (head === "stop") continue;
    if (parseClause(head, ctx).status !== "exact") continue;
    const tail = ordersInRow(words.slice(i), ctx, depth + 1);
    if (tail) return [head, ...tail];
  }
  return null;
}

export async function interpret(line: string, ctx: ParseContext, providers: Providers = {}): Promise<Interpretation> {
  return guarded(await interpretAll(line, ctx, providers), ctx, !!(providers.jev || providers.model));
}

async function interpretAll(line: string, ctx: ParseContext, providers: Providers): Promise<Interpretation> {
  const offline = interpretLexicon(line, ctx);
  if (!offline.unresolved || (!providers.jev && !providers.model)) return offline;
  const { text, clauses, turns } = offline;
  const { to } = plainWords(line);
  const base = { text, clauses, ...(turns ? { turns } : {}) };

  const lexical = clauses.map((c) => parseClause(c, ctx));
  const outcomes: Outcome[] = [...lexical];
  const jevLog: NonNullable<Interpretation["jev"]> = [];
  let tier: Tier = "lexicon";
  let escalated: string | undefined;

  // Jev for each clause the lexicon could not place.
  if (providers.jev) {
    for (let i = 0; i < clauses.length; i++) {
      const p = lexical[i]!;
      if (p.status === "exact" || p.status === "clarify") continue;
      // One part of a longer line ("drop the hook again"), read whole by itself in a landsman's words or free ones: Jev is not asked what is known.
      const alone = clauses.length > 1 ? interpretLexicon(clauses[i]!, ctx) : null;
      if (alone && !alone.unresolved && alone.reply.kind === "directive" && !alone.reply.directive.then) { outcomes[i] = { status: "exact", intent: alone.reply.directive.intent }; continue; }
      const answers = await providers.jev.classify(clauses[i]!, ctx);
      const outcome = decide(clauses[i]!, answers, ctx, { single: clauses.length === 1 });
      jevLog.push({ clause: clauses[i]!, answers, outcome });
      outcomes[i] = outcome;
      tier = "jev";
      if (outcome.status === "escalate") escalated ??= outcome.reason;
    }
  }
  const extra = { ...base, ...(jevLog.length ? { jev: jevLog } : {}), ...(escalated ? { escalated } : {}) };
  const settled = settle(outcomes, to, turns);
  if (settled) return { ...extra, reply: settled, unresolved: false, tier };

  // The model for whatever the layers below could not place.
  if (providers.model) {
    const reply = await providers.model.interpret(line, ctx);
    if (reply.kind === "directive") {
      possessionNamed(reply.directive, text, ctx);
      if (!isValidDirective(reply.directive, ctx)) {
        return { ...extra, reply: { kind: "clarify", question: "Beg pardon, sir? I don't follow." }, unresolved: false, tier: "model" };
      }
      if (to) reply.directive.to ??= to;
    }
    return { ...extra, reply, unresolved: false, tier: "model" };
  }
  return { ...extra, reply: { kind: "no-order", message: NOT_UNDERSTOOD }, unresolved: true, tier: null };
}

/**
 * The model's possession orders keep the vessel the captain named (T60): a mark given by her name rather than
 * her id is her id, and one left out is read from the words, as Jev's are; a vessel none answers to keeps his
 * words for her, for the first lieutenant to say he does not know her.
 */
function possessionNamed(d: Directive | undefined, text: string, ctx: ParseContext): void {
  for (; d; d = d.then) {
    const i = d.intent;
    if (i.kind !== "boat" || i.what !== "possess") continue;
    if (i.vessel !== undefined && !ctx.marks.some((m) => m.id === i.vessel)) {
      const id = parseMark(i.vessel, ctx);
      if (id) { i.vessel = id; continue; }
      delete i.vessel;
    }
    if (i.vessel === undefined && i.named === undefined) Object.assign(i, possessedVessel(text, ctx, findMark));
  }
}

function chain(intents: Intent[]): Directive {
  const [first, ...rest] = intents;
  const d: Directive = { intent: first! };
  if (rest.length) d.then = chain(rest);
  return d;
}
