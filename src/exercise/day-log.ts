/**
 * The day in the convoy written into the career's log as events (T214, E2): each escort that struck or got away, each
 * prize, the dead and wounded, a false flag fired under, the sloop taken. They were boiled down to the letter's day and
 * lost when the letter was sent. His people saw it all; nobody ashore knows of it until somebody tells him (E3).
 */
import type { Career } from "./career.ts";
import { happened, tell, type Happening } from "./career-log.ts";
import { unsent, type LetterDay } from "./letter-words.ts";

/** The day as the log wants it: the letter's, with when each escort struck and who had the prizes back, where that is known. */
type LoggedDay = LetterDay & { struckAt?: Record<string, number>; retakenBy?: Record<string, string> };

/** What happened that day, as her captain has it by the evening: the strikings in the order they came, then the rest. */
function dayEvents(d: LoggedDay, lost?: { fought: boolean }): Omit<Happening, "when">[] {
  const about = (vessel: string) => ({ vessel, rig: d.rigs[vessel] ?? "vessel" }), at = (v: string) => d.struckAt?.[v];
  const struck = [...new Set([...d.struck, ...d.boarded])].sort((a, b) => (at(a) ?? Infinity) - (at(b) ?? Infinity) || 0);
  return [
    ...struck.map((v) => { const t = at(v); return { ...(t !== undefined ? { t } : {}), kind: "escort-struck", facts: about(v) }; }),
    ...struck.filter((v) => !d.boarded.includes(v)).map((v) => ({ kind: "escort-not-possessed", facts: about(v) })),
    ...d.away.map((v) => ({ kind: "escort-got-away", facts: about(v) })),
    ...d.merchants.map((v) => ({ kind: "prize-taken", facts: about(v) })),
    ...unsent(d).map((v) => ({ kind: "prize-ran", facts: about(v) })),
    ...d.retaken.map((v) => ({ kind: "prize-retaken", facts: { ...about(v), by: d.retakenBy?.[v] ?? "the French" } })),
    ...(d.killed || d.wounded ? [{ kind: "people-lost", facts: { killed: d.killed, wounded: d.wounded, heavy: d.heavy } }] : []),
    ...(d.falseColours ? [{ kind: "fired-under-false-colours", facts: { colours: d.falseColours } }] : []),
    ...(lost ? [{ kind: "sloop-taken", facts: lost }] : []),
  ];
}

/** The career with the day's events in its log, each seen by his people; `lost`: the sloop was taken. The career given is left as it was. */
export function withDay(c: Career, d: LoggedDay, lost?: { fought: boolean }): Career {
  const out = structuredClone(c);
  for (const e of dayEvents(d, lost)) tell(out, happened(out, { when: "first-command", ...e }), "people", "saw");
  return out;
}
