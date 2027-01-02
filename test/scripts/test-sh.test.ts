/**
 * What `./scripts/test.sh` prints, and its one-call step for a red or green cycle.
 *
 * Past sessions piped nearly every run through `tail` or `grep` to keep it short, lost the outcome
 * about one time in five, and ran the tests again to see it (docs/design/decisions.md, 2026-12-06).
 * So the script's own output is short and complete: the failures in full, the summary, and the
 * verdict on the last line.
 */
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
/** The script run as from a shell, not as from inside this test run. */
function sh(args: string[], opts: { input?: string; verbose?: boolean; env?: Record<string, string> } = {}) {
  // The gate (scripts/gate.sh) is switched off for these runs unless a test gives a gate of its own: what the script
  // prints is under test here, not whether the machine has room just now.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && k !== "TEST_VERBOSE" && !k.startsWith("AYP_GATE") && !k.startsWith("GATE_")));
  const r = spawnSync("bash", [join(ROOT, "scripts", "test.sh"), ...args], {
    cwd: ROOT, encoding: "utf8", input: opts.input ?? "", env: { ...env, AYP_GATE: "off", ...(opts.verbose ? { TEST_VERBOSE: "1" } : {}), ...opts.env },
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

// The gate stops a check that outstays the quick lane and begins it again; a caller's own time limit ends one too. Such a run
// used to print PASSED on its way out: bash gives a script that a signal ends the status of its last command, which was 0.
describe("a run ended before it was done", () => {
  for (const mode of [["check", "test/core/angles.test.ts"], ["typecheck"]]) {
    it(`${mode[0]}: says it was stopped, and neither that it passed nor that it failed`, async () => {
      const dir = mkdtempSync(join(tmpdir(), "test-sh-")), log = join(dir, "runs.log"), begun = join(dir, "begun"), tsc = join(dir, "tsc");
      try {
        writeFileSync(tsc, `#!/usr/bin/env bash\ntouch ${begun}\nexec sleep 60\n`);
        chmodSync(tsc, 0o755);
        const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && !k.startsWith("AYP_GATE")));
        const p = spawn("bash", [join(ROOT, "scripts", "test.sh"), "--gated", ...mode], { cwd: ROOT, detached: true, stdio: ["ignore", "pipe", "ignore"], env: { ...env, TSC: tsc, RUNS_LOG: log, AYP_GATE_RUN: "r1" } });
        let out = "";
        p.stdout.on("data", (d) => { out += String(d); });
        const closed = new Promise<void>((done) => p.on("close", () => done()));
        while (!existsSync(begun)) await new Promise((r) => setTimeout(r, 20));
        process.kill(-p.pid!, "SIGTERM"); // all of it, as the gate does
        await closed;
        expect(out).not.toMatch(/PASSED|FAILED/);
        expect(out.trimEnd().split("\n").at(-1)).toMatch(/^test\.sh: STOPPED/);
        const line = readFileSync(log, "utf8").trim().split("\t");
        expect([line[0], line[2], line[4], line[5]]).toEqual(["end", "r1", mode[0], "stopped"]);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    });
  }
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
      // The game and its three pages, each incremental with a record of its own kept in the checkout.
      expect(readFileSync(calls, "utf8").trim().split("\n")).toEqual([
        "--noEmit --incremental --tsBuildInfoFile .tsbuildinfo/game.tsbuildinfo",
        "-p tools/viz --incremental --tsBuildInfoFile .tsbuildinfo/viz.tsbuildinfo",
        "-p tools/deck --incremental --tsBuildInfoFile .tsbuildinfo/deck.tsbuildinfo",
        "-p tools/scene --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/scene.tsbuildinfo",
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // By the times vitest keeps of the last runs (KEPT_TIMES names a stand-in for them).
  it("runs a minute of the files named, says which it leaves to staging, and says so in its verdict; --whole runs them all", () => {
    withStandInTsc((tsc, _calls, dir) => {
      const kept = join(dir, "results.json"), files = ["test/core/angles.test.ts", "test/core/units.test.ts"];
      writeFileSync(kept, JSON.stringify({ results: [[`:${files[0]}`, { duration: 4 }], [`:${files[1]}`, { duration: 95_000 }]] }));
      const env = { TSC: tsc, KEPT_TIMES: kept };
      const r = sh(["check", ...files], { env });
      expect(r.status, r.out + r.err).toBe(0);
      expect(r.out).toMatch(/Test Files {2}1 passed \(1\)/);
      expect(r.err).toMatch(/left to staging.*\n.*test\/core\/units\.test\.ts \(95 s\)/);
      expect(r.last).toBe("test.sh: PASSED, 1 of the files named left to staging");
      const whole = sh(["check", "--whole", ...files], { env });
      expect(whole.out).toMatch(/Test Files {2}2 passed \(2\)/);
      expect(whole.last).toBe("test.sh: PASSED");
    });
  });

  // Vitest keeps the last time of each file, and goes by it, as the guard and the check do. The time of a few tests is not the file's.
  it("a run of a few tests of a file does not pass for the file's time", () => {
    const kept = join(ROOT, "node_modules/.vite/vitest"), time = () => readdirSync(kept).map((d) => (JSON.parse(readFileSync(join(kept, d, "results.json"), "utf8")) as { results: [string, unknown][] }).results.find(([n]) => n === ":test/core/angles.test.ts")?.[1] as { duration: number }).map((t) => t.duration);
    withStandInTsc((tsc) => {
      sh(["check", "test/core/angles.test.ts"], { env: { TSC: tsc } });
      expect(Math.max(...time())).toBeGreaterThan(0);
      expect(sh(["check", "test/core/angles.test.ts", "-t", "no test has this name"], { env: { TSC: tsc } }).out).toMatch(/skipped/);
      expect(Math.min(...time())).toBeGreaterThan(0);
    });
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

// For `./scripts/test.sh traffic` (scripts/traffic.ts): what came of each run the gate let through.
describe("the runs log", () => {
  const ended = (args: string[], env: Record<string, string> = {}) => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-runs-")), log = join(dir, "runs.log");
    try {
      const r = sh(["--gated", ...args], { env: { RUNS_LOG: log, AYP_GATE_RUN: "r1", ...env } });
      return { r, line: existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t")) : [] };
    } finally { rmSync(dir, { recursive: true, force: true }); }
  };

  it("a run that ends leaves what it was, its status and how long it ran", () => {
    const { r, line } = ended(["test/core/angles.test.ts"]);
    expect(r.last).toBe("test.sh: PASSED");
    expect(line).toHaveLength(1);
    expect([line[0]![0], line[0]![2], line[0]![4], line[0]![5], line[0]![7]]).toEqual(["end", "r1", "tests", "0", ""]);
    expect(Number(line[0]![6])).toBeGreaterThan(0);
    expect(line[0]![8]).toMatch(/^\d+\/\d+$/); // the processors' time, as the gate notes it
  });

  it("a type error is named among what failed", () => {
    withStandInTsc((tsc) => {
      writeFileSync(tsc, `#!/usr/bin/env bash\necho "src/x.ts(1,1): error TS2322: wrong"; exit 2\n`);
      const { line } = ended(["guard"], { TSC: tsc });
      expect(line[0]!.slice(4, 6).concat(line[0]![7]!)).toEqual(["guard", "1", "types"]);
    });
  });

  it("the files that failed are read from vitest's report, each once", () => {
    expect(sh(["--failed-files"], { input: FAILED }).out.trim()).toBe("test/crew/tack.test.ts");
  });

  it("a run inside another leaves nothing", () => {
    expect(ended(["test/core/angles.test.ts"], { AYP_GATE_RUN: "" }).line).toEqual([]);
  });
});

// What `coord land` runs before a landing is staged (.coord.json, "smoke"): the types, then a minute of the tests nearest the change.
describe("guard: the type check, then a minute of the tests nearest the change", () => {
  it("stops at a type error, before any test is chosen or run", () => {
    withStandInTsc((tsc) => {
      writeFileSync(tsc, `#!/usr/bin/env bash\necho "src/x.ts(1,1): error TS2322: wrong"; exit 2\n`);
      const r = sh(["guard"], { env: { TSC: tsc } });
      expect(r.status).not.toBe(0);
      expect(r.out).toContain("error TS2322");
      expect(r.out + r.err).not.toMatch(/Test Files|near:/);
      expect(r.last).toMatch(/^test\.sh: FAILED/);
    });
  });

  it("goes by the quick lane, with longer there than a check has", () => {
    expect(sh(["--gate-needs", "guard"]).out.trim().split("\n").join(" ")).toBe("--quick-for 240 --mb 1024 --cores 1 --workers 1-4 --mb-each 350 --label the guard of a landing");
  });
});

// What moves main (docs/review/test-throughput.md): most faults show in a test of a second or two, and waited half an hour to be told of.
describe("staged: the quick tests first, then the slower ones near the change, while they fit", () => {
  const walk = (d: string): string[] => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith(".test.ts") ? [`${d}/${e.name}`] : []));
  const ALL = walk("test").sort(), QUICK = ALL.filter((_, n) => n % 2 === 0), SLOW = ALL.filter((_, n) => n % 2 === 1);
  /**
   * The staged run with stand-ins for vitest, the compiler, the times kept (each other file a minute long), what is written down of
   * main, and the asking of main, where `mains` fail too: each call's test files, and what was printed.
   */
  function staged(red: string[], mains: string[] = []) {
    const dir = mkdtempSync(join(tmpdir(), "staged-")), file = (name: string, text: string) => { writeFileSync(join(dir, name), text); chmodSync(join(dir, name), 0o755); return join(dir, name); };
    try {
      const times = file("times.json", JSON.stringify({ results: ALL.map((f) => [`:${f}`, { duration: SLOW.includes(f) ? 60_000 : 500 }]) }));
      const vitest = file("vitest", `#!/usr/bin/env bash\necho "$@" >> "${join(dir, "calls")}"\nbad=0\nfor f in ${red.join(" ")}; do if [[ " $* " == *" $f "* ]]; then echo " FAIL  $f > it"; bad=1; fi; done\necho " Test Files  1 passed (1)"\nexit $bad\n`);
      const on = file("on-main", `#!/usr/bin/env bash\nfor f in "$@"; do if [[ " ${mains.join(" ")} " == *" $f "* ]]; then echo "$f"; fi; done\n`);
      const r = sh(["staged"], { env: { VITEST_BIN: vitest, TSC: file("tsc", "#!/usr/bin/env bash\nexit 0\n"), KEPT_TIMES: times, WHOLE_DIR: dir, ON_MAIN: on, AFFECTED: file("affected", "#!/usr/bin/env bash\necho all\n"), STAGED_ON: "HEAD", STAGED_SECONDS: "300" } });
      return { ...r, calls: readFileSync(join(dir, "calls"), "utf8").trim().split("\n").map((l) => l.split(" ").filter((w) => w.endsWith(".test.ts"))) };
    } finally { rmSync(dir, { recursive: true }); }
  }
  /** What coord would read as having failed. */
  const failed = (out: string) => [...out.matchAll(new RegExp((JSON.parse(readFileSync(join(ROOT, ".coord.json"), "utf8")) as { failPattern: string }).failPattern, "gm"))].map((m) => m[1]);

  it("runs every quick test, and then slower ones for as long as the budget says; the rest it leaves, and says so", () => {
    const r = staged([]);
    expect(r.calls).toHaveLength(2);
    expect([...r.calls[0]!].sort()).toEqual(QUICK);
    expect(r.calls[1]!.length).toBeGreaterThanOrEqual(5);
    expect(r.calls[1]!.length).toBeLessThan(SLOW.length);
    expect(r.calls[1]!.every((f) => SLOW.includes(f))).toBe(true);
    expect(r.err).toContain("Left to the whole run");
    expect(r.last).toBe("test.sh: PASSED");
  });

  it("stops at a quick test that fails, naming it as coord reads it", () => {
    const r = staged([QUICK[0]!]);
    expect(r.calls).toHaveLength(1);
    expect(failed(r.out)).toEqual([QUICK[0]]);
    expect(r.out).toContain("were not run");
    expect(r.last).toMatch(/^test\.sh: FAILED/);
  });

  it("what fails on main too is main's: it is not named to coord, and the run goes on", () => {
    const r = staged([QUICK[0]!], [QUICK[0]!]);
    expect(r.calls).toHaveLength(2);
    expect(failed(r.out)).toEqual([]);
    expect(r.out).toContain(`MAIN'S FAULT, not this batch's: ${QUICK[0]}`);
    expect(r.last).toBe("test.sh: PASSED");
  });

  it("of two that fail, only the batch's own is named to coord", () => {
    const r = staged([QUICK[0]!, QUICK[1]!], [QUICK[0]!]);
    expect(failed(r.out)).toEqual([QUICK[1]]);
    expect(r.last).toMatch(/^test\.sh: FAILED/);
  });
});

// The smoke set was what a session ran before it landed, beside its own tests (docs/review/smoke-set.md): the files that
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
      expect(readFileSync(calls, "utf8").trim().split("\n")).toHaveLength(4);
      expect(r.last).toBe("test.sh: PASSED");
    });
  });

  it("stops at a type error, before any test is run: seconds, not minutes", () => {
    withStandInTsc((tsc, _calls, dir) => {
      const list = join(dir, "smoke.txt");
      writeFileSync(list, "test/core/angles.test.ts\n");
      writeFileSync(tsc, `#!/usr/bin/env bash\necho "src/x.ts(1,1): error TS2322: wrong"; exit 2\n`);
      const r = sh(["smoke"], { env: { TSC: tsc, SMOKE_LIST: list } });
      expect(r.status).not.toBe(0);
      expect(r.out).toContain("error TS2322");
      expect(r.out).not.toMatch(/Test Files/);
      expect(r.last).toMatch(/^test\.sh: FAILED/);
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

// T173 part 1: every heavy run asks the gate (scripts/gate.sh) for memory and cores before it starts.
describe("the gate: what each kind of run asks for", () => {
  const needs = (...args: string[]) => sh(["--gate-needs", ...args]).out.trim().split("\n").join(" ");

  it("a check step asks for the type check and a worker for each file named, four at most", () => {
    expect(needs("check", "test/core/angles.test.ts")).toBe("--quick --mb 1024 --cores 1 --workers 1-1 --mb-each 350 --label check angles.test.ts");
    expect(needs("check", "a.test.ts", "b.test.ts", "c.test.ts", "d.test.ts", "e.test.ts")).toBe("--quick --mb 1024 --cores 1 --workers 1-4 --mb-each 350 --label check a.test.ts and 4 more");
  });

  it("a check that names one test by -t asks for a worker for each file, and none for the test's name", () => {
    expect(needs("check", "a.test.ts", "-t", "she comes round")).toBe("--quick --mb 1024 --cores 1 --workers 1-1 --mb-each 350 --label check a.test.ts");
    expect(needs("check", "a.test.ts", "b.test.ts", "-t", "she comes round")).toContain("--workers 1-2 ");
  });

  it("names a folder given with its trailing slash", () => {
    expect(needs("check", "test/trials/")).toBe("--quick --mb 1024 --cores 1 --workers 1-1 --mb-each 350 --label check trials");
  });

  it("the smoke set asks for the type check and two to four workers, or as many as SMOKE_WORKERS says", () => {
    expect(needs("smoke")).toBe("--mb 1024 --cores 1 --workers 2-4 --mb-each 350 --label the smoke set");
    expect(sh(["--gate-needs", "smoke"], { env: { SMOKE_WORKERS: "6" } }).out).toContain("2-6");
  });

  it("the full suite goes first, and asks for the type check and at least four workers, up to six tenths of the cores", () => {
    expect(needs()).toMatch(/^--first --mb 1024 --cores 1 --workers \d+-\d+ --mb-each 350 --label the full suite$/);
    expect(needs("all")).toBe(needs());
    expect(needs("staged")).toBe(needs().replace("the full suite", "the staged run"));
    for (const kind of ["whole", "faults", "release"]) expect(needs(kind)).toBe(""); // the whole run asks for each part of itself, as background work
    expect(needs("unit")).toMatch(/^--mb 384 --cores 1 --workers \d+-\d+ --mb-each 350 --label every test$/);
  });

  it("an area run asks for one worker at least and takes what is free", () => {
    expect(needs("test/orders")).toMatch(/^--mb 384 --cores 1 --workers 1-\d+ --mb-each 350 --label tests test\/orders$/);
    // Files named one by one: no more workers than files.
    expect(needs("test/core/angles.test.ts")).toMatch(/--workers 1-1 /);
    expect(needs("files", "a.test.ts")).toMatch(/^--mb 384 --cores 1 --workers 1-\d+ --mb-each 350 --label files a.test.ts$/);
    expect(needs("trials")).toMatch(/--workers 1-\d+ .*--label the trials' tests$/);
    expect(needs("command")).toMatch(/--workers 1-\d+ .*--label the order parser's tests$/);
  });

  it("the type check alone, a browser test and a one-process tool each ask for a fixed amount", () => {
    expect(needs("typecheck")).toBe("--quick --mb 768 --cores 1 --label the type check");
    expect(needs("deck")).toBe("--mb 2304 --cores 3 --label the deck's browser test");
    expect(sh(["--gate-needs", "deck"], { env: { DECK_WORKERS: "4" } }).out).toContain("--mb\n9216\n--cores\n12"); // a browser to each worker
    expect(sh(["--gate-needs", "deck"], { env: { DECK_WORKERS: "4", DECK_GPU: "1" } }).out).toContain("--mb\n6144\n--cores\n12"); // the card draws: less memory
    expect(needs("viz")).toBe("--mb 2304 --cores 3 --label the god view's browser test");
    for (const tool of ["golden", "bench", "profile", "keeper", "ways", "stages", "balance"]) expect(needs(tool, "x")).toBe(`--mb 640 --cores 1 --label ${tool} x`);
    expect(needs("counts")).toBe("--mb 384 --cores 1 --label counts");
  });

  it("the fight measure is asked for nothing here: it shares its games among workers and asks the gate itself", () => {
    // T173 part 4. Only the tool knows how many games it has, and so how many workers it can use.
    expect(needs("escorts", "ruse", "--seeds", "1-50")).toBe("");
  });

  it("a run waits at the gate when what it asks does not fit, says so, and then runs", () => {
    const dir = mkdtempSync(join(tmpdir(), "test-sh-gate-"));
    try {
      const tsc = join(dir, "tsc");
      writeFileSync(tsc, "#!/usr/bin/env bash\nexit 0\n");
      chmodSync(tsc, 0o755);
      const gate = { GATE_DIR: join(dir, "gate"), GATE_MB: "1024", GATE_CORES: "2", GATE_AVAILABLE_MB: "100000", GATE_MARGIN_MB: "0", GATE_POLL: "0.05", GATE_SMALL_MB: "0", GATE_SMALL_CORES: "0", AYP_GATE: "" };
      // Something holds the whole of a small budget for a second and a half.
      const holder = spawn("bash", [join(ROOT, "scripts", "gate.sh"), "--mb", "1024", "--cores", "1", "--label", "a table", "--", "sleep", "1.5"], { env: { PATH: process.env.PATH ?? "", ...gate }, stdio: "ignore" });
      const held = Date.now();
      while (!existsSync(join(dir, "gate", "holders")) || !readdirSync(join(dir, "gate", "holders")).length) if (Date.now() - held > 5000) throw new Error("the holder never took the gate");
      const r = sh(["typecheck"], { env: { TSC: tsc, ...gate } });
      holder.kill();
      expect(r.lines[0]).toMatch(/^gate: the type check waits for 768 MB and 1 core; held now: a table \(1024 MB, 1 core/);
      expect(r.lines[1]).toMatch(/^gate: the type check starts after waiting \d+ s$/);
      expect(r.out).toContain("Types: no errors");
      expect(r.status).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("gives the tests as many workers as the gate granted", () => {
    const dir = mkdtempSync(join(tmpdir(), "test-sh-gate-"));
    try {
      // A budget with room for the run itself (384 MB) and two workers (350 MB each) of the four the run would take.
      const gate = { GATE_DIR: join(dir, "gate"), GATE_MB: "1200", GATE_CORES: "8", GATE_AVAILABLE_MB: "100000", GATE_MARGIN_MB: "0", GATE_SMALL_MB: "0", GATE_SMALL_CORES: "0", AYP_GATE: "" };
      const r = sh(["--gate-run", "files", "a.test.ts", "b.test.ts", "c.test.ts", "d.test.ts", "--", "bash", "-c", "echo workers=$AYP_GATE_WORKERS"], { env: gate });
      expect(r.out).toContain("workers=2");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
