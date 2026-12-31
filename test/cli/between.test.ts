/** What is told between levels as a paper with its answers for buttons (docs/design/all-on-the-page.md, P2). */
import { describe, expect, it } from "vitest";
import { betweenPaper } from "../../src/cli/between.ts";
import { flowLine, openCareer, pictureNow } from "../../src/cli/career-flow.ts";
import { menuLines, menuSections, newLevelRecord, recordResult } from "../../src/cli/levels.ts";
import { openWeek } from "../../src/cli/week-flow.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { blocksOf } from "../../src/present/reading.ts";

const lines = (p: ReturnType<typeof betweenPaper>) => p?.buttons?.map((b) => b.line);

describe("what is told between levels", () => {
  it("the menu: each level a choice, his papers, and the way out", () => {
    const menu = menuLines(newLevelRecord(), null), p = betweenPaper(menu)!;
    expect(p).toMatchObject({ title: "The levels", choose: "" });
    expect(lines(p)).toEqual(["papers", "quit"]);
    expect(blocksOf(menu).filter((b) => b.kind === "choice").length).toBeGreaterThan(10);
  });

  it("the menu drawn: every level under its heading by its name, with what it is and what is done of it, and no more than the lines tell", () => {
    const rec = recordResult(newLevelRecord(), { trial: "narrows", accomplished: true, grade: "creditable", total: 725 } as unknown as Parameters<typeof recordResult>[1]);
    const menu = menuLines(rec, null), sections = menuSections(rec, null), all = sections.flatMap((s) => s.levels);
    expect(sections.map((s) => s.heading)).toEqual(["Free sailing", "Sea trials", "Working up", "The career"]);
    expect(all.map((l) => l.n)).toEqual(all.map((_, i) => i + 1));
    expect(all.find((l) => l.name === "The narrows")).toMatchObject({ done: true, how: expect.stringMatching(/^creditable \(/) });
    expect(all.find((l) => l.name === "The triangle")).toMatchObject({ done: false });
    expect(all.find((l) => l.name === "The landing")).toEqual({ n: 4, name: "The landing", about: "passengers put ashore by night, 1796" });
    for (const l of all) expect(menu.join("\n")).toContain(`${l.n}. ${l.done === undefined ? "" : l.done ? "[x] " : "[ ] "}${l.name}${l.about ? `: ${l.about}` : ""}${l.how ? (l.done ? `: ${l.how}` : ` (${l.how})`) : ""}`);
  });

  it("a new career: his birth, his name, the pages one by one and the way to sea", () => {
    const o = openCareer(null);
    expect(betweenPaper(o.lines)).toMatchObject({ choose: "" });
    const name = betweenPaper(flowLine(o.flow, "1").lines)!;
    expect(name.buttons).toBeUndefined();
    expect(name.field).toEqual({ words: "That is my name", label: "Your name", empty: "James Darrow" });
    const first = betweenPaper(flowLine(o.flow, "").lines)!;
    expect(first.title).toBe("THE COMMISSION");
    expect(lines(first)).toEqual(["", "skip", "papers"]);
    const his = betweenPaper(flowLine(o.flow, "papers").lines)!;
    expect(his.title).toBe("Your papers");
    expect(his.choose).toBeUndefined();
    flowLine(o.flow, ""); flowLine(o.flow, "");
    expect(lines(betweenPaper(flowLine(o.flow, "").lines))).toEqual([""]);
  });

  it("a morning of the week: the places, and the officers called", () => {
    const p = betweenPaper(openWeek(1).lines)!;
    expect(p.title).toMatch(/^THE MORNING OF .*NOVEMBER/);
    expect(p.choose).toBe("");
  });

  it("a word in brackets leaves the paper that lies there", () => {
    expect(betweenPaper(["(Choose 1 to 3.)"])).toBeUndefined();
    expect(betweenPaper([])).toBeUndefined();
    expect(betweenPaper(["There is no level \"x\". Type its number, or a name such as narrows."])).toBeUndefined();
  });

  it("a page of the career that has a picture has it on its own paper, and not on another that is told from it", () => {
    const c = newCareer("Thomas Hale"), store = { where: "", load: () => ({ ...c, path: ["service-close"] }), save: () => {} }, { flow, lines: first } = openCareer(store as never);
    expect(pictureNow(flow)).toEqual({ title: "GOREY ROADS", shows: "fetched-four" });
    expect(betweenPaper(first, pictureNow(flow))).toMatchObject({ title: "GOREY ROADS", shows: "fetched-four" });
    expect(betweenPaper(flowLine(flow, "papers").lines, pictureNow(flow))!.shows).toBeUndefined();
    expect(betweenPaper(flowLine(flow, "1").lines, pictureNow(flow))).toMatchObject({ title: "MONT ORGUEIL", shows: "dauvergne-weighing" });
    expect(pictureNow(openCareer(null).flow)).toBeNull();
  });
});
