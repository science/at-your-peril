/**
 * The commands fixture (test/command/fixtures/commands.json): canonical orders, their
 * equivalent phrasings, and the reply each must produce. See docs/design/command-system.md,
 * "Building Part 1 test-first".
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Directive, Intent, IntentKind } from "../../src/orders/directive.ts";
import type { ParseContext } from "../../src/command/context.ts";
import type { Reply } from "../../src/command/reply.ts";

export type Tier = "lexicon" | "jev" | "model";

export type Expect =
  | { kind: "directive"; intent: Intent; then?: Omit<Directive, "to"> }
  | { kind: "clarify"; verb?: IntentKind }
  | { kind: "no-order" };

export interface Group {
  id: string;
  section: string;
  status: "todo" | "active";
  canonical: string;
  expect: Expect;
  lexicon: string[];
  jev: string[];
  model: string[];
  /**
   * Places ashore a level's orders name, added to the context for this group's lines alone (the departure). Kept out of
   * the shared context, whose marks are in every recorded Jev question: a mark added there unmatches the recordings.
   */
  places?: ParseContext["marks"];
  /** Strangers' letters and the period's picks for this group's lines alone (T150), as `places` are kept apart. */
  tags?: ParseContext["tags"];
  picks?: ParseContext["picks"];
  /** Vessels in sight and our own boats away, for this group's lines alone (T155: the cutter away, signalled). */
  vessels?: string[];
  ours?: ParseContext["ours"];
  /** A night's service in hand, for this group's lines alone (T218). */
  service?: ParseContext["service"];
  /** Men on the beach to be brought off by our boats, or to come down to it. */
  soldiers?: boolean;
  /** A battery to be taken from the land side, the party not yet sent or away, for this group's lines alone. */
  raid?: ParseContext["raid"];
  /** Moved by her sweeps alone, for this group's lines alone (T271). */
  rowed?: true;
  /** An enemy fast alongside, for this group's lines alone (B1). */
  fast?: true;
  /** And it is she who boards us (B2). */
  repels?: true;
}

export interface Corpus {
  version: number;
  context: ParseContext;
  groups: Group[];
}

export interface Line { text: string; tier: Tier; group: Group }

export function loadCorpus(): Corpus {
  return JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "commands.json"), "utf8")) as Corpus;
}

/** The context a group's lines are read in: the shared one, with the group's own places. */
export function contextOf(corpus: Corpus, g: Group): ParseContext {
  if (!g.places && !g.tags && !g.picks && !g.vessels && !g.ours && !g.service && !g.raid && !g.rowed && !g.fast) return corpus.context;
  return {
    ...corpus.context,
    marks: [...corpus.context.marks, ...(g.places ?? [])],
    ...(g.tags ? { tags: g.tags } : {}),
    ...(g.picks ? { picks: g.picks } : {}),
    ...(g.vessels ? { vessels: [...(corpus.context.vessels ?? []), ...g.vessels] } : {}),
    ...(g.ours ? { ours: g.ours } : {}),
    ...(g.service ? { service: g.service } : {}),
    ...(g.soldiers ? { soldiers: true as const } : {}),
    ...(g.raid ? { raid: g.raid } : {}),
    ...(g.rowed ? { rowed: g.rowed } : {}),
    ...(g.fast ? { fast: g.fast } : {}),
    ...(g.repels ? { repels: g.repels } : {}),
  };
}

export function linesOf(g: Group): Line[] {
  return [
    ...g.lexicon.map((text) => ({ text, tier: "lexicon" as const, group: g })),
    ...g.jev.map((text) => ({ text, tier: "jev" as const, group: g })),
    ...g.model.map((text) => ({ text, tier: "model" as const, group: g })),
  ];
}

const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;

function sameIntent(a: Intent, b: Intent): boolean {
  if (a.kind !== b.kind) return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  for (const k of keys) {
    const u = x[k], v = y[k];
    if (k === "named" && v === undefined) continue; // the boat was named in the line: what that changes is named-boat.test.ts's
    if (typeof u === "number" && typeof v === "number") { if (!close(u, v)) return false; continue; }
    if (u && v && typeof u === "object") { if (JSON.stringify(u, num) !== JSON.stringify(v, num)) return false; continue; }
    if (u !== v) return false;
  }
  return true;
}
const num = (_k: string, v: unknown) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);

function sameChain(a: Omit<Directive, "to"> | undefined, b: Omit<Directive, "to"> | undefined): boolean {
  if (!a || !b) return !a && !b;
  return sameIntent(a.intent, b.intent) && sameChain(a.then, b.then);
}

/** Does a reply meet the expectation? (The addressee is not compared.) */
export function meets(reply: Reply, expect: Expect): boolean {
  if (reply.kind !== expect.kind) return false;
  if (reply.kind === "directive" && expect.kind === "directive") return sameChain(reply.directive, expect);
  if (reply.kind === "clarify" && expect.kind === "clarify") return expect.verb === undefined || reply.verb === expect.verb;
  return true;
}

/** A reply in words, for test failure messages. */
export const show = (r: Reply): string => JSON.stringify(r.kind === "directive" ? r.directive : r);

/** The order kind an expectation calls for, if any. */
const kindOf = (e: Expect): IntentKind | undefined => (e.kind === "directive" ? e.intent.kind : e.kind === "clarify" ? e.verb : undefined);

/**
 * A safe miss: not the order, but a question back that offers the right kind of order ("tack,
 * or wear?" when wear was meant). The captain answers it and nothing wrong has been done.
 */
export function safe(reply: Reply, expect: Expect): boolean {
  const k = kindOf(expect);
  return reply.kind === "clarify" && k !== undefined && (reply.verb === k || (reply.options ?? []).includes(k));
}

export type Score = "right" | "asked" | "unresolved" | "misasked" | "wrong" | "unrecorded";

/** Tally of outcomes by tier, printed after a fixture run. */
export class Scorecard {
  readonly counts: Record<string, Record<Score, number>> = {};
  readonly notes: string[] = [];
  add(tier: Tier, score: Score, note?: string): void {
    const t = (this.counts[tier] ??= { right: 0, asked: 0, misasked: 0, unresolved: 0, wrong: 0, unrecorded: 0 });
    t[score]++;
    if (note && score !== "right") this.notes.push(`${score.padEnd(10)} [${tier}] ${note}`);
  }
  toString(): string {
    const rows = Object.entries(this.counts).map(([tier, c]) =>
      `  ${tier.padEnd(8)} right ${c.right}, asked ${c.asked}, misasked ${c.misasked}, unresolved ${c.unresolved}, wrong ${c.wrong}, unrecorded ${c.unrecorded}`);
    return ["Scorecard:", ...rows, ...this.notes.map((n) => `  ${n}`)].join("\n");
  }
}
