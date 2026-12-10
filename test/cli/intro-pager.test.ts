/**
 * The career's opening before a career level (the-first-command.md, K; src/cli/intro-pager.ts): the
 * name asked when no career is saved, the career begun and saved, and the pages read one at a time.
 */
import { describe, expect, it } from "vitest";
import { openPager, pagerLine } from "../../src/cli/intro-pager.ts";
import type { CareerStore } from "../../src/cli/saves.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";

function memory(start: Career | null = null): CareerStore & { saved: Career[] } {
  let kept = start;
  const saved: Career[] = [];
  return { where: "(memory)", saved, load: () => kept, save: (c) => { kept = c; saved.push(c); } };
}

describe("the career's opening", () => {
  it("with no career saved, asks the captain's name, begins the career with it, saves it, and shows the first page", () => {
    const store = memory();
    const { pager, lines } = openPager(store);
    expect(lines.join("\n")).toContain("Your name, sir");
    const r = pagerLine(pager, "  Thomas   Hale ");
    expect(store.saved).toHaveLength(1);
    expect(store.saved[0]!.name).toBe("Thomas Hale");
    expect(r.done).toBe(false);
    expect(r.lines.join("\n")).toContain("THE COMMISSION  (1 of 4)");
    expect(r.lines.join("\n")).toContain("Thomas Hale");
  });

  it("Enter at the name takes the default", () => {
    const store = memory();
    const { pager } = openPager(store);
    pagerLine(pager, "");
    expect(store.saved[0]!.name).toBe("James Darrow");
  });

  it("with a career saved, opens at its first page without asking", () => {
    const store = memory(newCareer("Thomas Hale"));
    const { lines } = openPager(store);
    expect(lines.join("\n")).toContain("The career of Thomas Hale, commander.");
    expect(lines.join("\n")).toContain("(1 of 4)");
    expect(store.saved).toHaveLength(0);
  });

  it("Enter turns the pages; after the last the level begins, and the last page ends on the lookout's hail", () => {
    const { pager } = openPager(memory(newCareer("Thomas Hale")));
    const seen: string[] = [];
    let r = pagerLine(pager, "");
    for (let i = 0; i < 10 && !r.done; i++) { seen.push(...r.lines); r = pagerLine(pager, ""); }
    expect(r.done).toBe(true);
    const text = seen.join("\n");
    expect(text).toContain("(4 of 4)");
    expect(text).toContain("A sail, sir!");
    expect(text).toContain("(Enter to go on deck.)");
  });

  it("skip goes straight to sea", () => {
    const { pager } = openPager(memory(newCareer("Thomas Hale")));
    expect(pagerLine(pager, "skip").done).toBe(true);
  });

  it("with no store (--no-save) the career is begun but kept nowhere", () => {
    const { pager } = openPager(null);
    const r = pagerLine(pager, "Thomas Hale");
    expect(r.lines.join("\n")).toContain("(1 of 4)");
  });
});
