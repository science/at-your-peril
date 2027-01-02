import { describe, expect, it } from "vitest";
import { due, failuresIn, faultLines, faultsOf, follows, late, parts, patience, placeFaults, releasable, type Event, type Landing } from "../../scripts/faults.ts";

const H = 3_600_000, T0 = 1_000 * H;
const fault = (file: string, time: number, commit = "c1"): Event => ({ kind: "fault", file, tests: [`${file} says so`], commit, time });
const mended = (file: string, time: number, commit = "c2"): Event => ({ kind: "mended", file, commit, time });
const run = (commit: string, time: number, failing: string[] = []): Event => ({ kind: "run", commit, began: time - H, time, ok: !failing.length, failing, log: "a.log" });
const landing = (name: string, to: string, files = ["src/a.ts"]): Landing => ({ name, summary: `${name} did a thing. And more.`, from: "", to, time: T0, files });

describe("the faults open on main", () => {
  it("are those found and not mended since, the oldest first, each with the landing that made it", () => {
    const events: Event[] = [fault("b", T0), fault("a", T0 + 1), fault("c", T0 + 2), { kind: "placed", file: "a", landing: landing("one", "c1"), time: T0 + 3 }, mended("b", T0 + 4)];
    const { open, opened, closed } = faultsOf(events, T0 + H);
    expect(open.map((f) => [f.file, f.landing?.name])).toEqual([["a", "one"], ["c", undefined]]);
    expect([opened, closed]).toEqual([3, 1]);
  });

  it("one found twice is one fault; one that comes back after its mend is another", () => {
    const { open, opened, closed } = faultsOf([fault("a", T0), fault("a", T0 + 1), mended("a", T0 + 2), fault("a", T0 + 3)], T0 + H);
    expect(open).toHaveLength(1);
    expect(open[0]!.since).toBe(T0 + 3);
    expect([opened, closed]).toEqual([2, 1]);
  });

  it("only what was opened and closed in the last day is counted", () => {
    const { opened, closed } = faultsOf([fault("a", T0), mended("a", T0 + H), fault("b", T0 + 30 * H)], T0 + 40 * H);
    expect([opened, closed]).toEqual([1, 0]);
  });
});

describe("what follows from them: faults before features", () => {
  it("with none, nothing", () => expect(follows(0, 2, 2, 5)).toMatch(/^No fault is open/));
  it("one or two are their makers' own, before their next piece", () => {
    expect(follows(1, 1, 0, 5)).toContain("whoever landed it");
    expect(follows(2, 1, 1, 5)).toContain("whoever landed it");
  });
  it("three or more take half of the workers, and so do two when more are opened than closed", () => {
    expect(follows(3, 1, 3, 5)).toContain("3 of the 5 workers mend");
    expect(follows(2, 2, 1, 5)).toContain("2 of the 5 workers mend");
  });
  it("six or more take all of them, but for what the user waits for", () => expect(follows(6, 1, 1, 5)).toContain("All 5 workers mend"));
  it("the lines name the file, the test, whose it is and since when, and end with what follows", () => {
    const text = faultLines([fault("test/a.test.ts", T0), { kind: "placed", file: "test/a.test.ts", landing: landing("one", "c1234567890"), time: T0 }], T0 + 2 * H, 5).join("\n");
    expect(text).toContain("test/a.test.ts");
    expect(text).toContain("says so");
    expect(text).toContain("one");
    expect(text).toContain("c12345678");
    expect(text).toContain("2 h");
    expect(text.split("\n").at(-1)).toMatch(/^What follows:/);
  });
});

describe("when whole runs stop ending", () => {
  const LATE = /No whole run has ended for 2[5-9] h/;
  const old = run("c", T0), forRelease: Event = { kind: "run", commit: "d", began: T0, time: T0 + 20 * H, ok: true, failing: [], log: "", part: true };
  it("says so once none has ended for over a day, a run for a release apart", () => {
    expect(late([old], T0, T0 + 23 * H)).toBeNull();
    expect(late([old], T0, T0 + 26 * H)).toMatch(LATE);
    expect(late([old, forRelease], T0, T0 + 26 * H)).toMatch(LATE);
    const lines = faultLines([old], T0 + 26 * H, 5, late([old], T0, T0 + 26 * H));
    expect(lines.join("\n")).toMatch(LATE);
    expect(lines.at(-1)).toMatch(/^What follows:/);
  });
  it("is silent after a quiet day: it counts from the first landing that the last run did not have", () => {
    expect(late([old], undefined, T0 + 60 * H)).toBeNull();
    expect(late([old], T0 + 50 * H, T0 + 60 * H)).toBeNull();
    expect(late([old], T0 + 50 * H, T0 + 75 * H)).toMatch(/No whole run has ended for 3 days/);
  });
  it("counts from when the first was begun, if none ever ended; and with nothing written down there is nothing to say", () => {
    expect(late([{ kind: "began", commit: "c", time: T0 }, { kind: "stopped", commit: "c", time: T0 + H }], undefined, T0 + 26 * H)).toMatch(LATE);
    expect(late([], undefined, T0)).toBeNull();
  });
  it("says so when the last was red and named no test file, which makes no fault that anyone would mend", () => {
    const red: Event = { kind: "run", commit: "c1234567890", began: T0, time: T0, ok: false, failing: [], log: "/the/log" };
    expect(late([red], undefined, T0 + H)).toMatch(/c12345678 was red and named no test file.*\/the\/log/);
    expect(late([red, old], undefined, T0 + H)).toBeNull();
  });
  it("gives way for four hours in all, and then for no longer", () => {
    expect(patience(T0, T0 + H)).toBe(3 * 3600);
    expect(patience(T0, T0 + 5 * H)).toBe(0);
  });
});

