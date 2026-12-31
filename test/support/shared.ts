/**
 * What may not be carried from one test file to the next. A test worker keeps its modules between
 * files (`isolate: false` in vitest.config.ts): the engine is loaded once for each worker, not once
 * for each file. That is sound only while a module holds no state of its own, and no test alters
 * anything another test would see. Both rules are checked line by line, in test/architecture.test.ts.
 *
 * A memo of a pure function is allowed, kept by object in a WeakMap: a class a test builds for
 * itself has entries of its own, so no test is handed an answer worked out for another's class.
 */

/** A declaration at the top of a module (no indent) that is, or holds, state that changes as the game runs. */
const VARIABLE = /^(export\s+)?(let|var)\s/;
const EMPTY_CONTAINER = /^(export\s+)?const\s+\w+(\s*:[^=]+)?\s*=\s*(new\s+(Map|Set|Array)\b[^(]*\(\s*\)|\[\s*\]|\{\s*\})\s*;?\s*$/;

/** Module-level state in a source file: each offending line, with where it is. */
export function checkModuleState(file: string, lines: string[]): string[] {
  const out: string[] = [];
  lines.forEach((line, i) => {
    if (VARIABLE.test(line)) out.push(`${file}:${i + 1}: a variable at the top of a module: ${line.trim()}`);
    else if (EMPTY_CONTAINER.test(line)) out.push(`${file}:${i + 1}: a container at the top of a module that fills as the game runs (a memo belongs in a WeakMap, by object): ${line.trim()}`);
  });
  return out;
}

/** The ship classes every test shares (src/ship/classes). */
const SHARED = "(APOLLO|CUTTER)";
const LEAKS: [RegExp, string][] = [
  [/\bvi\.(mock|doMock|stubEnv|stubGlobal|useFakeTimers|setSystemTime|spyOn)\b/, "alters a module, a global or the clock for every test file after it"],
  [/\bprocess\.env(\.\w+|\[[^\]]+\])\s*(=(?!=)|\+=)/, "sets an environment variable"],
  [/\bdelete\s+process\.env\b/, "removes an environment variable"],
  [/\bprocess\.chdir\(/, "changes the working directory"],
  [new RegExp(`\\b${SHARED}(\\.\\w+|\\[[^\\]]+\\])+\\s*(=(?!=)|\\+=|-=|\\+\\+|--)`), "alters a shared ship class (make one of your own: { ...APOLLO, ... })"],
  [new RegExp(`\\b${SHARED}(\\.\\w+|\\[[^\\]]+\\])*\\.(push|pop|shift|unshift|splice|sort|reverse|fill)\\(`), "alters a shared ship class (make one of your own: { ...APOLLO, ... })"],
  [new RegExp(`\\bObject\\.assign\\(\\s*${SHARED}\\b`), "alters a shared ship class (make one of your own: { ...APOLLO, ... })"],
];

/** Lines of a test file that would change what a later test file sees. */
export function checkTestLeaks(file: string, lines: string[]): string[] {
  const out: string[] = [];
  lines.forEach((line, i) => {
    for (const [pattern, why] of LEAKS) if (pattern.test(line)) { out.push(`${file}:${i + 1}: ${why}: ${line.trim()}`); break; }
  });
  return out;
}

/** What the standard lays down to the last digit in `Math`; the rest it leaves to each browser (src/core/maths.ts). */
const EXACT = "abs|sqrt|floor|ceil|round|trunc|sign|min|max|fround|imul|clz32|PI|E|SQRT2|SQRT1_2|LN2|LN10|LOG2E|LOG10E";
const INEXACT = new RegExp(`\\bMath\\b(?!\\.(${EXACT})\\b)`);
/** A power that is not a plain square. */
const POWER = /\*\*(?!\s*2(?![\w.]))/;

/** Lines of a source file whose sums would not be the same in every browser: `text` is the whole file. */
export function checkMaths(file: string, text: string): string[] {
  const out: string[] = [];
  // What is said of the code is no part of it: taken out, with its lines left so that they can be counted.
  const code = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")).replace(/(^|\s)\/\/.*$/gm, "");
  code.split("\n").forEach((line, i) => {
    if (INEXACT.test(line)) out.push(`${file}:${i + 1}: Math's own differs from browser to browser: use Maths (src/core/maths.ts): ${line.trim()}`);
    else if (POWER.test(line)) out.push(`${file}:${i + 1}: a power other than ** 2 differs from browser to browser: use Maths.pow (src/core/maths.ts): ${line.trim()}`);
  });
  return out;
}
