/**
 * What `./scripts/test.sh` prints, and its one-call step for a red or green cycle.
 *
 * Past sessions piped nearly every run through `tail` or `grep` to keep it short, lost the outcome
 * about one time in five, and ran the tests again to see it (docs/design/decisions.md, 2026-12-06).
 * So the script's own output is short and complete: the failures in full, the summary, and the
 * verdict on the last line.
 */
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
/** The script run as from a shell, not as from inside this test run. */
function sh(args: string[], opts: { input?: string; verbose?: boolean; env?: Record<string, string> } = {}) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && k !== "TEST_VERBOSE"));
  const r = spawnSync("bash", [join(ROOT, "scripts", "test.sh"), ...args], {
    cwd: ROOT, encoding: "utf8", input: opts.input ?? "", env: { ...env, ...(opts.verbose ? { TEST_VERBOSE: "1" } : {}), ...opts.env },
  });
  const lines = r.stdout.split("\n").filter((l, i, all) => i < all.length - 1 || l !== "");
  return { status: r.status, out: r.stdout, err: r.stderr, lines, last: lines[lines.length - 1] };
}

const ESC = "\u001b";
/** Vitest's own output for a run with tests passing, failing and skipped (as it prints to a pipe). */
const FAILED = `
 RUN  v3.2.7 /home/captain/at-your-peril

 ❯ test/crew/tack.test.ts (4 tests | 2 failed | 1 skipped) 8ms
   ✓ tacking > she comes round 1ms
   × tacking > the yards are braced round 6ms
     → expected { a: 1, b: [ 1, 2 ] } to deeply equal { a: 1, b: [ 1, 3 ] }
   ↓ tacking > in a gale
   × tacking > she gathers way 1ms
     → she missed stays
 ✓ test/core/angles.test.ts (8 tests) 4ms
 ✓ test/crew/stays.test.ts (8 tests) 1242ms
   ✓ the master's judgement whether she will stay > in a light air he is mostly right  792ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/crew/tack.test.ts > tacking > the yards are braced round
AssertionError: expected { a: 1, b: [ 1, 2 ] } to deeply equal { a: 1, b: [ 1, 3 ] }

${ESC}[32m- Expected${ESC}[39m
${ESC}[31m+ Received${ESC}[39m

${ESC}[2m  {${ESC}[22m
${ESC}[32m-     3,${ESC}[39m
${ESC}[31m+     2,${ESC}[39m
${ESC}[2m  }${ESC}[22m

 ❯ test/crew/tack.test.ts:4:69
      4|   it("the yards are braced round", () => { expect(got).toEqual(want); });
       |                                                        ^

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/crew/tack.test.ts > tacking > she gathers way
Error: she missed stays
 ❯ test/crew/tack.test.ts:6:30


 Test Files  1 failed | 2 passed (3)
      Tests  2 failed | 17 passed | 1 skipped (20)
   Start at  21:40:36
   Duration  1.63s (transform 166ms, setup 42ms, collect 200ms, tests 1.25s, environment 0ms, prepare 217ms)

`;

const PASSED = `
 RUN  v3.2.7 /home/captain/at-your-peril

 ✓ test/core/angles.test.ts (8 tests) 4ms
 ✓ test/crew/stays.test.ts (8 tests) 1242ms
   ✓ the master's judgement whether she will stay > in a light air he is mostly right  792ms
 ↓ test/viz/e2e.test.ts (21 tests | 21 skipped)

 Test Files  2 passed | 1 skipped (3)
      Tests  16 passed | 21 skipped (37)
   Start at  21:40:36
   Duration  1.63s (transform 166ms, setup 42ms, collect 200ms, tests 1.25s, environment 0ms, prepare 217ms)

`;

describe("what the test script prints of a run", () => {
  it("a run that passed is its summary and nothing more", () => {
    const { lines, status } = sh(["--quiet"], { input: PASSED });
    expect(status).toBe(0);
    expect(lines.filter((l) => l.trim())).toEqual([
      " Test Files  2 passed | 1 skipped (3)",
      "      Tests  16 passed | 21 skipped (37)",
      "   Duration  1.63s (transform 166ms, setup 42ms, collect 200ms, tests 1.25s, environment 0ms, prepare 217ms)",
    ]);
  });

  it("leaves out the tests that passed or were skipped, and keeps every failure in full", () => {
    const { out } = sh(["--quiet"], { input: FAILED });
    expect(out).not.toMatch(/✓|↓/);
    expect(out).not.toMatch(/RUN|Start at/);
    expect(out).toContain(" ❯ test/crew/tack.test.ts (4 tests | 2 failed | 1 skipped) 8ms");
    expect(out).toContain("   × tacking > the yards are braced round 6ms");
    expect(out).toContain("     → she missed stays");
    expect(out).toContain(" FAIL  test/crew/tack.test.ts > tacking > she gathers way");
    expect(out).toContain("AssertionError: expected { a: 1, b: [ 1, 2 ] } to deeply equal { a: 1, b: [ 1, 3 ] }");
    expect(out).toContain(" ❯ test/crew/tack.test.ts:4:69");
    expect(out).toContain("      Tests  2 failed | 17 passed | 1 skipped (20)");
  });

  it("prints a difference without the colour codes, so it reads as text", () => {
    const { out } = sh(["--quiet"], { input: FAILED });
    expect(out).not.toContain(ESC);
    expect(out).toContain("\n- Expected\n+ Received\n");
    expect(out).toContain("\n-     3,\n+     2,\n");
  });

  it("never prints two blank lines together", () => {
    expect(sh(["--quiet"], { input: FAILED }).out).not.toMatch(/\n[ \t]*\n[ \t]*\n/);
  });

  it("with TEST_VERBOSE=1, prints every line as vitest gave it", () => {
    expect(sh(["--quiet"], { input: PASSED, verbose: true }).out).toBe(PASSED);
  });
});

