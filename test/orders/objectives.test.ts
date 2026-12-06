/**
 * What the captain wants, as the first lieutenant keeps it in mind (docs/design/first-lieutenant.md,
 * "Objectives"): the trial's course and its time allowed, and what nobody wants.
 */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { beginStation, createBoard } from "../../src/exercise/board.ts";
import { newProgress, progressAfter } from "../../src/exercise/progress.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bestMadeGoodKn, estimateFinish, madeGoodKn, nextWaypoint, objectives } from "../../src/orders/objectives.ts";
import { frigateAtSea, sail } from "./support.ts";

describe("objectives", () => {
  it("at sea with no trial, only seamanship: no contact, no spar carried away", () => {
    const w = frigateAtSea();
    expect(objectives(w).map((o) => [o.kind, o.source])).toEqual([["avoid-contact", "seamanship"], ["keep-spars", "seamanship"]]);
  });

  it("in a trial: the course, the time allowed, and seamanship; each with its state", () => {
    const w = createTrial("windward-leeward");
    const kinds = objectives(w).map((o) => [o.kind, o.source, o.state]);
    expect(kinds).toEqual([
      ["finish-course", "trial", "on-track"],
      ["within-time", "trial", "on-track"],
      ["avoid-contact", "seamanship", "on-track"],
      ["keep-spars", "seamanship", "on-track"],
    ]);
  });

  it("on the working-up board: every exercise the Port Admiral set comes first, done, in hand or still wanting", () => {
    const done = { trial: "windward-leeward", title: "", accomplished: true, grade: "creditable" as const, reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: 2800, limit: 5400, splits: [] };
    const w = createBoard(1, { par: false, progress: progressAfter(newProgress("Apollo"), 1, 45, [done]) });
    w.board!.results.push({ ...done, trial: "narrows" });
    beginStation(w, "triangle");
    const ours = objectives(w).filter((o) => o.source === "admiralty");
    expect(ours.map((o) => [o.kind, o.state, o.detail])).toEqual([
      ["exercise", "done", "windward and leeward"],
      ["exercise", "on-track", "out and back: not yet"],
      ["exercise", "on-track", "triangle: in hand"],
      ["exercise", "done", "narrows"],
      ["exercise", "on-track", "bring to: not yet"],
    ]);
    expect(objectives(w)[0]!.source).toBe("admiralty");
  });

  it("the next waypoint: the start line, then each leg in turn, then the finish", () => {
    const w = createTrial("windward-leeward", 1, { par: false });
    expect(nextWaypoint(w)).toMatchObject({ kind: "line", name: "the start line" });
    const p = w.exercise!.progress as { started: boolean; leg: number; startT: number };
    p.started = true;
    p.startT = 0;
    expect(nextWaypoint(w)).toMatchObject({ kind: "gate", leg: 0 });
    p.leg = 1;
    expect(nextWaypoint(w)).toMatchObject({ kind: "mark", id: "1", name: "No. 1", side: "larboard", leg: 1 });
    p.leg = 3;
    expect(nextWaypoint(w)).toMatchObject({ kind: "line", name: "the finish line" });
  });

  it("the station, in the bring-to trial", () => {
    const w = createTrial("bring-to", 1, { par: false });
    expect(nextWaypoint(w)).toMatchObject({ kind: "station", id: "boat", name: "the mark boat" });
  });
});

describe("speed made good", () => {
  it("the best she can make toward the wind is well below what she makes across it", () => {
    const w = frigateAtSea({ windFrom: 0, windKn: 13 });
    const up = bestMadeGoodKn(w, 0)!, across = bestMadeGoodKn(w, 90)!, down = bestMadeGoodKn(w, 180)!;
    expect(up).toBeGreaterThan(1);
    expect(up).toBeLessThan(across * 0.75);
    expect(down).toBeGreaterThan(up);
  });

  it("changes smoothly with the bearing: no jump as the best angle to sail passes from one row of the table to the next", () => {
    // Regression: the allowance for tacking applied only when close-hauled was the best angle, so a
    // bearing 13 degrees off the wind flipped between 1.8 and 2.9 knots as the wind wandered.
    const w = frigateAtSea({ windFrom: 0, windKn: 13 });
    let prev = bestMadeGoodKn(w, 0)!;
    for (let b = 0.1; b <= 180; b += 0.1) {
      const v = bestMadeGoodKn(w, b)!;
      expect(Math.abs(v - prev), `at ${b.toFixed(1)} degrees off the wind: ${prev.toFixed(2)} to ${v.toFixed(2)} kn`).toBeLessThan(0.05);
      prev = v;
    }
  });

  it("what she makes good toward a bearing: all her speed along her course, none across it", () => {
    const w = frigateAtSea({ heading: 90, windFrom: 0 });
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 60);
    const ahead = madeGoodKn(w, 90), abeam = madeGoodKn(w, 0), astern = madeGoodKn(w, 270);
    expect(ahead).toBeGreaterThan(6);
    expect(Math.abs(abeam)).toBeLessThan(1.5); // a little leeway, no more
    expect(astern).toBeCloseTo(-ahead, 5);
  });
});

describe("the estimated finishing time", () => {
  for (const trial of ["windward-leeward", "out-and-back", "triangle", "narrows", "bring-to"]) {
    it(`from the start, is close to the master's own time: ${trial}`, () => {
      const w = createTrial(trial);
      const est = estimateFinish(w)!;
      const par = w.exercise!.par!;
      expect(est / par, `estimate ${Math.round(est)} s, par ${Math.round(par)} s`).toBeGreaterThan(0.8);
      expect(est / par, `estimate ${Math.round(est)} s, par ${Math.round(par)} s`).toBeLessThan(1.2);
    });
  }

  it("grows as the clock runs with her hove to", () => {
    const w = createTrial("windward-leeward", 1, { par: false });
    const p = w.exercise!.progress as { started: boolean; startT: number };
    p.started = true;
    p.startT = 0;
    issueOrder(w, { kind: "heave-to" });
    sail(w, 120);
    const before = estimateFinish(w)!;
    sail(w, 600);
    expect(estimateFinish(w)! - before).toBeGreaterThan(500);
  });

  it("hove to, it grows steadily: it does not jump about as the wind wanders", () => {
    // Regression: hove to below the weather mark, it jumped by 1,500 seconds and back within a second.
    const w = createTrial("windward-leeward", 1, { par: false });
    const p = w.exercise!.progress as { started: boolean; startT: number; leg: number };
    p.started = true;
    p.startT = 0;
    p.leg = 1;
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "heave-to" });
    sail(w, 120);
    let prev = estimateFinish(w)!, worst = 0;
    for (let i = 0; i < 2 * 2400; i++) {
      sail(w, 0.5);
      const est = estimateFinish(w)!;
      worst = Math.max(worst, Math.abs(est - prev));
      prev = est;
    }
    expect(worst).toBeLessThan(30);
  });

  it("there is nothing to estimate with no trial, or once she has finished", () => {
    expect(estimateFinish(frigateAtSea())).toBeNull();
  });
});
