/**
 * Mornings on which to try the officers' council by itself (docs/design/the-council.md; T227), for its storyboard and for whoever paints it: `scene.html?book=breakfast&morning=wounded`. In the game it is made
 * from the week that is being played.
 */
import { BOOKS } from "./books/index.ts";
import { companyOf } from "./council-facts.ts";
import { councilClosed, councilOf } from "./council.ts";
import { begin, say, sayingsOf, type Book, type Play } from "./lightbox.ts";
import { raidPlayed, reportDay } from "./week-day.ts";
import { createWeek, type Week } from "./week.ts";

/** A week whose officers have sat once already, and settled on the first lieutenant's plan. */
function settledWeek(seed: number): Week {
  const w = createWeek(seed), k = councilOf(w, companyOf(null, w)), does = (p: Play, act: string) => say(p, sayingsOf(p).findIndex((s) => s.act === act) + 1), p = does(does(begin(k.book), "advise"), "take-1");
  councilClosed(w, k, p); return w;
}
const MORNINGS: Readonly<Record<string, { words: string; week: () => Week }>> = {
  first: { words: "The first morning", week: () => createWeek(1) },
  far: { words: "Nothing in reach by dark", week: () => { const w = settledWeek(4); w.weather[0] = { from: 270, force: 4 }; reportDay(w, { kind: "offing" }); w.weather[1] = { from: 183, force: 3 }; return w; } },
  wounded: { words: "After a raid that failed", week: () => { const w = settledWeek(1), aim = w.plan!.aims[0]!; if (aim.kind === "raid") raidPlayed(w, aim, { ended: "back", state: "standing", killed: 1, wounded: 4, missing: 0 }); w.weather[1] = { from: 270, force: 4 }; return w; } },
  gale: { words: "A gale coming on", week: () => { const w = settledWeek(3); reportDay(w, { kind: "offing" }); w.weather[1] = { from: 280, force: 6, blow: true }; return w; } },
};

/** A book by its name: the council on one of these mornings, or one of those that are written (books/index.ts). */
export const bookNamed = (id: string, facts: Readonly<Record<string, string | null | undefined>> = {}): Book | undefined => (id === "breakfast" ? councilTrial(facts.morning ?? null) : BOOKS[id]);

/** The council on one of these mornings; on the first, if none is named. */
export function councilTrial(morning: string | null): Book {
  const ids = Object.keys(MORNINGS), id = morning && MORNINGS[morning] ? morning : ids[0]!, w = MORNINGS[id]!.week(), { book } = councilOf(w, companyOf(null, w));
  return { ...book, facts: { morning: [id, ...ids.filter((m) => m !== id)] }, trials: ids.map((m) => ({ words: MORNINGS[m]!.words, facts: { morning: m } })) };
}
