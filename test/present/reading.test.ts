/** A long reading set on paper (docs/design/all-on-the-page.md, P2): the terminal's lines made paragraphs, columns and choices, with no word lost. */
import { describe, expect, it } from "vitest";
import { HELP_TOPICS, helpIndex } from "../../src/cli/help.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { introPages } from "../../src/exercise/intro.ts";
import { papers } from "../../src/exercise/papers.ts";
import { blocksOf, folds, placeIn, type Block } from "../../src/present/reading.ts";

const words = (s: string) => s.replace(/·/g, " ").split(/\s+/).filter(Boolean);
const wordsOf = (b: Block) => words(b.kind === "row" ? `${b.term} ${b.text}` : b.kind === "choice" ? `${b.n}. ${b.text}` : b.text);

describe("a reading set on paper", () => {
  it("joins the lines that the terminal's edge broke, and keeps the paragraphs", () => {
    expect(blocksOf([
      "The first lieutenant says what surf to expect when you give the order. A swell goes down through",
      "the night in a light wind.",
      "",
      "On the beach a passenger takes three minutes.",
    ])).toEqual([
      { kind: "para", text: "The first lieutenant says what surf to expect when you give the order. A swell goes down through the night in a light wind." },
      { kind: "para", text: "On the beach a passenger takes three minutes." },
    ]);
  });

  it("sets what is to be typed beside what is said of it, its later lines with it", () => {
    expect(blocksOf([
      "LANDING PEOPLE ON A BEACH", "", "Hoist out a boat first.",
      "  take off the shore party          (or bring off the party): she goes in",
      "                                    and waits on the beach",
      "  recall the boat                   she comes back",
    ])).toEqual([
      { kind: "head", text: "LANDING PEOPLE ON A BEACH" },
      { kind: "para", text: "Hoist out a boat first." },
      { kind: "row", term: "take off the shore party", text: "(or bring off the party): she goes in and waits on the beach" },
      { kind: "row", term: "recall the boat", text: "she comes back" },
    ]);
  });

  it("a page's heading with its place among the pages is one heading", () => {
    expect(blocksOf(["THE COMMISSION   (1 of 4)", "", "By the Commissioners."])[0]).toEqual({ kind: "head", text: "THE COMMISSION (1 of 4)" });
  });

  it("a heading with the day or the place after it is one heading, and not a row", () => {
    for (const h of ["THE MORNING OF THURSDAY 1 DECEMBER 1796  (day 2 of 6)", "THE COUNCIL  (The cabin, Gorey roads, 27 November)"]) expect(blocksOf(["", h, "", "Master: Aye."])[0]).toEqual({ kind: "head", text: h.replace("  ", " ") });
  });

  it("knows a topic at the head of its row, however long its name", () => {
    expect(blocksOf(["  prize-signals flag signals to our prizes"], ["prize-signals"])).toEqual([{ kind: "row", term: "prize-signals", text: "flag signals to our prizes" }]);
  });

  it("a thing whose later lines are set in under it is ended by the next at its own margin, however full its last line (the papers, 2026-12-30)", () => {
    expect(blocksOf([
      "THE PEOPLE YOU KNOW",
      "  Mr Robert Ashby, your first lieutenant until November 1796, and gone out to the Mediterranean",
      "    as a flag lieutenant: has no good word for you, and is not likely to have one again now.",
      "  Captain Philippe d'Auvergne, commanding the armed vessels at Jersey: speaks warmly of you.",
    ]).map((b) => b.kind)).toEqual(["head", "item", "item"]);
  });

  it("sets the numbered things apart, each whole", () => {
    expect(blocksOf(["What now?", "  1. Play it again.", "  2. Skip it: it will count as par (the par letter, and nothing better), and so on to", "     the next.", "", "(Choose 1 to 2.)"])).toEqual([
      { kind: "para", text: "What now?" },
      { kind: "choice", n: 1, text: "Play it again." },
      { kind: "choice", n: 2, text: "Skip it: it will count as par (the par letter, and nothing better), and so on to the next." },
      { kind: "para", text: "(Choose 1 to 2.)" },
    ]);
  });

  const TOPICS = HELP_TOPICS.map((t) => t.id);
  const LONG: [string, string[]][] = [
    ["help", helpIndex().split("\n")], ...HELP_TOPICS.map((t): [string, string[]] => [`help ${t.id}`, [t.body]]),
    ["his papers", papers(newCareer("Jack Morrow"))], ...introPages(newCareer("Jack Morrow")).map((p): [string, string[]] => [p.title, p.lines]),
  ];
  it.each(LONG)("%s: every word is there, in its order, and none of it left in the terminal's columns", (_name, lines) => {
    const blocks = blocksOf(lines, TOPICS);
    expect(blocks.flatMap(wordsOf)).toEqual(words(lines.join(" ")));
    for (const b of blocks) { expect(b.text).not.toMatch(/ {2}/); if (b.kind === "row") expect(b.term.length).toBeLessThan(80); }
  });

  it("every topic of the index is a row that begins with its name", () => {
    const terms = blocksOf([helpIndex()], TOPICS).flatMap((b) => (b.kind === "row" ? [b.term] : []));
    for (const id of TOPICS) expect(terms).toContain(id);
  });

  it("is put away out of the officers' words only when it is long, and found among the lines printed", () => {
    expect(folds(["(The level is over: the day is done. Quit to leave it.)"])).toBe(false);
    expect(folds([helpIndex()])).toBe(true);
    expect(placeIn(["a", "", "b", "c"], ["b", "c"])).toBe(2);
    expect(placeIn(["a", "b"], ["b", "c"])).toBeNull();
  });
});
