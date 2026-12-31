/**
 * What is heard over a question left open (decisions.md, 2026-12-29). The captain has one question before him at a time. Left unanswered it used to keep every other officer
 * silent, and the exceptions were made one by one as each was found to have cost the ship something. The rule now:
 *
 * - A danger come due is always heard; so is a word for the helm, and a matter of the night's work that will not wait (`FindingSpec.presses`).
 * - What asks nothing is said over the open question, which stands.
 * - What asks something takes its place, if it matters more: a danger before all but another danger, the night's work before the rest. The question put aside was never
 *   answered: it is put again when that one has been, if it still holds; at once the first time, and later and later after that, so that nothing is asked without end.
 * - A question that can wait says for what (`FindingSpec.waits`).
 */
import * as Maths from "../core/maths.ts";
import { specOf, type Nature } from "./findings.ts";
import { matterOf, puts, stands, type Finding, type Inquiry } from "./officers.ts";
import { atQuarters } from "./quarters.ts";
import type { World } from "./world.ts";

/** When two come due together, the one that costs most if left goes first. */
export const PRIORITY: Record<Nature, number> = { danger: 0, harm: 1, objective: 2, strain: 3, opportunity: 4 };

type Open = Pick<Inquiry, "kind">;
type Come = Pick<Finding, "kind" | "nature">;

const DANGER = 0, PRESSES = 1, THE_REST = 2;
function rankOf(kind: Open["kind"]): number {
  const s = specOf(kind);
  return s.nature === "danger" ? DANGER : s.presses || s.helm ? PRESSES : THE_REST;
}
/** The open question says that it can wait for this. */
function waitsFor(q: Open, f: Come): boolean {
  const least = specOf(q.kind).waits;
  return least !== undefined && PRIORITY[f.nature] <= PRIORITY[least];
}

/** Whether the open question gives way to this one. Never to one of its own kind; and of two kinds only ever one way, or they would take turns for ever. */
export const givesWay = (q: Open, f: Come): boolean => q.kind !== f.kind && (rankOf(f.kind) < rankOf(q.kind) || waitsFor(q, f));

/** Whether this, which asks nothing, is said with that question open. */
export const saidOver = (q: Open, f: Come): boolean => !!specOf(f.kind).helm || (q.kind !== f.kind && (rankOf(f.kind) < THE_REST || waitsFor(q, f)));

/** A question put aside unanswered for a graver one, and when. */
export interface Aside { q: Inquiry; at: number }

/** Put aside the second time, it is put again no sooner than this after it was last asked (s), twice as long each time after, up to an hour. ESTIMATES. */
const AGAIN = 300, AGAIN_MOST = 3600;
export const againIn = (times: number): number => (times <= 1 ? 0 : Math.min(AGAIN_MOST, AGAIN * Maths.pow(2, times - 2)));
/** The captain's own orders in question, or an offer made upon his words, are stale after so long (s): he has gone on to something else. ESTIMATE. */
const HIS_WORDS_LAST = 600;

/** The open question put aside for a graver one. */
export function setAside(world: World): void {
  const o = world.officers, q = o.inquiry;
  if (!q) return;
  o.inquiry = null;
  o.aside = [...(o.aside ?? []).filter((a) => a.q.matter !== q.matter), { q: { ...q, aside: (q.aside ?? 0) + 1 }, at: world.t }];
}

/** The open question dropped with no answer, as time ran on or its cause went: kept, for his answer may be on its way (`takeUpAgain`). */
export function lapse(world: World): void {
  const o = world.officers;
  if (o.inquiry) o.lapsed = { q: o.inquiry, at: world.t };
  o.inquiry = null;
}

/** His answer to a question that lapsed so lately (s) is taken for the answer to it. ESTIMATE. */
const ANSWERS_WITHIN = 300;
/**
 * A yes or no with nothing before him, and a question of late dropped unanswered: before him again, if the matter still stands. "answer": as it was, and what he says is
 * his answer; "asks": what the officer would do has changed, and he must ask again; null: there is none, or it is past.
 */
export function takeUpAgain(world: World): "answer" | "asks" | null {
  const o = world.officers, was = o.lapsed;
  if (!was || o.inquiry || world.wounded || world.t - was.at > ANSWERS_WITHIN) return null;
  delete o.lapsed;
  const q = asItStands(world, was);
  if (!q) return null;
  o.inquiry = q;
  return q.matter === was.q.matter && JSON.stringify(q.proposal) === JSON.stringify(was.q.proposal) ? "answer" : "asks";
}
/** Who asked what lapsed so lately, for him to say that it is past. */
export const lapsedLately = (world: World): Inquiry | null => { const l = world.officers.lapsed; return l && world.t - l.at <= ANSWERS_WITHIN ? l.q : null; };

/** The captain has given an order of his own: his earlier orders, or an offer made upon them, are not to be put to him again. */
export function forgetHisOrders(world: World): void {
  const o = world.officers, left = (o.aside ?? []).filter((a) => !a.q.orders && !a.q.offered);
  if (left.length) o.aside = left; else delete o.aside;
}

/** The question as it stands now: by what the officer sees now, if he raised it himself; null if it holds no longer. */
function asItStands(world: World, a: Aside): Inquiry | null {
  const { q } = a, o = world.officers;
  if (o.silenced.includes(q.kind) || o.memory[q.matter]?.silenced || !stands(world, q)) return null;
  if (q.orders || q.offered) return world.t - a.at <= HIS_WORDS_LAST ? q : null;
  const f = o.findings.find((x) => matterOf(x) === q.matter) ?? o.findings.find((x) => x.kind === q.kind);
  return f?.proposal && puts(world, f) ? { ...q, facts: f.facts, proposal: f.proposal, matter: matterOf(f) } : null;
}

/** The questions put aside that hold yet, and of them the one to be put again now, unless something come due matters as much (`next`). */
export function putAgain(world: World, next: Come | undefined): Inquiry | null {
  const o = world.officers;
  if (!o.aside) return null;
  const left = world.wounded ? [] : o.aside.flatMap((a) => { const q = asItStands(world, a); return q ? [{ q, at: a.at }] : []; });
  // At quarters an officer says a thing once, unless it is a danger (quarters.md): put again the once, it waits for the retreat.
  const holds = (q: Inquiry) => atQuarters(world) && (q.aside ?? 1) > 1 && specOf(q.kind).nature !== "danger";
  const ready = left.filter((a) => world.t >= a.q.at + againIn(a.q.aside ?? 1) && !holds(a.q)).sort((a, b) => PRIORITY[specOf(a.q.kind).nature] - PRIORITY[specOf(b.q.kind).nature] || b.at - a.at)[0];
  const back = ready && !(next && PRIORITY[next.nature] <= PRIORITY[specOf(ready.q.kind).nature]) ? ready : null, keep = left.filter((a) => a !== back);
  if (keep.length) o.aside = keep; else delete o.aside;
  if (!back) return null;
  const q = { ...back.q, at: world.t }, r = o.memory[q.matter];
  if (r) r.at = world.t;
  o.inquiry = q;
  delete o.lapsed;
  return q;
}
