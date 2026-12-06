/**
 * What to make of Jev's answers for one clause (steps 3 to 6 of the layered parse): take the
 * verb when Jev is confident, read the values in code, ask when Jev is torn between two orders,
 * and send the clause up to the model when none of the orders fits or the words hold several.
 *
 * Parsing takes Jev's top answer and does not sample it: the captain's meaning is not a matter
 * of chance (the exception to rule 1 of the decision specs in docs/design/officer-agents.md).
 */
import { POINT } from "../core/angles.ts";
import type { Intent, IntentKind } from "../orders/directive.ts";
import { findCourse } from "./compass.ts";
import { findDistance as findRun } from "../core/distance.ts";
import type { ParseContext } from "./context.ts";
import { markOfLabel, type JevAnswers, type Verb } from "./jev.ts";
import { isSailGroup } from "../ship/groups.ts";
import { findAmount, findDistance, findMark, findPreset, findRelative, findSailStep, findSailWork, findSide } from "./slots.ts";

/**
 * Thresholds, tuned on the commands fixture's recorded answers (jev-1.14.0, 2026-12-03). Each
 * yes/no question has its own: they separate true from false cases at different heights.
 */
export const THRESHOLDS = {
  /** Take the top verb at or above this probability. */
  accept: 0.7,
  /** Ask between the top two when together they reach this. */
  pair: 0.8,
  /** A question: true cases score 0.96 and up, orders under 0.1. */
  question: 0.5,
  /** Not about sailing: true cases 0.85 and up, sailing orders as high as 0.72. */
  offTopic: 0.8,
  /** Negated, with no negation word in the text: orders score as high as 0.75. */
  negated: 0.9,
  /** Several orders: true cases 0.77 and up, single orders as high as 0.73. */
  multi: 0.8,
  /** Take Jev's mark or sail plan at or above this. */
  slot: 0.7,
};

/** Words that make a clause a negation, found in code since Jev's own sense of it is noisy. */
const NEGATION = /\b(?:don't|do not|not|never|nor|mustn't|shan't|won't)\b/;

export type JevOutcome =
  | { status: "exact"; intent: Intent }
  | { status: "clarify"; verb?: IntentKind; question: string; options?: IntentKind[] }
  | { status: "escalate"; reason: string };

export const VERB_KIND: Record<Verb, IntentKind> = {
  steer_course: "steer", alter_course: "steer", luff: "steer", bear_away: "steer", steady: "steer",
  full_and_by: "full-and-by", tack: "tack", wear: "wear", heave_to: "heave-to", make_sail: "make-sail", handle_sail: "handle-sail", carry_sail: "carry-sail",
  beat_to: "beat-to", sail_course: "sail-course", round_mark: "round", make_for: "make-for", bring_to: "bring-to",
  belay: "belay",
};

const SAY: Record<Verb, string> = {
  steer_course: "steer a course", alter_course: "alter course", luff: "luff", bear_away: "bear away", steady: "steady her",
  full_and_by: "full and by", tack: "tack", wear: "wear", heave_to: "heave to", make_sail: "make sail", handle_sail: "work the sails named", carry_sail: "carry all the sail she can",
  beat_to: "beat to windward", sail_course: "sail the course", round_mark: "round the mark", make_for: "make for the mark",
  bring_to: "bring to by the mark", belay: "belay",
};

