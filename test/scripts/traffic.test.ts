/** Where the time goes (scripts/traffic.ts): what coord, the gate and test.sh record, read into one report. */
import { describe, expect, it } from "vitest";
import { agentJams, agentLines, faults, faultTrend, jams, landings, readNotes, readRuns, waits, type Run, type Timing } from "../../scripts/traffic.ts";

const MIN = 60_000, HOUR = 60 * MIN;
const run = (o: Partial<Run>): Run => ({ id: "r", at: 0, tree: "a", label: "check x.test.ts", mode: "check", waited: 0, ran: 10_000, lane: "quick", behind: [], status: 0, failed: [], over: "", ...o });
const landing = (at: number, minutes: number, o: Partial<Timing> = {}): Timing => ({ kind: "landing", name: "a", id: at, result: "reached", stagedAt: at - minutes * MIN, time: at, ...o });
const check = (o: Partial<Timing> = {}): Timing => ({ kind: "check", what: "smoke", name: "a", ok: true, waitedMs: 0, ranMs: 30_000, time: 0, ...o });

describe("the runs log", () => {
  it("joins a run's start, its overrun and its end; one still running has no time yet, and a torn line is passed over", () => {
    const text = ["start\t1000\tr1\tscenes\tcheck tack.test.ts\t2500\t1374\t2\tquick\tgolden 1, golden 2", "over\t61000\tr1\tscenes\tcheck tack.test.ts\tmoved", "end\t91000\tr1\tscenes\tcheck\t1\t87500\ttest/crew/tack.test.ts types",
      "start\t2000\tr2\tscenes\tthe full suite\t0\t3474\t8\tfirst\t", "end\t99"].join("\n");
    const [a, b] = readRuns(text);
    expect(a).toEqual({ id: "r1", at: 1000, tree: "scenes", label: "check tack.test.ts", mode: "check", waited: 2500, ran: 87500, lane: "quick", behind: ["golden 1", "golden 2"], status: 1, failed: ["test/crew/tack.test.ts", "types"], over: "moved" });
    expect([b!.id, b!.ran, b!.status]).toEqual(["r2", null, null]);
  });

  it("a run that was stopped has no outcome until it has run again to its end", () => {
    const start = "start\t1000\tr1\tscenes\tcheck tack.test.ts\t0\t1374\t2\tquick\t", stopped = "end\t61000\tr1\tscenes\tcheck\tstopped\t60000\t", end = "end\t191000\tr1\tscenes\tcheck\t1\t87500\ttypes";
    expect(readRuns([start, stopped].join("\n"))[0]).toMatchObject({ status: null, ran: null, mode: null });
    expect(readRuns([start, stopped, end].join("\n"))[0]).toMatchObject({ status: 1, ran: 87500, mode: "check" });
  });
});

describe("the agents' time", () => {
  const of = (by: Record<string, number>, atOnce = 2) => ({ agents: 4, work: Object.values(by).reduce((a, b) => a + b, 0) * HOUR, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v * HOUR])), atOnce });
  it("reads the processors' time from the lines that have it, in the order of their times", () => {
    expect(readNotes(["start\t3000\tr2\tb\tx\t0\t1\t1\tline\t\t30/90", "end\t2000\tr1\tb\tcheck\t0\t10\t\t20/60", "start\t1000\tr1\tb\told\t0\t1\t1\tline\t", "over\t1500\tr1\tb\tx\tmoved"].join("\n"))).toEqual([{ at: 2000, busy: 20, all: 60 }, { at: 3000, busy: 30, all: 90 }]);
  });
  it("tells each share, the most first, beside what it was, and how testing stands to writing", () => {
    const l = agentLines(of({ write: 4, test: 2, land: 4 }), of({ write: 8, test: 2 }), 5, 0.4, 4);
    expect(l[0]).toMatch(/^- thinking and writing: 4 h, 40%   \(before: 80%\)/);
    expect(l[1]).toMatch(/^- waiting for a landing to reach main: 4 h, 40%   \(before: 0%\)/);
    expect(l.join("\n")).toMatch(/30 min of testing to each hour of thinking and writing/);
    expect(l.join("\n")).toMatch(/30 min of agents' testing to each landing/);
    expect(l[l.length - 1]).toMatch(/Room for more/);
  });
  it("says nothing of a day with no agents", () => expect(agentLines(of({}, 0), of({}, 0), 5, null, 0)).toEqual(["- No agent's transcript was written."]));
  it("names as a jam agents who wait for landings, stand in line, or test more than all else", () => {
    expect(agentJams(of({ write: 6, test: 3, land: 1 }))).toEqual([]);
    expect(agentJams(of({ write: 5, land: 5 }))[0]).toMatch(/50% of their time.*landing/);
    expect(agentJams(of({ write: 5, line: 5 }))[0]).toMatch(/50% of their time.*in line/);
    expect(agentJams(of({ write: 3, test: 7 }))[0]).toMatch(/70% of their time.*testing/);
    expect(agentJams(of({ land: 0.5 }))).toEqual([]);
  });
});

