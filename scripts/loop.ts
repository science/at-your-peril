/**
 * The tests of the TDD loop: those added or changed since the work began, all of them and no others.
 *
 *   ./scripts/test.sh loop           run them, with the type check: the red step and the green step alike
 *   ./scripts/test.sh loop --list    say which, and run nothing
 *
 * The loop is: write a test and see it fail; write the code and see it pass, with every test written before it in this
 * piece of work; write the next. So each step runs the tests that have accumulated, and not the whole files they stand
 * in, some of which play games for minutes. They are read from git: a test (`it` or `test`) any line of which differs
 * from where this branch left main, committed or not. vitest is given each as `file:line`.
 *
 * A line changed outside every test (a helper, a fixture) may bear on tests that were not changed. It is said, and no
 * more is run: staging runs the whole file, or `./scripts/test.sh check <file>` does now.
 *
 * A test that is switched off here (`describe.skipIf(!RUN)`, where RUN is an environment variable: the browser's tests, the
 * live ones) is left out and said. vitest does not look inside a suite that is off, and calls a test named there no test at all.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/** The lines each file gained (or, where lines were only taken out, the line they stood before), from `git diff -U0`. */
export function addedLines(diff: string): Map<string, number[]> {
  const out = new Map<string, number[]>();
  let lines: number[] | undefined;
  for (const l of diff.split("\n")) {
    const file = l.match(/^\+\+\+ b\/(.*)$/), hunk = l.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/);
    if (file) out.set(file[1]!, lines = []);
    else if (l.startsWith("+++ ")) lines = undefined; // a file taken away
    else if (hunk && lines) for (let i = 0, n = Math.max(1, Number(hunk[2] ?? 1)); i < n; i++) lines.push(Number(hunk[1]) + i);
  }
  return out;
}

const CALLS = new Set(["it", "test"]);
/** The name a call begins with: `it` of `it(...)`, `it.only(...)` and `it.each(...)(...)`. */
function called(e: ts.Expression): string {
  while (ts.isCallExpression(e) || ts.isPropertyAccessExpression(e) || ts.isTaggedTemplateExpression(e)) e = ts.isTaggedTemplateExpression(e) ? e.tag : e.expression;
  return ts.isIdentifier(e) ? e.text : "";
}

/**
 * The environment variable whose being unset switches a suite off, by the condition of its `skipIf`; undefined if it is on, or if
 * more than the environment is asked. The condition is the variable compared with "1", or a name given that value in the file
 * (`text`) or in one it imports the name from (`beside`: the text of that file).
 */
export function shutBy(condition: string, text: string, beside: (path: string) => string, env: Record<string, string | undefined> = process.env): string | undefined {
  const name = condition.match(/^!(\w+)$/)?.[1];
  const value = (t: string) => t.match(new RegExp(`const ${name} = process\\.env\\.(\\w+) === "1";`))?.[1];
  const from = name && [...text.matchAll(/import \{([^}]*)\} from "(\.[^"]*)"/g)].find((m) => m[1]!.split(",").some((n) => n.trim() === name))?.[2];
  const by = name ? value(text) ?? (from ? value(beside(from)) : undefined) : condition.match(/^process\.env\.(\w+) !== "1"$/)?.[1];
  return by && env[by] !== "1" ? by : undefined;
}
/** The condition of `describe.skipIf(condition)(...)` or `it.skipIf(condition)(...)`. */
function skipIf(e: ts.Expression): string | undefined {
  return ts.isCallExpression(e) && ts.isPropertyAccessExpression(e.expression) && e.expression.name.text === "skipIf" ? e.arguments[0]?.getText() : undefined;
}

/** What of a file the loop runs: `lines`, the tests. `outside`: a line is changed outside them all. `shut`: how many tests were left out, by the variable that would switch them on. */
export interface Changed { lines: number[]; outside: boolean; shut?: Record<string, number> }

