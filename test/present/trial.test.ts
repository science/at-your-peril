/** The captain's view of a sea trial: the marks in sight, the next mark, and the officers' words. */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { perceive } from "../../src/present/view.ts";
import { describeEvent, statusLine } from "../../src/present/text.ts";
import type { GameEvent } from "../../src/orders/world.ts";

const trial = () => {
  const w = createTrial("windward-leeward", 1, { par: false });
  w.exercise!.par = 80 * 60 + 30;
  w.exercise!.limit = 9000;
  return w;
};

describe("the captain's view of a trial", () => {
  it("lists the marks in sight by bearing and range by eye, never their true positions", () => {
    const v = perceive(trial());
    const no1 = v.marks.find((m) => m.name === "No. 1")!;
    expect(no1.bearingName).toMatch(/^[NESW]/);
    expect(no1.relative).toMatch(/bow|beam|quarter|ahead|astern/);
    expect(no1.rangeCables).toBeGreaterThan(10);
    expect(no1).not.toHaveProperty("x");
    expect(v.marks.map((m) => m.name)).toContain("the mark boat");
  });

  it("knows the trial, the next thing to sail for, and the par", () => {
    const v = perceive(trial());
    expect(v.trial).toMatchObject({ title: "Windward and leeward", next: { what: "start" }, elapsed: null, penalties: 0, par: 80 * 60 + 30, limit: 9000 });
  });

  it("the status line names what to sail for next", () => {
    expect(statusLine(perceive(trial()))).toMatch(/next: the start line/);
    const w = trial();
    w.exercise!.progress.started = true;
    w.exercise!.progress.startT = 0;
    expect(statusLine(perceive(w))).toMatch(/next: the gate, \w/);
  });
});

describe("the officers' words for a trial", () => {
  const w = trial();
  const say = (type: string, data: Record<string, unknown> = {}) => describeEvent({ t: 600, type, significance: 2, data } as GameEvent, w);

  it("reports the start, each mark, the gate and the finish against par", () => {
    expect(say("StartCrossed")).toMatch(/across the line/i);
    expect(say("MarkRounded", { mark: "1", elapsed: 18 * 60 + 30 })).toBe("Master: No. 1 rounded, sir: 18 minutes 30 seconds.");
    expect(say("GatePassed", { elapsed: 31 * 60 + 5 })).toMatch(/gate.*31 minutes 5 seconds/);
    expect(say("Finished", { elapsed: 78 * 60, penalties: 900, total: 93 * 60, withinLimit: true })).toBe(
      "Master: Finished, sir! 1 hour 18 minutes, and 15 minutes for touching marks: 1 hour 33 minutes, inside the 2½ hours allowed. That's thirteen minutes over my own time.");
    expect(say("Finished", { elapsed: 160 * 60, penalties: 0, total: 160 * 60, withinLimit: false })).toBe(
      "Master: Finished, sir: 2 hours 40 minutes, outside the 2½ hours allowed. That's 1 hour 20 minutes over my own time.");
  });

  it("the master's remarks set her time against his own", () => {
    expect(say("Finished", { elapsed: 77 * 60, penalties: 0, total: 77 * 60, withinLimit: true })).toMatch(/That's four minutes inside my own time\.$/);
    expect(say("Finished", { elapsed: 80 * 60 + 40, penalties: 0, total: 80 * 60 + 40, withinLimit: true })).toMatch(/That's my own time, to the minute\.$/);
    const unworked = trial();
    unworked.exercise!.par = null;
    unworked.exercise!.limit = null;
    expect(describeEvent({ t: 600, type: "Finished", significance: 3, data: { elapsed: 600, penalties: 0, total: 600 } } as GameEvent, unworked)).toBe("Master: Finished, sir! 10 minutes.");
  });

  it("warns of a mark left on the wrong side, and of a finish crossed too soon", () => {
    expect(say("WrongSide", { mark: "1", side: "larboard" })).toMatch(/wrong side.*No\. 1.*larboard/);
    expect(say("FinishEarly", { next: "1" })).toMatch(/No\. 1 is still to round/);
    expect(say("PenaltyTaken", { object: "pin", seconds: 900 })).toBe("Master: Fifteen minutes added for touching the pin buoy, sir.");
    expect(say("TimeExpired")).toBe("Master: The time allowed is run out, sir: 2½ hours.");
  });
});
