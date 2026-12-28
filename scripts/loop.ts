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
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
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

/** The tests of a file that the changed lines stand in, by the line vitest places each on (its own bracket: of `it.each([...])(...)`, where the cases end); and whether any line stands outside them all. */
export function loopTests(file: string, text: string, changed: readonly number[]): { lines: number[]; outside: boolean } {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.ESNext, true), rows = text.split("\n");
  const at = (pos: number) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const tests: [number, number, number][] = [], plain = new Set<number>();
  const visit = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n)) for (let l = at(n.getStart(sf)); l <= at(n.end); l++) plain.add(l);
    if (ts.isCallExpression(n)) {
      const name = called(n.expression);
      if (CALLS.has(name)) { tests.push([at(n.getStart(sf)), at(n.end), at(n.expression.end)]); return; }
      if (name === "describe") { plain.add(at(n.getStart(sf))); plain.add(at(n.end)); }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  const lines = new Set<number>();
  let outside = false;
  for (const l of changed) {
    const t = tests.find(([a, b]) => a <= l && l <= b);
    if (t) lines.add(t[2]); else if (!plain.has(l) && /\S/.test(rows[l - 1] ?? "") && !/^\s*(\/\/|\/?\*)/.test(rows[l - 1]!)) outside = true;
  }
  return { lines: [...lines].sort((a, b) => a - b), outside };
}

/** Each test file that differs from where this branch left main, and which of its tests do. */
export function changedTests(main = "main"): Map<string, { lines: number[]; outside: boolean }> {
  const git = (...args: string[]) => { const r = spawnSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`); return r.stdout; };
  const from = git("merge-base", main, "HEAD").trim();
  const changed = addedLines(git("diff", "-U0", "--no-renames", "--no-ext-diff", from, "--", "test/"));
  for (const f of git("ls-files", "-o", "--exclude-standard", "test/").split("\n").filter(Boolean)) changed.set(f, readFileSync(f, "utf8").split("\n").map((_, i) => i + 1));
  return new Map([...changed].filter(([file]) => file.endsWith(".test.ts") && existsSync(file)).map(([file, lines]) => [file, loopTests(file, readFileSync(file, "utf8"), lines)]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let n = 0;
  for (const [file, t] of changedTests(process.argv[2])) {
    for (const l of t.lines) { console.log(`${file}:${l}`); n++; }
    if (t.outside) console.error(`${file} is changed outside its tests too (a helper, a fixture), which may bear on its others: ./scripts/test.sh check ${file} runs it whole.`);
  }
  console.error(n ? `The loop's tests, ${n} added or changed since this branch left main:` : "No test is added or changed since this branch left main: write the first.");
}
