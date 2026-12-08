/**
 * The letters at the close of a day of working up (docs/design/working-up.md, model 4): the Port
 * Admiral's on what was done and what still wants doing, and the Admiralty's when every exercise
 * has been performed to his satisfaction.
 */
import { describe, expect, it } from "vitest";
import { createBoard, BOARD_STATIONS } from "../../src/exercise/board.ts";
import { admiraltyLetter, dayLetters, portAdmiralLetter } from "../../src/exercise/letters.ts";
import { newProgress, progressAfter } from "../../src/exercise/progress.ts";
import type { TaskResult } from "../../src/exercise/result.ts";
import type { World } from "../../src/orders/world.ts";
import { ours } from "../../src/orders/world.ts";

const result = (trial: string, over: Partial<TaskResult> = {}): TaskResult => ({
  trial, title: trial, accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000,
  touches: 0, par: 2800, limit: 5400, splits: [], ...over,
});
const board = (progress = newProgress("Apollo")) => createBoard(1, { par: false, progress });
const text = (paragraphs: string[]) => paragraphs.join("\n\n");
const allBut = (...left: string[]) =>
  progressAfter(newProgress("Apollo"), 1, 45, BOARD_STATIONS.filter((s) => !left.includes(s.trial)).map((s) => result(s.trial)));

/** The demo's first day: windward and leeward creditable; out and back touched No. 1 and ran out of time. */
function demoDay(): World {
  const w = board();
  w.board!.results.push(
    result("windward-leeward", { title: "Windward and leeward", elapsed: 4320, total: 4320, limit: 7200 }),
    result("out-and-back", { title: "Out and back", accomplished: false, grade: null, reason: "outside the time", elapsed: 7800, penalties: 900, total: 8700, touches: 1, limit: 7200 }),
  );
  return w;
}

