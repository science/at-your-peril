import { describe, expect, it } from "vitest";
import { ENDS } from "../../src/exercise/talk-words.ts";
import { talkFrame } from "../../src/exercise/talk.ts";
import { everyPath } from "../exercise/talk-paths.ts";
import { ENDS as BY_NIGHT } from "../../src/exercise/inn-words.ts";
import { goingFrom } from "../../tools/scene/src/going.ts";

const state = (more: object) => ({ ship: "Pelican", letter: "named", ...more }) as never;

// Drawn in his chair, he must not sit there while he is told of as standing up: what he says comes first, then the dark, and then his going.
describe("where Mr Ashby's going begins in his last words", () => {
  for (const drank of [false, true]) for (const [end, first] of [["step", /^Mr Ashby takes Captain Pendarves/], ["stay", /gets up/], ["flag", /standing, and shakes your hand/], ["hurt", /^Mr Ashby gets up/]] as const) {
    it(`${end}, his wine ${drank ? "begun" : "not touched"}`, () => {
      const said = ["\"Yes, sir,\" he says.", ...ENDS[end].lines(state({ drank }))];
      const at = goingFrom(said);
      expect(at).toBeGreaterThan(0);
      expect(said[at]).toMatch(first);
      expect(said.slice(0, at).join(" ")).not.toMatch(/gets up|standing|at the door|stairs|his wine/i);
    });
  }
  it("is found at the end of every talk there is, after something he says", () => {
    const wrong = everyPath().map((p) => talkFrame(p.talk).said ?? []).filter((said) => !(goingFrom(said) > 0 && goingFrom(said) < said.length));
    expect(wrong.slice(0, 3)).toEqual([]);
  });
  it("in the talk on the night she is home (T242, P5) something is always told with him there; and all of it, when he is not told of as leaving", () => {
    const s = { ship: "Pelican", letter: "named", trust: 0 } as never, from = Object.fromEntries(Object.entries(BY_NIGHT).map(([k, e]) => [k, goingFrom(e.lines(s))]));
    expect(from).toEqual({ flag: 1, cool: 1, stay: 2, parts: 2, slips: 1 });
  });
  it("tells all of it at once when nobody goes", () => { expect(goingFrom(["\"I had better think, sir.\""])).toBe(1); });
});
