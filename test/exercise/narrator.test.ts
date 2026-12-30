/**
 * The narrator's lines keep to docs/references/narrator-style-guide.md, as far as code can tell. On 2026-12-24 the user met in the cabin the very line that the guide gives as its
 * example of what not to write: it had been rewritten on paper, and the game never changed. So no line that the guide or the paper refuses may stand in a scene.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SCENES = "src/exercise", files = [...readdirSync(SCENES).filter((f) => f.endsWith(".ts")).map((f) => `${SCENES}/${f}`), ...readdirSync(`${SCENES}/books`).map((f) => `${SCENES}/books/${f}`), "tools/scene/src/main.ts"];
const plain = (s: string) => s.replace(/\\"/g, "\"").replace(/\$\{[^}]*\}/g, "~").replace(/[*_]/g, "").replace(/\s+/g, " ");
const text = Object.fromEntries(files.map((f) => [f, plain(readFileSync(f, "utf8"))]));
/** What the two papers refuse, a sentence at a time; the shortest are too common to look for. */
const refused = (): string[] => {
  const guide = [...readFileSync("docs/references/narrator-style-guide.md", "utf8").matchAll(/^- \*\*Not:\*\* (.*)$/gm)].map((m) => m[1]!);
  const paper = [...readFileSync("docs/review/narrator-lines.md", "utf8").matchAll(/^- (?:\*\*[^*]+\*\*:? )?(?:\*Now:\* )?(.*?)\n?\s*(?:→ (.*)|- \*New:\*)/gm)].filter((m) => !/^(Keep|Leave)/.test(m[2] ?? "")).map((m) => m[1]!);
  return [...guide, ...paper].flatMap((l) => plain(l).split(/(?<=[.!?])\s+|\[\.\.\.\]/)).map((s) => s.trim()).filter((s) => s.length > 32 && !/^(\(|→)/.test(s));
};

describe("the narrator", () => {
  it("has a list of refused lines to go by", () => { expect(refused().length).toBeGreaterThan(30); expect(refused()).toContain("There is nothing left on deck that needs you, and a letter that does."); });
  it("says nothing that the guide or the paper refuses", () => {
    expect(refused().flatMap((s) => files.filter((f) => text[f]!.toLowerCase().includes(s.toLowerCase().replace(/\.$/, ""))).map((f) => `${f}: ${s}`))).toEqual([]);
  });
  // Rule 8: a stand-in, "is", and the thing itself kept for the end. What people say is left out, being theirs.
  it("does not open a sentence on an empty stand-in, to finish on the weight", () => {
    const told = (f: string) => text[f]!.replace(/\/\*\*?.*?\*\//g, "").replace(/"[^"]*?[.,?!]"/g, " ");
    const found = ["evening", "talk-words", "books/flagship"].flatMap((n) => { const f = `${SCENES}/${n}.ts`; return [...told(f).matchAll(/(?:It|This|That|There) (?:is|was) the (?:only|first|nearest|warmest|last|best|one)\b[^.]*\.|The rest of it is\b[^.]*\./g)].map((m) => `${n}: ${m[0]}`); });
    expect(found).toEqual([]);
  });
});

// The raiding week's speeches (docs/review/copy-the-week.md, 2026-12-30): four officers had one trick between them, of saying what they did not say before they said it.
describe("the officers in the raiding week", () => {
  it("say a thing outright, and not first what they do not say", () => {
    const trick = /I (?:don't say|can't tell you)[^."]*\. I (?:say|can tell you)\b[^."]*/g;
    expect(["council-words", "storming-words", "cutting-words", "week-day", "week-between"].flatMap((n) => [...text[`${SCENES}/${n}.ts`]!.matchAll(trick)].map((m) => `${n}: ${m[0]}`))).toEqual([]);
  });
});
