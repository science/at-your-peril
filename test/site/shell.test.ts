/**
 * The pages round the game run in the browser itself, and only the worker has a stand-in for Node's `process` (tools/site/shims). On 2026-12-31 the outer page took the lessons'
 * names from the lessons, and with them the whole engine: it stopped at "Fetching the game". The browser's own test of the site is not run on staging, so this holds it.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { describe, expect, it } from "vitest";
import { LESSON_IDS } from "../../src/learn/names.ts";
import { LESSONS } from "../../src/learn/lessons.ts";

/** Each file that a page brings in with it, types left out, and the way it was come by. */
function broughtBy(page: string): Map<string, string[]> {
  const ways = new Map([[page, [page]]]), next = [page];
  for (let f = next.pop(); f; f = next.pop()) {
    for (const m of readFileSync(f, "utf8").matchAll(/^\s*(?:import|export)\s+(?!type\b)(?:[^;"']*?from\s+)?["'](\.[^"'?]+\.ts)["']/gm)) {
      const to = normalize(join(dirname(f), m[1]!));
      if (!ways.has(to) && existsSync(to)) { ways.set(to, [...ways.get(f)!, to]); next.push(to); }
    }
  }
  return ways;
}

describe("the pages of the public site", () => {
  it.each(["tools/site/src/shell.ts", "tools/deck/src/main.ts"])("%s brings in nothing that wants Node", (page) => {
    for (const [f, way] of broughtBy(page)) expect(/\bprocess\.(?:argv|env|exec|cwd|stdout|stdin)|from "node:/.test(readFileSync(f, "utf8")) ? way.join(" > ") : "", f).toBe("");
  });
  it("the names the address may ask for are the lessons there are", () => expect(LESSONS.map((l) => l.id)).toEqual(LESSON_IDS));
});
