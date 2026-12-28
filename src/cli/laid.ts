/**
 * What an officer has just laid before the captain, with the orders that would do it in brackets ("One light calls her off. (show one light)"),
 * as the pages' Alerts show it: his words without the brackets, and a button for each order (docs/design/alerts.md, "What is laid before him").
 * Pure, but for `understood`, by which the session says whether it would take the words as they stand: words that are no order make no button.
 */
import { SPEAKER_NAMES, speakerOf } from "../present/speaker.ts";

/** What was laid before him at one moment (game s), by whom, and the orders put with it. */
export interface Laid { t: number; who: string; text: string; answers: string[] }

/** An order with what comes of it after ("stand out to sea leaves her, and ends the night"): the order alone. */
const COMES_OF_IT = /,? (?:again )?(?:picks|leaves|waits|gives|goes|runs|brings|puts|ends|calls|reads|tells) .*$/;

/**
 * The orders in one bracket: "(show two lights; or slip the cable)" is one or the other; "(weigh anchor; steer north by west)" one and then the other,
 * and one button; and orders that begin alike, or are told with what comes of each, are a choice without its "or" ("make for the outer berth; make for the inner berth").
 */
function inBracket(text: string, understood: (order: string) => boolean): string[] {
  const said = text.split(/; ?/).map((x) => x.trim()), either = said.some((x) => x.startsWith("or ") || COMES_OF_IT.test(x));
  const orders = said.map((x) => x.replace(/^(?:or|then) /, "").replace(COMES_OF_IT, "")).filter((x) => /^[a-z]/.test(x) && !/[.:!?]/.test(x) && x.split(" ").length <= 12 && understood(x));
  if (!either && orders.length > 1 && orders.length === said.length && new Set(orders.map((x) => x.split(" ")[0])).size > 1) {
    const both = orders.join(", then ");
    if (understood(both)) return [both];
  }
  return orders;
}

/** A line an officer has said, if it puts orders to the captain; null for any other. */
export function laidIn(line: string, t: number, understood: (order: string) => boolean): Laid | null {
  const role = line.startsWith("⚑") ? null : speakerOf(line);
  if (!role) return null;
  const { text, answers } = ordersPut(line.replace(/^(?:\[\d\d:\d\d\] )?[^:]*: /, ""), understood);
  return answers.length ? { t, who: SPEAKER_NAMES[role], text, answers } : null;
}

/** What he said without its brackets, and the orders that were in them. */
export function ordersPut(said: string, understood: (order: string) => boolean): { text: string; answers: string[] } {
  const answers: string[] = [];
  const text = said.replace(/ ?\(([^()]+)\)/g, (all, inside: string) => { const orders = inBracket(inside, understood); answers.push(...orders); return orders.length ? "" : all; });
  return { text: text.trim(), answers: [...new Set(answers)] };
}

/** What lies before him after more has been said at `t`: the new in place of what the same man put before, the rest while the clock stands where it was. */
export function laidAfter(before: readonly Laid[], lines: readonly string[], t: number, clock: string, understood: (order: string) => boolean): Laid[] {
  const now = lines.flatMap((l) => {
    const at = /^\[(\d\d:\d\d)\]/.exec(l)?.[1];
    const laid = at === undefined || at === clock ? laidIn(l, t, understood) : null; // what was told on the way here is past
    return laid ? [laid] : [];
  });
  return [...before.filter((x) => x.t === t && !now.some((n) => n.who === x.who)), ...now];
}
