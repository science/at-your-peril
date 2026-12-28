/** What is told between levels as a paper with its answers for buttons (docs/design/all-on-the-page.md, P2). */
import { describe, expect, it } from "vitest";
import { betweenPaper } from "../../src/cli/between.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { menuLines, newLevelRecord } from "../../src/cli/levels.ts";
import { openWeek } from "../../src/cli/week-flow.ts";
import { blocksOf } from "../../src/present/reading.ts";

const lines = (p: ReturnType<typeof betweenPaper>) => p?.buttons?.map((b) => b.line);

describe("what is told between levels", () => {
  it("the menu: each level a choice, his papers, and the way out", () => {
    const menu = menuLines(newLevelRecord(), null), p = betweenPaper(menu)!;
    expect(p).toMatchObject({ title: "The levels", choose: "" });
    expect(lines(p)).toEqual(["papers", "quit"]);
    expect(blocksOf(menu).filter((b) => b.kind === "choice").length).toBeGreaterThan(10);
  });

  it("a new career: his birth, his name, the pages one by one and the way to sea", () => {
    const o = openCareer(null);
    expect(betweenPaper(o.lines)).toMatchObject({ choose: "" });
    const name = betweenPaper(flowLine(o.flow, "1").lines)!;
    expect(name.buttons).toHaveLength(1);
    expect(name.buttons![0]!.line).toBe("");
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
});
