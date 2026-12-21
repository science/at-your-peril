/**
 * A stranger's letter in an order (T150, docs/design/strange-sails-lettered.md): "make for B" is "make for sail b",
 * the alias her mark carries in the parser's context, so the lexicon, Jev and the model read her as any name of hers.
 * Read only in a tag's place: a word of its own (or with "'s"), not after a figure, and a sail with that letter. "a" is
 * also the article: it is a tag only at the end, before "'s", or before a word an article would not stand before.
 */
import type { ParseContext } from "./context.ts";

/** The words after which "a" is no article ("close a and b", "fire on a as they bear"). */
const AFTER_TAG = new Set(["and", "then", "as", "with", "until", "till", "at", "to", "from", "or", "while"]);

/** The line with every letter in a tag's place put as her alias. */
export function tagsRead(text: string, ctx: ParseContext): string {
  const tags = ctx.tags;
  if (!tags || !Object.keys(tags).length) return text;
  const words = text.split(" ");
  return words.map((word, i) => {
    const m = /^([a-z]{1,2})('s)?$/.exec(word);
    if (!m || !tags[m[1]!]) return word;
    // Two letters only as a doubled tag ("aa"), never a compass point or a word.
    if (m[1]!.length === 2 && m[1]![0] !== m[1]![1]) return word;
    const before = words[i - 1], after = words[i + 1];
    // After a figure ("100 m"), or already her alias ("sail b").
    if (before !== undefined && (/^\d/.test(before) || before === "sail")) return word;
    if (m[1] === "a" && !m[2] && after !== undefined && !AFTER_TAG.has(after)) return word;
    return `sail ${m[1]}${m[2] ?? ""}`;
  }).join(" ");
}
