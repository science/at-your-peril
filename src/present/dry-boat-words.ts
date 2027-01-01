/** What is said of a boat left dry on the sand beside the ship (orders/dry-boat.ts). By docs/references/period-language.md. */
import { aboutTimeWords } from "../core/clock.ts";
import type { BoatWant } from "../orders/boat-errand.ts";
import { boatName } from "../orders/boats.ts";
import { crewOut, floatsNext, grounded } from "../orders/dry-boat.ts";
import { ours, type World } from "../orders/world.ts";

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const all = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!);

/** Her people are up the side: told once. */
export function crewUpWords(d: { names: string[]; officer?: string }): string {
  if (d.officer) return `${cap(d.officer)} has had the ${d.names[0]}'s people up out of her, sir: she's dry on the sand, and that gun's firing at us. They'll go down again when there's water under her.`;
  return `${cap(all(d.names.map((n) => `the ${n}'s`)))} people are up out of them, sir: they're dry on the sand, and that gun's firing at us. They'll go down again when there's water under them.`;
}
/** The flood has come under her. */
export function afloatWords(d: { names: string[]; manned: string[] }): string {
  const water = `There's water under ${all(d.names.map((n) => `the ${n}`))}, sir`;
  if (!d.manned.length) return `${water}.`;
  return d.names.length === 1 ? `${water}, and her people are in her again.` : `${water}, and ${d.manned.length === d.names.length ? "their people are in them" : `${all(d.manned.map((n) => `the ${n}'s`))} people are in her`} again.`;
}

const THEN: Partial<Record<BoatWant, string>> = {
  bar: "She'll go down to the bar then", ashore: "She'll go in then", away: "She'll go then", tow: "We'll veer her astern then", hoist: "We'll haul her up then, and hoist her in",
  man: "We'll haul her up then, and man her", bring: "We'll haul her up then, and man her", load: "We'll haul her up then, and man her",
};
/** An order that wants water under her: what stands in the way, and that it will be done. */
export function tillAfloatWords(world: World, id: string, want: BoatWant): string {
  const at = floatsNext(world, id), name = boatName(ours(world).cls, id);
  if (!grounded(world, id)) return `Her people are going down into the ${name} now, sir. ${THEN[want] ?? "It'll be done then"}.`;
  return `There's no water to float the ${name}, sir: ${at === null ? "she's on dry sand" : `it's dry sand till ${aboutTimeWords(at)}`}. ${THEN[want] ?? "It'll be done then"}.`;
}
/** "Man her", dry as she is. */
export function satInWords(world: World, id: string, wereOut: boolean): string {
  const name = boatName(ours(world).cls, id);
  return wereOut ? `Her people will go down into the ${name} again, aye aye, sir, on the dry sand as she is.` : `The ${name}'s manned, sir, on the dry sand as she is.`;
}
/** After how she lies: ", with nobody in her". */
export const whoSits = (world: World, id: string): string => (crewOut(world, id) ? "with nobody in her" : "with her crew in her");
