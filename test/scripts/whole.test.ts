/**
 * The whole run in the background (scripts/whole.ts), played in a small repository of its own, whose test.sh is a stand-in that
 * starts nothing: a test file fails there if the word FAIL is in it. The real suite is never started from a test.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Event } from "../../scripts/faults.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const TEST_SH = `#!/usr/bin/env bash
cd "$(dirname "$0")/.."
echo "$@" >> "$ASKED"
[ "$1" != "--gated" ] || shift
[ -z "\${SLOW:-}" ] || sleep "$SLOW"
red=0
for f in "\${@:2}"; do if [ -f "$f" ] && grep -q FAIL "$f"; then echo " FAIL  $f > it holds"; red=1; fi; done
exit $red
`;
// The gate's own options are left out, and what follows them is run.
const GATE_SH = `#!/usr/bin/env bash
echo "gate $*" >> "$ASKED"
while [ "$1" != "--" ]; do shift; done; shift; exec "$@"
`;

let dir = "";
const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const env = (more: Record<string, string> = {}) => ({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("AYP_") && !k.startsWith("WHOLE_"))), ASKED: join(dir, "asked"), LANDED_LOG: join(dir, "landed"), ...more });
const whole = (args: string[], more?: Record<string, string>) => { const r = spawnSync("node", ["scripts/whole.ts", ...args], { cwd: dir, encoding: "utf8", env: env(more) }); return { status: r.status, out: r.stdout + r.stderr }; };
const events = (): Event[] => { const f = join(dir, ".git/ayp-whole/events.log"); return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l) as Event) : []; };
/** A landing: the files written, committed on main and written down as coord does. */
function land(name: string, files: Record<string, string>): string {
  const from = git("rev-parse", "HEAD");
  for (const [f, text] of Object.entries(files)) { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), text); git("add", f); }
  git("commit", "-q", "-m", name);
  const to = git("rev-parse", "HEAD");
  writeFileSync(join(dir, "landed"), `${JSON.stringify({ name, summary: `${name}'s`, from, to, time: Date.now(), files: Object.keys(files) })}\n`, { flag: "a" });
  return to;
}
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "whole-"));
  git("init", "-q", "-b", "main");
  mkdirSync(join(dir, "scripts")); mkdirSync(join(dir, "test"));
  // whole.ts and all that it imports.
  for (const f of ["whole.ts", "faults.ts", "near.ts", "affected.ts"]) copyFileSync(join(ROOT, "scripts", f), join(dir, "scripts", f));
  writeFileSync(join(dir, "scripts/test.sh"), TEST_SH); writeFileSync(join(dir, "scripts/gate.sh"), GATE_SH);
  chmodSync(join(dir, "scripts/test.sh"), 0o755); chmodSync(join(dir, "scripts/gate.sh"), 0o755);
  writeFileSync(join(dir, "package.json"), '{"type":"module"}'); writeFileSync(join(dir, ".coord.json"), '{"workers":5,"untested":["docs/**"]}');
  for (const t of ["a", "b"]) writeFileSync(join(dir, `test/${t}.test.ts`), "good");
  git("add", "scripts", "test", "package.json", ".coord.json"); git("commit", "-q", "-m", "first");
});
afterEach(() => { whole(["--stop"]); whole(["--wait"]); rmSync(dir, { recursive: true }); });