export function decide(clause: string, a: JevAnswers, ctx: ParseContext, opts: { single: boolean }): JevOutcome {
  const T = THRESHOLDS;
  if (a.question >= T.question) return { status: "escalate", reason: `a question (${a.question.toFixed(2)})` };
  if (a.offTopic >= T.offTopic) return { status: "escalate", reason: `not about sailing (${a.offTopic.toFixed(2)})` };
  if (NEGATION.test(clause)) return { status: "escalate", reason: "a negation word" };
  if (a.negated >= T.negated && a.verb.choice !== "belay") return { status: "escalate", reason: `negated (${a.negated.toFixed(2)})` };
  if (opts.single && a.multi >= T.multi) return { status: "escalate", reason: `several orders (${a.multi.toFixed(2)})` };
  const ranked = (Object.entries(a.verb.probabilities) as [Verb, number][]).sort((x, y) => y[1] - x[1]);
  const [top, second] = ranked;
  if (top![1] >= T.accept) return unusedMeasure(clause, values(top![0], clause, a, ctx));
  // Torn between a plan and work on named sails: the words settle it. A single sail named is work
  // on it; a plan named (by the words, or by Jev with confidence) is the plan.
  if (second && top![1] + second[1] >= T.pair && new Set([top![0], second[0]]).has("make_sail") && new Set([top![0], second[0]]).has("handle_sail")) {
    const w = findSailWork(clause);
    if (w && !isSailGroup(w.sails)) return unusedMeasure(clause, values("handle_sail", clause, a, ctx));
    const plan = confident(a.preset);
    if ((plan && ctx.presets.includes(plan)) || findPreset(clause, ctx)) return unusedMeasure(clause, values("make_sail", clause, a, ctx));
  }
  if (second && top![1] + second[1] >= T.pair) {
    const question = `Beg pardon, sir: ${SAY[top![0]]}, or ${SAY[second[0]]}?`;
    const [k1, k2] = [VERB_KIND[top![0]], VERB_KIND[second[0]]];
    return k1 === k2 ? { status: "clarify", verb: k1, question } : { status: "clarify", options: [k1, k2], question };
  }
  return { status: "escalate", reason: `unsure of the order (${top![0]} ${top![1].toFixed(2)})` };
}

/** A closed-set answer's labels, most likely first. */
const ranked = (c: NonNullable<JevAnswers["mark"]>) => Object.entries(c.probabilities).sort((x, y) => y[1] - x[1]).map(([k]) => k);

/** A closed-set answer from Jev, if confident and not "none". */
function confident(c: JevAnswers["mark"]): string | null {
  if (!c) return null;
  const p = c.probabilities[c.choice] ?? 0;
  return c.choice !== "none" && p >= THRESHOLDS.slot ? c.choice : null;
}

