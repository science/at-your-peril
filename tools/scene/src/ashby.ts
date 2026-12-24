/**
 * Mr Ashby in his chair at the inn, his face to the captain (`&ashby=2`, on trial): which of his looks he wears. The talk does not tell the page how he takes a thing,
 * so for the trial it is read off his own words; if he is liked, the talk should say it (src/exercise/talk-words.ts), and this list goes.
 */
/** How he sits, by which his pictures are named: his hands in his lap, clear of the table (the user, 2026-12-23), for a glass in the room's picture cannot be held. */
export const SITS = "lap";
export const LOOKS = ["plain", "glad", "abashed", "hurt", "wary", "amused", "harbour", "resolved"] as const;
export type AshbyLook = (typeof LOOKS)[number];

/** By the last of his lines that says anything of him: the first of these that fits it. */
const BY: readonly (readonly [RegExp, AshbyLook])[] = [
  [/fit to have a ship|hear it from you|do not want to be let down/, "resolved"],
  [/red about the ears|gone redder|drink some of his wine|not thought I should mind|sums? *,|the figure/, "abashed"],
  [/framed|hat off to my mother|spelt right|asked me to stay|asked me to sit|do you good|more good than|more comfortable|without the voice|asked after/, "glad"],
  [/end of the window|looking at the window|not looking at the flagship|among the ships|goes round the harbour/, "harbour"],
  [/clear account|kept the log|kind of you to say so|sat up straight|court martial|spare me|some practice|have been told|by heart/, "hurt"],
  [/whoever|no complaint|have not asked him anything|generally left|never any hurry|have it about you|handsome|when I have seen/, "wary"],
  [/for about a week|a pity about|I was in his light|taking? a beating|very loudly|on Sunday|whether it is damp|round by the letter|eats cordage|to oblige you|very good at doing/, "amused"],
];
export function wears(lines: readonly string[]): AshbyLook {
  for (const l of [...lines].reverse()) for (const [says, look] of BY) if (says.test(l)) return look;
  return "plain";
}
