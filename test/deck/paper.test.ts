/** The long readings taken out of the officers' words, each with a line in its place (docs/design/all-on-the-page.md, P2). */
import { describe, expect, it } from "vitest";
import { helpFor } from "../../src/cli/help.ts";
import { asks, asRead, between, laidOut, pictureOf, pictureRoom, waits, withoutPapers, withoutPrompt, withoutTyped } from "../../tools/deck/src/paper.ts";

describe("words that a button on the paper says already", () => {
  const leave = { buttons: [{ words: "Leave the level", line: "quit" }] };
  it("he is not told to type what the button does", () => {
    expect(withoutTyped("(The night is over: the passengers are ashore. Quit to leave it.)", leave)).toBe("(The night is over: the passengers are ashore.)");
    expect(withoutTyped("(The night is over: the landing is left for tomorrow. Quit to leave it, and begin the level again to try it on the next.)", leave)).toBe("(The night is over: the landing is left for tomorrow. Begin the level again to try it on the next.)");
  });
  it("and with no such button the line stands", () => { expect(withoutTyped("(It is over. Quit to leave it.)", {})).toBe("(It is over. Quit to leave it.)"); });
});

describe("the officers' words without the long readings", () => {
  it("puts a line with its title where a reading was, and keeps what is said about it", () => {
    const lines = ["> help sweeps", helpFor("sweeps"), "Master: Aye, sir."];
    const { entries, papers } = withoutPapers(lines, ["captain", "ship-reply", "officer"], [{ at: 1, n: 1, title: "Help: sweeps", open: true, topics: ["sails"] }]);
    expect(entries.map((e) => [e.text, e.kind])).toEqual([["> help sweeps", "captain"], ["Help: sweeps", "ship-reply"], ["Master: Aye, sir.", "officer"]]);
    expect(entries[1]!.paper).toBe(papers[0]!.paper);
    expect(papers).toMatchObject([{ open: true, paper: { title: "Help: sweeps", lines: [helpFor("sweeps")], topics: ["sails"] } }]);
  });

  it("a short one is said in the words too; without any, the lines are as they were", () => {
    const said = ["(The night is over: the passengers are ashore.)"];
    const { entries, papers } = withoutPapers(said, undefined, [{ at: 0, n: 1, title: "The night is over", open: true }]);
    expect(entries).toEqual([{ text: said[0] }]);
    expect(papers).toHaveLength(1);
    expect(withoutPapers(["a", "b"], undefined).entries).toEqual([{ text: "a" }, { text: "b" }]);
  });

  it("a short one with buttons is said without what they do, and opens it again: put away, it was the only way on (the newcomer's mission 2)", () => {
    const said = ["Master: Aye aye, sir.", "(The night is over: the passengers are ashore. Quit to leave it.)"];
    const { entries, papers } = withoutPapers(said, ["officer", "notice"], [{ at: 1, n: 1, title: "The night is over", open: true, buttons: [{ words: "Leave the level", line: "quit" }] }]);
    expect(entries).toEqual([{ text: said[0], kind: "officer" }, { text: "(The night is over: the passengers are ashore.)", kind: "notice", paper: papers[0]!.paper }]);
  });

  it("one with no title of its own goes by what it asks, and not by \"Your career\" each time", () => {
    const lines = ["You put it away.", "What do you do with it?", "1. Keep it.", "2. Burn it.", "3. Answer it.", "(Choose 1 to 3; papers to read your papers.)"];
    const told = (l: string[]) => withoutPapers(l, undefined, [{ at: 0, n: l.length, title: "Your career", choose: "" }]).entries.map((e) => e.text);
    expect(told(lines)).toEqual(["What do you do with it?"]);
    expect(told([...lines.slice(2), "4. Ask him."])).toEqual(["Your career"]);
  });

  it("where the save lies on the disk is the terminal's to tell, and not the page's", () => {
    const said = ["Career: /home/x/saves/hale.career.json (the night is written to it when it ends; --no-save keeps none)", "Progress: /home/x/saves/captain.levels.json (the menu marks the trial done once accomplished; --no-save keeps none)",
      "Career: /home/x/saves/hale.career.json has gone past this day, so it is played for practice: nothing is written to the career.", "Aim: Close the cove."];
    expect(withoutPapers(said, undefined).entries.map((e) => e.text).filter((t) => t)).toEqual(["Your career has gone past this day, so it is played for practice: nothing is written to the career.", "Aim: Close the cove."]);
  });

  it("knows a paper told between levels, which waits for its answer", () => {
    expect(between({ title: "The levels", lines: [], choose: "" })).toBe(true);
    expect(between({ title: "Sailing directions", lines: [], choose: "directions " })).toBe(false);
    expect(between(null)).toBe(false);
  });
});

