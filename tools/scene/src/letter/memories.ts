/**
 * What the captain sees as he writes to the admiral (docs/design/the-stills.md, "The letter"): each thing that he puts in the letter brings back a painting of the day, of
 * whomever or whatever he has chosen to speak of. The user, 2026-12-24: "each choice the captain makes pulls in portrait-painting-memories of that direction of the
 * story". Pure (test/scene/memories.test.ts). The paintings are listed in ../../memories.json, and the cabin's in cabins.json and letters.json.
 */
import type { RoomShows } from "../../../../src/exercise/evening.ts";

export const MEMORIES = ["mem-daybreak", "mem-closing", "mem-raked", "mem-struck", "mem-captain", "mem-ashby-gun", "mem-master", "mem-lisle-boat", "mem-lisle-guns", "mem-gun-crew", "mem-company", "mem-away", "mem-unboarded", "mem-retaken", "mem-ran", "mem-colours",
  "mem-log", "mem-surgeon", "mem-dead", "mem-empty", "mem-quiet", "mem-command", "mem-yard", "mem-families", "mem-coombe", "mem-tilley"] as const;
export type Memory = (typeof MEMORIES)[number];
type Rule = readonly [RegExp, readonly Memory[] | ((words: string) => readonly Memory[])];

/** Each officer at his work, whoever names him. */
const OFFICERS: readonly (readonly [RegExp, (words: string) => Memory])[] = [
  [/\b(ashby|first lieutenant)\b/i, () => "mem-ashby-gun"], [/\b(lisle|second lieutenant)\b/i, (s) => (/boat|possession|cutter/i.test(s) ? "mem-lisle-boat" : "mem-lisle-guns")], [/\b(penhallow|the master)\b/i, () => "mem-master"],
  [/\b(rennie|surgeon)\b/i, () => "mem-surgeon"], [/\b(coombe|boatswain)\b/i, () => "mem-coombe"], [/\b(tilley|gunner)\b/i, () => "mem-tilley"],
];
/** The clerk's own wordings (src/exercise/letter-words.ts): the first of these that fits. */
const CLERKS: readonly Rule[] = [
  [/fell in with a French convoy/, ["mem-daybreak"]],
  [/^I closed with the escort/, ["mem-closing", "mem-struck"]],
  [/^I stood for the .* made out\./, (s) => ["mem-closing", /were raked/.test(s) ? "mem-raked" : "mem-struck"]],
  [/^I can claim little for myself/, ["mem-struck"]],
  [/could not come up with her\.|not bring (them|the escort) to action/, ["mem-away"]],
  [/^I brought the escort to action|we exchanged fire|I engaged the escort/, ["mem-closing", "mem-away"]],
  // Himself, and only when he claims it (the user, 2026-12-24).
  [/^I must observe, in justice to myself, that the day was decided/, ["mem-captain"]], [/^I must observe, in justice to myself/, ["mem-away"]],
  [/^I owe the day to|did all that (officers|an officer) could do/, (s) => OFFICERS.flatMap(([name, what]) => (name.test(s) ? [what(s)] : []))],
  [/^The people stood to their guns/, ["mem-gun-crew"]],
  [/^Every officer and man did his duty/, ["mem-company"]],
  [/colours were flying|before her own colours/, ["mem-colours"]],
  [/retaken/, ["mem-retaken"]], [/got away from me|hauled off/, ["mem-away"]], [/boat away in time|before a boat could be got/, ["mem-unboarded"]], [/having struck, made off again|sent a boat to (?:them|her), and did not|no boat could be got to|[Nn]o boat was sent/, ["mem-ran"]],
  [/^\(Leave it out\.?\)$/, ["mem-log"]],
  [/I find I knew (him|them all)/, ["mem-dead"]], [/^Our loss is/, ["mem-surgeon"]], [/^The surgeon's list goes with this/, ["mem-empty"]],
  [/^\(Nothing\.?\)$/, ["mem-quiet"]], [/^I beg leave to recommend Mr Ashby/, ["mem-command"]], [/taken in hand by the yard/, ["mem-yard"]],
];
/** He takes it to himself; to take the fault of it is another thing. */
const CLAIMS = /\b(nobody but my ?self|to my ?self|i my ?self|i alone|alone i|single-?handed|(by|to) my own|my own (skill|courage|conduct|judge?ment|exertions?|resolution|manner)|my glory)\b/i;
/** What he writes himself: by whom and what he speaks of, three at the most. */
const HIS_OWN: readonly Rule[] = [
  [/\b(widows?|famil(y|ies)|wives|mothers?|children|pensions?)\b/i, ["mem-families"]],
  [/\bashby\b.*(recommend|command|promot|\bstep\b|ship of his own)|(recommend|command|promot|\bstep\b|ship of his own).*\bashby\b/i, ["mem-command"]],
  ...OFFICERS.map(([name, what]): Rule => [name, (s) => [what(s)]]),
  [/\b(wounded|hurt)\b/i, ["mem-surgeon"]],
  [/\b(dead|died|killed|fell|buried|lost their lives)\b/i, ["mem-dead"]],
  [CLAIMS, (s) => (/\b(fault|blame|excuse|neglect|sorry|regret|little for my ?self)\b/i.test(s) ? [] : ["mem-captain"])],
  [/\b(people|men|crews?|hands|seamen|gunners|brand)\b/i, ["mem-gun-crew"]], [/\b(all|every|company|everybody)\b/i, ["mem-company"]],
  [/\b(raked|splinters?)\b/i, ["mem-raked"]], [/\bstruck\b/i, ["mem-struck"]], [/\b(escaped|got away|made off)\b/i, ["mem-away"]], [/\b(repairs?|yard|refit|timber|cordage|spars?)\b/i, ["mem-yard"]],
  [/\b(fortune|fortunate|luck|lucky|providence|fog)\b/i, ["mem-daybreak"]], [/\b(engaged|fought|action|broadsides?|fire)\b/i, ["mem-closing"]],
];
const shown = ([, what]: Rule, words: string) => (typeof what === "function" ? what(words) : what);
/** The paintings that these words bring back, in their order. What has none of its own has those of what the clerk would have put. */
export function memoriesOf(words: string, clerks: readonly string[]): readonly Memory[] {
  const s = words.replace(/\s+/g, " ").trim(), his = CLERKS.find(([says]) => says.test(s)); if (his) return shown(his, s);
  const own = [...new Set(HIS_OWN.filter(([says]) => says.test(s)).flatMap((r) => shown(r, s)))].slice(0, 3);
  return own.length || !clerks.length ? own : memoriesOf(clerks[0]!, []);
}

// ---------------------------------------------------------------- the cabin

/** The painting of his cabin that has in it what the day left there. */
export const roomOf = (r: Pick<RoomShows, "hole" | "ensign" | "stove" | "day">): string => (r.day ? `cabin-morning-${r.hole ? "hole" : "whole"}` : `cabin-${r.hole ? "hole" : "whole"}-${r.ensign ? "colours" : "none"}-${r.stove ? "lit" : "cold"}`);
export const ROOMS: readonly string[] = [true, false].flatMap((day) => [true, false].flatMap((hole) => [true, false].flatMap((ensign) => [true, false].map((stove) => roomOf({ day, hole, ensign, stove }))))).filter((n, i, all) => all.indexOf(n) === i);
/** The letter closed, a step at a time (the four things he does, in letters.json). */
export const CLOSING = ["letter-fold", "letter-wax", "letter-seal", "letter-cover"] as const;
/** The sheets that are written on, his and the admiral's (sheet.ts). */
export const PAPERS = ["letter-paper", "letter-answer-hole", "letter-answer-whole"] as const;

/** Left, top, right, bottom, in breadths and heights of the painting. */
export type Box = readonly [number, number, number, number];
const WHERE: Record<string, Box> = {
  ball: [0.248, 0.685, 0.326, 0.82], list: [0.17, 0.74, 0.35, 0.985], hole: [0.28, 0.11, 0.355, 0.42], ensign: [0.645, 0.535, 0.95, 0.80], sword: [0.43, 0.575, 0.88, 0.67], stove: [0.405, 0.07, 0.595, 0.62],
  wine: [0.362, 0.535, 0.40, 0.68], hat: [0.66, 0.09, 0.82, 0.265], spyglass: [0.09, 0.56, 0.31, 0.625], log: [0.73, 0.685, 0.97, 0.97], watch: [0.38, 0.165, 0.408, 0.235],
};
/** Without the shot on it the list lies a little otherwise. */
const WHOLE: Record<string, Box> = { list: [0.17, 0.755, 0.345, 0.975], ensign: [0.645, 0.535, 0.94, 0.72] };
export const THINGS = (room: string): Record<string, Box> => (room.includes("whole") ? { ...WHERE, ...WHOLE } : WHERE);
/** What small things lie before greater ones. */
const FIRST = ["ball", "watch", "wine", "sword", "list", "log", "ensign", "hat", "hole", "spyglass", "stove"];
export function thingIn(room: string, things: readonly { id: string }[], p: { x: number; y: number }): string | null {
  const at = THINGS(room); return FIRST.find((id) => { const b = at[id]; return !!b && things.some((t) => t.id === id) && p.x > b[0] && p.x < b[2] && p.y > b[1] && p.y < b[3]; }) ?? null;
}
