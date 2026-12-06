/** The god view's board at the close of the day: the frame carries the day's letters (working-up.md, model 4). */
import { describe, expect, it } from "vitest";
import { createBoard, endDay } from "../../src/exercise/board.ts";
import { snapshot } from "../../src/inspect/frame.ts";

describe("the board frame at the close of the day", () => {
  it("carries whether the day has ended, and its letters", () => {
    const w = createBoard(1, { par: false });
    expect(snapshot(w).board).toMatchObject({ ended: false, letters: [] });
    w.board!.results.push({ trial: "narrows", title: "The narrows", accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: 2800, limit: 5400, splits: [] });
    endDay(w, "dismissed");
    const b = snapshot(w).board!;
    expect(b.ended).toBe(true);
    expect(b.letters!.map((l) => l.from)).toEqual(["the Port Admiral"]);
    expect(b.letters![0]!.paragraphs[0]).toMatch(/^Port Admiral's Office/);
  });
});
