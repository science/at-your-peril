/** The long readings taken out of the officers' words, each with a line in its place (docs/design/all-on-the-page.md, P2). */
import { describe, expect, it } from "vitest";
import { helpFor } from "../../src/cli/help.ts";
import { between, withoutPapers } from "../../tools/deck/src/paper.ts";

describe("the officers' words without the long readings", () => {
  it("puts a line with its title where a reading was, and keeps what is said about it", () => {
    const lines = ["> help sweeps", helpFor("sweeps"), "Master: Aye, sir."];
    const { entries, papers } = withoutPapers(lines, ["captain", "ship-reply", "officer"], [{ at: 1, n: 1, title: "Help: sweeps", open: true, topics: ["sails"] }]);
    expect(entries.map((e) => [e.text, e.kind])).toEqual([["> help sweeps", "captain"], ["Help: sweeps", "ship-reply"], ["Master: Aye, sir.", "officer"]]);
    expect(entries[1]!.paper).toBe(papers[0]!.paper);
    expect(papers).toMatchObject([{ open: true, paper: { title: "Help: sweeps", lines: [helpFor("sweeps")], topics: ["sails"] } }]);
  });

  it("a short one is said in the words too; without any, the lines are as they were", () => {
    const said = ["(The night is over: the passengers are ashore. Quit to leave it.)"];
    const { entries, papers } = withoutPapers(said, undefined, [{ at: 0, n: 1, title: "The night is over", open: true }]);
    expect(entries).toEqual([{ text: said[0] }]);
    expect(papers).toHaveLength(1);
    expect(withoutPapers(["a", "b"], undefined).entries).toEqual([{ text: "a" }, { text: "b" }]);
  });

  it("knows a paper told between levels, which waits for its answer", () => {
    expect(between({ title: "The levels", lines: [], choose: "" })).toBe(true);
    expect(between({ title: "Sailing directions", lines: [], choose: "directions " })).toBe(false);
    expect(between(null)).toBe(false);
  });
});
