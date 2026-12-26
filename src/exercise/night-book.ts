/**
 * What the books of a night's work have in common (cutting-words.ts, storming-words.ts; docs/design/the-council.md): the captain settles one thing after another, each kept count of, and what comes next is asked of a table that
 * has an answer for every plan he could make. These turn "those plans, of all these" into a condition on the counts, and take out of the book what the night cannot come to.
 */
import { begin, say, sayingsOf, type Book, type Line, type Play, type When } from "./lightbox.ts";

/** How each thing that may be settled is kept count of: a number, from one, for every way of settling it. */
export type Numbers<P> = { readonly [K in keyof P]: Readonly<Record<P[K] & string, number>> | Readonly<Record<P[K] & number, number>> };

export const is = (count: string, ...v: number[]): When => ({ count, least: Math.min(...v), most: Math.max(...v) });

/** Which plans these are, of those that come to where it is asked, in as few words as will do: what makes no difference is left out. Undefined, if they are all of them. */
export function only<P extends object>(numbers: Numbers<P>, plans: readonly P[], of: readonly P[]): When | undefined {
  let keys = Object.keys(numbers) as (keyof P & string)[]; const as = (p: P, ks: readonly (keyof P)[]) => ks.map((k) => p[k]).join(" ");
  for (const k of [...keys]) { const less = keys.filter((x) => x !== k), mine = new Set(plans.map((p) => as(p, less))); if (of.every((p) => plans.includes(p) || !mine.has(as(p, less)))) keys = less; }
  if (!keys.length) return undefined;
  const ways = [...new Map(plans.map((p) => [as(p, keys), p])).values()].map((p): When => ({ all: keys.map((k) => is(k, (numbers[k] as Record<string, number>)[String(p[k])]!)) }));
  return ways.length > 1 ? { any: ways } : ways[0];
}

/** What is told after each plan, in its order, as the lines of one moment: a line that several plans have is written once. A place left empty by a plan is kept, so that the others stay where they were. */
export function toldOf<P extends object>(numbers: Numbers<P>, of: readonly P[], story: (p: P) => readonly (string | null | undefined)[], shows?: string): Line[] {
  const groups = new Map<string, P[]>();
  for (const p of of) for (const [i, words] of story(p).entries()) if (words) { const key = `${String(i).padStart(2, "0")}\n${words}`; groups.set(key, [...(groups.get(key) ?? []), p]); }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, plans]) => { const when = only(numbers, plans, of); return { words: key.slice(3), ...(shows ? { shows } : {}), ...(when ? { when } : {}) }; });
}

/** The book with nothing in it that this night cannot come to: the dice are thrown, and some things will not happen whatever he does. */
export function pruned(book: Book): Book {
  const been = new Set<string>(), offered = new Set<string>(), acted = new Set<string>(), ended = new Set<string>(), go = (p: Play): void => { been.add(p.at); if (p.end) { ended.add(p.end); return; } sayingsOf(p).forEach((s, i) => { acted.add(s.act); offered.add(`${p.at} ${s.words}`); go(say(p, i + 1)); }); };
  go(begin(book));
  const kept = <T>(x: Readonly<Record<string, T>>, of: ReadonlySet<string>) => Object.fromEntries(Object.entries(x).filter(([k]) => of.has(k)));
  const moments = Object.fromEntries(Object.entries(kept(book.moments, been)).map(([k, m]) => [k, m.next ? { ...m, says: m.says!.filter((s) => offered.has(`${k} ${s.words}`)), next: m.next.filter((x) => been.has(x.to)) } : m]));
  return { ...book, moments, acts: kept(book.acts, acted), ends: book.ends.filter((e) => ended.has(e.id)) };
}