describe("the whole run in the background", () => {
  it("runs every test at main, in a tree of its own, and writes down that it was green", () => {
    const at = land("one", { "src/x.ts": "1" });
    expect(whole(["--due"])).toMatchObject({ status: 0 });
    expect(whole([]).out).toContain("background");
    whole(["--wait"]);
    expect(events()).toMatchObject([{ kind: "began" }, { kind: "run", commit: at, ok: true, failing: [] }]);
    expect(readFileSync(join(dir, "asked"), "utf8")).toContain("test/a.test.ts test/b.test.ts");
    expect(asked().filter((l) => l.startsWith("gate")).every((l) => l.includes("--last-for 14") && !l.includes("--first"))).toBe(true); // whoever waits goes first
    expect(whole(["--due"]).status).toBe(1);
  });

  it("when it is red: finds whose landing each fault is; a look at a later main closes it", () => {
    land("zero", { "src/x.ts": "0" });
    whole([]); whole(["--wait"]);
    land("one", { "src/x.ts": "1" });
    const two = land("two", { "test/b.test.ts": "FAIL" });
    land("three", { "src/x.ts": "3" });
    whole([]); whole(["--wait"]);
    expect(events().filter((e) => e.kind === "fault")).toMatchObject([{ file: "test/b.test.ts", tests: ["it holds"] }]);
    expect(events().filter((e) => e.kind === "placed")).toMatchObject([{ file: "test/b.test.ts", landing: { name: "two", to: two } }]);
    land("mend", { "test/b.test.ts": "good" });
    whole(["--if-due"]); whole(["--wait"]);
    expect(events().at(-1)).toMatchObject({ kind: "mended", file: "test/b.test.ts" });
    expect(events().filter((e) => e.kind === "run")).toHaveLength(2);
  });

  it("is begun once, however often it is asked for, and can be stopped", () => {
    land("one", { "src/x.ts": "1" });
    whole([], { SLOW: "30" });
    for (let i = 0; i < 100 && !/since/.test(whole(["--status"]).out); i++) spawnSync("sleep", ["0.1"]);
    expect(whole([], { SLOW: "30" }).out).toContain("already");
    expect(whole(["--stop"]).out).toContain("stopped");
    whole(["--wait"]);
    expect(events()).toMatchObject([{ kind: "began" }, { kind: "stopped" }]);
    expect(whole(["--due"]).status).toBe(0);
  });

  const asked = () => readFileSync(join(dir, "asked"), "utf8").trim().split("\n");
  it("for a release: at once, ahead of the other lines, and only what the commits since the last whole run can have broken", () => {
    land("one", { "src/x.ts": "1", "test/a.test.ts": 'import "../src/x.ts"; good', "test/b.test.ts": 'import "../src/y.ts"; good', "src/y.ts": "1" });
    whole([]); whole(["--wait"]);
    const at = land("two", { "src/x.ts": "2" });
    rmSync(join(dir, "asked"));
    const no = whole(["--release"]);
    expect(no).toMatchObject({ status: 1 });
    expect(no.out).toMatch(/whole --now \(1 test file, about \d+ min/);
    expect(whole(["--now"]).out).toContain("1 test file");
    whole(["--wait"]);
    expect(asked().filter((l) => l.startsWith("--gated part"))).toEqual(["--gated part test/a.test.ts"]);
    expect(asked().filter((l) => l.startsWith("gate")).every((l) => l.includes("--first") && !l.includes("--last-for"))).toBe(true);
    expect(events().at(-1)).toMatchObject({ kind: "run", commit: at, ok: true, part: true });
    const yes = whole(["--release"]);
    expect(yes).toMatchObject({ status: 0 });
    expect(yes.out.trim().split("\n").at(-1)).toContain("./scripts/test.sh site");
  });

  it("for a release: takes up a run at the same commit where it was stopped, and runs again what failed in the last", () => {
    const at = land("one", { "test/b.test.ts": "FAIL" });
    mkdirSync(join(dir, ".git/ayp-whole"), { recursive: true });
    writeFileSync(join(dir, ".git/ayp-whole/running.json"), JSON.stringify({ pid: 1, group: 1, began: 1, commit: at, passed: ["test/a.test.ts"] }));
    whole(["--now"]); whole(["--wait"]);
    expect(asked().filter((l) => l.startsWith("--gated part"))).toEqual(["--gated part test/b.test.ts"]);
    expect(events().find((e) => e.kind === "run")).toMatchObject({ ok: false, failing: ["test/b.test.ts"] });
    land("mend", { "test/b.test.ts": "good" });
    rmSync(join(dir, "asked"));
    whole(["--now"]); whole(["--wait"]);
    expect(events().at(-1)).toMatchObject({ kind: "run", ok: true });
    expect(whole(["--release"]).status).toBe(0);
  });

  it("is never begun by a test: AYP_WHOLE=off, which vitest.config.ts sets for all that a test starts", () => {
    land("one", { "src/x.ts": "1" });
    expect(process.env.AYP_WHOLE).toBe("off");
    expect(whole([], { AYP_WHOLE: "off" }).out).toContain("off");
    expect(events()).toEqual([]);
  });
});

describe("a test that fails on staging", () => {
  it("is the batch's fault if it passes on main, and main's if it fails there: written down, and held against no landing", () => {
    land("one", { "test/b.test.ts": "FAIL" });
    git("switch", "-q", "-c", "batch");
    writeFileSync(join(dir, "test/a.test.ts"), "FAIL");
    const r = spawnSync("node", ["scripts/whole.ts", "--on-main", "test/a.test.ts", "test/b.test.ts"], { cwd: dir, encoding: "utf8", env: env() });
    expect(r.stdout.trim()).toBe("test/b.test.ts");
    expect(events()).toMatchObject([{ kind: "fault", file: "test/b.test.ts", commit: git("rev-parse", "main") }]);
  });
});
