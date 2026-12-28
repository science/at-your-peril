/**
 * The career's event log (T214, the user's direction, 2026-12-24): three kinds of record, kept apart. An event is what
 * happened, once. An account is how somebody came to know of it: what a man knows is the accounts that have reached him.
 * A consequence is a number moved, whose, by how much, and the event that moved it: a man's regard is the sum of his.
 *
 * It is a plain list in the career's save, so a reload takes it back with everything else. `moveRegard` is the only
 * thing in the game that changes a regard, and it takes the event that did it. Nobody is moved by an event of which no
 * account has reached him: `faultsIn` checks both over a whole log.
 */
import type { Career } from "./career.ts";

/** Facts code can read. */
export type Facts = Record<string, string | number | boolean | string[]>;

export interface CareerEvent {
  /** "e12": its place in the log, never used again. */
  id: string;
  /** The mission or scene it happened in, or "background". */
  when: string;
  /** The time in it (s of the game), where it is known. */
  t?: number;
  /** What kind of thing it was: "choice", "mission-ended", "men-lost-ashore". */
  kind: string;
  /** The event it answers, where there is one: the promise that it keeps or breaks (promises.ts). */
  of?: string;
  /** Who was in it besides the captain: an acquaintance's id or a role of his ship's people. */
  who?: string[];
  /** Its facts, which code can read. */
  facts?: Facts;
  /** If the captain chose: what was before him, and which he took. */
  choice?: { moment: string; taken: string };
}

/** How an event came to be known: he was there, or word of it reached him. */
export type Reached = "saw" | "heard";
/**
 * How an event was dealt with in an account of it: told as it was, owned as the teller's fault, excused, laid on another
 * man, left out, or denied. The last two are written down, and are not knowledge: he learns nothing of it that way.
 */
export type How = Reached | "told" | "owned" | "excused" | "blamed" | "leftout" | "denied";
/**
 * One account of an event. `to`: an acquaintance's id, a role of his ship's people, or "people" for all of them at once.
 * `by`: who gave it ("captain", "surgeon", "others"), where that is known. `said`: what it says of it, where that may differ.
 */
export interface Account { of: string; to: string; how: How; by?: string; said?: Facts }
export interface Consequence { who: string; by: number; because: string }
export interface CareerLog { events: CareerEvent[]; accounts: Account[]; consequences: Consequence[] }

/** What a writer says of an event: its number in the log is the log's to give. */
export type Happening = Omit<CareerEvent, "id">;

export const emptyLog = (): CareerLog => ({ events: [], accounts: [], consequences: [] });

/** An event written into the log of the career given, which is changed; its id. */
export function happened(c: Career, what: Happening): string {
  const id = `e${c.log.events.length + 1}`;
  c.log.events.push({ id, ...what });
  return id;
}

/** Whether an account is one that reached somebody: his own, or all his ship's people's if he is one of them, and was when it happened. */
const reached = (c: Career, a: Account, who: string): boolean => a.to === who || (a.to === "people" && c.people.some((p) => p.role === who && Number(a.of.slice(1)) > (p.since ?? 0)));

/** Whether an account tells the man it is given to that the thing happened. */
const informs = (a: Account): boolean => a.how !== "leftout" && a.how !== "denied";
/** Whether somebody knows of an event: whether any account that has reached him says it happened. */
const knows = (c: Career, who: string, id: string): boolean => c.log.accounts.some((a) => a.of === id && informs(a) && reached(c, a, who));

/** An account of an event given to somebody, in the career given; the same teller's of the same thing is written once, unless he left it out or denied it, and now says otherwise. */
export function tell(c: Career, id: string, to: string, how: How, o: { by?: string; said?: Facts } = {}): void {
  if (!c.log.accounts.some((a) => a.of === id && a.by === o.by && reached(c, a, to) && (informs(a) || a.how === how))) c.log.accounts.push({ of: id, to, how, ...o });
}

/** Those a name stands for: one of his ship's people by role, or an acquaintance by id. */
const those = (c: Career, who: string): { regard: number }[] => [...c.people.filter((p) => p.role === who), ...c.ashore.filter((a) => a.id === who)];

/**
 * A regard moved, in the career given, because of an event he saw or heard of: the account and the consequence are
 * written with it. Nothing is written for a man the captain has not met, nor when he makes nothing of it.
 */
export function moveRegard(c: Career, who: string, by: number, because: string, how: Reached): void {
  const them = those(c, who);
  if (!them.length || !by) return;
  for (const p of them) p.regard += by;
  if (!knows(c, who, because)) tell(c, because, who, how);
  c.log.consequences.push({ who, by, because });
}

const eventOf = (c: Career, id: string): CareerEvent | undefined => c.log.events.find((e) => e.id === id);

/** Every account that has reached somebody of an event, those that leave it out or deny it among them. */
export const accountsTo = (c: Career, who: string, id: string): Account[] => c.log.accounts.filter((a) => a.of === id && reached(c, a, who));

/** What somebody knows of: the events he has been told or has seen for himself, in order, each with every account of it that he has. */
export function knownTo(c: Career, who: string): { event: CareerEvent; accounts: Account[] }[] {
  return c.log.events.filter((e) => knows(c, who, e.id)).map((event) => ({ event, accounts: accountsTo(c, who, event.id) }));
}

/** Why somebody stands as he does with the captain: each event that moved him, and by how much. */
export function because(c: Career, who: string): { by: number; event: CareerEvent }[] {
  return c.log.consequences.filter((x) => x.who === who).flatMap((x) => { const event = eventOf(c, x.because); return event ? [{ by: x.by, event }] : []; });
}

/** Everybody the log can speak of: those ashore, then his ship's people. */
export const everybody = (c: Career): { id: string; name: string; regard: number }[] =>
  [...c.ashore.map((a) => ({ id: a.id, name: a.name, regard: a.regard })), ...c.people.map((p) => ({ id: p.role as string, name: p.name, regard: p.regard }))];

/** What is wrong with a log, in words; nothing, if nothing is. */
export function faultsIn(c: Career): string[] {
  const out: string[] = [];
  if (new Set(c.log.events.map((e) => e.id)).size !== c.log.events.length) out.push("two events have one id");
  for (const p of everybody(c)) {
    const sum = because(c, p.id).reduce((s, x) => s + x.by, 0);
    if (sum !== p.regard) out.push(`${p.id}: his regard is ${p.regard}, and its causes come to ${sum}`);
  }
  for (const x of c.log.consequences) {
    if (!eventOf(c, x.because)) out.push(`${x.who}: moved by ${x.because}, which is not in the log`);
    if (!knows(c, x.who, x.because)) out.push(`${x.who}: moved by ${x.because}, of which no account has reached him`);
  }
  return out;
}

/** An older save's numbers, each become one opening entry: how they were come by was never kept. */
export function openLog<C extends Omit<Career, "checkpoint">>(c: C): C {
  const out = { ...structuredClone(c), log: emptyLog() }, id = happened(out as unknown as Career, { when: "background", kind: "opening" });
  for (const p of everybody(out as unknown as Career)) if (p.regard) {
    out.log.accounts.push({ of: id, to: p.id, how: "heard" });
    out.log.consequences.push({ who: p.id, by: p.regard, because: id });
  }
  return out;
}
