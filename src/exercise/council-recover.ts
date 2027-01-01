/**
 * The captain's notes worked out again for a week whose councils were held before there were any (council-notes.ts; T309): from the week's seed, and from the count of what was said (`CouncilsHeld.said`), which is all that such a save
 * keeps of them. The first council of the week, or one since which nothing has been done, is made again just as it was, and gives up all that was heard; of any other, only what is always the same is known to have been said.
 */
import { companyOf, type Company } from "./council-facts.ts";
import { isColour, keepNotes, memoOf, type Noting } from "./council-notes.ts";
import { councilOf } from "./council.ts";
import { numberWords } from "../core/words.ts";
import { weekChart } from "./week-chart.ts";
import { createWeek, type Week } from "./week.ts";

/** The week as it was when they sat down, if that can be known. */
function asItWas(week: Week): Week | undefined {
  const held = week.council!, { at } = held, r = week.royalists; if (held.held !== 1) return undefined;
  const unmoved = week.hours ? week.hours.at === at : week.day === held.day, first = held.day === 1 && (!week.hours || at === 8);
  if (!unmoved && !first) return undefined;
  const was: Week = unmoved ? structuredClone(week) : { ...createWeek(week.seed, (week.first ?? 30) - 1, { ...(r ? { royalists: { ...r, fit: r.came, wounded: 0, dead: 0, missing: 0 } } : {}), ...(week.alarmed ? { alarmed: true } : {}), three: !!week.three, hours: !!week.hours, gorey: !!week.gorey }), weather: structuredClone(week.weather) };
  delete was.council; if (was.hours) was.hours.legs = week.put?.at === at ? structuredClone(week.put?.own ?? []) : [];
  // What they told him and what he settled came of the sitting itself.
  if (was.jetty && was.jetty.day === held.day && !was.jetty.paid) delete was.jetty; if (was.plan?.day === held.day) { delete was.plan; delete was.counsel; } return was;
}

/** Puts the notes into it, if it has none and councils have been held; otherwise nothing is altered. */
export function recoverNotes(week: Week, company: (week: Week) => Company = (w) => companyOf(null, w)): void {
  const held = week.council; if (!held?.held || held.notes) return;
  const heard = (id: string) => (held.said[id] ?? 0) > 0, was = asItWas(week), made = was && councilOf(was, company(was)); let notes: Noting[] = [];
  if (made && (made.uses.table ?? []).every(heard)) {
    // A moment was come to if all that is said in it was said; and where he had one of them answer for a thing of his own, only if it was said nowhere else.
    const was = (where: string): boolean => { const ids = made.uses[where] ?? [], own = /^said (own|doubt)-/.test(where), told = ids.filter((id) => !isColour(id)); return ids.length > 0 && ids.every(heard) && (!own || told.some((id) => !Object.entries(made.uses).some(([w, y]) => w !== where && y.includes(id)))); };
    notes = Object.keys(made.notes).filter(was).flatMap((where) => made.notes[where]!);
  } else {
    const chart = weekChart(week), sitters = company(week).sitters;
    notes = Object.keys(held.said).filter((id) => heard(id) && !/^(y-|last|nothing-done)/.test(id)).flatMap((id): Noting[] => { const m = memoOf(week, id, (d) => numberWords(Math.round(chart.places.find((p) => p.id === d)!.fromCove.miles))), by = m && sitters.find((s) => s.seat === m.seat)?.name; if (!m || !by) return []; const { seat: _, ...n } = m; return [{ ...n, by, from: id }]; });
  }
  keepNotes(held, notes, held.day ?? week.day, held.at);
}
