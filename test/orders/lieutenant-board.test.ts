/**
 * The first lieutenant on the working-up board (docs/design/working-up.md, model 4): when every
 * exercise the Port Admiral set has been performed he says so and proposes standing in for the
 * rendezvous; when an exercise is done and others remain, he names the nearest.
 */
import { describe, expect, it } from "vitest";
import { beginStation, createBoard, endDay, BOARD_STATIONS } from "../../src/exercise/board.ts";
import { newProgress, progressAfter, type Progress } from "../../src/exercise/progress.ts";
import type { TaskResult } from "../../src/exercise/result.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const result = (trial: string, over: Partial<TaskResult> = {}): TaskResult => ({
  trial, title: trial, accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000,
  touches: 0, par: 2800, limit: 5400, splits: [], ...over,
});
const allBut = (...left: string[]): Progress =>
  progressAfter(newProgress("Apollo"), 1, 45, BOARD_STATIONS.filter((s) => !left.includes(s.trial)).map((s) => result(s.trial)));
const board = (progress = newProgress("Apollo")) => createBoard(1, { par: false, progress });

/** Sail for `seconds`, collecting what is said. */
function sail(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end;) out.push(...stepWorld(w));
  return out;
}
const his = (kind: string) => (e: GameEvent) => (e.type === "Inquiry" || e.type === "Remark") && e.data?.kind === kind;

describe("every exercise performed", () => {
  it("the first lieutenant says so, and proposes standing in for the rendezvous", () => {
    const w = board(allBut("narrows"));
    w.board!.results.push(result("narrows"));
    const said = sail(w, 300).filter(his("board-done"));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ type: "Inquiry", data: { role: "first-lieutenant", proposal: { kind: "make-for", target: "rendezvous" } } });
    expect(describeEvent(said[0]!, w)).toBe("First lieutenant: That is every exercise the Port Admiral set us, sir. Shall we stand in for the rendezvous, sir?");
    // A sail order does not drop his question: it is about the day, not the sail.
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    sail(w, 120);
    expect(w.officers.inquiry?.kind).toBe("board-done");
    expect(answerInquiry(w, "yes")).toMatchObject({ kind: "make-for", target: "rendezvous" });
  });

  it("says nothing while an exercise is in hand, once the day has ended, or when working up was already complete", () => {
    const inHand = board(allBut("narrows"));
    inHand.board!.results.push(result("narrows"));
    beginStation(inHand, "triangle");
    inHand.exercise!.progress.started = true;
    inHand.exercise!.progress.startT = 0;
    expect(sail(inHand, 300).some(his("board-done"))).toBe(false);

    const ended = board(allBut("narrows"));
    ended.board!.results.push(result("narrows"));
    endDay(ended, "dismissed");
    expect(sail(ended, 300).some(his("board-done"))).toBe(false);

    const complete = board({ ...allBut(), complete: true });
    complete.board!.results.push(result("narrows"));
    expect(sail(complete, 300).some(his("board-done"))).toBe(false);
  });

  it("says nothing while exercises remain", () => {
    const w = board(allBut("narrows", "triangle"));
    w.board!.results.push(result("narrows"));
    expect(sail(w, 300).some(his("board-done"))).toBe(false);
  });
});

describe("the next station", () => {
  it("after an exercise, he names the nearest still wanting, not the one just sailed", () => {
    const w = board();
    w.board!.results.push(result("out-and-back"));
    const said = sail(w, 300).filter(his("next-station"));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ type: "Remark", data: { role: "first-lieutenant" } });
    const station = said[0]!.data!.facts as Record<string, string>;
    expect(station.station).not.toBe("out and back");
    expect(describeEvent(said[0]!, w)).toMatch(/^First lieutenant: The .+ station lies .+ (N|S|E|W)[^,]*, sir, if we mean to try it next\.$/);
  });

  it("is said once for each exercise done", () => {
    const w = board();
    w.board!.results.push(result("out-and-back"));
    expect(sail(w, 900).filter(his("next-station"))).toHaveLength(1);
    if (w.officers.inquiry) answerInquiry(w, "no"); // the master's question about sail, if he has asked one
    w.board!.results.push(result("triangle", { accomplished: false, grade: null, reason: "abandoned", elapsed: null, total: null }));
    expect(sail(w, 300).filter(his("next-station"))).toHaveLength(1);
  });

  it("is not said at the start of the day, nor once the day has ended", () => {
    expect(sail(board(), 300).some(his("next-station"))).toBe(false);
    const w = board();
    w.board!.results.push(result("out-and-back"));
    endDay(w, "dismissed");
    expect(sail(w, 300).some(his("next-station"))).toBe(false);
  });
});
