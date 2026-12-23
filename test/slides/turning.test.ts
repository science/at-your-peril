import { describe, expect, it } from "vitest";
import { onto, quadToUnit } from "../../tools/slides/src/quad.ts";
import { answerLine, curly, inOrder, isAct, evened, leaves, type Leaf } from "../../tools/slides/src/turning.ts";

/** Each letter a tenth of a line. */
const fits = (most: number) => (ps: readonly string[]) => ps.reduce((n, p) => n + Math.ceil(p.length / 10), 0) <= most;
const words = (ls: Leaf[]) => ls.map((l) => l.join(" ")).join(" ");

describe("his words turned over a page at a time", () => {
  it("keeps on one page what one page will hold", () => expect(leaves(["one", "two"], fits(4))).toEqual([["one", "two"]]));
  it("turns the page between paragraphs where it can", () => expect(leaves(["a".repeat(30), "b".repeat(30)], fits(4))).toEqual([["a".repeat(30)], ["b".repeat(30)]]));
  it("breaks a paragraph too long for any page at the end of a sentence, and loses no word", () => {
    const long = "He sat down. He said nothing. He looked at the hat. It was his own hat.", ls = leaves([long], fits(4));
    expect(ls.length).toBeGreaterThan(1);
    expect(words(ls)).toBe(long);
    for (const l of ls.slice(0, -1)) expect(l.at(-1)).toMatch(/[.!?"]$/);
  });
  it("does not leave a quotation's closing mark behind", () => {
    const ls = leaves(["\"I had thought so, sir.\" He folds it. \"I had not thought I should mind.\""], fits(3));
    for (const l of ls) for (const p of l) expect((p.match(/"/g) ?? []).length % 2).toBe(0);
  });
  it("gives a sentence longer than the page a page of its own", () => expect(leaves(["x".repeat(90)], fits(4))).toEqual([["x".repeat(90)]]));
  it("has no page for nothing", () => expect(leaves([], fits(4))).toEqual([]));
});

describe("what is sent", () => {
  const choices = ["It was the truth.", "(Look out of the window.)"];
  it("sends a wording as it was given by its number", () => expect(answerLine("It was the truth.", choices)).toBe("1"));
  it("sends it by its number though he has left a space at the end", () => expect(answerLine("It was  the truth. ", choices)).toBe("1"));
  it("sends his own words whole, on one line", () => expect(answerLine("It was\nmine.", choices)).toBe("=It was mine."));
  it("sends no more than the server takes", () => expect(answerLine("a".repeat(2000), choices)).toHaveLength(1201));
  it("insists by sending the same words again as words", () => expect(answerLine("It was the truth.", choices, true)).toBe("=It was the truth."));
  it("knows an act from a wording", () => { expect(isAct(choices[1]!)).toBe(true); expect(isAct(choices[0]!)).toBe(false); });
});

describe("a sheet's place in a picture", () => {
  const quad: [number, number][] = [[0.1, 0.05], [0.6, 0.04], [0.62, 0.95], [0.09, 0.97]];
  it("takes each corner of the paper to the corner of the sheet", () => {
    const m = quadToUnit(quad);
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => { const [x, y] = onto(m, ...quad[i]!); expect(x).toBeCloseTo(u!, 6); expect(y).toBeCloseTo(v!, 6); });
  });
});

describe("the marks of speech", () => {
  it("opens at the beginning, after a space, a dash or a bracket, and closes everywhere else", () => {
    expect(curly('"No, sir," he says. "I believe that is all."')).toBe("“No, sir,” he says. “I believe that is all.”");
    expect(curly('("I did")')).toBe("(“I did”)");
    expect(curly('He stopped\u2014"Yes, sir."')).toBe("He stopped\u2014“Yes, sir.”");
  });
  it("turns every apostrophe one way, and opens a quotation within a quotation", () => {
    expect(curly("The sloop's guns, d'ye see")).toBe("The sloop’s guns, d’ye see");
    expect(curly("\"He said 'no', sir.\"")).toBe("“He said ‘no’, sir.”");
  });
  it("leaves what is curled already", () => expect(curly("“Yes,” he says, and it’s so.")).toBe("“Yes,” he says, and it’s so."));
});

describe("the order things are told in", () => {
  it("is the server's own, when it gives it", () => {
    const told = [{ who: "Mr Ashby", words: "a" }, { who: "", words: "b" }, { who: "Mr Ashby", words: "c" }];
    expect(inOrder({ beat: "money", lines: ["b"], said: ["a", "c"], told })).toEqual({ now: ["a", "b", "c"], after: [] });
  });
  it("is the room and then his words, when it does not; and at the end his words and then what came of it", () => {
    expect(inOrder({ beat: "letter", lines: ["room"], said: ["his"] })).toEqual({ now: ["room", "his"], after: [] });
    expect(inOrder({ beat: "done", lines: ["later"], said: ["goes"] })).toEqual({ now: ["goes"], after: ["later"] });
    expect(inOrder({ beat: "done", lines: ["later"] })).toEqual({ now: ["later"], after: [] });
    expect(inOrder({ beat: "done", lines: ["later"], said: ["goes"], told: [{ who: "Mr Ashby", words: "goes" }] })).toEqual({ now: ["goes"], after: ["later"] });
  });
});

describe("the last side of a letter", () => {
  /** Each part takes a line for each ten letters. */
  const long = (ps: readonly string[]) => ps.reduce((n, x) => n + Math.ceil(x.length / 10), 0);
  const para = (n: number, c: string) => c.repeat(n * 10);
  it("takes a paragraph or two from the side before it, when it has next to nothing on it", () => {
    const ss = [[para(1, "a"), para(4, "b"), para(4, "c"), para(4, "d")], [para(1, "e"), para(1, "f")]];
    expect(evened(ss, long, 14)).toEqual([[ss[0]![0], ss[0]![1], ss[0]![2]], [ss[0]![3], ...ss[1]!]]);
  });
  it("is left alone when it is full enough, or when there is only one", () => {
    const full = [[para(4, "a"), para(4, "b")], [para(6, "c")]];
    expect(evened(full, long, 14)).toEqual(full);
    expect(evened([[para(2, "a")]], long, 14)).toEqual([[para(2, "a")]]);
  });
  it("never puts on it more than it holds, nor leaves the side before it emptier than it is", () => {
    const ss = [[para(2, "a"), para(12, "b")], [para(3, "c")]];
    expect(evened(ss, long, 14)).toEqual(ss);
  });
});
