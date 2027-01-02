/** What is said to the captain aloft (docs/design/the-captain-aloft.md, T312): by the lookout who is up there already, and by the first lieutenant from the deck. */
import { countWords } from "../core/words.ts";
import { describeRelative, norm180 } from "../core/angles.ts";
import { isOurBoat } from "../orders/boats.ts";
import { nameOf } from "../orders/known.ts";
import type { Kept } from "../orders/captain-aloft.ts";
import { ours, type World } from "../orders/world.ts";

/** So many of them he tells one by one. */
const TELLS = 4;
/** What the lookout has in sight, and where, as the captain comes up to him. */
export function lookoutTells(world: World): string {
  const me = ours(world), seen = Object.values(me.known?.list ?? {}).filter((k) => k.kind === "vessel" && k.masthead && k.lostAt === undefined && !isOurBoat(world, k.id)).sort((a, b) => a.last.range - b.last.range || (a.id < b.id ? -1 : 1));
  if (!seen.length) return world.look ? "There's nothing under sail." : "There's no sail in sight, sir.";
  const told = seen.slice(0, TELLS).map((k) => `${nameOf(world, k)} ${describeRelative(norm180(k.last.bearing - me.ship.heading))}`), more = seen.length - told.length;
  return `There's ${told.length > 1 ? `${told.slice(0, -1).join(", ")} and ${told.at(-1)}` : told[0]}, sir${more ? `, and ${countWords(more)} more beyond them` : ""}.`;
}

/** The first lieutenant on why the captain's place is on deck, when he would go up. */
export const staysOnDeck = (k: Kept): string => k.why === "quarters" ? "We're at quarters, sir, and your place is on deck. I can send an officer up." : `We're within gunshot of ${k.name}, sir. Your place is on deck while she can reach us, and not at the masthead.`;
/** The same from the deck, with the captain aloft already. */
export const wantedOnDeck = (k: { why?: unknown; name?: unknown }): string => k.why === "quarters" ? "We've beat to quarters, sir, and you're wanted on deck." : `Aloft there! We're within gunshot of ${String(k.name)}, sir. Will you come down?`;