describe("a paper told between levels, as it is laid", () => {
  const p = (lines: string[], more = {}) => ({ title: "MONT ORGUEIL", choose: "", lines, ...more });
  it("what came of the last choice stands above the next heading, and not under it", () => {
    const l = laidOut(p(["You see them into the boat.", "", "MONT ORGUEIL (Gorey, Jersey, December 1796)", "", "He receives you.", "1. All of it.", "(Choose 1 to 3; papers to read your papers.)"], { buttons: [{ words: "Your papers", line: "papers" }] }));
    expect(l.before.map((b) => b.text)).toEqual(["You see them into the boat."]);
    expect(l.head).toBe("MONT ORGUEIL (Gorey, Jersey, December 1796)");
    expect(l.blocks.map((b) => b.text)).toEqual(["He receives you.", "All of it."]);
  });
  it("a level's last line said after its letter, on a paper of its own with the button, is without the words too, and brings that paper back", () => {
    const letter = ["Sir,", ...Array.from({ length: 20 }, (_, i) => `The ${i + 1}th thing that was done that day, told at length.`)], last = "(The level is over: the day is done. Quit to leave it.)";
    const { entries } = withoutPapers([...letter, "", last], undefined, [{ title: "The day is done", at: 0, n: letter.length, open: true, buttons: [{ words: "Leave the level", line: "quit" }] }]);
    expect(entries.at(-1)!.text).toBe("(The level is over: the day is done.)");
    expect(entries.at(-1)!.paper?.title).toBe("The day is done");
    expect(withoutPapers([last], undefined, []).entries[0]!.text).toBe(last);
  });
  it("help is without the page of the guide that it names, which nobody can open from there", () => {
    expect(laidOut({ title: "Help: service", lines: ["Stand in.", "", "More: docs/player/landing.md"] }).blocks.map((b) => b.text)).toEqual(["Stand in."]);
  });
  it("a heading that comes first, or none, is as it was", () => {
    expect(laidOut(p(["MONT ORGUEIL", "", "He receives you."]))).toMatchObject({ before: [], head: "MONT ORGUEIL", blocks: [{ text: "He receives you." }] });
    expect(laidOut({ title: "Your career", choose: "", lines: ["He receives you."] })).toMatchObject({ before: [], head: "Your career", blocks: [{ text: "He receives you." }] });
  });
  it("in what is read aboard, a title told again within it is left out, and nothing is put above it", () => {
    expect(laidOut({ title: "THE CHART", lines: ["Above it.", "", "THE CHART", "", "Under it."] })).toMatchObject({ before: [], head: "THE CHART", blocks: [{ text: "Above it." }, { text: "Under it." }] });
  });
  it("is without the terminal's prompt, but keeps what no button says", () => {
    expect(withoutPrompt("(Choose 1 to 3; papers to read your papers.)")).toBe("");
    expect(withoutPrompt("(Enter to go on; papers to read your papers.)")).toBe("");
    expect(withoutPrompt("(Enter for the next page; skip to go to sea; papers to read your papers.)")).toBe("");
    expect(withoutPrompt("(Choose 1, 2 or 3; papers to read your papers. Your own words need a key for Jev: help letter.)")).toBe("(Your own words need a key for Jev: help letter.)");
    expect(withoutPrompt("(Choose 1 to 4, or another place by its name.)")).toBe("(Choose 1 to 4, or another place by its name.)");
    expect(withoutPrompt("(A pause.)")).toBe("(A pause.)");
  });
  it("waits for its answer: it cannot be put away with nothing under it", () => {
    expect(waits(p([]))).toBe(true);
    expect(waits(p([], { on: { words: "Go on deck", act: () => {} } }))).toBe(false);
    expect(waits({ title: "Help", lines: [] })).toBe(false);
    expect(waits(null)).toBe(false);
  });
  it("taken up again from the words when the game has gone on, it asks nothing: a number pressed on it would answer another question", () => {
    const asked = p(["What do you do?", "1. Keep it.", "2. Burn it."], { buttons: [{ words: "Your papers", line: "papers" }] }), over = { title: "The night is over", lines: ["Over."], buttons: [{ words: "Leave the level", line: "quit" }] };
    expect([asked, over, { title: "Help", lines: [] }].map(asks)).toEqual([true, true, false]);
    for (const x of [asked, over]) { expect(asks(asRead(x))).toBe(false); expect(waits(asRead(x))).toBe(false); expect(asRead(x).lines).toEqual(x.lines); }
  });
});

describe("a picture at the head of a paper (docs/design/night-pictures.md, \"Where they are shown\")", () => {
  const said = [{ at: 0, n: 1, title: "M. de Kergoat", open: true as const, shows: "kergoat-news" }], lines = ["We are a hundred and eighty now, and a hundred and twenty of us are hurt or sick."];
  it("goes with its reading out of the words, and stays when it is only read again", () => {
    const { paper } = withoutPapers(lines, undefined, said).papers[0]!;
    expect(paper.shows).toBe("kergoat-news"); expect(asRead(paper).shows).toBe("kergoat-news"); expect(pictureOf(paper)).toBe("/scene/stills/kergoat-news.webp");
  });
  it("is nothing where none is named, or what is named is no picture's name", () => { expect(pictureOf({})).toBeNull(); expect(pictureOf({ shows: "../../saves/hale" })).toBeNull(); });
});

describe("somebody speaks to him on it, and waits for his answer (M. de Kergoat; docs/design/the-wounded-first.md)", () => {
  it("the picture gives way to the words till all of them are seen, and is left out where there is too little room for one", () => {
    expect(pictureRoom(270, 0)).toBe(270); expect(pictureRoom(270, -5)).toBe(270); expect(pictureRoom(270, 90)).toBe(180); expect(pictureRoom(270, 200)).toBe(0);
  });
  it("what one person says has not the hour before it, which the log has; a list of things told keeps theirs", () => {
    expect(laidOut({ title: "M. de Kergoat", lines: ["[16:50] He comes up the side alone."] }).blocks).toMatchObject([{ text: "He comes up the side alone." }]);
    expect(laidOut({ title: "Reports", lines: ["[16:50] The light's going, sir.", "[16:52] Brought up, sir."] }).blocks.map((b) => b.text).join(" ")).toMatch(/16:50/);
  });
});
