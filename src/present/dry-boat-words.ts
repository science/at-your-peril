/** What is said of a boat left dry on the sand beside the ship (orders/dry-boat.ts). By docs/references/period-language.md. */
import { aboutTimeWords } from "../core/clock.ts";
import type { BoatWant } from "../orders/boat-errand.ts";
import { boatName } from "../orders/boats.ts";
import { crewOut, grounded, wantsWater, waterAt } from "../orders/dry-boat.ts";
import { ours, type World } from "../orders/world.ts";

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const all = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!);

/** Her people are up the side: told once. */
export function crewUpWords(d: { names: string[]; officer?: string }): string {
  if (d.officer) return `${cap(d.officer)} has had the ${d.names[0]}'s people up out of her, sir: she's dry on the sand, and that gun's firing at us. They'll go down again when you want her, or when that gun's done.`;
  return `${cap(all(d.names.map((n) => `the ${n}'s`)))} people are up out of them, sir: they're dry on the sand, and that gun's firing at us. They'll go down again when you want them, or when that gun's done.`;
}
/** Her people are in her again: why they went. */
export function crewDownWords(d: { names: string[]; why: string }): string {
  const who = `${all(d.names.map((n) => `the ${n}'s`))} people are in ${d.names.length > 1 ? "them" : "her"} again`;
  return d.why === "silenced" ? `That gun's done for, sir, and ${who}.` : d.why === "quiet" ? `That gun's not fired this quarter of an hour, sir, and ${who}.` : `${cap(who)}, sir.`;
}
/** There is water for what the captain ordered of her; null where it waited for her people alone, and has been told. */
export const afloatWords = (d: { name: string; dry?: boolean }): string | null => (d.dry ? `There's water for the ${d.name}, sir.` : null);

const THEN: Partial<Record<BoatWant, string>> = {
  bar: "She'll go down to the bar then", ashore: "She'll go in then", away: "She'll go then", tow: "We'll veer her astern then", hoist: "We'll haul her up then, and hoist her in",
  man: "We'll haul her up then, and man her", bring: "We'll haul her up then, and man her", load: "We'll haul her up then, and man her",
};
/** An order that wants water under her, or her people in her: what stands in the way, and that it will be done. */
export function tillAfloatWords(world: World, id: string, want: BoatWant, order: object): string {
  const name = boatName(ours(world).cls, id), then = THEN[want] ?? "It'll be done then";
  if (!wantsWater(world, id, want, order)) return `Her people are going down into the ${name} now, sir. ${then}.`;
  const at = waterAt(world, id, want, order), till = at === null ? "it's dry sand" : `it's dry sand till ${aboutTimeWords(at)}`;
  return grounded(world, id) ? `There's no water to float the ${name}, sir: ${till}. ${then}.` : `There'll be no water between us and the bar before the ${name} could be there, sir: ${till}. ${then}.`;
}
/** "Man her", "recall her": dry as she is, or afloat with her people in the ship. */
export function satInWords(world: World, id: string, wereOut: boolean): string {
  const name = boatName(ours(world).cls, id), dry = grounded(world, id) ? ", on the dry sand as she is" : "";
  return wereOut ? `Her people will go down into the ${name} again, aye aye, sir${dry}. They'll be two minutes about it.` : `The ${name}'s manned, sir${dry}.`;
}
/** After how she lies: ", with nobody in her". */
export const whoSits = (world: World, id: string): string => (crewOut(world, id) ? "with nobody in her" : "with her crew in her");
