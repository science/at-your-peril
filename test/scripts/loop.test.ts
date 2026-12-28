/** Which tests the TDD loop runs (scripts/loop.ts): those added or changed since the work began, and no others. */
import { describe, expect, it } from "vitest";
import { addedLines, loopTests } from "../../scripts/loop.ts";

const FILE = [
  'import { expect, it, describe } from "vitest";', // 1
  "const helper = () => 1;", // 2
  'describe("tacking", () => {', // 3
  '  it("she comes round", () => {', // 4
  "    expect(helper()).toBe(1);", // 5
  "  });", // 6
  '  it.each([1, 2])("on tack %i", (n) => {', // 7
  "    expect(n).toBeGreaterThan(0);", // 8
  "  });", // 9
  '  test("she gathers way", () => { expect(helper()).toBe(1); });', // 10
  "});", // 11
].join("\n");

describe("the tests of the loop", () => {
  it("a table of cases over several lines is named by the line its cases end on, where vitest places it", () => {
    const table = ["it.each<[string, number]>([", '  ["a", 1],', '])("%s", (_, n) => {', "  expect(n).toBe(1);", "});"].join("\n");
    for (const l of [1, 2, 4]) expect(loopTests("x.test.ts", table, [l]).lines).toEqual([3]);
  });

  it("are those whose lines were added or changed, each named by the line it begins on", () => {
    expect(loopTests("a.test.ts", FILE, [5])).toEqual({ lines: [4], outside: false });
    expect(loopTests("a.test.ts", FILE, [7, 8, 10])).toEqual({ lines: [7, 10], outside: false });
  });

  it("a line changed outside every test is told of, and picks none", () => {
    expect(loopTests("a.test.ts", FILE, [2, 5])).toEqual({ lines: [4], outside: true });
    expect(loopTests("a.test.ts", FILE, [2])).toEqual({ lines: [], outside: true });
  });

  it("imports, blank lines and the brackets of a describe are no change outside", () => {
    expect(loopTests("a.test.ts", FILE, [1, 3, 11, 5])).toEqual({ lines: [4], outside: false });
  });

  it("the added lines are read from git's diff, by file", () => {
    const diff = [
      "diff --git a/test/x.test.ts b/test/x.test.ts", "--- a/test/x.test.ts", "+++ b/test/x.test.ts",
      "@@ -3 +3,2 @@ describe", "-old", "+new", "+newer", "@@ -9,2 +10,0 @@", "-gone", "-gone too",
      "diff --git a/test/y.test.ts b/test/y.test.ts", "--- /dev/null", "+++ b/test/y.test.ts", "@@ -0,0 +1 @@", "+only",
    ].join("\n");
    expect(addedLines(diff)).toEqual(new Map([["test/x.test.ts", [3, 4, 10]], ["test/y.test.ts", [1]]]));
  });
});
