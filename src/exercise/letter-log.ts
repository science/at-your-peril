/**
 * The captain's letter to Sir Edmund written as accounts of what happened (T214, E3), and what Sir Edmund has of the day
 * read back out of them. The letter is not the events: it is what the captain says of them, and he may leave one out or
 * deny it. The surgeon's list goes by the same boat, as an account of its own.
 */
import type { Career, Role } from "./career.ts";
import { happened, tell, type CareerEvent, type How } from "./career-log.ts";
import { wrongOf, type Asked, type Credit, type Dead, type Fault, type LetterDay, type LetterReading, type Manner, type Want, type Wrong } from "./letter-words.ts";

const DAY = "first-command", TO = "carrow", BY = "captain";
/** The event that each thing which can go wrong is. */
const WENT_WRONG: Record<Wrong, string> = { colours: "fired-under-false-colours", retaken: "prize-retaken", away: "escort-got-away", unboarded: "escort-not-possessed", ran: "prize-ran" };
/** What the letter's five ways of dealing with it are, as accounts; a day with nothing wrong in it has none. */
const HOW: Record<Exclude<Fault, "clear">, How> = { owned: "owned", excused: "excused", blamed: "blamed", leftout: "leftout", denied: "denied" };

const dayOfIt = (c: Career): CareerEvent[] => c.log.events.filter((e) => e.when === DAY);
const listed = (xs: readonly string[] | undefined): string[] => [...(xs ?? [])];

/** How many of his people were killed in the convoy, as the log has it. */
export const killedThatDay = (c: Career): number => Number(dayOfIt(c).filter((e) => e.kind === "people-lost").at(-1)?.facts?.killed ?? 0);

/** The letter's own event in the log, once it is sent. */
export const letterIn = (c: Career): CareerEvent | undefined => c.log.events.filter((e) => e.kind === "letter-sent").at(-1);

/**
 * The letter sent: an event of its own, with its manner, whom it gives the day to and what it asks; and an account to Sir
 * Edmund of each event of the day. What went wrong is told as the letter was read to tell it. Of the rest it is known only
 * whether the letter names the vessel (`text`, the whole of it). `named`: the officers it names, and `blamed` those it lays the fault to by name. What is left out or denied
 * nobody has told him of: he may be told of it at the visit, and else he finds it out later (plot-hooks.md). The career given is left as it was.
 */
export function letterSent(c: Career, r: LetterReading, d: LetterDay, text: string, o: { insisted?: boolean; named?: readonly Role[]; blamed?: readonly Role[] } = {}): Career {
  const out = structuredClone(c), day = dayOfIt(out), wrong = wrongOf(d), ill = wrong && WENT_WRONG[wrong.kind];
  const letter = happened(out, { when: "first-command-evening", kind: "letter-sent", who: [TO], facts: {
    manner: r.manner, credit: r.credit, asked: r.asked, length: r.length, praised: listed(r.praised),
    ...(r.scolded?.length ? { scolded: listed(r.scolded) } : {}), ...(r.wants?.length ? { wants: listed(r.wants) } : {}), ...(o.named ? { named: listed(o.named) } : {}), ...(o.blamed?.length ? { blamed: listed(o.blamed) } : {}), ...(o.insisted ? { insisted: true } : {}),
  } });
  tell(out, letter, TO, "told", { by: BY });
  for (const e of day) {
    if (e.kind === "people-lost") {
      // With nobody killed the letter is not asked about the wounded: they are told of with the rest of the day, or not.
      const how = r.dead === "unsaid" || (r.dead === "nobody" && !/\bwounded\b/i.test(text)) ? "leftout" : "told";
      tell(out, e.id, TO, how, { by: BY, ...(r.dead === "nobody" ? {} : { said: { word: r.dead, ...(r.count !== undefined ? { killed: r.count } : {}), ...(r.brief ? { brief: true } : {}) } }) });
      tell(out, e.id, TO, "told", { by: "surgeon", said: { killed: d.killed, wounded: d.wounded } });
    } else if (e.kind === ill && r.fault !== "clear") {
      tell(out, e.id, TO, HOW[r.fault], { by: BY });
    } else if (e.facts?.vessel) tell(out, e.id, TO, text.includes(String(e.facts.vessel)) ? "told" : "leftout", { by: BY });
  }
  return out;
}

/** What somebody the letter was sent to has of it: how it reads, from the letter's own event and the captain's accounts to him. */
export function readingBy(c: Career, who: string, d: LetterDay): LetterReading {
  const letter = letterIn(c)?.facts ?? {}, wrong = wrongOf(d), day = dayOfIt(c);
  const his = (kind: string | undefined) => { const e = day.find((x) => x.kind === kind); return e && c.log.accounts.find((a) => a.of === e.id && a.to === who && a.by === BY); };
  const fault = his(wrong ? WENT_WRONG[wrong.kind] : undefined)?.how, dead = d.killed ? his("people-lost")?.said : undefined;
  const scolded = letter.scolded as Role[] | undefined, wants = letter.wants as Want[] | undefined;
  return {
    manner: letter.manner as Manner, credit: letter.credit as Credit, asked: letter.asked as Asked, length: Number(letter.length), praised: listed(letter.praised as string[]) as Role[],
    fault: (Object.keys(HOW) as (keyof typeof HOW)[]).find((f) => HOW[f] === fault) ?? "clear", dead: (dead?.word as Dead | undefined) ?? "nobody",
    ...(dead?.killed !== undefined ? { count: Number(dead.killed) } : {}), ...(dead?.brief ? { brief: true } : {}),
    ...(scolded ? { scolded } : {}), ...(wants ? { wants } : {}),
  };
}