describe("the Port Admiral's letter", () => {
  it("commends what was done, notes what was not, and names every exercise still wanting", () => {
    const l = portAdmiralLetter(demoDay());
    expect(l.from).toBe("the Port Admiral");
    expect(l.day).toBe(1);
    const t = text(l.paragraphs);
    expect(t).toMatch(/^Port Admiral's Office, Plymouth/);
    expect(t).toMatch(/windward and leeward[^.]*1 hour 12 minutes[^.]*inside the 2 hours allowed[^.]*creditable/i);
    expect(t).toMatch(/out and back[^.]*2 hours 25 minutes[^.]*a buoy touched[^.]*outside the 2 hours allowed/i);
    // Still wanting: everything but the windward and leeward.
    const wanting = t.slice(t.indexOf("before I can report"));
    expect(t).toMatch(/You will exercise your ship's company further at the out and back, the triangle, the narrows and bringing to by the mark boat before I can report her ready for sea\./);
    expect(wanting).not.toMatch(/windward/);
    expect(t).toMatch(/I am, Sir,/);
  });

  it("says why an exercise was not accomplished: a mark missed, given up, or the close of the day", () => {
    const w = board();
    w.board!.results.push(
      result("narrows", { accomplished: false, grade: null, reason: "mark missed", missed: "narrows/2", elapsed: null, total: null }),
      result("triangle", { accomplished: false, grade: null, reason: "abandoned", elapsed: null, total: null }),
      result("bring-to", { accomplished: false, grade: null, reason: "day ended", elapsed: null, total: null }),
    );
    const t = text(portAdmiralLetter(w).paragraphs);
    expect(t).toMatch(/narrows[^.]*No\. 2 was not passed as directed/i);
    expect(t).toMatch(/triangle was begun and given up/i);
    expect(t).toMatch(/bringing to by the mark boat was not completed before the close of the day/i);
  });

  it("notes buoys touched on passage and spars carried away", () => {
    const w = demoDay();
    w.board!.passage.push({ object: "narrows/1", t: 100 });
    ours(w).ship.sectionsLost["fore-topgallant"] = true;
    const t = text(portAdmiralLetter(w).paragraphs);
    expect(t).toMatch(/No\. 1 at the narrows station was touched on passage/);
    expect(t).toMatch(/fore topgallant mast carried away/);
  });

  it("notes sails split in the course of the day", () => {
    const w = demoDay();
    ours(w).ship.sails["main-topgallant"]!.split = true;
    ours(w).ship.sails["fore-topsail"]!.split = true;
    const t = text(portAdmiralLetter(w).paragraphs);
    expect(t).toMatch(/I note with concern the fore topsail and the main topgallant split/);
  });

  it("reports her ready for sea when nothing is left wanting, counting earlier days", () => {
    const w = board(allBut("triangle"));
    w.board!.results.push(result("triangle", { title: "The triangle", grade: "highly creditable" }));
    const t = text(portAdmiralLetter(w).paragraphs);
    expect(t).toMatch(/triangle[^.]*highly creditable/i);
    expect(t).toMatch(/ready for sea/);
    expect(t).not.toMatch(/exercise your ship's company further/);
  });
});

describe("the letters at the close of the day", () => {
  it("there are none when no exercise was attempted: the day does not count", () => {
    expect(dayLetters(board())).toEqual([]);
  });

  it("the Port Admiral writes after any exercise attempted", () => {
    const ls = dayLetters(demoDay());
    expect(ls.map((l) => l.from)).toEqual(["the Port Admiral"]);
  });

  it("the Admiralty writes when every exercise has been performed, directing her to the Channel Fleet", () => {
    const w = board(allBut("narrows"));
    w.board!.results.push(result("narrows"));
    const ls = dayLetters(w);
    expect(ls.map((l) => l.from)).toEqual(["the Port Admiral", "the Admiralty"]);
    const t = text(ls[1]!.paragraphs);
    expect(t).toMatch(/^Admiralty Office/);
    expect(t).toMatch(/Channel Fleet/);
    expect(t).toMatch(/Ushant/);
    expect(text(admiraltyLetter(w).paragraphs)).toBe(t);
  });

  it("the Admiralty does not write again once training is complete, nor while any exercise still wants", () => {
    const done = { ...allBut(), complete: true };
    const w = board(done);
    w.board!.results.push(result("narrows"));
    expect(dayLetters(w).map((l) => l.from)).toEqual(["the Port Admiral"]);
    const w2 = board(allBut("narrows", "triangle"));
    w2.board!.results.push(result("narrows"));
    expect(dayLetters(w2).map((l) => l.from)).toEqual(["the Port Admiral"]);
  });
});

describe("the letters between the parts of working up", () => {
  const PART1 = BOARD_STATIONS.filter((s) => s.part === 1).map((s) => s.trial);
  const only = (...trials: string[]) => progressAfter(newProgress("Apollo"), 1, 45, trials.map((t) => result(t)));

  it("the first part done, the Port Admiral sends her on to the second, boarding the hoy; the Admiralty does not write yet", () => {
    const w = board(only(...PART1.filter((t) => t !== "narrows")));
    w.board!.results.push(result("narrows"));
    const ls = dayLetters(w);
    expect(ls.map((l) => l.from)).toEqual(["the Port Admiral"]);
    const t = text(ls[0]!.paragraphs);
    expect(t).toMatch(/under sail/);
    expect(t).toMatch(/boarding the hoy/);
    expect(t).not.toMatch(/ready for sea/);
  });

  it("one exercise of the second part done, the other is still wanted: no letter from the Admiralty yet", () => {
    const w = board(only(...PART1));
    expect(w.board!.part).toBe(2);
    w.board!.results.push(result("hoy"));
    const ls = dayLetters(w);
    expect(ls.map((l) => l.from)).toEqual(["the Port Admiral"]);
    expect(text(ls[0]!.paragraphs)).toMatch(/You will exercise your ship's company further at following the cutter before I can report her ready for sea\./);
  });

  it("the second part done, the Port Admiral sends her on to the third, the great guns; the Admiralty does not write yet", () => {
    const w = board(only(...PART1));
    expect(w.board!.part).toBe(2);
    w.board!.results.push(result("hoy"), result("boat"));
    const ls = dayLetters(w);
    expect(ls.map((l) => l.from)).toEqual(["the Port Admiral"]);
    const t = text(ls[0]!.paragraphs);
    expect(t).toMatch(/the great guns at a mark and the sham fight/);
    expect(t).not.toMatch(/ready for sea/);
  });

  it("the third part done, she is ready for sea, and the Admiralty writes", () => {
    const w = board(only(...PART1, "hoy", "boat"));
    expect(w.board!.part).toBe(3);
    w.board!.results.push(result("great-guns"), result("sham-fight"));
    const ls = dayLetters(w);
    expect(ls.map((l) => l.from)).toEqual(["the Port Admiral", "the Admiralty"]);
    expect(text(ls[0]!.paragraphs)).toMatch(/ready for sea/);
  });

  it("a save made complete before the second part existed still sails it, and the Admiralty does not write twice", () => {
    const w = board({ ...only(...PART1), complete: true });
    expect(w.board!.part).toBe(2);
    w.board!.results.push(result("hoy"));
    expect(dayLetters(w).map((l) => l.from)).toEqual(["the Port Admiral"]);
  });
});

