/** What is said of the pilot's entry while it is laid off on the chart (src/orders/channel-entry.ts). By docs/references/period-language.md. Invented. */
import { compassWords, halfPointWords, norm360 } from "../core/angles.ts";
import { entryMarks, entryUnlaid, entryWrong, POOL, POOL_ANGLE, poolWrong } from "../orders/channel-entry.ts";
import { orderedPlace } from "../orders/level-orders.ts";
import { byTheLine, PILOTS_ENTRY } from "../coast/pilots-bay.ts";
import { CABLE } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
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

/** How the line in is ruled, and how the pool is found upon it. */
export function poolHelp(world: World): string {
  if (!world.channel) return NO_ENTRY;
  return `The line in is by the mill and the white rock in one, sir: rule from the mill, over the rock, and on out to sea, and it runs ${compassWords(norm360(world.channel.line + 180))} past the entry. The pool is on that line, where the spire is ${POOL_ANGLE} degrees from the mill. `
    + `(At the chart: take "Rule, two points", press on the mill and drag over the rock and out. Then take the Station pointer, click the spire and then the mill, and set it to ${POOL_ANGLE}: bring it to the line, click, and in the box that opens press "the pool". Or say: lay off the pool for me)`;
}

/** "Ask the master for help", over the chart: what is next to be done there. */
export const planHelp = (world: World): string => entryUnlaid(world) || orderedPlace(world, POOL) ? entryHelp(world) : poolHelp(world);

/** The pool marked by the captain: whether the master makes it the same, or what is wrong with it. */
export function poolMarkedWords(at: { x: number; y: number }): string {
  const wrong = poolWrong(at);
  if (!wrong) return `The pool, aye aye, sir. I make it the same: the rock and the mill in one, and the spire ${POOL_ANGLE} degrees from the mill.`;
  const off = wrong.off ? "it's off the line of the rock and the mill" : "";
  const deg = Math.abs(wrong.deg - POOL_ANGLE) > 1 ? `${off ? "from there " : "From there "}the spire would be ${wrong.deg} degrees from the mill, and the pilot gives ${POOL_ANGLE}` : "";
  return `I've marked it, sir, but I don't make it the same. ${cap([off, deg].filter(Boolean).join("; and "))}. (ask the master for help; or mark it again)`;
}

/** What the master has laid off at a word. */
export function partLaidWords(world: World, part: "line" | "pool" | "way" | "bar"): string {
  if (part === "bar") return `I've drawn the bar on your chart, sir, where the pilot has it: across the line of the rock and the mill, ${barWithin(world)} within the entry.`;
  if (part === "line") return `I've ruled the line in, sir, from the mill over the white rock and out to sea: ${compassWords(world.channel!.line)} going in.`;
  if (part === "pool") return `I've marked the pool, sir, on the line of the rock and the mill, where the spire is ${POOL_ANGLE} degrees from the mill.`;
  return `I've laid it all off, sir: the entry where the spire's line and the tree's cross; the line in, ${compassWords(world.channel!.line)}, by the rock and the mill; and the pool on it, where the spire is ${POOL_ANGLE} degrees from the mill. (make for the entry)`;
}

/** How far the bar lies within the entry, by the pilot: "three cables". */
export const barWithin = (world: World): string => { const n = Math.round((world.channel!.bar.along - byTheLine(PILOTS_ENTRY).along) / CABLE); return `${numberWords(n)} cable${n === 1 ? "" : "s"}`; };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
