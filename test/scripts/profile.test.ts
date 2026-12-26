import { describe, expect, it } from "vitest";
import type { Game } from "../../scripts/escorts.ts";
import { CASES, costs, profile, report, type CpuProfile } from "../../scripts/profile.ts";

/** A profile of root → step → (sail → cn, sail → sail → cn, crew), as V8 gives it: a tree of call frames with their own hits. */
const frame = (functionName: string) => ({ functionName, url: "", lineNumber: 0, columnNumber: 0 });
const PROFILE: CpuProfile = {
  startTime: 0, endTime: 10_000,
  nodes: [
    { id: 1, callFrame: frame("(root)"), hitCount: 0, children: [2] },
    { id: 2, callFrame: frame("step"), hitCount: 1, children: [3, 6] },
    { id: 3, callFrame: frame("sail"), hitCount: 2, children: [4, 5] },
    { id: 4, callFrame: frame("cn"), hitCount: 3 },
    { id: 5, callFrame: frame("sail"), hitCount: 1, children: [7] }, // sail calling itself
    { id: 7, callFrame: frame("cn"), hitCount: 1 },
    { id: 6, callFrame: frame("crew"), hitCount: 2 },
  ],
};
const key = (f: { functionName: string }) => f.functionName;

describe("the profile, read", () => {
  it("counts each function's own samples, and its samples on the stack once however deep it recurses", () => {
    const { all, fns } = costs(PROFILE, key);
    expect(all).toBe(10);
    expect(fns.get("step")).toMatchObject({ self: 1, total: 10 });
    expect(fns.get("sail")).toMatchObject({ self: 3, total: 7 });
    expect(fns.get("cn")).toMatchObject({ self: 4, total: 4 });
    expect(fns.get("crew")).toMatchObject({ self: 2, total: 2 });
  });

  it("gives what each function calls, a recursive call not counted as a callee", () => {
    const { fns } = costs(PROFILE, key);
    expect([...fns.get("step")!.callees]).toEqual([["sail", 7], ["crew", 2]]);
    expect([...fns.get("sail")!.callees]).toEqual([["cn", 4]]);
  });

  it("reports by own time, by total time, and what the heaviest call", () => {
    const lines = report(PROFILE, 3, 3, key);
    expect(lines[0]).toBe("10 samples over 10 ms");
    const own = lines.indexOf("by own time:"), total = lines.indexOf("by total time (with what it calls):");
    expect(lines.slice(own + 1, own + 4)).toEqual(["   40.0%  cn", "   30.0%  sail", "   20.0%  crew"]);
    expect(lines[total + 1]).toBe("  100.0%   10.0% own  step");
    expect(lines).toContain("       70.0%  sail");
  });

  it("profiles work given it, and has a case for each part of the engine named in T16", async () => {
    const { profile: p, ms } = await profile(() => { let x = 0; for (let i = 0; i < 1e6; i++) x += Math.sqrt(i); return x; });
    expect(p.nodes.length).toBeGreaterThan(1);
    expect(ms).toBeGreaterThan(0);
    expect(Object.keys(CASES)).toEqual(["watched", "course", "narrows", "par", "first-command", "first-command-real", "sham-fight", "landing", "ladder"]);
  });

  // T172 item 1: the case had its own copy of the demo script. T144 made the French strangers, the copy's orders were no
  // longer understood, and its waits, bounded by a game clock that stops when the day ends, went on for ever (2.2 GB).
  it("plays the first command by the fight measure's own script, which ends when the game does", () => {
    const game = CASES["first-command-real"]!.prepare()() as Game;
    expect(game.plan).toBe("ruse");
    expect(game.damage).toBe("real");
    // The script's orders were understood: she fought.
    expect(game.fight).not.toBeNull();
  });
});
