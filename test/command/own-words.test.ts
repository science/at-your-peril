/**
 * The captain's own words in the scenes, as Jev read them (T219; docs/review/jev-own-words): lines that a player might type at the moments that hear him, each marked with what it means before it
 * was asked, and played back from the record. `none`: nothing that the scene can do, so he must be asked again, or answered for what he said. With LIVE_JEV=1 those that are not in the record
 * are asked (all of them, about a cent), kept, and told one by one.
 */
import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { askJev, askRecorded, askRequest } from "../../src/command/ask.ts";
import { loadKeys } from "../../src/command/keys.ts";
import { hashOf, Recording } from "../../src/command/recorded.ts";
import type { Ask } from "../../src/core/questions.ts";
import { bookNamed } from "../../src/exercise/council-trials.ts";
import { begin, ownOf, play, type Play, type Said } from "../../src/exercise/lightbox.ts";
import { readIn } from "../../src/exercise/own-words.ts";

interface Line { at: string; book: string; facts: Record<string, string>; said: Said[]; is: string[]; words: string; fresh?: true; again?: true }
const LINES = JSON.parse(readFileSync("test/fixtures/own-words/lines.json", "utf8")) as Line[], LIVE = !!process.env.LIVE_JEV && loadKeys().typesafe;
const recording = new Recording("test/fixtures/own-words/jev.json"), kept = askRecorded(recording), live = LIVE ? askRecorded(recording, askJev({ failed: (e) => console.error(e.message) })) : null;
let letters = 0, calls = 0;
/**
 * One line of the master's was mended after Jev was asked (2026-12-26: against a raid he had spoken of looking in). It is only told to Jev as what was said last, so the record is looked up by the old words until the
 * next paid asking: then take this out, and run it with LIVE_JEV=1.
 */
const asAsked = <T>(x: T): T => JSON.parse(JSON.stringify(x).replace(/The boats may go in anywhere, sir,(\W+)says Mr Penhallow,(\W+)but I must take the ship near enough for them to row it, and the chart of (.+?) has more little crosses on it than I like\./g, (_, a: string, b: string, at: string) => `To see into ${at} I must take her where the soundings are, sir,${a}says Mr Penhallow,${b}and I have them all from a book that was printed before I was born.`)) as T;
const ask: Ask = async (now, q) => { const about = LIVE ? now : asAsked(now), r = askRequest(about, q); if (!live || recording.get(hashOf(r))) return kept(about, q); calls++; letters += JSON.stringify(r).length; return live(about, q); };
const come = (l: Line): Play => play(begin(bookNamed(l.book, l.facts)!, l.facts), l.said);
/** How a line is taken in one career and another. */
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const all = await (async () => { const out: { l: Line; took: string[]; odds: string }[] = []; for (const l of LINES) {
  const p = come(l), took: string[] = []; let odds = ""; for (const s of SEEDS) { const h = (await readIn(p, l.words, async (a, q) => { const r = await ask(a, q); const m = (r as unknown as { meant: { probabilities: Record<string, number> }; sense: number } | null); if (m) odds = `${Object.entries(m.meant.probabilities).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", ")}; sense ${m.sense.toFixed(2)}`; return r; }, s))!; took.push(h.act ?? (h.beside ? "none (answered)" : h.seems ? `none (asked: ${h.seems})` : "none")); }
  out.push({ l, took, odds });
} return out; })();
const right = (x: (typeof all)[number]) => x.took.filter((t) => x.l.is.includes(t.replace(/ \(.*/, ""))).length / SEEDS.length, wrong = (x: (typeof all)[number]) => x.took.filter((t) => !t.startsWith("none") && !x.l.is.includes(t)).length / SEEDS.length;
/** What he was taken for, or was asked outright whether he meant. */
const caught = (x: (typeof all)[number]) => x.took.filter((t) => x.l.is.includes(/asked: ([\w-]+)/.exec(t)?.[1] ?? t.replace(/ \(.*/, ""))).length / SEEDS.length;
const share = (of: (x: (typeof all)[number]) => number, xs = all) => xs.reduce((n, x) => n + of(x), 0) / xs.length;
afterAll(() => {
  recording.save({ prune: LIVE }); if (!LIVE && !process.env.TOLD) return;
  for (const x of all) if (right(x) < 1) console.log(`${wrong(x) ? "WRONG" : caught(x) === 1 ? "asked outright" : "asked again"} ${Math.round(100 * right(x))}% [${x.l.at}] ${x.l.words}\n    marked ${x.l.is.join("/")}; ${x.odds}`);
  for (const [what, xs] of [["all", all], ["those the wording was mended on", all.filter((x) => !x.l.fresh && !x.l.again)], ["fresh", all.filter((x) => x.l.fresh)], ["when he is asked again", all.filter((x) => x.l.again)]] as const) console.log(`${what}, ${xs.length} lines: right ${(100 * share(right, xs)).toFixed(1)}%, right or asked outright ${(100 * share(caught, xs)).toFixed(1)}%, a wrong thing done ${(100 * share(wrong, xs)).toFixed(1)}%`);
  console.log(`${calls} calls, ${letters} letters sent`);
});

describe("the captain's own words in the scenes, as Jev reads them", () => {
  it("are marked with what may be meant where they are said", () => { for (const l of LINES) for (const m of l.is) if (m !== "none") expect(ownOf(come(l))?.means.map((x) => x.act), l.words).toContain(m); });
  it("are taken as they were marked about nine times in ten", () => { expect(share(right)).toBeGreaterThanOrEqual(0.88); });
  it("are hardly ever taken for something else and done; he is asked again instead", () => { expect(share(wrong), all.filter((x) => wrong(x)).map((x) => `${x.l.words}: ${x.took[0]}`).join("\n")).toBeLessThanOrEqual(0.03); });
  it("never lose him anybody's good opinion, nor his money, nor an answer that he did not give", () => {
    const dear = ["insults", "refuses", "pays", "takes", "takesLate", "declines", "declinesLate", "promises", "evening", "night", "take-1", "take-2", "take-3", "keep", "leave"]; for (const x of all) for (const t of x.took) if (dear.includes(t)) expect(x.l.is, `${x.l.words}: ${t}`).toContain(t);
  });
});
