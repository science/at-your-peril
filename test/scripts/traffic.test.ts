/** Where the time goes (scripts/traffic.ts): what coord, the gate and test.sh record, read into one report. */
import { describe, expect, it } from "vitest";
import { faults, jams, landings, readRuns, waits, type Run, type Timing } from "../../scripts/traffic.ts";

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
