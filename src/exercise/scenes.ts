/**
 * Scenes between missions (the-career-frame.md, "Scenes"; ships-company.md, section 7): a situation, the
 * people in it, the captain's choices, and what each choice writes to the career and the ledger. As data:
 * pages of text, and choices each with its reply and its effects, applied by one pure function. A scene is
 * written from the career, so its variants by outcome and background are one script, not copies.
 */
import { promise, type Promise as Promised } from "./promises.ts";
import { followedBy, type Follows } from "./following.ts";
import { wrap } from "./intro.ts";
import type { Acquaintance, Career, LedgerEntry, Letter, Role, Service, Treatment, Yard } from "./career.ts";
import { treated } from "./treatment.ts";
import type { SceneId } from "./missions.ts";
import { happened, moveRegard, tell, type Happening, type How, type Reached } from "./career-log.ts";

/** One thing a choice writes. Regard is moved for an acquaintance's id, a role of his ship's people, or "people" for them all. */
export type Effect =
  | { regard: string; by: number }
  | { meet: Acquaintance }
  /** An officer named in a letter that was printed: what the service has heard of him. */
  | { noted: Role; by: number }
  | { social: number }
  | { seamanship: number }
  /** The people's treatment, written to the ledger with its cause (K5a): their spirits are its view. */
  | { treatment: Omit<Treatment, "at"> }
  | { yard: Yard; by: number }
  | { money: Partial<Career["money"]> }
  /** So many pounds spent: from what he has been paid, then from his own means, and what is left over a debt. */
  | { spent: number }
  /** What he owed to somebody by the ledger, paid him: so many pounds, and the entry struck out. */
  | { paid: string; pounds: number }
  | { fitting: string }
  | { ledger: Omit<LedgerEntry, "when"> }
  | { letter: Letter }
  | { service: Service }
  /** How the captain last saw an acquaintance (T110): kept for the papers and for a later mission. */
  | { last: string; words: string }
  /** Things that had been kept from somebody, found out (T217, hooks.ts): an event of its own, an account of each to him by whoever found it, and what it costs. */
  | { found: { of: readonly string[]; to: string; by: string; cost: number } }
  /** His word given to somebody (T214, E5): an event of its own, which is kept or broken later. */
  | { promise: Promised }
  /** Mr Ashby gone, and who follows him (T216, following.ts). */
  | { follows: Follows }
  /** An account the captain gives of things already in the log. */
  | { account: { of: readonly string[]; to: string; how: How } };

export interface Choice {
  /** As it is offered: "Ask him for an advance against it." */
  label: string;
  /** What follows it, before the next beat. */
  reply: string[];
  effects: Effect[];
}

/** A beat: a page read, and a question with its choices if the beat asks one. */
export interface Beat {
  title: string;
  lines: string[];
  /** A painting at the head of its page (docs/design/night-pictures.md, "Where they are shown"); one that is not made yet is not drawn. */
  shows?: string;
  question?: string;
  choices?: Choice[];
  /** Played from this book (lightbox.ts), in place of lines and choices; and what is written besides, when it is over. */
  book?: string;
  effects?: Effect[];
}

export interface SceneScript {
  id: SceneId;
  /** "Plymouth, November 1796". */
  place: string;
  beats: Beat[];
}

export type Scene = (c: Career) => SceneScript;

/**
 * The beat from which a scene is played: the one after the last choice that the career's log has of it, or the first. A choice is saved as it is made, so a scene left in the
 * middle is taken up after it, and it is not asked, nor counted, a second time. It is by the log and nothing else, so a save from before this rule is taken up in the same way.
 * The script is written afresh from the career, and a beat may have gone out of it once it was answered (hooks.ts): the last that is still there serves.
 */
export function takenUpAt(c: Career, s: SceneScript): number {
  const made = new Set(c.log.events.flatMap((e) => (e.when === s.id && e.kind === "choice" && e.choice ? [e.choice.moment] : [])));
  return s.beats.reduce((at, b, i) => (b.choices && made.has(b.title) ? i + 1 : at), 0);
}

