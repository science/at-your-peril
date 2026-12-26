/** The protractor, and the two ends of the rule, on the chart table (the user's UAT, 2026-12-26): the pure part (tools/deck/src/protractor.ts, chart.ts). */
import { describe, expect, it } from "vitest";
import { endWords, positionOrder, positionWords, pressAction, ruleWords } from "../../tools/deck/src/chart.ts";
import { anglesAt, crossingOf, crossings, lineAt } from "../../tools/deck/src/protractor.ts";

const p = (px: number, py: number) => ({ px, py });

describe("the rule's two ends", () => {
  it("each is named by the way it lies from the other", () => {
    expect(endWords(45)).toEqual({ from: "SW, 225°", to: "NE, 045°" });
    expect(endWords(320.6)).toEqual({ from: "SE ½ S, 141°", to: "NW ½ N, 321°" });
  });
  it("begun on a mark, it says what the mark bears from the pointer; begun on open paper, the way back", () => {
    expect(ruleWords({ bearing: 45, miles: 1.4 }, "the lone tree")).toEqual(["NE, 045°, 1.4 miles", "From here the lone tree bears SW, 225°"]);
    expect(ruleWords({ bearing: 45, miles: 1.4 }, null)).toEqual(["NE, 045°, 1.4 miles", "Back: SW, 225°"]);
  });
  it("a mark's place is written ten times finer than a fix", () => {
    const at = { lat: 48.6537, lon: -2.4741 }, none = { dLat: 0, dLon: 0 };
    expect(positionOrder(at, none)).toBe("our position is 48°39.2'N 2°28.4'W");
    expect(positionWords(at, none)).toBe("48°39.22'N 2°28.45'W");
  });
});

describe("the protractor", () => {
  it("measures on a click, and the shift key still rules", () => {
    expect(pressAction(0, "protractor", false)).toBe("angle");
    expect(pressAction(0, "protractor", true)).toBe("rule");
    expect(pressAction(2, "protractor", false)).toBe("pan");
    expect(pressAction(0, "mark", false)).toBe("mark");
  });
  it("two lines cross where they cross, on them or produced, and lines the same way never", () => {
    expect(crossingOf([0, 0, 10, 10], [0, 10, 10, 0])).toEqual({ px: 5, py: 5, on: true });
    expect(crossingOf([0, 0, 1, 1], [0, 10, 1, 9])).toEqual({ px: 5, py: 5, on: false });
    expect(crossingOf([0, 0, 10, 0], [0, 5, 10, 5])).toBeNull();
  });
  it("gives all four angles, opposite ones alike, with the way each opens", () => {
    // Up the sheet, and to the north-east: 45, 135, 45, 135.
    const a = anglesAt([0, 100, 0, -100], [-100, 100, 100, -100]);
    expect(a.map((x) => Math.round(x.deg))).toEqual([45, 135, 45, 135]);
    expect(a.map((x) => Math.round(x.towards))).toEqual([23, 113, 203, 293]);
    expect(a.reduce((n, x) => n + x.deg, 0)).toBeCloseTo(360);
    expect(Math.round(anglesAt([0, 0, 10, 0], [0, 0, 0, 10])[0]!.deg)).toBe(90);
  });
  it("takes the line nearest the pointer, one piece of a track and not the whole", () => {
    const things = [{ kind: "leg", id: "1", segs: [[0, 0, 100, 0]] }, { kind: "pencil", id: "7", segs: [[0, 50, 100, 50], [100, 50, 100, 150]] }] as const;
    expect(lineAt(things, p(50, 4), 12)).toEqual({ key: "leg:1:0", seg: [0, 0, 100, 0] });
    expect(lineAt(things, p(96, 120), 12)!.key).toBe("pencil:7:1");
    expect(lineAt(things, p(50, 25), 12)).toBeNull();
  });
  it("finds where his lines cross, only where both are drawn", () => {
    expect(crossings([[0, 0, 10, 10], [0, 10, 10, 0], [100, 0, 100, 10]])).toEqual([{ px: 5, py: 5 }]);
  });
});
