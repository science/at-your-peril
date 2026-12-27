/** What is said of the pilot's entry while it is laid off on the chart (src/orders/channel-entry.ts). By docs/references/period-language.md. Invented. */
import { compassWords, halfPointWords, norm360 } from "../core/angles.ts";
import { entryMarks, entryUnlaid, entryWrong } from "../orders/channel-entry.ts";
import type { World } from "../orders/world.ts";

export const NO_ENTRY = "I know of no entry here to lay off, sir.";

/** How it is done, step by step, with both ends of each line named: "ask the master for help". */
export function entryHelp(world: World): string {
  const lines = [...entryMarks(world)].reverse().map(({ mark, bears }) => ({ name: mark.name, to: halfPointWords(bears), back: halfPointWords(norm360(bears + 180)) }));
  const [a, b] = lines;
  if (!a || !b) return NO_ENTRY;
  return `The pilot gives us what each mark bears from the entry, sir. We're to work from the land, so each line goes down the other way about. ${cap(a.name)} is to bear ${a.to}: so from ${a.name} rule a line out to the ${a.back}. `
    + `${cap(b.name)} is to bear ${b.to}: so from ${b.name} rule one out to the ${b.back}. Where the two cross is the entry. `
    + `(At the chart: take "Rule, two points", press on ${a.name} and drag out to sea till the near end reads ${a.to} and the far end ${a.back}. Do the same from ${b.name}. Then click where they cross, and in the box that opens press "the entry". Or say: lay off the entry for me)`;
}

/** The entry marked by the captain: whether the master makes it the same, or what the marks would bear from there. */
export function entryMarkedWords(world: World, at: { x: number; y: number }): string {
  const wrong = entryWrong(world, at);
  if (!wrong.length) return "The entry, aye aye, sir. I make it the same. (make for the entry)";
  const of = wrong.map((m) => `${m.name} would bear ${compassWords(m.bears)}, and the pilot gives ${halfPointWords(m.given)}`);
  return `I've marked it, sir, but I don't make it the same. From there ${of.join("; and ")}. (ask the master for help; or mark it again)`;
}

export const entryLaidWords = (world: World): string => entryUnlaid(world) ? NO_ENTRY : "I've laid off both lines, sir, and marked the entry where they cross. (make for the entry)";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