describe("what tests log as they run", () => {
  // The order parser's test prints a scorecard: wanted from `./scripts/test.sh command`, noise in every other run.
  // A one-line test that logs stands in for it here.
  it("is not printed for a test that passed", () => {
    const r = sh(["test/scripts/logs-a-line.test.ts"]);
    expect(r.out).not.toContain("A line logged by a passing test");
    expect(r.last).toBe("test.sh: PASSED");
  });

  it("is printed with TEST_VERBOSE=1", () => {
    expect(sh(["test/scripts/logs-a-line.test.ts"], { verbose: true }).out).toContain("A line logged by a passing test");
  });

  it("is printed with LOGS=1, as `./scripts/test.sh command` sets for the scorecard", () => {
    expect(sh(["test/scripts/logs-a-line.test.ts"], { env: { LOGS: "1" } }).out).toContain("A line logged by a passing test");
  });
});

describe("the verdict", () => {
  it("is the last line of a run that failed, with the exit status", () => {
    const r = sh(["test/no-such-folder-of-tests"]);
    expect(r.status).toBe(1);
    expect(r.last).toBe("test.sh: FAILED (exit 1)");
  });
});

describe("check: one call for a red or green step", () => {
  it("wants the test files named", () => {
    const r = sh(["check"]);
    expect(r.status).toBe(2);
    expect(r.err).toMatch(/check <test file>/);
  });

  // The compiler is a stand-in that notes how it was called: the suite type-checks the tree itself, and a
  // second whole type check inside it cost a gigabyte and half a minute (decisions.md, 2026-12-17).
  it("typechecks and runs the named tests, prints only the summary when all is well, and ends with the verdict", () => {
    const dir = mkdtempSync(join(tmpdir(), "test-sh-"));
    try {
      const calls = join(dir, "calls");
      const tsc = join(dir, "tsc");
      writeFileSync(tsc, `#!/usr/bin/env bash\necho "$*" >> ${calls}\n`);
      chmodSync(tsc, 0o755);
      const r = sh(["check", "test/core/angles.test.ts"], { env: { TSC: tsc } });
      expect(r.status, r.out + r.err).toBe(0);
      expect(r.out).not.toMatch(/✓/);
      expect(r.out).toMatch(/Test Files {2}1 passed \(1\)/);
      expect(r.out).toContain("Types: no errors");
      expect(r.last).toBe("test.sh: PASSED");
      // The game and the two pages, each incremental with a record of its own kept in the checkout.
      expect(readFileSync(calls, "utf8").trim().split("\n")).toEqual([
        "--noEmit --incremental --tsBuildInfoFile .tsbuildinfo/game.tsbuildinfo",
        "-p tools/viz --incremental --tsBuildInfoFile .tsbuildinfo/viz.tsbuildinfo",
        "-p tools/deck --incremental --tsBuildInfoFile .tsbuildinfo/deck.tsbuildinfo",
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails on a type error, after running the tests", () => {
    const dir = mkdtempSync(join(tmpdir(), "test-sh-"));
    try {
      const tsc = join(dir, "tsc");
      writeFileSync(tsc, `#!/usr/bin/env bash\necho "src/x.ts(1,1): error TS2322: wrong"; exit 2\n`);
      chmodSync(tsc, 0o755);
      const r = sh(["check", "test/core/angles.test.ts"], { env: { TSC: tsc } });
      expect(r.status).not.toBe(0);
      expect(r.out).toMatch(/Test Files {2}1 passed \(1\)/);
      expect(r.out).toContain("Types: errors, above");
      expect(r.last).toMatch(/^test\.sh: FAILED/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

/** A stand-in compiler that notes how it was called, in a folder removed after `body`. */
function withStandInTsc(body: (tsc: string, calls: string, dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "test-sh-"));
  try {
    const calls = join(dir, "calls");
    const tsc = join(dir, "tsc");
    writeFileSync(tsc, `#!/usr/bin/env bash\necho "$*" >> ${calls}\n`);
    chmodSync(tsc, 0o755);
    body(tsc, calls, dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The smoke set is what a session runs before it lands, beside its own tests (docs/review/smoke-set.md): the files that
// most often caught another session's breakage in the full suite. Its list is test/smoke.txt; SMOKE_LIST names a
// stand-in list here, so no real smoke run happens inside the suite.
describe("smoke: the type check and the files in the smoke list", () => {
  it("runs the type check and the files the list names, past its comments and blank lines", () => {
    withStandInTsc((tsc, calls, dir) => {
      const list = join(dir, "smoke.txt");
      writeFileSync(list, "# Why each file is here.\n\ntest/core/angles.test.ts   # a cheap one\n  test/scripts/logs-a-*.test.ts # a glob\n");
      const r = sh(["smoke"], { env: { TSC: tsc, SMOKE_LIST: list } });
      expect(r.status, r.out + r.err).toBe(0);
      expect(r.out).toMatch(/Test Files {2}2 passed \(2\)/);
      expect(r.out).toContain("Types: no errors");
      expect(readFileSync(calls, "utf8").trim().split("\n")).toHaveLength(3);
      expect(r.last).toBe("test.sh: PASSED");
    });
  });

  it("fails before running anything when an entry names no file, so a stale list is mended", () => {
    withStandInTsc((tsc, calls, dir) => {
      const list = join(dir, "smoke.txt");
      writeFileSync(list, "test/core/angles.test.ts\ntest/cli/no-such-game.test.ts # gone\n");
      const r = sh(["smoke"], { env: { TSC: tsc, SMOKE_LIST: list } });
      expect(r.status).toBe(2);
      expect(r.err).toContain("test/cli/no-such-game.test.ts");
      expect(r.out).not.toMatch(/Test Files/);
      expect(r.last).toBe("test.sh: FAILED (exit 2)");
    });
  });

  it("the real list names only test files that exist, each with a comment saying why it is there", () => {
    const entries = readFileSync(join(ROOT, "test", "smoke.txt"), "utf8").split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"));
    expect(entries.length).toBeGreaterThan(0);
    for (const line of entries) {
      const [path = "", why = ""] = line.split("#").map((s) => s.trim());
      expect(why, line).toBeTruthy();
      expect(existsSync(join(ROOT, path)), path).toBe(true);
      expect(path, path).toMatch(/^test\/.*\.test\.ts$/);
    }
  });
});

// For coord's staging pipeline: the full suite's failing files run again, alone, at the tip (is it a flake?) and at
// each landing of a batch (which landing broke it?). A file added by a later landing is not yet in an earlier tree:
// there it cannot fail, so it is skipped, not counted a failure.
describe("files: the named test files and nothing else, for coord's reruns", () => {
  it("runs the files named", () => {
    const r = sh(["files", "test/core/angles.test.ts", "test/scripts/logs-a-line.test.ts"]);
    expect(r.status, r.out + r.err).toBe(0);
    expect(r.out).toMatch(/Test Files {2}2 passed \(2\)/);
    expect(r.out).not.toContain("Types:");
    expect(r.last).toBe("test.sh: PASSED");
  });

  it("skips a file not in this tree, and says so", () => {
    const r = sh(["files", "test/core/angles.test.ts", "test/cli/not-yet-written.test.ts"]);
    expect(r.status, r.out + r.err).toBe(0);
    expect(r.out).toContain("Not in this tree, skipped: test/cli/not-yet-written.test.ts");
    expect(r.out).toMatch(/Test Files {2}1 passed \(1\)/);
  });

  it("passes with nothing to run when none of the files is in this tree", () => {
    const r = sh(["files", "test/cli/not-yet-written.test.ts"]);
    expect(r.status, r.out + r.err).toBe(0);
    expect(r.out).toContain("None of the files named is in this tree");
    expect(r.last).toBe("test.sh: PASSED");
  });

  it("wants the files named", () => {
    const r = sh(["files"]);
    expect(r.status).toBe(2);
    expect(r.err).toMatch(/files <test file>/);
  });
});

describe("counts: how many tests there are, printed and not kept by hand", () => {
  it("counts the tests whose path matches, by folder, without running them", () => {
    const r = sh(["counts", "test/core/angles.test.ts", "test/scripts/counts.test.ts"]);
    expect(r.status, r.out + r.err).toBe(0);
    expect(r.lines[0]).toMatch(/^\d+ tests in 2 files$/);
    expect(r.out).toMatch(/^ {2}core +\d+ tests {2}1 file$/m);
    expect(r.out).toMatch(/^ {2}scripts +4 tests {2}1 file$/m);
    expect(r.out).not.toMatch(/test\.sh: /);
  });
});