/** The tests of a file that the changed lines stand in, by the line vitest places each on (its own bracket: of `it.each([...])(...)`, where the cases end); and whether any line stands outside them all. */
export function loopTests(file: string, text: string, changed: readonly number[], off: (condition: string) => string | undefined = () => undefined): Changed {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.ESNext, true), rows = text.split("\n");
  const at = (pos: number) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const tests: [number, number, number, string | undefined][] = [], plain = new Set<number>();
  const visit = (n: ts.Node, by?: string): void => {
    if (ts.isImportDeclaration(n)) for (let l = at(n.getStart(sf)); l <= at(n.end); l++) plain.add(l);
    if (ts.isCallExpression(n)) {
      const name = called(n.expression), condition = skipIf(n.expression);
      if (condition !== undefined) by ??= off(condition);
      if (CALLS.has(name)) { tests.push([at(n.getStart(sf)), at(n.end), at(n.expression.end), by]); return; }
      if (name === "describe") { plain.add(at(n.getStart(sf))); plain.add(at(n.end)); }
    }
    ts.forEachChild(n, (c) => visit(c, by));
  };
  visit(sf);
  const lines = new Set<number>(), left = new Map<number, string>();
  let outside = false;
  for (const l of changed) {
    const t = tests.find(([a, b]) => a <= l && l <= b);
    if (t?.[3]) left.set(t[2], t[3]); else if (t) lines.add(t[2]); else if (!plain.has(l) && /\S/.test(rows[l - 1] ?? "") && !/^\s*(\/\/|\/?\*)/.test(rows[l - 1]!)) outside = true;
  }
  const shut: Record<string, number> = {};
  for (const by of left.values()) shut[by] = (shut[by] ?? 0) + 1;
  return { lines: [...lines].sort((a, b) => a - b), outside, ...(left.size ? { shut } : {}) };
}

/** Each test file that differs from where this branch left main, and which of its tests do. */
export function changedTests(main = "main"): Map<string, Changed> {
  const git = (...args: string[]) => { const r = spawnSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`); return r.stdout; };
  const from = git("merge-base", main, "HEAD").trim();
  const changed = addedLines(git("diff", "-U0", "--no-renames", "--no-ext-diff", from, "--", "test/"));
  for (const f of git("ls-files", "-o", "--exclude-standard", "test/").split("\n").filter(Boolean)) changed.set(f, readFileSync(f, "utf8").split("\n").map((_, i) => i + 1));
  return new Map([...changed].filter(([file]) => file.endsWith(".test.ts") && existsSync(file)).map(([file, lines]) => {
    const text = readFileSync(file, "utf8"), beside = (path: string) => { const at = join(dirname(file), path); return existsSync(at) ? readFileSync(at, "utf8") : ""; };
    return [file, loopTests(file, text, lines, (condition) => shutBy(condition, text, beside))];
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  /** What runs the tests that a variable switches on, where test.sh has a word for it. Staging runs none of them. */
  const run: Record<string, (file: string) => string> = { DECK_E2E: (f) => `./scripts/test.sh deck ${f}`, VIZ_E2E: () => "./scripts/test.sh viz", SITE_E2E: () => "./scripts/test.sh site" };
  let n = 0, off = 0;
  for (const [file, t] of changedTests(process.argv[2])) {
    for (const l of t.lines) { console.log(`${file}:${l}`); n++; }
    for (const [by, many] of Object.entries(t.shut ?? {})) { off += many; console.error(`Left out, being off without ${by}=1, here and on staging: ${many} of the tests of ${file}.${run[by] ? ` To run them: ${run[by](file)}` : ""}`); }
    if (t.outside) console.error(`${file} is changed outside its tests too (a helper, a fixture), which may bear on its others: ./scripts/test.sh check ${file} runs it whole.`);
  }
  console.error(n ? `The loop's tests, ${n} added or changed since this branch left main:` : off ? "Every test added or changed since this branch left main is off here, so the loop has none to run." : "No test is added or changed since this branch left main: write the first.");
}
