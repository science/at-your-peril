import { describe, expect, it } from "vitest";
import { normalise, numberWords } from "../../src/command/normalise.ts";

describe("number words", () => {
  it.each([
    ["three three zero", "330"],
    ["three three oh", "330"],
    ["zero four five", "045"],
    ["oh four five", "045"],
    ["one eight zero", "180"],
    ["three hundred and thirty", "330"],
    ["three hundred thirty", "330"],
    ["three thirty", "330"],
    ["forty five", "45"],
    ["ten", "10"],
    ["twenty", "20"],
    ["five miles", "5 miles"],
    ["two and a half miles", "2.5 miles"],
    ["round number three", "round number 3"],
  ])("%s → %s", (words, want) => {
    expect(numberWords(words)).toBe(want);
  });

  it("leaves a lone 'oh' and the article alone", () => {
    expect(numberWords("oh very well")).toBe("oh very well");
    expect(numberWords("a point to larboard")).toBe("a point to larboard");
  });
});

describe("normalise", () => {
  it.each([
    ["Master, lay her on 330 if you please", "lay her on 330", "master"],
    ["nor'nor'west, Mr Hale", "north north west", undefined],
    ["Helmsman, steer 330", "steer 330", "helmsman"],
    ["Quartermaster, forty-five degrees", "45 degrees", "helmsman"],
    ["Master, head to course NNE, thank you", "head to course nne", "master"],
    ["course three-three-oh", "course 330", undefined],
    ["steer 330°", "steer 330 degrees", undefined],
    ["steer N.N.W.", "steer nnw", undefined],
    ["steer S.W. by W.", "steer sw by w", undefined],
    ["course SWbW", "course sw by w", undefined],
    ["steer nbe", "steer n by e", undefined],
    ["I'll have her on nor'-nor'-east", "i'll have her on north north east", undefined],
    ["course west-sou'west", "course west south west", undefined],
    ["course NW by N 1/4 N", "course nw by n ¼ n", undefined],
    ["E by S 1/2 S", "e by s ½ s", undefined],
    ["round No. 1 to larboard", "round no 1 to larboard", undefined],
    ["round No.1 to larboard", "round no 1 to larboard", undefined],
    ["beat to S 2.5", "beat to s 2.5", undefined],
    ["tack, then make for No. 1", "tack then make for no 1", undefined],
    ["very well, steady as you go", "steady as you go", undefined],
    ["very well", "", undefined],
    ["what's our heading?", "what's our heading", undefined],
    ["double-reefed topsails and t'gallants", "double reefed topsails and t'gallants", undefined],
    ["10° to port", "10 degrees to port", undefined],
    ["Set stuns'ls", "set studding sails", undefined],
    ["stunsails alow and aloft", "studding sails alow and aloft", undefined],
    ["set the studdingsails", "set the studding sails", undefined],
    ["stu'n'sails", "studding sails", undefined],
    // T90: a refusal before an order is the order ("No, heave to" to the master's question).
    ["no, heave to", "heave to", undefined],
    // A playtest, 2026-12-26: a yes said before the order, and a landsman's tide.
    ["yes, make for the cove", "make for the cove", undefined],
    ["when is high tide?", "when is high water", undefined],
    ["No, sir, steer south-west", "steer south west", undefined],
    ["No. Master, heave to", "heave to", "master"],
    ["no more sail", "no more sail", undefined],
    ["No. 1", "no 1", undefined], // a buoy's name, not a refusal
  ])("%s", (line, text, to) => {
    expect(normalise(line)).toEqual({ text, to });
  });
});