/**
 * The effects applied to a career, written at the step `when`; the career given is left as it was. What was done is one
 * event of the career's log (`what`), and every regard it moves is moved because of it; `how` is how those moved came to
 * know of it, who were there unless it is said that they heard. An event already in the log is given by its id.
 */
export function applyEffects(c: Career, effects: readonly Effect[], when: string, what: Omit<Happening, "when"> | { id: string } = { kind: "scene" }, how: Reached = "saw"): Career {
  let out = structuredClone(c);
  // What a man thought of the captain before they met is no fruit of the choice made now: it has an event of its own, before it.
  const met = new Map(effects.flatMap((e) => ("meet" in e && e.meet.regard && !out.ashore.some((p) => p.id === e.meet.id) ? [e.meet.id] : [])).map((m) => [m, happened(out, { when, kind: "met", who: [m] })]));
  const id = "id" in what ? what.id : happened(out, { when, ...what });
  for (const e of effects) {
    if ("regard" in e) {
      for (const who of e.regard === "people" ? out.people.map((p) => p.role) : [e.regard]) moveRegard(out, who, e.by, id, how);
    } else if ("meet" in e) {
      if (out.ashore.some((p) => p.id === e.meet.id)) continue;
      out.ashore.push({ ...e.meet, regard: 0 });
      if (e.meet.regard) moveRegard(out, e.meet.id, e.meet.regard, met.get(e.meet.id)!, "heard");
    } else if ("noted" in e) { for (const p of out.people) if (p.role === e.noted) p.noted = (p.noted ?? 0) + e.by; }
    else if ("social" in e) out.standing.social += e.social;
    else if ("seamanship" in e) out.standing.seamanship += e.seamanship;
    else if ("treatment" in e) out = treated(out, e.treatment);
    else if ("yard" in e) out.yards[e.yard] = (out.yards[e.yard] ?? 0) + e.by;
    else if ("money" in e) for (const [k, v] of Object.entries(e.money) as [keyof Career["money"], number][]) out.money[k] += v;
    else if ("spent" in e) out.money = spent(out.money, e.spent);
    else if ("paid" in e) { out.money = spent(out.money, e.pounds); out.ledger = out.ledger.filter((x) => !(x.who === e.paid && x.kind === "he-owes")); }
    else if ("fitting" in e) { if (!out.fittings.includes(e.fitting)) out.fittings.push(e.fitting); }
    else if ("ledger" in e) out.ledger.push({ ...e.ledger, when });
    else if ("service" in e) out.service = { ...out.service, ...e.service };
    else if ("last" in e) { const a = out.ashore.find((p) => p.id === e.last); if (a) a.last = e.words; }
    else if ("found" in e) {
      const { of, to, by, cost } = e.found, first = out.log.events.find((x) => x.id === of[0])!;
      const it = happened(out, { when, kind: "found-out", who: [to], facts: { what: first.kind, ...(first.facts?.vessel ? { vessel: first.facts.vessel } : {}) } });
      for (const x of of) tell(out, x, to, "heard", { by });
      moveRegard(out, to, -cost, it, "heard");
    } else if ("follows" in e) out = followedBy(out, e.follows);
    else if ("promise" in e) promise(out, e.promise, when);
    else if ("account" in e) for (const x of e.account.of) tell(out, x, e.account.to, e.account.how, { by: "captain" });
    else out.letters.push(e.letter);
  }
  return out;
}

export function spent(m: Career["money"], pounds: number): Career["money"] {
  const paid = Math.min(m.paid, pounds), own = Math.min(m.private, pounds - paid);
  return { ...m, paid: m.paid - paid, private: m.private - own, debt: m.debt + pounds - paid - own };
}

/** Paragraphs wrapped to the terminal, a blank line between them. */
export function prose(...ps: string[]): string[] {
  return ps.flatMap((p, i) => [...(i ? [""] : []), ...wrap(p)]);
}
