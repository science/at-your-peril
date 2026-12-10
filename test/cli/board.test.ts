/** The working-up board in the REPL: the board, beginning and giving up a trial, and the orders. */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createBoard } from "../../src/exercise/board.ts";
import { newProgress, progressAfter } from "../../src/exercise/progress.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { GameEvent } from "../../src/orders/world.ts";

const session = () => createSession(createBoard(1, { par: false }));

describe("the working-up board in the REPL", () => {
  it("is a scenario", () => {
    expect(SCENARIOS["working-up"]!.describe).toMatch(/working up/i);
  });

  it("board lists every exercise with its bearing and distance, none done", () => {
    const out = execute(session(), "board").join("\n");
    expect(out).toMatch(/^Working up, day 1\. Wind NE, force 4\./);
    for (const t of ["Windward and leeward", "Out and back", "The triangle", "The narrows", "Bring to by the mark boat"]) {
      expect(out).toMatch(new RegExp(`\\[ \\] ${t}: (a|\\w+) (miles?|cables?)( and a half)? [NESW]+`));
    }
  });

  it("begin lays out a trial; course shows it; abandon gives it up, and the board says so", () => {
    const s = session();
    expect(execute(s, "begin the narrows")).toEqual(["First lieutenant: Very good, sir: the narrows. The clock starts as she crosses the start line."]);
    expect(execute(s, "course").join("\n")).toMatch(/^The narrows\./);
    s.clock.world.exercise!.progress.started = true;
    s.clock.world.exercise!.progress.startT = s.clock.world.t;
    expect(execute(s, "begin the triangle")).toEqual(["First lieutenant: We're in the middle of the narrows, sir. Shall we give it up first?"]);
    expect(execute(s, "abandon")).toEqual(["First lieutenant: Very good, sir. We give up the narrows."]);
    expect(execute(s, "abandon")).toEqual(["First lieutenant: We have no exercise in hand, sir."]);
    expect(execute(s, "board").join("\n")).toMatch(/\[ \] The narrows: .* today: given up/);
  });

  it("begin bring to: like every exercise, its clock starts as she crosses its start line", () => {
    const s = session();
    expect(execute(s, "begin bring to")).toEqual(["First lieutenant: Very good, sir: bring to by the mark boat. The clock starts as she crosses the start line."]);
  });

  it("board and the orders mark what was accomplished on an earlier day, with its best", () => {
    const progress = progressAfter(newProgress("Apollo"), 1, 45, [
      { trial: "narrows", title: "The narrows", accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: 2800, limit: 5400, splits: [] },
    ]);
    const s = createSession(createBoard(1, { par: false, progress }));
    const out = execute(s, "board").join("\n");
    expect(out).toMatch(/^Working up, day 2\./);
    expect(out).toMatch(/\[x\] The narrows: .*, best: creditable \(50 minutes, day 1\)/);
    expect(out).toMatch(/\[ \] The triangle: /);
    expect(execute(s, "orders").join("\n")).toMatch(/4\. The narrows, .*\(Performed to my satisfaction\.\)/);
  });

  it("begin something not in the orders", () => {
    expect(execute(session(), "begin the moon")).toEqual(["First lieutenant: There's no such exercise in our orders, sir. Type board for the list."]);
  });

  it("orders gives the Port Admiral's orders for the whole board, or for the trial in hand", () => {
    const s = session();
    const all = execute(s, "orders").join("\n");
    expect(all).toMatch(/^By the Port Admiral at Plymouth\./);
    expect(all).toMatch(/in such order as you think fit/);
    expect(all).toMatch(/1\. Windward and leeward, its start .* of the rendezvous:/);
    expect(all).toMatch(/5\. Bring to by the mark boat/);
    expect(all).toMatch(/at your peril\.$/);
    execute(s, "begin the narrows");
    expect(execute(s, "orders").join("\n")).toMatch(/The narrows/);
  });

  it("an officer names another station's buoy by its station", () => {
    const w = createBoard(1, { par: false });
    const line = describeEvent({ t: 1, type: "ContactStarted", significance: 2, data: { object: "narrows/1", part: "bow", side: "larboard" } } as GameEvent, w);
    expect(line).toBe("Officer of the watch: We've struck No. 1 at the narrows station with the larboard bow, sir.");
  });
});
