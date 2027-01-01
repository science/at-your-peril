/**
 * What the captain is told of the hurt upon the pilot's beach (docs/design/the-wounded-first.md): their officer's own account, what was seen from the deck and from the boats (orders/beach-seen.ts), the counts of the hurt and the
 * sound, and the answer when he would have the sound men first. Speech by docs/references/period-language.md, the scene by narrator-style-guide.md. Invented.
 */
import { countWords, theCount, upperFirst } from "../core/words.ts";
import { soldiersGone, soldiersOf } from "../orders/ferry.ts";
import { hurtKnown } from "../orders/hurt-first.ts";
import { inLaunch } from "../orders/launch-full.ts";
import { leaveWanted, refusedAll } from "../orders/kergoat-leave.ts";
import type { World } from "../orders/world.ts";
import { answerHim, asksWords, leaveStands, leaveTold } from "./kergoat-words.ts";

/** "all of them hurt", "forty of them hurt", "all of them sound". */
export const hurtOf = (n: number, hurt: number): string => (n === 1 ? (hurt ? "and he is hurt" : "and he is sound") : hurt <= 0 ? "all of them sound" : hurt >= n ? "all of them hurt" : `${countWords(hurt)} of them hurt`);
/** The same after a number, where the ship knows of any hurt; nothing where she does not. */
export const andHurt = (world: World, n: number, hurt: number): string => (n > 0 && soldiersOf(world)?.ferried?.hurt !== undefined ? `, ${hurtOf(n, hurt)}` : "");
/** Of those aboard, and of those upon the beach. */
export const hurtAboard = (world: World): string => { const f = soldiersOf(world)?.ferried; return f ? `${andHurt(world, f.aboard, f.hurtAboard ?? 0)}${inTheLaunch(world)}` : ""; };
/** Of those aboard, the ones in the launch astern (orders/launch-full.ts). */
export const inTheLaunch = (world: World): string => { const n = inLaunch(world); return n ? `, and ${n === 1 ? "one" : countWords(n)} of them in the launch astern` : ""; };
export const hurtAshore = (world: World, n: number): string => andHurt(world, n, Math.min(n, hurtKnown(world)));

/** One of the things told of them, and who it is told by is in speaker.ts. */
export function beachTold(d: Record<string, unknown>): string {
  const by = upperFirst(String(d.by ?? "Her officer")), leave = leaveTold(d);
  if (leave) return leave;
  switch (d.what) {
    case "kergoat": return asksWords(Number(d.count), Number(d.hurt));
    case "goes": return `M. de Kergoat has gone in with the ${String(d.name)}, sir.`;
    case "glass": return `I have the beach in the glass, sir. They're carrying men down to the ${String(d.name)} on their backs, and when they've put one into her they go back up the sand for another.`;
    case "waist": return `${by} says that the sound men are standing breast-deep in the sea, sir, in two lines, and pass the hurt along between them to the boat. He told two of them to get in who could hardly stand for the cold, and they wouldn't come.`;
    case "coat": return "One of the sick men came up the side just now in two coats, sir. He says that the man who carried him down put his own coat round him, and went back up the beach in his shirt.";
    default: return `${by} says that M. de Kergoat is at the water's edge with a lantern and a list, sir. He reads a name, and that man is carried down to the boat.`;
  }
}

/** What a load was, and how it stands then: "Nineteen of the hurt up the side, sir. That's eighty aboard, all of them hurt, and forty more to come before the sound men." */
export function hurtCount(d: Record<string, unknown>, hurt: { load: number; aboard: number; left: number }): string {
  const load = Number(d.load), left = Number(d.left), aboard = Number(d.aboard), sound = aboard - hurt.aboard, sent = load - hurt.load, up = (n: number) => upperFirst(countWords(n));
  if (!sent && !sound && hurt.left) {
    // Outside the sands no more have come down than two boats hold, and the rest of the hurt are in the wood.
    const more = left < hurt.left ? `${countWords(left)} more to come${d.coming ? " in the boats" : ""}` : `${countWords(hurt.left)} more to come before the sound men`;
    return aboard === load ? `${up(load)} of the hurt up the side, sir, and ${more}.` : `${up(load)} of the hurt up the side, sir. That's ${countWords(aboard)} aboard, all of them hurt, and ${more}.`;
  }
  const what = !sent && !hurt.left ? `${up(load)} up the side, sir, and ${load === 1 ? "he's" : "they're"} the last of the hurt`
    : !hurt.load ? (sound === sent ? `${up(load)} up the side, sir, and they're the first of the sound men` : `${up(load)} of the sound men up the side, sir`)
    : sound === sent ? `${up(load)} up the side, sir, and ${countWords(sent)} of them ${sent === 1 ? "is" : "are"} the first of the sound men` : `${up(load)} up the side, sir, ${hurtOf(load, hurt.load)}`;
  if (!sound) return `${what}. That's ${countWords(aboard)} aboard, and the ${countWords(left).replace(/^an? /, "")} sound men are to come yet.`;
  return `${what}. That's ${countWords(hurt.aboard)} hurt aboard, and ${countWords(sound)} sound, with ${countWords(left)} to come${d.coming ? " in the boats" : ""} yet${hurt.left ? `, ${hurtOf(left, hurt.left)}` : ""}.`;
}

/** The captain would have the sound men first: "he is not in charge of the soldiers on the beach" (the user, 2026-12-30). Nothing is changed by it. */
export function soundFirst(world: World): string {
  const p = soldiersOf(world), f = p?.ferried;
  if (!p || !f) return "There's nobody on the beach to choose among, sir.";
  if (p.where !== "ashore") return "They're all aboard, sir.";
  // Said to M. de Kergoat while he waits for his leave, it is the captain's answer to him (kergoat-leave.ts).
  if (leaveWanted(world)) return answerHim(world, false);
  if (refusedAll(world)) return leaveStands(world)!;
  if (soldiersGone(world)) return "There's no water left for a boat to come to any of them, sir.";
  if (f.hurt === undefined) return `There are none hurt that I know of, sir. They're ${theCount(p.count).replace(/^the /, "")} sound men, by Captain d'Auvergne's account of them.`;
  if (!hurtKnown(world)) return "The hurt are all off the beach, sir, and it's the sound men who come now.";
  if (f.refused && f.leader !== "aboard") return "It would be the same answer, sir. They're not ours to order, and they won't come before the hurt.";
  f.refused = true;
  if (f.leader === "aboard") return 'M. de Kergoat hears you to the end, and shakes his head. "They would not come if I ordered it, Captain, and I do not order it. The hurt go first."';
  return "They're not ours to order, sir. M. de Kergoat has said that the hurt go first, and nobody else will get into a boat till they are off. Our people can only take in those who are brought down to them.";
}