describe("whether a whole run is due", () => {
  it("when there has been none", () => expect(due([], 0, T0).due).toBe(true));
  it("twelve hours after the last, if anything has landed since", () => {
    expect(due([run("c", T0)], 1, T0 + 11 * H).due).toBe(false);
    expect(due([run("c", T0)], 1, T0 + 12 * H).due).toBe(true);
    expect(due([run("c", T0)], 0, T0 + 30 * H).due).toBe(false);
  });
  it("sooner, when forty have landed", () => {
    expect(due([run("c", T0)], 39, T0 + H).due).toBe(false);
    expect(due([run("c", T0)], 40, T0 + H).due).toBe(true);
  });
  it("a run for a release, which asked only what was not known, does not put off the next of every test", () => {
    expect(due([run("c", T0), { kind: "run", commit: "d", began: T0, time: T0 + 11 * H, ok: true, failing: [], log: "", part: true }], 5, T0 + 12 * H).due).toBe(true);
  });
  // A red run is not made again at each landing until it is green: its faults are mended, and looked at by themselves.
  it("a red run counts like a green one, and one that was stopped does not count", () => {
    expect(due([run("c", T0, ["a"])], 5, T0 + H).due).toBe(false);
    expect(due([{ kind: "stopped", commit: "c", time: T0 }], 5, T0 + H).due).toBe(true);
  });
});

describe("finding the landing at which each file first fails", () => {
  /** Each file fails from a point on; what was asked, in turn. */
  const play = async (from: Record<string, number>, n: number) => {
    const asked: [string, string[]][] = [];
    const points = Array.from({ length: n }, (_, i) => `p${i}`);
    const at = await placeFaults(Object.keys(from), points, async (commit, files) => { asked.push([commit, [...files]]); return files.filter((f) => Number(commit.slice(1)) >= from[f]!); });
    return { at: Object.fromEntries(at), asked };
  };
  it("halves the commits between, and asks of two files together where it can", async () => {
    const { at, asked } = await play({ a: 5, b: 6 }, 33);
    expect(at).toEqual({ a: 5, b: 6 });
    expect(asked.length).toBeLessThanOrEqual(8);
    expect(asked[0]![1]).toEqual(["a", "b"]);
  });
  it("finds the first and the last; one that fails at the very start is no landing's", async () => {
    expect((await play({ a: 0, b: 1, c: 7 }, 8)).at).toEqual({ a: 0, b: 1, c: 7 });
    expect((await play({ a: 0 }, 1)).asked).toEqual([]);
  });
});

describe("whether a commit may be released", () => {
  const docs = (files: readonly string[]) => files.every((f) => f.startsWith("docs/"));
  /** Main is c1, c2 and so on, a landing to each. */
  const ask = (events: Event[], commit: string, files: Record<string, string[]> = {}) => {
    const n = (c: string) => Number(c.slice(1));
    return releasable(events, commit, { isIn: (a, b) => n(a) <= n(b), between: (a, b) => Array.from({ length: Math.max(0, n(b) - n(a)) }, (_, i) => landing(`w${n(a) + i + 1}`, `c${n(a) + i + 1}`, files[`c${n(a) + i + 1}`])), untested: docs }, T0 + 50 * H);
  };
  it("yes, when every test passed on it, or on what differs from it in documents alone", () => {
    expect(ask([run("c3", T0)], "c3").yes).toBe(true);
    expect(ask([run("c3", T0)], "c4", { c4: ["docs/a.md"] }).yes).toBe(true);
  });
  it("no, with no whole run, or with landings since it", () => {
    expect(ask([], "c3").yes).toBe(false);
    const r = ask([run("c3", T0)], "c5");
    expect(r.yes).toBe(false);
    expect(r.why).toContain("2 landings");
    expect(ask([run("c6", T0)], "c5").yes).toBe(false);
  });
  it("no, while a fault of it is open; yes once all are mended at it, and nothing has landed since", () => {
    const red = [run("c3", T0, ["a"]), fault("a", T0, "c3")];
    expect(ask(red, "c3").yes).toBe(false);
    const good = [...red, mended("a", T0 + H, "c5")];
    expect(ask(good, "c5").yes).toBe(true);
    expect(ask(good, "c4").yes).toBe(false);
    expect(ask(good, "c6").yes).toBe(false);
  });
  it("no, when the run was red and named no file", () => expect(ask([{ kind: "run", commit: "c3", began: T0, time: T0, ok: false, failing: [], log: "a.log" }], "c3").yes).toBe(false));
});

describe("reading and dividing a run", () => {
  it("takes the files that failed and the tests in them from what the run printed", () => {
    expect([...failuresIn(" FAIL  test/a.test.ts > she tacks > in a calm\nError: x\n FAIL  test/a.test.ts > she wears\n FAIL  test/b.test.ts\n ok FAIL test/c.test.ts\n")]).toEqual([["test/a.test.ts", ["she tacks > in a calm", "she wears"]], ["test/b.test.ts", []]]);
  });
  it("divides the files into parts of some minutes, the quick ones first, and loses none", () => {
    const seconds = (f: string) => ({ long: 900, a: 1, b: 2, c: 500 })[f] ?? 1;
    expect(parts(["long", "c", "b", "a"], seconds, 600)).toEqual([["a", "b", "c"], ["long"]]);
    expect(parts([], seconds, 600)).toEqual([]);
    // Eight hundred files of no length took a quarter of an hour: each is a second's work to begin.
    expect(parts(Array.from({ length: 10 }, (_, i) => `f${i}`), () => 0, 5).map((p) => p.length)).toEqual([5, 5]);
    // Two long ones side by side take no longer than one, on the two workers that a part has.
    expect(parts(["x", "y", "z"], () => 200, 300)).toEqual([["x", "y"], ["z"]]);
  });
});