describe("is it quicker", () => {
  it("tells the landings that reached main, how long each took from staged, how many were ejected, and how many of those were ejected again", () => {
    const l = landings([landing(HOUR, 10), landing(2 * HOUR, 20), landing(3 * HOUR, 40), landing(3.5 * HOUR, 5, { name: "b", result: "ejected" }), landing(4 * HOUR, 5, { name: "b", result: "ejected" }), landing(5 * HOUR, 30, { name: "b" })]);
    expect(l).toMatchObject({ reached: 4, ejected: 2, again: 1, toMain: { median: 25 * MIN } });
  });

  it("does not call it an ejection of its own when a landing only came after one", () => {
    expect(landings([landing(HOUR, 1, { result: "ejected", reason: "tests" }), landing(HOUR, 1, { result: "ejected", reason: "follows" })])).toMatchObject({ ejected: 1, again: 0 });
  });
});

describe("where the waiting is", () => {
  it("adds up waiting and running for each kind of run, the longest waiting first, and names what was waited for", () => {
    const w = waits([run({ waited: 60_000, behind: ["golden 1", "the full suite"] }), run({ waited: 0 }), run({ mode: "golden", label: "golden", waited: 5 * MIN, behind: ["golden 3"] })], [check({ waitedMs: 20_000 })]);
    expect(w.map((x) => x.kind)).toEqual(["golden", "check", "landing check"]);
    expect(w[1]).toMatchObject({ runs: 2, waited: 60_000, ran: 20_000 });
    expect(w[1]!.behind).toEqual([["golden", 60_000], ["the full suite", 60_000]]);
  });
});

describe("jams", () => {
  const quiet = { runs: [] as Run[], timings: [] as Timing[] };
  it("says nothing when nothing is wrong, or there is too little to tell", () => {
    expect(jams({ runs: [run({}), run({ waited: 40 * MIN })], timings: [landing(HOUR, 10)] }, quiet)).toEqual([]);
  });

  it("names a kind of run that spends more time waiting than running", () => {
    const j = jams({ runs: Array.from({ length: 6 }, () => run({ waited: 3 * MIN, ran: 20_000, behind: ["golden 4"] })), timings: [] }, quiet);
    expect(j).toHaveLength(1);
    expect(j[0]).toMatch(/^check: .*18 min waiting.*golden/);
  });

  it("names landings slower to reach main than they were, and a check before landing that has grown", () => {
    const was = { runs: [], timings: Array.from({ length: 6 }, (_, i) => [landing(i * HOUR, 15), check({ ranMs: 30_000 })]).flat() };
    const now = { runs: [], timings: Array.from({ length: 6 }, (_, i) => [landing(i * HOUR, 40), check({ ranMs: 150_000 })]).flat() };
    const j = jams(now, was);
    expect(j.some((x) => /to main: 40 min.*15 min/.test(x)), j.join("\n")).toBe(true);
    expect(j.some((x) => /check before a landing.*2\.5 min/.test(x)), j.join("\n")).toBe(true);
    expect(jams(was, was)).toEqual([]);
  });

  it("names a run of ejections, and mends that are ejected in their turn", () => {
    const now = { runs: [], timings: [...Array.from({ length: 8 }, (_, i) => landing(i * HOUR, 10)), ...[1, 2, 3].map((i) => landing(i * HOUR + 1, 10, { name: "b", result: "ejected", reason: "tests" }))] };
    const j = jams(now, quiet);
    expect(j.some((x) => /3 of 11 landings were ejected/.test(x)), j.join("\n")).toBe(true);
    expect(j.some((x) => /2 mends were ejected/.test(x)), j.join("\n")).toBe(true);
  });
});

describe("what finds the faults", () => {
  it("counts the red runs of each kind and the files they named, and leaves out the loop, whose red is meant", () => {
    const f = faults([run({ mode: "loop", status: 1, failed: ["test/a.test.ts"] }), run({ mode: "guard", status: 1, failed: ["types"] }), run({ mode: "guard" }), run({ mode: "staged", status: 1, failed: ["test/b.test.ts", "test/c.test.ts"] })]);
    expect(f).toEqual([{ mode: "guard", runs: 2, red: 1, ran: 20_000, files: [["types", 1]] }, { mode: "staged", runs: 1, red: 1, ran: 10_000, files: [["test/b.test.ts", 1], ["test/c.test.ts", 1]] }]);
  });
});

describe("the faults that reached main", () => {
  it("are told as open, and as opened and closed in the last day against a day of the time before, with how the whole runs came out", () => {
    const now = 100 * 24 * HOUR, day = 24 * HOUR, found = (file: string, time: number) => ({ kind: "fault" as const, file, tests: [], commit: "c", time });
    const lines = faultTrend([
      found("a", now - 3 * day), { kind: "mended", file: "a", commit: "c", time: now - 2 * day }, found("b", now - 2 * day), found("c", now - HOUR),
      { kind: "run", commit: "c", began: now - 2 * HOUR, time: now - HOUR, ok: false, failing: ["c"], log: "" },
    ], now, 4).join("\n");
    expect(lines).toContain("open: 2; opened in the last day: 1, closed: 0   (before: 0.5 and 0.3 a day)");
    expect(lines).toContain("whole runs in the last day: 1, 0 of them green, 60 min at the median");
  });
});
