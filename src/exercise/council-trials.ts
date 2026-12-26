/**
 * Mornings on which to try the officers' council by itself (docs/design/the-council.md; T227), for its storyboard and for whoever paints it: `scene.html?book=breakfast&morning=wounded`. In the game it is made
 * from the week that is being played. And nights on which the boats go in, for a vessel (cutting-words.ts) or against a battery (storming-words.ts):
 * `scene.html?book=cutting-out&morning=road`, `scene.html?book=battery&morning=brehat`.
 */
import { BOOKS } from "./books/index.ts";
import { companyOf } from "./council-facts.ts";
import { councilClosed, councilOf } from "./council.ts";
import { begin, say, sayingsOf, type Book, type Play } from "./lightbox.ts";
import { cuttingOut } from "./cutting-words.ts";
import { storming } from "./storming-words.ts";
import { dayName, nightFor, raidNightFor, raidPlayed, reportDay } from "./week-day.ts";
import type { DistrictId } from "./week-bay.ts";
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
export const bookNamed = (id: string, facts: Readonly<Record<string, string | null | undefined>> = {}): Book | undefined => (id === "breakfast" ? councilTrial(facts.morning ?? null) : id === "cutting-out" ? boatsTrial(facts.morning ?? null) : id === "battery" ? raidTrial(facts.morning ?? null) : BOOKS[id]);

/** Nights with the boats: a privateer in a road, a gun-boat where it dries, and a corvette come in before them. */
const NIGHTS: Readonly<Record<string, { words: string; seed: number; day: number; kind: "privateer" | "gun-boat"; at: { district: DistrictId; harbour: string }; guarded?: true }>> = {
  road: { words: "A privateer at Saint-Quay", seed: 302, day: 2, kind: "privateer", at: { district: "saint-quay", harbour: "saint-quay" } },
  sand: { words: "A gun-boat at Le Légué", seed: 4, day: 5, kind: "gun-boat", at: { district: "saint-brieuc", harbour: "le-legue" } },
  corvette: { words: "A corvette is there before them", seed: 2, day: 3, kind: "privateer", at: { district: "brehat", harbour: "brehat" }, guarded: true },
};
/** The boats on one of these nights; on the first, if none is named. */
function boatsTrial(night: string | null): Book {
  const ids = Object.keys(NIGHTS), id = night && NIGHTS[night] ? night : ids[0]!, { seed, day, kind, at, guarded } = NIGHTS[id]!, w = createWeek(seed); w.day = day; w.temptations = [{ id: "her", kind, ...at, known: 1, state: "there" }];
  const { book } = cuttingOut(nightFor(w, { kind: "take", district: at.district, temptation: "her" }), companyOf(null, w), dayName(day), guarded ? { guarded } : {});
  return { ...book, facts: { morning: [id, ...ids.filter((m) => m !== id)] }, trials: ids.map((m) => ({ words: NIGHTS[m]!.words, facts: { morning: m } })) };
}

/** Nights with a landing party: a battery among rocks, one at the head of the sands, and a castle; and one in a fresh breeze. Their seeds are nights on which the most may come of what he settles, so that a storyboard has every picture in it. */
const RAIDS: Readonly<Record<string, { words: string; seed: number; day: number; district: DistrictId; battery: string; force?: number; again?: number }>> = {
  brehat: { words: "The battery at Bréhat", seed: 195, day: 2, district: "brehat", battery: "brehat" },
  sands: { words: "The Pointe du Roselier, second of the week", seed: 187, day: 3, district: "saint-brieuc", battery: "roselier", again: 1 },
  castle: { words: "Fort-la-Latte", seed: 46, day: 5, district: "frehel", battery: "la-latte" },
  houses: { words: "Saint-Quay, in a fresh breeze", seed: 226, day: 4, district: "saint-quay", battery: "saint-quay", force: 5 },
};
function raidTrial(night: string | null): Book {
  const ids = Object.keys(RAIDS), id = night && RAIDS[night] ? night : ids[0]!, { seed, day, district, battery, force, again } = RAIDS[id]!, w = createWeek(seed); w.day = day; w.weather[day - 1] = { from: 260, force: force ?? 3 };
  const { book } = storming(raidNightFor(w, { kind: "raid", district, battery }), companyOf(null, w), dayName(day), again ? { again } : {});
  return { ...book, facts: { morning: [id, ...ids.filter((m) => m !== id)] }, trials: ids.map((m) => ({ words: RAIDS[m]!.words, facts: { morning: m } })) };
}

/** The council on one of these mornings; on the first, if none is named. */
export function councilTrial(morning: string | null): Book {
  const ids = Object.keys(MORNINGS), id = morning && MORNINGS[morning] ? morning : ids[0]!, w = MORNINGS[id]!.week(), { book } = councilOf(w, companyOf(null, w));
  return { ...book, facts: { morning: [id, ...ids.filter((m) => m !== id)] }, trials: ids.map((m) => ({ words: MORNINGS[m]!.words, facts: { morning: m } })) };
}