/** Read the order's values from the clause, now that the verb is known. */
function values(verb: Verb, clause: string, a: JevAnswers, ctx: ParseContext): JevOutcome {
  const ok = (intent: Intent): JevOutcome => ({ status: "exact", intent });
  const ask = (question: string): JevOutcome => ({ status: "clarify", verb: VERB_KIND[verb], question });
  const mark = () => findMark(clause, ctx) ?? markOfLabel(confident(a.mark) ?? "");
  switch (verb) {
    case "steer_course": {
      const deg = findCourse(clause);
      return deg === null ? ask("What course, sir?") : ok(withRun({ kind: "steer", course: { kind: "absolute", deg } }, clause));
    }
    case "alter_course": {
      const deg = findRelative(clause);
      return deg === null ? ask("How far, sir, and which way?") : ok(withRun({ kind: "steer", course: { kind: "relative", deg } }, clause));
    }
    case "luff": return ok({ kind: "steer", course: { kind: "wind", deg: findAmount(clause) ?? POINT } });
    case "bear_away": return ok({ kind: "steer", course: { kind: "wind", deg: -(findAmount(clause) ?? POINT) } });
    case "steady": return ok({ kind: "steer", course: { kind: "relative", deg: 0 } });
    case "full_and_by": {
      const tack = findSide(clause);
      return ok(tack ? { kind: "full-and-by", tack } : { kind: "full-and-by" });
    }
    case "tack": return ok({ kind: "tack" });
    case "wear": return ok({ kind: "wear" });
    case "heave_to": return ok({ kind: "heave-to" });
    case "sail_course": return ok({ kind: "sail-course" });
    case "carry_sail": return ok({ kind: "carry-sail" });
    case "belay": return ok({ kind: "belay" });
    case "make_sail": {
      // No plan named, but a step from what she carries ("shorten sail a touch"): Jev's guess at a plan is set aside.
      const by = findPreset(clause, ctx) === null ? findSailStep(clause) : null;
      if (by) return ok({ kind: "shift-sail", by });
      const sure = confident(a.preset);
      if (sure && ctx.presets.includes(sure)) return ok({ kind: "make-sail", preset: sure });
      // The words may name only part of the plan ("reef the topsails right down" names
      // "topsails"): take them only when Jev ranks that plan among its top two.
      const top2 = a.preset ? ranked(a.preset).slice(0, 2).filter((p) => p !== "none") : [];
      const named = findPreset(clause, ctx);
      if (named && (top2.includes(named) || !a.preset)) return ok({ kind: "make-sail", preset: named });
      if (top2.length === 2) return ask(`Beg pardon, sir: ${top2[0]}, or ${top2[1]}?`);
      return ask("What sail shall I make, sir?");
    }
    case "handle_sail": {
      // Words that name a whole plan are a plan, whatever the verb ("tuck a reef in the topsails",
      // "set everything" with the studding sails): Jev is sure of the plan, or a reef is asked of a kind.
      const plan = confident(a.preset);
      const w = findSailWork(clause);
      // A single sail named ("a reef in the fore topsail") is work on that sail, whatever plan Jev hears.
      const single = w !== null && !isSailGroup(w.sails);
      if (!single && ((plan && ctx.presets.includes(plan)) || (w?.work === "reef" && isSailGroup(w.sails)))) return values("make_sail", clause, a, ctx);
      if (!w) {
        // No work on sails in the words ("back the main topsail"): ask between Jev's first two orders if the second is in the running.
        const [, second] = (Object.entries(a.verb.probabilities) as [Verb, number][]).sort((x, y) => y[1] - x[1]);
        if (second && second[1] >= 0.2 && second[0] !== "handle_sail") {
          return { status: "clarify", options: ["handle-sail", VERB_KIND[second[0]]], question: `Beg pardon, sir: ${SAY.handle_sail}, or ${SAY[second[0]]}?` };
        }
        return ask("Which sails, sir, and what shall I do with them?");
      }
      // Every sail furled is the plan bare poles, as the lexicon reads it.
      if (w.sails === "everything" && w.work === "furl" && ctx.presets.includes("bare poles")) return ok({ kind: "make-sail", preset: "bare poles" });
      return ok({ kind: "handle-sail", work: w.work, sails: w.sails });
    }
    case "beat_to": {
      const bearing = findCourse(clause), distanceNm = findDistance(clause);
      return bearing === null || distanceNm === null ? ask("Beat to where, sir, and how far?") : ok({ kind: "beat-to", bearing, distanceNm });
    }
    case "round_mark": {
      const id = mark(), side = findSide(clause);
      if (!id) return ask("Which mark, sir?");
      return ok(side ? { kind: "round", mark: id, side } : { kind: "round", mark: id });
    }
    case "make_for": {
      const id = mark();
      return id ? ok({ kind: "make-for", target: id }) : ask("Make for what, sir?");
    }
    case "bring_to": {
      const id = mark();
      return id ? ok({ kind: "bring-to", target: id }) : ask("Bring to by what, sir?");
    }
  }
}

/** A steering order with the distance to run on it, if the words give one ("for 9.3 cables"). */
function withRun(intent: Extract<Intent, { kind: "steer" }>, clause: string): Intent {
  const run = findRun(clause);
  return run ? { ...intent, distanceNm: run.nm } : intent;
}

/** Words that measure something: a distance, a speed, a time. */
const MEASURE = /\b(?:cables?|miles?|nm|fathoms?|yards?|leagues?|knots?|seconds?|minutes?|hours?|bells?|glass(?:es)?)\b/g;

/**
 * The reading must use every measure in the words. The lexicon is safe because a reading has to
 * use every word; after Jev, code hunts for values and could pass over one ("steer 330 at 4
 * knots" read as "steer 330"). A measure the order does not hold sends the clause up instead.
 */
function unusedMeasure(clause: string, outcome: JevOutcome): JevOutcome {
  if (outcome.status === "escalate") return outcome;
  // A question back holds no values, so any measure in the words is unused by it.
  const i = outcome.status === "exact" ? outcome.intent : null;
  const run = i && "distanceNm" in i && i.distanceNm !== undefined ? findRun(clause) : null;
  const used = (at: number) => !!run && at >= run.index && at < run.index + run.text.length;
  const unused = [...clause.matchAll(MEASURE)].filter((m) => !used(m.index!)).map((m) => m[0]);
  return unused.length ? { status: "escalate", reason: `unused: ${unused.join(", ")}` } : outcome;
}
